import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {lessonProposal,mergeProgress,DEMO_FILE} from '../../../app/learn/plugin.mjs';
import {acceptedLink,acceptedEdges,proposedLink} from '../../../../bonsai/lib/accepted-links.mjs';
import {isInterfacePath} from '../../tools/interface-edits/edits.mjs';
import {formOf,formedLink} from '../../../../bonsai/lib/canon-forms.mjs';
import {formContext} from '../../../../bonsai/lib/apply-accepted.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
const collection=JSON.parse(readFileSync(join(root,'bonsai','antiquity','collection.json'),'utf8'));

describe('the path of initiation',()=>{
  it('fills the canon\'s link form, so the desk lets the lesson\'s link be accepted (TOS-D-0091)',()=>{
    const draft={...lessonProposal(root),id:'p1',schema:'tos.act.v1',parents:[],at:'2026-12-09T03:00:00.000Z'};
    expect(formOf(draft)).toMatchObject({form:{id:'link'}});
    expect(formOf(draft).missing).toBeUndefined();
    // The originals at the two places, as the corpus gives them (the corpus is not in the checkout).
    const TEXTS={phaedo:'ἀπὸ τοῦ σώματος ἀπαλλαγήν; καὶ εἶναι τοῦτο τὸ τεθνάναι','on-nature':'nil igitur mors est ad nos neque pertinet hilum'};
    const ctx=formContext(root,'antiquity',{readPlace:place=>TEXTS[place.w]?{text:TEXTS[place.w]}:{error:'no text'}});
    const made=formedLink(draft,{proposal:'p1',review:'r1',decision:'accept'},{id:'r1',body:{decision:'accept',reason:'урок полигона'}},ctx,acceptedLink);
    expect(made.reason??null).toBeNull();
    expect(made.record).toBeTruthy();
  });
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

it('uses only grow, a hint set aside stays aside, the level is the person\'s latest choice or follows the path', async () => {
  const {mergeProgress, levelOf} = await import('../../../app/learn/plugin.mjs');
  let p = mergeProgress({}, {uses: {review: 2}, hints: {palette: '2026-12-09T00:00:00Z'}});
  p = mergeProgress(p, {uses: {review: 1, help: 1}, hints: {palette: '2027-01-01T00:00:00Z'}});
  expect(p.uses).toEqual({review: 2, help: 1});
  expect(p.hints.palette).toBe('2026-12-09T00:00:00Z');
  expect(levelOf(p)).toBe('novice');
  expect(levelOf(mergeProgress(p, {finished: '2026-12-09T01:00:00Z'}))).toBe('expert');
  p = mergeProgress(p, {level: 'expert'});
  expect(levelOf(p)).toBe('expert');
  expect(mergeProgress(p, {uses: {x: 1}}).level).toBe('expert');
  expect(levelOf(mergeProgress(p, {level: 'novice'}))).toBe('novice');
});
