import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach,describe,expect,it} from 'vitest';
import {acceptedEdges,acceptedLink,acceptedLinksOf,addAcceptedLinks,formatObjects,proposedLink,readingsOfPlace} from '../../../../bonsai/lib/accepted-links.mjs';
import {actWriter,applyAccepted,noteId} from '../../../../bonsai/lib/apply-accepted.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
const collection=JSON.parse(readFileSync(join(root,'bonsai','antiquity','collection.json'),'utf8'));
const objectsText=readFileSync(join(root,'bonsai','antiquity','objects.json'),'utf8');
const passage=id=>collection.passages.find(item=>item.id===id);
// Phaedo's definition of death and Lucretius on death as no longer being: a link the stand's own branches do not make.
const phaedo=passage('phaedo-separation').body.cite[0],lucretius=passage('nature-death').body.cite[0];
// Epicurus on death and sensation: the Phaedo reading cites this place too, and the stand already links the two.
const epicurus=passage('menoeceus-death').body.cite[0];
const proposal=(id,link,statement='Смерть как отделение души и смерть как конец ощущения: два начала одного вопроса.')=>({schema:'tos.act.v1',id,kind:'proposal',
  author:{type:'agent',id:'link-finder-1',model:'any',role:'link-finder'},targets:['antiquity:reading:phaedo-separation'],grounds:['antiquity:reading:menoeceus-death'],
  intent:'link',body:{category:'relation',variant:'missing',change:{statement,link}},parents:[],at:'2026-12-09T02:00:00.000Z'});
const review=(id,decision='accept',edit)=>({id,kind:'review',at:'2026-12-09T02:05:00.000Z',body:{decision,reason:'оба места читаются',...(edit?{edit}:{})}});

describe('links the person accepted at the act desk',()=>{
  it('keep the objects module byte for byte in its builder\'s layout',()=>{
    expect(formatObjects(JSON.parse(objectsText))).toBe(objectsText);
  });
  it('take only a relation proposal with an exact link of a known kind and its words',()=>{
    expect(proposedLink(proposal('p1',{kind:'contrasts',from:phaedo,to:lucretius})).link.kind).toBe('contrasts');
    expect(proposedLink(proposal('p2',{kind:'influences',from:phaedo,to:epicurus})).reason).toMatch(/unknown kind/);
    expect(proposedLink(proposal('p3',{kind:'contrasts',from:{w:'phaedo'},to:epicurus})).reason).toMatch(/exact place/);
    expect(proposedLink(proposal('p4',{kind:'contrasts',from:phaedo,to:lucretius},' ')).reason).toMatch(/words/);
    expect(proposedLink({...proposal('p5',{kind:'contrasts',from:phaedo,to:lucretius}),body:{category:'translation',change:{from:'a',to:'b'}}}).reason).toMatch(/not a relation/);
    const verb=proposal('p6',{kind:'contrasts',from:phaedo,to:lucretius});
    expect(proposedLink({...verb,body:{...verb.body,variant:'verb'}}).reason).toMatch(/not a missing link/);
  });
  it('find the readings that cite a place, and keep the two ends of a link on two readings',()=>{
    expect(readingsOfPlace(collection,phaedo)).toContain('phaedo-separation');
    // The place of Epicurus is cited by the Phaedo reading too; the link still joins two readings.
    const made=acceptedLink(proposal('p1',{kind:'contrasts',from:phaedo,to:epicurus}),{proposal:'p1',review:'r1',decision:'accept'},review('r1'),collection);
    expect(made.record).toMatchObject({kind:'contrasts',form:'act:p1',accepted:{proposal:'p1',review:'r1',decision:'accept'}});
    const edges=acceptedEdges(collection,{links:[made.record]});
    expect(edges).toHaveLength(1);
    expect(edges[0].fromReading).toBe('phaedo-separation');
    expect(edges[0].toReading).not.toBe('phaedo-separation');
    const named=acceptedLink(proposal('p2',{kind:'contrasts',from:phaedo,to:epicurus,readings:['phaedo-separation','menoeceus-death']}),{proposal:'p2',review:'r2',decision:'accept'},review('r2'),collection);
    expect(acceptedEdges(collection,{links:[named.record]})[0].toReading).toBe('menoeceus-death');
    expect(acceptedLink(proposal('p3',{kind:'contrasts',from:phaedo,to:{w:'nowhere',loc:'1'}}),{proposal:'p3',review:'r3',decision:'accept'},review('r3'),collection).reason).toMatch(/not cited/);
    expect(acceptedLink(proposal('p4',{kind:'contrasts',from:phaedo,to:epicurus}),{proposal:'p4',review:'r4',decision:'reject'},review('r4','reject'),collection).reason).toMatch(/does not accept/);
  });
  it('keep the accepted words whole, however long',()=>{
    const long='Слово '.repeat(1000).trim();
    expect(proposedLink(proposal('p1',{kind:'contrasts',from:phaedo,to:lucretius},long)).words).toBe(long);
  });
  it('take the person\'s edit as the words and keep the proposed words beside them',()=>{
    const made=acceptedLink(proposal('p1',{kind:'contrasts',from:phaedo,to:lucretius}),{proposal:'p1',review:'r1',decision:'accept-with-edit'},review('r1','accept-with-edit','Точнее: два ответа на страх смерти.'),collection);
    expect(made.record.words).toBe('Точнее: два ответа на страх смерти.');
    expect(made.record.proposed_words).toMatch(/^Смерть/);
  });
  it('write a proposal once and never a second copy of a link the stand holds',()=>{
    const module=JSON.parse(objectsText);
    const made=acceptedLink(proposal('p1',{kind:'contrasts',from:phaedo,to:lucretius}),{proposal:'p1',review:'r1',decision:'accept'},review('r1'),collection).record;
    const once=addAcceptedLinks(module,[made]);
    expect(once.added).toHaveLength(1);
    expect(acceptedLinksOf(once.module)).toHaveLength(1);
    const twice=addAcceptedLinks(once.module,[made,{...made,accepted:{...made.accepted,proposal:'p9'},form:'act:p9'}]);
    expect(twice.added).toHaveLength(0);
    expect(twice.refused.map(item=>item.reason)).toEqual(['already written','the stand already holds this link']);
    const epicurean=acceptedLink(proposal('p8',{kind:'contrasts',from:phaedo,to:epicurus}),{proposal:'p8',review:'r8',decision:'accept'},review('r8'),collection).record;
    expect(addAcceptedLinks(module,[epicurean]).refused[0].reason).toBe('the stand already holds this link');
    const held=module.links[0];
    expect(addAcceptedLinks(module,[{...made,kind:held.kind,from:held.from,to:held.to}]).refused[0].reason).toBe('the stand already holds this link');
    expect(addAcceptedLinks(module,[made],value=>value.links.length>module.links.length?['objects: wrong']:[]).refused[0].reason).toBe('objects: wrong');
  });
});

