import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach,describe,expect,it} from 'vitest';
import {applyEdit,checkForm,formProblems} from '../../../../bonsai/lib/canon-edits.mjs';
import {formOf} from '../../../../bonsai/lib/canon-forms.mjs';
import {formatCollection,formatIndented} from '../../../../bonsai/lib/canon-writers.mjs';
import {actWriter,applyAccepted,checkOpenForms,formContext,writeEdits} from '../../../../bonsai/lib/apply-accepted.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
// The corpus is not in every checkout: a unit place reads a stand-in text, a fragment place its own text.
let places=null;
const readPlace=(place,language)=>place.loc!==undefined?{text:(places??=formContext(root,'antiquity').fragments.places)[place.w]?.[place.loc]?.texts?.[language]??null}:{text:'ὥσπερ οὖν ἄν, εἰ τῷ ὄντι ξένος ἐτύγχανον ὤν'};
const ctx=formContext(root,'antiquity',{readPlace});
const fragments=ctx.fragments.places.outlines;
const record=(change,category='reading',extra={})=>({id:'e1',kind:'proposal',author:{type:'agent',id:'editor',model:'m1'},grounds:['antiquity:reading:apology-judge'],
  targets:['antiquity:reading:apology-judge'],at:'2026-12-09T21:00:00.000Z',body:{category,change:{statement:'Заголовок должен называть то, что место говорит само: правило для судьи.',...change}},...extra});
const title={reading:'apology-judge',from:{ru:'На что должен смотреть судья',en:'What a judge should attend to'},
  to:{ru:'Правило судьи: смотреть на правду',en:'The judge\'s rule: attend to the truth','es':'La regla del juez: atender a la verdad','de':'Die Regel des Richters: auf die Wahrheit achten','zh-Hans':'法官的准则：关注真相'}};
const use={subject:'plato',image:'rijksmuseum:RP-P-2007-359/whole',role:'author-portrait'};
const words=(ru,en)=>({ru,en,es:`${en} (es)`,de:`${en} (de)`,'zh-Hans':`${en}（中）`});
const caption={use,alt:words('Гравюра: погрудный портрет Платона в профиль, с бородой','Engraving: a bust portrait of Plato in profile, bearded'),basis:['titles.0','made.0','dating']};
const opening=text=>text.replace(/\s+/g,' ').trim().slice(0,30),closing=text=>text.replace(/\s+/g,' ').trim().slice(-30);
const fragment={reading:'outlines-balance',index:1,from:{w:'outlines',loc:'I.29'},to:{w:'outlines',loc:'I.11'},meta:{ru:'I · §§8, 11',en:'I · §§8, 11'},opening:opening(fragments['I.11'].texts.grc),closing:closing(fragments['I.11'].texts.grc)};

