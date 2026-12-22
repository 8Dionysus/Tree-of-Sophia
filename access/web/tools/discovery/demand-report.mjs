#!/usr/bin/env node
import {readFile,writeFile,chmod,realpath,stat} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {resolve,relative,isAbsolute,dirname,basename,join} from 'node:path';
import {createHash} from 'node:crypto';
import {validateAgentReport} from './demand-core.mjs';

function parse(args){
 const out={};
 for(let i=0;i<args.length;i++){
  const key=args[i];if(key==='--help'||key==='-h'){out.help=true;continue;}
  if(!['--tasks','--task-id','--report','--out'].includes(key))throw new TypeError(`Unknown option ${key}.`);
  const value=args[++i];if(!value||value.startsWith('--'))throw new TypeError(`${key} needs a value.`);
  out[key.slice(2).replaceAll('-','')]=value;
 }
 if(!out.help&&(!out.tasks||!out.taskid||!out.report||!out.out))throw new TypeError('Supply --tasks, --task-id, --report and --out.');
 return out;
}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function inDir(child,parent){const rel=relative(parent,child);return rel===''||(!rel.startsWith(`..${process.platform==='win32'?'\\':'/'}`)&&rel!=='..'&&!isAbsolute(rel));}
function repoRoot(){const r=spawnSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'});return r.status===0?resolve(r.stdout.trim()):null;}
function usage(){return 'Usage: node access/web/tools/discovery/demand-report.mjs --tasks tasks.json --task-id proposal-id --report agent-report.json --out PRIVATE_INTAKE.json\n';}
async function main(){
 const args=parse(process.argv.slice(2));if(args.help){process.stdout.write(usage());return;}
 const tasksPath=resolve(args.tasks),reportPath=resolve(args.report),outPath=resolve(args.out),repo=repoRoot();
 const actualParent=await realpath(dirname(outPath)),actualOut=join(actualParent,basename(outPath));
 if(repo&&inDir(actualOut,repo))throw new Error('Private intake must be written outside the Git checkout.');
 if(repo&&(inDir(tasksPath,repo)||inDir(reportPath,repo)))throw new Error('Task queue and agent report must come from private local storage.');
 if((await stat(actualParent)).mode&0o077)throw new Error('Private intake directory must have permissions 0700.');
 try{await realpath(actualOut);throw new Error('Choose a new intake filename.');}catch(error){if(error.code!=='ENOENT')throw error;}
 const taskBytes=await readFile(tasksPath),reportBytes=await readFile(reportPath);
 const taskFile=JSON.parse(taskBytes),report=JSON.parse(reportBytes);
 if(taskFile.schema!=='tos.demand.tasks.v1'||!Array.isArray(taskFile.tasks))throw new TypeError('Unsupported task queue.');
 const task=taskFile.tasks.find(item=>item.id===args.taskid);if(!task)throw new TypeError('Task ID is absent from the supplied queue.');
 for(const evidence of report.evidence??[]){
   if(evidence?.artifactPath){if(!isAbsolute(evidence.artifactPath)||repo&&inDir(resolve(evidence.artifactPath),repo))throw new TypeError('Artifact evidence path must be absolute and outside the Git checkout.');const content=await readFile(evidence.artifactPath);if(sha(content)!==evidence.sha256)throw new TypeError(`Artifact evidence digest mismatch: ${evidence.artifactPath}`);}
   if(evidence?.url){const url=new URL(evidence.url);if(url.protocol!=='https:')throw new TypeError('Evidence URLs must use HTTPS.');}
 }
 const receipt=validateAgentReport({task,report,indexRevision:taskFile.indexRevision});
 receipt.provenance={tasksPath,tasksSha256:sha(taskBytes),reportPath,reportSha256:sha(reportBytes)};
 await writeFile(actualOut,JSON.stringify(receipt,null,2)+'\n',{mode:0o600,flag:'wx'});await chmod(actualOut,0o600);
 process.stdout.write(JSON.stringify({schema:receipt.schema,out:actualOut,taskId:receipt.taskId,reportStatus:receipt.reportStatus,reviewStatus:receipt.reviewStatus},null,2)+'\n');
}
main().catch(error=>{process.stderr.write(`demand report: ${error.message}\n`);process.exitCode=1;});
