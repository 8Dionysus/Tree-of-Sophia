// @vitest-environment node
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {list,overview,record,restore,undo} from './changes.mjs';

let repo;
const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim();
const write=(path,text)=>{mkdirSync(join(repo,path,'..'),{recursive:true});writeFileSync(join(repo,path),text);};
const read=path=>readFileSync(join(repo,path),'utf8');

beforeEach(()=>{
  repo=mkdtempSync(join(tmpdir(),'tos-interface-'));
  git('init','-q');git('config','user.email','person@localhost');git('config','user.name','Person');
  write('access/web/map.css','.map{gap:12px}');
  write('bonsai/antiquity/objects.json','{"links":[]}');
  git('add','.');git('commit','-qm','start');
});
afterEach(()=>rmSync(repo,{recursive:true,force:true}));

describe('interface changes',()=>{
  it('commit only the interface, with the words that asked for it, and leave the Tree data alone',()=>{
    write('access/web/map.css','.map{gap:4px}');
    write('bonsai/antiquity/objects.json','{"links":[1]}');
    const made=record(repo,{said:'сделай карту плотнее',by:'claude'});
    expect(made.kind).toBe('change');
    expect(git('show','--name-only','--format=','HEAD')).toBe('access/web/map.css');
    expect(git('status','--porcelain','--','bonsai')).toBe('M bonsai/antiquity/objects.json');
    const [change]=list(repo);
    expect(change).toMatchObject({kind:'change',said:'сделай карту плотнее',files:['access/web/map.css']});
    expect(record(repo,{said:'ничего'})).toBeNull();
  });

  it('take back the last change and bring it back again, each step a commit',()=>{
    write('access/web/map.css','.map{gap:4px}');record(repo,{said:'плотнее'});
    write('access/web/sources.mjs','export const panel=1;');record(repo,{said:'панель источников'});
    const back=undo(repo);
    expect(back.said).toBe('откат «панель источников»');
    expect(existsSync(join(repo,'access/web/sources.mjs'))).toBe(false);
    expect(read('access/web/map.css')).toBe('.map{gap:4px}');
    const again=undo(repo);
    expect(again.said).toBe('вернуть «панель источников»');
    expect(read('access/web/sources.mjs')).toBe('export const panel=1;');
    expect(list(repo).map(change=>change.kind)).toEqual(['rollback','rollback','change','change']);
  });

  it('take back changes not yet committed without losing them',()=>{
    write('access/web/map.css','.map{gap:0}');
    expect(overview(repo).pending).toHaveLength(1);
    undo(repo);
    expect(read('access/web/map.css')).toBe('.map{gap:12px}');
    const [, kept]=list(repo);
    expect(git('show',`${kept.sha}:access/web/map.css`)).toBe('.map{gap:0}');
  });

  it('return the interface to a point, and to before the first change',()=>{
    write('access/web/map.css','.map{gap:4px}');const first=record(repo,{said:'плотнее'});
    write('access/web/map.css','.map{gap:1px}');write('access/web/extra.css','x');record(repo,{said:'ещё плотнее'});
    restore(repo,first.sha);
    expect(read('access/web/map.css')).toBe('.map{gap:4px}');
    expect(existsSync(join(repo,'access/web/extra.css'))).toBe(false);
    restore(repo,overview(repo).origin);
    expect(read('access/web/map.css')).toBe('.map{gap:12px}');
    expect(()=>restore(repo,'0'.repeat(40))).toThrow(/no such point/);
  });
});