describe('the canon forms of the stand\'s own words',()=>{
  it('keep the collection and media modules byte for byte in their builders\' layouts',()=>{
    for(const [file,format] of [['collection.json',formatCollection],['media.json',formatIndented]]){
      const text=readFileSync(join(root,'bonsai','antiquity',file),'utf8');expect(format(JSON.parse(text))).toBe(text);
    }
  });
  it('apply only where the proposal names the form; a relation without a link stays required',()=>{
    expect(formOf(record({title})).form.id).toBe('title');
    expect(formOf(record({caption},'media')).form.id).toBe('caption');
    expect(formOf(record({fragment})).form.id).toBe('fragment');
    expect(formOf(record({}))).toBeNull();
    expect(formOf(record({},'relation')).missing).toBeTruthy();
  });
  it('ask for every language of the stand, the old title as it stands, and the reason',()=>{
    expect(formProblems(record({title}))).toEqual([]);
    const {['zh-Hans']:dropped,...four}=title.to;
    expect(formProblems(record({title:{...title,to:four}})).map(item=>item.path)).toEqual(['change.title.to.zh-Hans']);
    const stale=checkForm(record({title:{...title,from:{ru:'Старый',en:'Old'}}}),ctx);
    expect(stale.problems.map(item=>item.path)).toEqual(['change.title.from']);
    const ok=checkForm(record({title}),ctx);
    expect(ok.ok).toBe(true);
    expect(ok.card).toMatchObject({form:'title',from:title.from,to:title.to,place:{work:{title:{ru:'Апология Сократа'}}}});
  });
  it('ground an image\'s words in the provider\'s record and refuse a field the record lacks',()=>{
    const ok=checkForm(record({caption},'media'),ctx);
    expect(ok.problems).toEqual([]);
    expect(ok.card.grounds.map(item=>item.field)).toEqual(['titles.0','made.0','dating']);
    expect(ok.card.record.edition.map(row=>row.key)).toEqual(expect.arrayContaining(['holder','inventory','rights']));
    const wrong=checkForm(record({caption:{...caption,basis:['inscription']}},'media'),ctx);
    expect(wrong.problems.map(item=>item.problem)).toEqual(['the provider\'s record has no inscription']);
    expect(formProblems(record({caption:{...caption,alt:{ru:'коротко'}}},'media')).map(item=>item.path)).toEqual(expect.arrayContaining(['change.caption.alt.ru','change.caption.alt.en']));
  });
  it('prove a fragment\'s new bounds by its opening and closing words',()=>{
    const ok=checkForm(record({fragment}),ctx);
    expect(ok.problems).toEqual([]);
    expect(ok.card.to.locator).toBeTruthy();
    const wrong=checkForm(record({fragment:{...fragment,closing:'οὐδὲν τούτων ἀληθές ἐστιν'}}),ctx);
    expect(wrong.problems.map(item=>item.path)).toEqual(['change.fragment.closing']);
    expect(formProblems(record({fragment:{...fragment,to:{w:'letters',loc:'1.1'}}})).map(item=>item.problem)).toContain('another work: a fragment keeps its work');
  });
  it('make the change on copies, with the translations for the bonsai\'s catalogues',()=>{
    const made=applyEdit(record({title}),ctx);
    expect(made.collection.passages.find(item=>item.id==='apology-judge').title).toEqual({ru:title.to.ru,en:title.to.en});
    expect(made.catalogs.de).toEqual({[title.to.en]:title.to.de});
    expect(ctx.collection.passages.find(item=>item.id==='apology-judge').title).toEqual(title.from);
  });
});

