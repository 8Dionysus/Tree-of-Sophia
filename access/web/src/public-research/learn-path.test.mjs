import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {lessonProposal,mergeProgress,DEMO_FILE} from '../../../app/learn/plugin.mjs';
import {acceptedLink,acceptedEdges,proposedLink} from '../../../../bonsai/lib/accepted-links.mjs';
import {isInterfacePath} from '../../tools/interface-edits/edits.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
const collection=JSON.parse(readFileSync(join(root,'bonsai','antiquity','collection.json'),'utf8'));

describe('the path of initiation',()=>{
  it('proposes as its lesson a link the bonsai\'s applier writes, between two readings the stand does not link',()=>{
    const draft={...lessonProposal(root),id:'p1',schema:'tos.act.v1',parents:[],at:'2026-12-09T03:00:00.000Z'};
    expect(proposedLink(draft).link).toMatchObject({kind:'contrasts'});
    const made=acceptedLink(draft,{proposal:'p1',review:'r1',decision:'accept'},{id:'r1',body:{decision:'accept',reason:'урок'}},collection);
    expect(made.record).toMatchObject({form:'act:p1'});
    const [edge]=acceptedEdges(collection,{links:[made.record]});
    expect([edge.fromReading,edge.toReading]).toEqual(['phaedo-separation','nature-death']);
  });
  it('makes its lesson edit in the interface, never in the canon',()=>{
    expect(isInterfacePath(DEMO_FILE)).toBe(true);
  });
  it('keeps a walked step walked and the day the path was finished',()=>{
    const first=mergeProgress({steps:{}},{steps:{agent:'2026-12-09T03:00:00Z'}});
    const later=mergeProgress(first,{steps:{agent:'2027-01-01T00:00:00Z',desk:'2026-12-09T03:01:00Z'},finished:'2026-12-09T03:10:00Z'});
    expect(later.steps).toEqual({agent:'2026-12-09T03:00:00Z',desk:'2026-12-09T03:01:00Z'});
    expect(mergeProgress(later,{steps:{},finished:'2030-01-01T00:00:00Z'}).finished).toBe('2026-12-09T03:10:00Z');
  });
});
