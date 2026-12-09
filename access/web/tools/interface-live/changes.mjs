#!/usr/bin/env node
// Interface changes in the person's own checkout (TOS-D-0090). An agent changes how the Tree is shown — the stands'
// pages, styles and scripts under access/web — at once and without «Принять»; every such change is one local git
// commit, so the person can take back the last one or return the interface to any earlier point, and nothing is
// lost: a rollback is itself a commit. The Tree's data (bonsai/, ToS/) is never in these commits; it changes only
// through the act desk's «Принять» (TOS-D-0089).
//
//   node access/web/tools/interface-live/changes.mjs …   (see HELP below)
import {execFileSync} from 'node:child_process';
import {mkdirSync,rmdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

/** The interface: every path an interface change may touch. The Tree's data is outside it. */
export const INTERFACE_PATHS=Object.freeze(['access/web']);
export const KIND_TRAILER='ToS-Interface';
export const SAID_TRAILER='ToS-Said';
const SUBJECT='Интерфейс: ';
const FALLBACK_AUTHOR=['-c','user.name=ToS interface','-c','user.email=interface@localhost'];

export class InterfaceChangeError extends Error{
  constructor(code,message){super(message??code);this.code=code;}
}

export function repoRoot(from=fileURLToPath(new URL('.',import.meta.url))){
  return execFileSync('git',['rev-parse','--show-toplevel'],{cwd:from,encoding:'utf8'}).trim();
}

function git(repo,args,{input,allowFail=false}={}){
  try{
    return execFileSync('git',args,{cwd:repo,encoding:'utf8',input,stdio:['pipe','pipe','pipe'],maxBuffer:64<<20});
  }catch(error){
    if(allowFail)return null;
    throw new InterfaceChangeError('git_failed',`git ${args[0]}: ${String(error.stderr||error.message).trim()}`);
  }
}

// One operation at a time, across the CLI, the live server and any agent.
function locked(repo,work){
  const lock=resolve(repo,git(repo,['rev-parse','--git-path','tos-interface.lock']).trim());
  const until=Date.now()+10_000;
  for(;;){
    try{mkdirSync(lock);break;}
    catch(error){
      if(error.code!=='EEXIST')throw error;
      // A lock left by a stopped process is older than any operation takes.
      try{if(Date.now()-statSync(lock).mtimeMs>60_000){rmdirSync(lock);continue;}}catch{}
      if(Date.now()>until)throw new InterfaceChangeError('interface_busy','another interface change is running');
      execFileSync('sleep',['0.05']);
    }
  }
  try{return work();}finally{try{rmdirSync(lock);}catch{}}
}

function hasAuthor(repo){
  return Boolean(git(repo,['config','user.email'],{allowFail:true})?.trim());
}

function oneLine(text,limit=200){
  const line=String(text??'').replace(/\s+/g,' ').trim();
  return line.length>limit?`${line.slice(0,limit-1)}…`:line;
}

/** The interface files changed and not yet committed. */
export function pending(repo){
  const out=git(repo,['status','--porcelain=v1','-z','--untracked-files=all','--',...INTERFACE_PATHS]);
  return out.split('\0').filter(Boolean).map(entry=>({state:entry.slice(0,2).trim(),path:entry.slice(3)}));
}

function commitInterface(repo,{subject,body=[]}){
  git(repo,['add','-A','--',...INTERFACE_PATHS]);
  // A pathspec commits only the interface, whatever else is staged in the checkout.
  const staged=git(repo,['diff','--cached','--name-only','--',...INTERFACE_PATHS]).trim();
  if(!staged)return null;
  const message=[subject,'',...body].join('\n');
  git(repo,[...(hasAuthor(repo)?[]:FALLBACK_AUTHOR),'commit','--quiet','--no-verify','-F','-','--',...INTERFACE_PATHS],{input:message});
  return git(repo,['rev-parse','HEAD']).trim();
}

/** Commit what an agent changed in the interface, with the words of the person that asked for it. */
export function record(repo,{said,by='agent'}={}){
  return locked(repo,()=>recordUnlocked(repo,{said,by}));
}

function recordUnlocked(repo,{said,by}){
  const words=oneLine(said)||'правка интерфейса';
  const sha=commitInterface(repo,{subject:`${SUBJECT}${oneLine(words,72)}`,
    body:[`${KIND_TRAILER}: change`,`${SAID_TRAILER}: ${words}`,`ToS-By: ${oneLine(by,80)}`]});
  return sha?{sha,kind:'change',said:words}:null;
}

/** The interface's changes, newest first, with the files each touched. */
export function list(repo,{limit=50}={}){
  const out=git(repo,['log',`-n${limit}`,'-z','--name-only',`--grep=^${KIND_TRAILER}: `,
    `--format=%x1e%H%x1f%h%x1f%aI%x1f%s%x1f%(trailers:key=${KIND_TRAILER},valueonly,separator=%x20)%x1f%(trailers:key=${SAID_TRAILER},valueonly,separator=%x20)%x1f%(trailers:key=ToS-Restores,valueonly,separator=%x20)%x1f%(trailers:key=ToS-Reverts,valueonly,separator=%x20)`,
    'HEAD','--',...INTERFACE_PATHS],{allowFail:true})??'';
  return out.split('\x1e').filter(entry=>entry.trim()).map(entry=>{
    const [head,...rest]=entry.split('\x1f');
    const fields=[head,...rest];
    const tail=fields[7]??'';
    const [reverts,...files]=tail.split('\0');
    return {
      sha:fields[0].trim(),short:fields[1],at:fields[2],subject:fields[3],
      kind:fields[4].trim()==='rollback'?'rollback':'change',
      said:fields[5].trim()||fields[3].replace(SUBJECT,''),
      restores:fields[6].trim()||null,reverts:reverts.trim()||null,
      files:files.map(file=>file.trim()).filter(Boolean),
    };
  });
}

/** What the interface journal shows: its changes, what is changed and not committed, and where it began. */
export function overview(repo,{limit=50}={}){
  const changes=list(repo,{limit});
  const oldest=changes.at(-1);
  const origin=oldest?git(repo,['rev-parse','--verify','--quiet',`${oldest.sha}^`],{allowFail:true})?.trim()||null:null;
  return {paths:INTERFACE_PATHS,head:git(repo,['rev-parse','HEAD']).trim(),pending:pending(repo),changes,origin};
}

/**
 * Take back the newest interface change: its exact inverse becomes a new commit. Changes not yet committed are the
 * newest, so they are committed first and that commit is the one taken back — still in the history, never lost.
 */
export function undo(repo){
  return locked(repo,()=>{
    if(pending(repo).length)recordUnlocked(repo,{said:'незафиксированная правка',by:'interface'});
    const [last]=list(repo,{limit:1});
    if(!last)throw new InterfaceChangeError('nothing_to_undo','there is no interface change to take back');
    const patch=git(repo,['diff','--binary',`${last.sha}^`,last.sha,'--',...INTERFACE_PATHS]);
    if(!patch.trim())throw new InterfaceChangeError('nothing_to_undo','the newest change touched no interface file');
    if(git(repo,['apply','-R','--index','--check','-'],{input:patch,allowFail:true})===null)
      throw new InterfaceChangeError('undo_conflict','the files of that change were changed since; return to a point instead');
    git(repo,['apply','-R','--index','-'],{input:patch});
    const undone=/^откат «(.*)»$/.exec(last.said)?.[1];
    const words=undone!=null?`вернуть «${undone}»`:`откат «${last.said}»`;
    const sha=commitInterface(repo,{subject:`${SUBJECT}${oneLine(words,72)}`,
      body:[`${KIND_TRAILER}: rollback`,`${SAID_TRAILER}: ${oneLine(words)}`,`ToS-Reverts: ${last.sha}`]});
    return {sha,kind:'rollback',reverts:last.sha,said:words};
  });
}

/** Return the interface to how it was right after `point` (any commit of this branch): one new commit. */
export function restore(repo,point){
  return locked(repo,()=>{
    const sha=git(repo,['rev-parse','--verify','--quiet',`${String(point)}^{commit}`],{allowFail:true})?.trim();
    if(!sha||!/^[0-9a-f]{40,64}$/.test(sha))throw new InterfaceChangeError('unknown_point','no such point');
    if(git(repo,['merge-base','--is-ancestor',sha,'HEAD'],{allowFail:true})===null)
      throw new InterfaceChangeError('unknown_point','the point is not in this branch');
    if(pending(repo).length)recordUnlocked(repo,{said:'незафиксированная правка',by:'interface'});
    git(repo,['restore',`--source=${sha}`,'--staged','--worktree','--',...INTERFACE_PATHS]);
    const short=sha.slice(0,9);
    const at=list(repo,{limit:200}).find(change=>change.sha===sha);
    const words=at?`вернуть вид к «${at.said}»`:`вернуть вид к ${short}`;
    const made=commitInterface(repo,{subject:`${SUBJECT}${oneLine(words,72)}`,
      body:[`${KIND_TRAILER}: rollback`,`${SAID_TRAILER}: ${oneLine(words)}`,`ToS-Restores: ${sha}`]});
    return made?{sha:made,kind:'rollback',restores:sha,said:words}:null;
  });
}

const HELP=`Interface changes with rollback (TOS-D-0090)

  record "<what the person said>" [--by <agent id>]   commit the interface files changed now
  list [--json]                                       the changes, newest first
  undo                                                take back the newest change (a new commit)
  restore <commit>                                    return the interface to how it was after <commit>

Only ${INTERFACE_PATHS.join(', ')} is committed; the bonsai and ToS/ never are.`;

async function main(argv){
  const [command,...rest]=argv;
  const repo=repoRoot(process.cwd());
  const option=name=>{const index=rest.indexOf(name);return index<0?undefined:rest.splice(index,2)[1];};
  const print=value=>console.log(JSON.stringify(value,null,2));
  switch(command){
    case 'record':{const by=option('--by');const result=record(repo,{said:rest.join(' '),by});
      console.log(result?`recorded ${result.sha.slice(0,9)}: ${result.said}`:'no interface file is changed');break;}
    case 'list':{const view=overview(repo);
      if(rest.includes('--json'))print(view);
      else{
        if(view.pending.length)console.log(`  (not committed: ${view.pending.length} files)`);
        for(const change of view.changes)console.log(`${change.short}  ${change.at.slice(0,16).replace('T',' ')}  ${change.kind==='rollback'?'⟲':'•'} ${change.said}`);
        if(view.origin)console.log(`${view.origin.slice(0,9)}  before the first change`);
      }
      break;}
    case 'undo':{const result=undo(repo);console.log(`${result.sha.slice(0,9)}: ${result.said}`);break;}
    case 'restore':{if(!rest[0])throw new InterfaceChangeError('unknown_point','name a commit');
      const result=restore(repo,rest[0]);console.log(result?`${result.sha.slice(0,9)}: ${result.said}`:'the interface is already so');break;}
    default:console.log(HELP);
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main(process.argv.slice(2)).catch(error=>{console.error(`interface: ${error.message}`);process.exit(1);});
}