describe('the applier writes accepted edits',()=>{
  let dir=null;
  afterEach(()=>{if(dir)rmSync(dir,{recursive:true,force:true});dir=null;});
  function checkout(standId='antiquity'){
    dir=mkdtempSync(join(tmpdir(),'tos-edits-'));
    const stand=join(dir,'bonsai',standId);mkdirSync(stand,{recursive:true});mkdirSync(join(dir,'bonsai','locales'));
    for(const name of readdirSync(join(root,'bonsai',standId)))
      if(['collection.json','media.json','first-branches.json'].includes(name))copyFileSync(join(root,'bonsai',standId,name),join(stand,name));else symlinkSync(join(root,'bonsai',standId,name),join(stand,name));
    for(const name of readdirSync(join(root,'bonsai','locales')))copyFileSync(join(root,'bonsai','locales',name),join(dir,'bonsai','locales',name));
    for(const name of readdirSync(join(root,'bonsai')))if(![standId,'locales'].includes(name))symlinkSync(join(root,'bonsai',name),join(dir,'bonsai',name));
    for(const name of ['ToS','access'])symlinkSync(join(root,name),join(dir,name));
    return dir;
  }
  const review=reason=>({id:'r1',body:{decision:'accept',reason}});
  it('write a title, an image\'s words and a fragment into their modules and catalogues, each checked',()=>{
    const home=checkout(),local=formContext(home,'antiquity',{readPlace}),refused=[];
    const edits=[record({title}),{...record({caption},'media'),id:'e2'},{...record({fragment}),id:'e3'},{...record({title:{...title,from:{ru:'x',en:'y'}}}),id:'e4'}]
      .map(proposal=>({row:{proposal:proposal.id},proposal,review:review('место говорит это прямо')}));
    const done=writeEdits({root:home,stand:'antiquity',ctx:local,edits,refused});
    expect(done.map(item=>item.proposal).sort()).toEqual(['e1','e2','e3']);
    expect(refused.map(item=>item.proposal)).toEqual(['e4']);
    const collection=JSON.parse(readFileSync(join(home,'bonsai','antiquity','collection.json'),'utf8'));
    expect(collection.passages.find(item=>item.id==='apology-judge').title.en).toBe(title.to.en);
    expect(collection.passages.find(item=>item.id==='outlines-balance').body.cite[1]).toEqual({w:'outlines',loc:'I.11'});
    const media=JSON.parse(readFileSync(join(home,'bonsai','antiquity','media.json'),'utf8'));
    expect(media.uses.find(item=>item.subject==='plato'&&item.role==='author-portrait').alt).toEqual({ru:caption.alt.ru,en:caption.alt.en});
    expect(JSON.parse(readFileSync(join(home,'bonsai','locales','es.json'),'utf8'))[caption.alt.en]).toBe(caption.alt.es);
    expect(formatCollection(collection)).toBe(readFileSync(join(home,'bonsai','antiquity','collection.json'),'utf8'));
  });
  it('write a route title into the first branches in their layout',()=>{
    const home=checkout(),local=formContext(home,'antiquity',{readPlace}),refused=[];
    const to={ru:'Проверить границы знания',en:'Test the limits of knowledge',es:'Probar los límites del saber',de:'Die Grenzen des Wissens prüfen','zh-Hans':'检验知识的界限'};
    const proposal=record({title:{reading:'apology-21d',from:{ru:'Сдержать уверенность',en:'Restrain confidence'},to}});
    const done=writeEdits({root:home,stand:'antiquity',ctx:local,edits:[{row:{proposal:'e1'},proposal,review:review('карта показывает этот заголовок')}],refused});
    expect(refused).toEqual([]);
    expect(done[0].files).toEqual(['first-branches.json','../locales/es.json','../locales/de.json','../locales/zh-Hans.json']);
    const text=readFileSync(join(home,'bonsai','antiquity','first-branches.json'),'utf8'),routes=JSON.parse(text);
    expect(routes.branches.flatMap(branch=>branch.nodes).find(node=>node.id==='apology-21d').title.en).toBe(to.en);
    expect(`${JSON.stringify(routes)}\n`).toBe(text);
  });
  it('refuse an edit without the review\'s reason',()=>{
    const home=checkout(),local=formContext(home,'antiquity',{readPlace}),refused=[];
    expect(writeEdits({root:home,stand:'antiquity',ctx:local,edits:[{row:{proposal:'e1'},proposal:record({title}),review:review(' ')}],refused})).toEqual([]);
    expect(refused[0].reason).toMatch(/no reason/);
  });
  it('a stand without an objects module takes its image words',async()=>{
    const home=checkout('aesthetics'),appended=[];
    const proposal={...record({caption},'media'),id:'a1',targets:['aesthetics:subject:plato'],grounds:['aesthetics:subject:plato']};
    const journal={a1:proposal,ra1:{...review('Верно по записи'),id:'ra1',at:'2026-12-09T22:00:00.000Z'}};
    const fetch=async(url,init={})=>{
      const path=new URL(url).pathname,body=init.body?JSON.parse(init.body):undefined;
      if(path==='/aesthetics/')return new Response('<!doctype html>',{headers:{'set-cookie':'tos_bridge=k; Path=/; HttpOnly'}});
      if(path==='/__bridge/v1/hello')return Response.json({window:1000});
      if(path==='/__bridge/v1/query')return Response.json(body.view==='decided'?{proposals:[{proposal:'a1',review:'ra1',decision:'accept'}]}:{groups:[]});
      if(path==='/__bridge/v1/records')return Response.json({rows:body.ids.filter(id=>journal[id]).map(id=>({id,record:journal[id]}))});
      if(path==='/__bridge/v1/acts'){appended.push(...body);return Response.json({appended:body,failure:null});}
      return Response.json({error:'unknown'},{status:404});
    };
    const {edited}=await applyAccepted({root:home,stand:'aesthetics',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(edited.map(item=>item.proposal)).toEqual(['a1']);
    const media=JSON.parse(readFileSync(join(home,'bonsai','aesthetics','media.json'),'utf8'));
    expect(media.uses.find(item=>item.subject==='plato').alt.en).toBe(caption.alt.en);
  });
  it('apply competing decisions in the order they were made',()=>{
    const home=checkout(),local=formContext(home,'antiquity',{readPlace}),refused=[];
    const later={...caption,alt:words('Гравюра Бойвена: Платон в профиль, с бородой','Boyvin\'s engraving: Plato in profile, bearded')};
    // The journal answers newest first: the later decision comes first.
    const edits=[
      {row:{proposal:'c2'},proposal:{...record({caption:later},'media'),id:'c2'},review:{...review('Точнее'),at:'2026-12-09T22:00:00.000Z'}},
      {row:{proposal:'c1'},proposal:{...record({caption},'media'),id:'c1'},review:{...review('Верно'),at:'2026-12-09T21:00:00.000Z'}},
    ];
    writeEdits({root:home,stand:'antiquity',ctx:local,edits,refused});
    const media=JSON.parse(readFileSync(join(home,'bonsai','antiquity','media.json'),'utf8'));
    expect(media.uses.find(item=>item.subject==='plato'&&item.role==='author-portrait').alt.en).toBe(later.alt.en);
  });
  it('refuse accept-with-edit: an edit form is corrected by a new proposal',()=>{
    const home=checkout(),local=formContext(home,'antiquity',{readPlace}),refused=[];
    const edited={...review('Верно по месту'),body:{...review('Верно по месту').body,decision:'accept-with-edit',edit:'другое'}};
    expect(writeEdits({root:home,stand:'antiquity',ctx:local,edits:[{row:{proposal:'e1'},proposal:record({title}),review:edited}],refused})).toEqual([]);
    expect(refused[0].reason).toMatch(/accept-with-edit/);
  });
  it('a title whose reading\'s place has no text at hand is not filled',()=>{
    const bare=formContext(root,'antiquity',{readPlace:()=>({error:'the text of the place is not at hand'})});
    const result=checkForm(record({title}),bare);
    expect(result.ok).toBe(false);
    expect(result.problems).toContainEqual(expect.objectContaining({path:'cite.place.text',who:'bonsai'}));
  });
  it('an authored string that looks like a placeholder stays a string',()=>{
    const collection={passages:[{id:'x',title:{ru:'@@cite0@@',en:'@@cite999999@@'},body:{cite:[{w:'outlines',loc:'I.11'}]}}]};
    const text=formatCollection(collection);
    expect(JSON.parse(text)).toEqual(collection);
    expect(text).toContain('{"w":"outlines","loc":"I.11"}');
  });
  it('a malformed basis is named, not thrown',()=>{
    for(const basis of [42,[42],'titles.0',['dating.calendar']]){
      const result=checkForm(record({caption:{...caption,basis}},'media'),ctx);
      expect(result.ok).toBe(false);
      expect(result.problems.some(item=>item.path==='change.caption.basis')).toBe(true);
    }
  });
});

describe('the desk shows the forms of the stand\'s words',async()=>{
  const {Window}=await import('happy-dom');
  const {formState,renderForm}=await import('./canon-form-view.mjs');
  const show=(proposal,locale='ru')=>{
    const result=checkForm(proposal,ctx);
    const note={kind:'note',at:'2026-12-09T21:01:00.000Z',body:{form:result.card?.form,ok:result.ok,problems:result.problems,card:result.card}};
    const state=formState([proposal],new Map([[proposal.id,note]]));
    const doc=new Window().document;
    return {state,box:renderForm(doc,state,locale)};
  };
  it('a title as was → becomes over the place its reading cites',()=>{
    const {state,box}=show(record({title}));
    expect(state.ok).toBe(true);
    expect(box.dataset.form).toBe('title');
    expect(box.querySelector('.ad-diff-row[data-lang=ru] .ad-diff-new').textContent).toBe(title.to.ru);
    expect(box.querySelectorAll('.ad-diff-more .ad-diff-row')).toHaveLength(4);
    expect(box.querySelector('.ad-form-cited .ad-source')).not.toBeNull();
    expect(box.querySelector('.ad-form-status').textContent).toMatch(/заголовок на всех языках/);
  });
  it('an image\'s words over the image and its record',()=>{
    const {state,box}=show(record({caption},'media'));
    expect(state.ok).toBe(true);
    const img=box.querySelector('.ad-media-image');
    expect(img.getAttribute('src')).toMatch(/\/full\/!240,240\/0\/default\.jpg$/);
    expect(img.getAttribute('alt')).toBe(caption.alt.ru);
    expect([...box.querySelectorAll('.ad-media-grounds dt')].map(node=>node.textContent)).toEqual(['titles.0','made.0','dating']);
    expect(box.querySelector('.ad-source-edition summary').textContent).toBe('Запись поставщика');
  });
  it('the Was column reads another language\'s words from the bonsai\'s catalogue',async()=>{
    const {loadBonsaiCatalog}=await import('../../../../bonsai/lib/locales.mjs');
    await loadBonsaiCatalog('de');
    const {box}=show(record({title}),'de');
    expect(box.querySelector('.ad-diff-row[data-lang=de] .ad-diff-was').textContent).toBe('Worauf ein Richter achten soll');
  });
  it('a fragment of a reading with several places asks for its locator after the change',()=>{
    const {meta,...bare}=fragment;
    const result=checkForm(record({fragment:bare}),ctx);
    expect(result.problems).toContainEqual(expect.objectContaining({path:'change.fragment.meta',who:'proposer'}));
  });
  it('a fragment of a reading with one place takes the new place\'s locator',()=>{
    const passages=ctx.collection.passages,judge=passages.find(item=>item.id==='apology-judge'),other=passages.find(item=>item.id==='apology-21d');
    const to=other.body.cite[0],text=readPlace(to,'grc').text;
    const proposal=record({fragment:{reading:'apology-judge',index:0,from:judge.body.cite[0],to,opening:text.slice(0,20),closing:text.slice(-20)}});
    const made=applyEdit(proposal,ctx);
    expect(made.collection.passages.find(item=>item.id==='apology-judge').meta).toEqual(other.meta);
  });
  it('a file-backed image shows its preview from the stand\'s layers',()=>{
    const met={subject:'epicurus',image:'met:11.90/whole',role:(ctx.media.uses.find(item=>item.image==='met:11.90/whole')??{}).role};
    const proposal=record({caption:{...caption,use:met,basis:['titles.0']}},'media');
    const {box}=show(proposal);
    expect(box.querySelector('.ad-media-image').getAttribute('src')).toMatch(/layers\/sha256\/0a2307b8/);
  });
  it('a fragment whose old place cannot be read is not filled',()=>{
    const failing=formContext(root,'antiquity',{readPlace:(place,language)=>place.loc==='I.29'?{error:'not at hand'}:readPlace(place,language)});
    const result=checkForm(record({fragment}),failing);
    expect(result.ok).toBe(false);
    expect(result.problems).toContainEqual(expect.objectContaining({path:'cite.from.text',who:'bonsai'}));
  });
  it('a fragment as the old place and the new, with its edges; a short alt keeps «Принять» closed',()=>{
    const {state,box}=show(record({fragment}));
    expect(state.ok).toBe(true);
    expect(box.querySelectorAll('.ad-source')).toHaveLength(2);
    expect(box.querySelectorAll('.ad-form-edges q')).toHaveLength(2);
    const short=show(record({caption:{...caption,alt:{...caption.alt,de:'kurz'}}},'media'));
    expect(short.state.ok).toBe(false);
    expect(short.box.querySelector('.ad-form-missing li strong').textContent).toBe('Текст для экранного чтения (de)');
  });
});

describe('form notes stay inside a journal record',()=>{
  it('a basis named many times is read once, and a long card or problem list is cut',async()=>{
    const many=record({caption:{...caption,basis:Array.from({length:1500},(_,i)=>i%2?'titles.0':`titles.${i}`)}},'media');
    expect(checkForm(record({caption:{...caption,basis:Array(1500).fill('titles.0')}},'media'),ctx).card.basis).toEqual(['titles.0']);
    const written=[];
    const call=async(path,body)=>{
      if(path==='hello')return {window:100,body:4194304};
      if(path==='query')return body.view==='review'?{groups:body.offset?[]:[{open:['e1']}]}:{acts:[]};
      if(path==='records')return {rows:body.ids.includes('e1')?[{record:many}]:[]};
      if(path==='acts'){written.push(...body);return {appended:body.map((_,seq)=>({seq}))};}
      throw new Error(path);
    };
    await checkOpenForms({call,ctx,stand:'antiquity'});
    expect(written).toHaveLength(1);
    expect(Buffer.byteLength(JSON.stringify(written[0]))).toBeLessThan(65536);
    expect(Buffer.byteLength(JSON.stringify(written[0].body.card))).toBeLessThanOrEqual(24576);
    expect(written[0].body.problems.at(-1).problem).toMatch(/more problems are not listed/);
    expect(written[0].body.problems.length).toBeLessThanOrEqual(41);
  });
  it('an act the bridge refuses does not keep the acts after it out',async()=>{
    const sent=[],log=[];
    const call=async(path,body)=>{
      if(path==='hello')return {};
      sent.push(body.map(act=>act.id));
      const bad=body.findIndex(act=>act.id==='bad');
      return bad<0?{appended:body}:{appended:body.slice(0,bad),failure:{index:bad,error:'act_invalid:size'}};
    };
    await actWriter(call,line=>log.push(line))([{id:'a'},{id:'bad'},{id:'c'}]);
    expect(sent).toEqual([['a','bad','c'],['c']]);
    expect(log).toEqual(['not appended: bad: act_invalid:size']);
  });
});

describe('one catalogue entry per English text',()=>{
  it('an alt and a caption with one English text but other translations are refused',()=>{
    const same={...caption.alt,de:'Ein anderer Text für die Bildunterschrift'};
    const proposal=record({caption:{...caption,caption:same}},'media');
    const result=checkForm(proposal,ctx);
    expect(result.problems).toContainEqual(expect.objectContaining({path:'change.caption.caption.de',who:'proposer'}));
    expect(applyEdit(proposal,ctx).reason).toMatch(/de words/);
    expect(checkForm(record({caption:{...caption,caption:caption.alt}},'media'),ctx).problems.filter(item=>item.path.startsWith('change.caption.caption'))).toEqual([]);
  });
});

describe('a step that lives in the argument too',()=>{
  it('takes a step title and a step fragment in both places',()=>{
    const to={ru:'Поставить рядом',en:'Set side by side',es:'Poner lado a lado',de:'Nebeneinanderstellen','zh-Hans':'并列'};
    const made=applyEdit(record({title:{reading:'outlines-balance',step:'practice',from:{ru:'Сопоставить',en:'Compare'},to}}),ctx);
    const passage=made.collection.passages.find(item=>item.id==='outlines-balance');
    expect(passage.readingSteps.find(item=>item.id==='practice').title).toEqual({ru:to.ru,en:to.en});
    expect(passage.argument.steps.find(item=>item.id==='practice').title).toEqual({ru:to.ru,en:to.en});
    const text=fragments['I.10'].texts.grc;
    const moved=applyEdit(record({fragment:{reading:'outlines-balance',step:'practice',index:1,from:{w:'outlines',loc:'I.11'},to:{w:'outlines',loc:'I.10'},opening:opening(text),closing:closing(text)}}),ctx);
    const after=moved.collection?.passages.find(item=>item.id==='outlines-balance');
    expect(after.argument.steps.find(item=>item.id==='practice').body.cite[1]).toEqual({w:'outlines',loc:'I.10'});
    expect(after.readingSteps.find(item=>item.id==='practice').body.cite[1]).toEqual({w:'outlines',loc:'I.10'});
  });
});

describe('a reading shown on the map by its route title',()=>{
  it('changes the route title its form names, and the route module keeps its layout',()=>{
    const to={ru:'Проверить границы знания',en:'Test the limits of knowledge',es:'Probar los límites del saber',de:'Die Grenzen des Wissens prüfen','zh-Hans':'检验知识的界限'};
    const proposal=record({title:{reading:'apology-21d',from:{ru:'Сдержать уверенность',en:'Restrain confidence'},to}});
    const result=checkForm(proposal,ctx);
    expect(result.problems.filter(item=>item.path==='change.title.from')).toEqual([]);
    expect(result.card.on).toBe('route');
    const made=applyEdit(proposal,ctx);
    expect(made.collection).toBeUndefined();
    const nodes=made.routes.branches.flatMap(branch=>branch.nodes).filter(node=>node.id==='apology-21d');
    expect(nodes.length).toBeGreaterThan(0);
    for(const node of nodes)expect(node.title).toEqual({ru:to.ru,en:to.en});
    const wrong=checkForm(record({title:{reading:'apology-21d',from:{ru:'Нет',en:'No'},to}}),ctx);
    expect(wrong.problems.find(item=>item.path==='change.title.from').problem).toMatch(/on the map «Сдержать уверенность»/);
  });
});

describe('words the page already translates',()=>{
  it('must agree with the page\'s own catalogue, which the page reads first',()=>{
    const to={ru:'Основание',en:'Reason',es:'Razón',de:'Vernunft','zh-Hans':'理由'};
    const result=checkForm(record({title:{...title,to}}),ctx);
    expect(result.problems).toContainEqual(expect.objectContaining({path:'change.title.to.de',who:'proposer'}));
    expect(result.problems.find(item=>item.path==='change.title.to.de').problem).toMatch(/«Begründung»/);
  });
});

describe('a form check is the applier\'s own note',()=>{
  it('an agent\'s note with a form result is not a check',async()=>{
    const {formNote,formState}=await import('./canon-form-view.mjs');
    const body={text:'Checked',form:'title',ok:true,problems:[]};
    const spoof={id:'n1',kind:'note',author:{type:'agent',id:'editor'},at:'2026-12-10T00:00:00Z',body};
    const real={id:'n2',kind:'note',author:{type:'human',id:'local-person',session:'bonsai-apply'},at:'2026-12-09T00:00:00Z',body:{...body,ok:false,problems:[{path:'cite.place',problem:'x'}],checker:'bonsai/lib/canon-edits.mjs'}};
    expect(formNote([spoof])).toBeNull();
    expect(formNote([spoof,real]).id).toBe('n2');
    const proposal=record({title:{...title,reading:'nowhere'}});
    expect(formState([proposal],new Map()).ok).toBe(false);
  });
});