describe('the applier at the person\'s bridge',()=>{
  let dir=null;
  afterEach(()=>{if(dir)rmSync(dir,{recursive:true,force:true});dir=null;});
  // A checkout of its own: the Antiquity bonsai with a copy of its objects, the Tree's registries as they are.
  function checkout(){
    dir=mkdtempSync(join(tmpdir(),'tos-apply-'));
    const stand=join(dir,'bonsai','antiquity');mkdirSync(stand,{recursive:true});
    for(const name of readdirSync(join(root,'bonsai','antiquity')))if(name!=='objects.json')symlinkSync(join(root,'bonsai','antiquity',name),join(stand,name));
    copyFileSync(join(root,'bonsai','antiquity','objects.json'),join(stand,'objects.json'));
    symlinkSync(join(root,'bonsai','shared'),join(dir,'bonsai','shared'));
    symlinkSync(join(root,'ToS'),join(dir,'ToS'));
    return dir;
  }
  function bridge(journal,window=1000){
    const appended=[],asked=[];
    const fetch=async(url,init={})=>{
      const path=new URL(url).pathname,body=init.body?JSON.parse(init.body):undefined;
      if(path==='/antiquity/')return new Response('<!doctype html>',{headers:{'set-cookie':'tos_bridge=k; Path=/; HttpOnly'}});
      if(init.headers?.cookie!=='tos_bridge=k')return Response.json({error:'bridge_person_only'},{status:403});
      if(path==='/__bridge/v1/hello')return Response.json({schema:'tos.bridge.v1',person:true,window});
      if(path==='/__bridge/v1/query'){const {limit=100,offset=0}=body;return Response.json({proposals:journal.decided.slice(offset,offset+limit)});}
      if(path==='/__bridge/v1/records'){asked.push(body.ids.length);return Response.json({rows:body.ids.slice(0,window).filter(id=>journal.records[id]).map(id=>({id,record:journal.records[id]}))});}
      if(path==='/__bridge/v1/acts'){for(const record of body){appended.push(record);journal.records[record.id]=record;}return Response.json({appended:body,failure:null});}
      return Response.json({error:'bridge_unknown'},{status:404});
    };
    return {fetch,appended,asked};
  }
  // The original's text at a place, as the corpus would give it: the tests do not need the corpus in the checkout.
  const TEXTS={phaedo:'ἆρα μὴ ἄλλο τι ἢ τὴν τῆς ψυχῆς ἀπὸ τοῦ σώματος ἀπαλλαγήν;','on-nature':'nil igitur mors est ad nos neque pertinet hilum, quandoquidem natura animi mortalis habetur.'};
  const readPlace=place=>TEXTS[place.w]?{text:TEXTS[place.w]}:{error:`no text of ${place.w}`};
  const quotes={from:'ἀπὸ τοῦ σώματος ἀπαλλαγήν',to:'nil igitur mors est ad nos'};
  it('write the accepted link into the stand\'s objects, refuse the rest with a reason, and answer each once',async()=>{
    const home=checkout();
    const journal={decided:[{proposal:'p1',review:'r1',decision:'accept'},{proposal:'p2',review:'r2',decision:'accept'},{proposal:'p3',review:'r3',decision:'accept'}],
      records:{p1:proposal('p1',{kind:'contrasts',from:phaedo,to:lucretius,quotes}),r1:review('r1'),p2:proposal('p2',{kind:'contrasts',from:phaedo,to:{w:'nowhere',loc:'1'},quotes}),r2:review('r2'),
        p3:{...proposal('p3',null),body:{category:'translation',change:{from:'дитя',to:'ребёнок'}}},r3:review('r3')}};
    const {fetch,appended}=bridge(journal);
    const first=await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(first.added.map(record=>record.form)).toEqual(['act:p1']);
    expect(first.refused.map(item=>item.proposal)).toEqual(['p2']);
    // The written link keeps its form: both quotations, each end's locator and witness, who proposed it, and why it was accepted.
    expect(first.added[0]).toMatchObject({quotes,cite:{from:{locator:{ru:'64c',en:'64c'},version:'retained-phaedo-grc2-baf65d8cb72f'}},
      proposed:{by:{type:'agent',model:'any'}},accepted:{reason:'оба места читаются'}});
    const text=readFileSync(join(home,'bonsai','antiquity','objects.json'),'utf8'),module=JSON.parse(text);
    expect(formatObjects(module)).toBe(text);
    expect(module.links).toHaveLength(JSON.parse(objectsText).links.length+1);
    expect(acceptedLinksOf(module)[0]).toMatchObject({kind:'contrasts',from:phaedo,to:lucretius});
    // The journal hears of each: the page draws the link, the person reads why the other was not written.
    expect(appended.map(record=>[record.id,record.targets[0]])).toEqual([['applied-antiquity-p1','act:p1'],['applied-antiquity-p2','act:p2']]);
    const again=await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect([again.added.length,again.refused.length,appended.length]).toEqual([0,0,2]);
  });
  it('refuse an accepted link whose form is not filled, and say which field is missing',async()=>{
    const home=checkout();
    const journal={decided:[{proposal:'p4',review:'r4',decision:'accept'},{proposal:'p5',review:'r5',decision:'accept'}],
      records:{p4:proposal('p4',{kind:'contrasts',from:phaedo,to:lucretius}),r4:review('r4'),
        p5:proposal('p5',{kind:'contrasts',from:phaedo,to:lucretius,quotes:{...quotes,to:'mors est nihil ad nos omnino'}}),r5:review('r5')}};
    const {fetch,appended}=bridge(journal);
    const result=await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(result.added).toHaveLength(0);
    expect(result.refused.find(item=>item.proposal==='p4').reason).toMatch(/change\.link\.quotes\.from: missing/);
    expect(result.refused.find(item=>item.proposal==='p5').reason).toMatch(/change\.link\.quotes\.to: the quotation does not stand word for word/);
    expect(appended.map(record=>record.id)).toEqual(['applied-antiquity-p4','applied-antiquity-p5']);
    expect(readFileSync(join(home,'bonsai','antiquity','objects.json'),'utf8')).toBe(objectsText);
  });
  it('answer each open link proposal with its form check, once per result',async()=>{
    const home=checkout();
    const journal={decided:[],records:{p6:proposal('p6',{kind:'contrasts',from:phaedo,to:lucretius,quotes}),p7:proposal('p7',{kind:'contrasts',from:phaedo,to:lucretius})}};
    const {fetch:inner,appended}=bridge(journal);
    const fetch=async(url,init={})=>{
      const body=init.body?JSON.parse(init.body):null;
      if(new URL(url).pathname==='/__bridge/v1/query'&&body?.view==='review')return Response.json({groups:[{group:'g6',open:['p6']},{group:'g7',open:['p7']}]});
      return inner(url,init);
    };
    await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    const notes=appended.filter(record=>record.body?.form==='link');
    expect(notes.map(record=>[record.targets[0],record.body.ok])).toEqual([['act:p6',true],['act:p7',false]]);
    expect(notes[0].body.card.from.locator).toEqual({ru:'64c',en:'64c'});
    expect(notes[1].body.problems.map(item=>item.path)).toEqual(['change.link.quotes.from','change.link.quotes.to']);
    await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(appended.filter(record=>record.body?.form==='link')).toHaveLength(2);
  });
  it('answer again when a check returns to an earlier result',async()=>{
    const home=checkout();
    const journal={decided:[],records:{p8:proposal('p8',{kind:'contrasts',from:phaedo,to:lucretius,quotes})}};
    const {fetch:inner,appended}=bridge(journal);
    const fetch=async(url,init={})=>{
      const body=init.body?JSON.parse(init.body):null,path=new URL(url).pathname;
      if(path==='/__bridge/v1/query'&&body?.view==='review')return Response.json({groups:[{group:'g8',open:['p8']}]});
      if(path==='/__bridge/v1/query'&&body?.view==='target')return Response.json({acts:appended.filter(item=>item.targets.includes(body.address)).map(item=>({id:item.id,kind:item.kind}))});
      return inner(url,init);
    };
    // Each pass's note is stamped after the last, so the newest is never a tie of the same millisecond.
    const at=()=>{const notes=appended.filter(item=>item.body?.form==='link');notes.forEach((item,index)=>{item.at=`2026-12-09T00:00:0${index}.000Z`;});return notes.map(item=>item.body.ok);};
    const pass=async()=>{await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});at();};
    await pass();
    journal.records.p8=proposal('p8',{kind:'contrasts',from:phaedo,to:lucretius});await pass();
    journal.records.p8=proposal('p8',{kind:'contrasts',from:phaedo,to:lucretius,quotes});await pass();
    expect(at()).toEqual([true,false,true]);
    await pass();
    expect(at()).toEqual([true,false,true]);
  });
  it('ask for records within the bridge\'s window, so no proposal or review is lost to a cut answer',async()=>{
    const home=checkout();
    const journal={decided:[{proposal:'p1',review:'r1',decision:'accept-with-edit'}],records:{p1:proposal('p1',{kind:'contrasts',from:phaedo,to:lucretius,quotes}),r1:review('r1','accept-with-edit','Слова человека.')}};
    const {fetch,asked}=bridge(journal,2);
    const {added}=await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(asked).toEqual([2,1]);
    expect(added[0].words).toBe('Слова человека.');
  });
  it('check only this stand\'s proposals, and answer again when the card changes',async()=>{
    const home=checkout();
    const other={...proposal('z1',{kind:'contrasts',from:phaedo,to:lucretius,quotes}),targets:['zarathustra:reading:x'],grounds:['zarathustra:reading:y']};
    const journal={decided:[],records:{p9:proposal('p9',{kind:'contrasts',from:phaedo,to:lucretius,quotes}),z1:other}};
    const {fetch:inner,appended}=bridge(journal);
    const fetch=async(url,init={})=>{
      const body=init.body?JSON.parse(init.body):null,path=new URL(url).pathname;
      if(path==='/__bridge/v1/query'&&body?.view==='review')return Response.json({groups:[{group:'g9',open:['p9','z1']}]});
      if(path==='/__bridge/v1/query'&&body?.view==='target')return Response.json({acts:appended.filter(item=>item.targets.includes(body.address)).map(item=>({id:item.id,kind:item.kind}))});
      return inner(url,init);
    };
    const stamp=()=>appended.forEach((item,index)=>{item.at=`2026-12-09T00:00:0${index}.000Z`;});
    let tail='';
    const reader=place=>{const found=readPlace(place);return found.text?{text:found.text+tail}:found;};
    await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace:reader});stamp();
    expect(appended.map(item=>item.targets[0])).toEqual(['act:p9']);
    tail=' καὶ ἔτι';
    await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace:reader});stamp();
    expect(appended.map(item=>[item.targets[0],item.body.ok])).toEqual([['act:p9',true],['act:p9',true]]);
    await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace:reader});
    expect(appended).toHaveLength(2);
  });
  it('check open proposals beyond the bridge\'s window',async()=>{
    const home=checkout(),ids=['q1','q2','q3'];
    const journal={decided:[],records:Object.fromEntries(ids.map(id=>[id,proposal(id,{kind:'contrasts',from:phaedo,to:lucretius,quotes})]))};
    const {fetch:inner,appended,asked}=bridge(journal,2);
    const fetch=async(url,init={})=>{
      const body=init.body?JSON.parse(init.body):null;
      if(new URL(url).pathname==='/__bridge/v1/query'&&body?.view==='review')return Response.json({groups:[{group:'g',open:ids}]});
      return inner(url,init);
    };
    await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(appended.filter(record=>record.body?.form==='link').map(record=>record.targets[0])).toEqual(ids.map(id=>`act:${id}`));
    expect(Math.max(...asked)).toBeLessThanOrEqual(2);
  });
  it('read every accepted proposal, page after page, not only the newest window',async()=>{
    const home=checkout();
    const filler=Array.from({length:1000},(_,i)=>({proposal:`old-${i}`,review:`rv-${i}`,decision:'reject'}));
    const journal={decided:[...filler,{proposal:'p1',review:'r1',decision:'accept'}],records:{p1:proposal('p1',{kind:'contrasts',from:phaedo,to:lucretius,quotes}),r1:review('r1')}};
    const {fetch}=bridge(journal);
    const {added}=await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(added.map(record=>record.form)).toEqual(['act:p1']);
  });
  it('leave a link for another stand to that stand\'s applier, without a note',async()=>{
    const home=checkout();
    const other={...proposal('p1',{kind:'contrasts',from:phaedo,to:lucretius}),targets:['aesthetics:area:x'],grounds:['aesthetics:area:y']};
    const named=proposal('p2',{kind:'contrasts',from:phaedo,to:lucretius,stand:'zarathustra'});
    const journal={decided:[{proposal:'p1',review:'r1',decision:'accept'},{proposal:'p2',review:'r2',decision:'accept'}],records:{p1:other,r1:review('r1'),p2:named,r2:review('r2')}};
    const {fetch,appended}=bridge(journal);
    const result=await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch});
    expect([result.added.length,result.refused.length,appended.length]).toEqual([0,0,0]);
  });
  it('leave a corrected verb, grounds or superfluous link to the change packet, without a note',async()=>{
    const home=checkout();
    const made=['verb','grounds','superfluous'].map((variant,i)=>{const p=proposal(`p${i}`,{kind:'contrasts',from:phaedo,to:lucretius});return {...p,body:{...p.body,variant}};});
    const journal={decided:made.map((p,i)=>({proposal:p.id,review:`r${i}`,decision:'accept'})),records:Object.fromEntries(made.flatMap((p,i)=>[[p.id,p],[`r${i}`,review(`r${i}`)]]))};
    const {fetch,appended}=bridge(journal);
    const result=await applyAccepted({root:home,stand:'antiquity',bridge:'http://127.0.0.1:8742',fetch});
    expect([result.added.length,result.refused.length,appended.length]).toEqual([0,0,0]);
  });
  it('give each proposal its own note, however long its ID',()=>{
    const a=`p-${'x'.repeat(122)}a`,b=`p-${'x'.repeat(122)}b`;
    expect(noteId('antiquity','p1')).toBe('applied-antiquity-p1');
    expect(noteId('antiquity','p1')).not.toBe(noteId('aesthetics','p1'));
    expect(noteId('antiquity',a)).not.toBe(noteId('antiquity',b));
    for(const id of [noteId('antiquity',a),noteId('antiquity',b)])expect(id).toMatch(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/);
  });
  it('refuse a bridge that is not on this machine',async()=>{
    await expect(applyAccepted({root,stand:'antiquity',bridge:'http://192.0.2.1:8742',fetch:async()=>{throw new Error('never');}})).rejects.toThrow(/loopback/);
  });
});

describe('act writer', () => {
  it('splits appends to stay inside the bridge request limit', async () => {
    const sent = [];
    const call = async (path, body) => path === 'hello' ? {body: 4000} : (sent.push(JSON.stringify(body).length), {appended: body.length});
    const acts = Array.from({length: 12}, (_, i) => ({id: `n${i}`, body: {text: 'x'.repeat(500)}}));
    await actWriter(call)(acts);
    expect(sent.length).toBeGreaterThan(1);
    expect(Math.max(...sent)).toBeLessThanOrEqual(3000);
    const big = [{id: 'huge', body: {text: 'y'.repeat(5000)}}];
    sent.length = 0;
    await actWriter(call)(big);
    expect(sent.length).toBe(1);
  });
});
