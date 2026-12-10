// The quest journal on every stand (TOS-D-0099): the journal of proposals, its canon forms and «Принять» are the
// project's mechanics. One applier follows the whole journal; each proposal goes to the stand whose data it names,
// and a stand that did not exist when the code was written takes proposals the same way.
import {copyFileSync,cpSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach,describe,expect,it} from 'vitest';
import {acceptedLinksOf,acceptedLinksOfStand,formatObjects} from '../../../../bonsai/lib/accepted-links.mjs';
import {applyAccepted,followBridge,formContext} from '../../../../bonsai/lib/apply-accepted.mjs';
import {checkForm} from '../../../../bonsai/lib/canon-edits.mjs';
import {layoutOf} from '../../../../bonsai/lib/canon-writers.mjs';
import {addressStand,anchorPair,standOfProposal} from '../../../../bonsai/lib/stand-profile.mjs';
import {acceptedMapEdges} from './accepted-links-view.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
const STANDS=['aesthetics','antiquity','population','zarathustra'];
const contexts=Object.fromEntries(STANDS.map(stand=>[stand,formContext(root,stand)]));
const profiles=Object.fromEntries(STANDS.map(stand=>[stand,contexts[stand].profile]));
const anchor=(stand,id)=>profiles[stand].anchors.find(item=>item.id===id);
const words=(ru,en)=>({ru,en,es:`${en} (es)`,de:`${en} (de)`,'zh-Hans':`${en}（中）`});
const agent={type:'agent',id:'link-finder-1',model:'claude-opus-5-5',role:'link-finder'};
const proposal=(id,change,category='relation',extra={})=>({schema:'tos.act.v1',id,kind:'proposal',author:agent,targets:[],grounds:['journal:test'],intent:'quest',
  body:{category,...(category==='relation'?{variant:'missing'}:{}),change:{statement:'Оба места говорят об одном и том же движении мысли, и вид связи это называет.',...change}},parents:[],at:'2026-12-10T03:00:00.000Z',...extra});
const review=id=>({id,kind:'review',at:'2026-12-10T03:05:00.000Z',body:{decision:'accept',reason:'обе цитаты стоят в своих местах'}});
// Zarathustra reads its own book from its witnesses: the quotation is the original's words, cut from the place's text.
const zText=place=>contexts.zarathustra.readPlace(place).text;
const cut=(text,from=0,length=40)=>Array.from(text.replace(/\s+/g,' ').trim()).slice(from,from+length).join('').trim();
const affirmation=anchor('zarathustra','affirmation').cites[0],becoming=anchor('zarathustra','becoming').cites[0];
const zLink={kind:'develops',from:affirmation,to:becoming,quotes:{from:cut(zText(affirmation)),to:cut(zText(becoming))}};
// Aesthetics reads the corpus, which a checkout may not hold: a stand-in text holds the quotations.
const ascent=anchor('aesthetics','plato.symposium:ascent').cites[0],itself=anchor('aesthetics','plato.symposium:beautiful-itself').cites[0];
const STAND_IN='ἐπ᾽ ἐκείνου τοῦ καλοῦ ἕνεκα ἀεὶ ἐπανιέναι, ὥσπερ ἐπαναβασμοῖς χρώμενον · αὐτὸ τὸ καλὸν εἰλικρινές, καθαρόν, ἄμεικτον';
const readPlace=()=>({text:STAND_IN});
const aLink={kind:'prepares',from:itself,to:ascent,quotes:{from:'αὐτὸ τὸ καλὸν εἰλικρινές',to:'ὥσπερ ἐπαναβασμοῖς χρώμενον'}};

describe('the map of every stand, read from its modules',()=>{
  it('gives each stand the forms its data can take, and no stand a form it cannot fill',()=>{
    expect(profiles.antiquity.forms).toEqual(['link','title','fragment','caption']);
    expect(profiles.zarathustra.forms).toEqual(['link','caption']);
    expect(profiles.aesthetics.forms).toEqual(['link','title','fragment','caption']);
    expect(profiles.population.forms).toEqual(['title']);
    expect([profiles.antiquity.links,profiles.zarathustra.links,profiles.aesthetics.links,profiles.population.links]).toEqual(['objects','objects','accepted',null]);
  });
  it('finds the stand of a proposal by what it names, then by its data alone',()=>{
    expect(standOfProposal(proposal('s1',{link:zLink}),profiles)).toBe('zarathustra');
    expect(standOfProposal(proposal('s2',{link:aLink}),profiles)).toBe('aesthetics');
    expect(standOfProposal(proposal('s3',{title:{reading:'m-22bkqcngks'}},'reading'),profiles)).toBe('population');
    expect(standOfProposal(proposal('s4',{link:{...zLink,stand:'antiquity'}}),profiles)).toBe('antiquity');
    // An address names its stand, here or in another checkout.
    expect(standOfProposal({...proposal('s5',{link:aLink}),targets:['place:zarathustra:de:I.01']},profiles)).toBe('zarathustra');
    expect(standOfProposal({...proposal('s6',{link:aLink}),targets:['agora:reading:x']},profiles)).toBe(null);
    expect([addressStand('act:p1'),addressStand('antiquity:reading:x'),addressStand('place:aesthetics:grc:x')]).toEqual([null,'antiquity','aesthetics']);
  });
  it('joins a link on two entries of the stand, whatever module holds them',()=>{
    expect(anchorPair(profiles.zarathustra,zLink)).toEqual({from:'affirmation',to:'becoming'});
    expect(anchorPair(profiles.aesthetics,aLink)).toEqual({from:'plato.symposium:beautiful-itself',to:'plato.symposium:ascent'});
    expect(anchorPair(profiles.population,zLink).reason).toMatch(/not cited by any entry of the stand population/);
  });
  it('fills a Zarathustra link from the stand\'s own witnesses: the book, its author, the chapter, the edition, the text',()=>{
    const {ok,problems,card}=checkForm(proposal('z1',{link:zLink}),contexts.zarathustra);
    expect(problems).toEqual([]);expect(ok).toBe(true);
    expect(card.from.work.author.en).toBe('Friedrich Nietzsche');
    expect(card.from.locator.en).toMatch(/^III\.04 · /);
    expect(card.from.witness).toMatchObject({language:'de',licence:'CC BY-SA 4.0',held:'witnesses'});
    expect(card.from.witness.revision).toMatch(/^[0-9a-f]{64}$/);
    expect(card.from.readings).toEqual(['affirmation']);
    const wrong=checkForm(proposal('z2',{link:{...zLink,quotes:{...zLink.quotes,to:'Also sprach niemand jemals hier'}}}),contexts.zarathustra);
    expect(wrong.problems.map(item=>item.path)).toEqual(['change.link.quotes.to']);
  });
  it('reads every layout a module is kept in from the file itself',()=>{
    for(const [stand,name] of [['antiquity','collection.json'],['aesthetics','field.json'],['population','population.json'],['antiquity','media.json']])
      expect(layoutOf(readFileSync(join(root,'bonsai',stand,name),'utf8')),`${stand}/${name}`).toBeTypeOf('function');
    expect(layoutOf('{"a":1,  "b":2}\n')).toBe(null);
  });
});

describe('one applier for the whole journal',()=>{
  let dir=null;
  afterEach(()=>{if(dir)rmSync(dir,{recursive:true,force:true});dir=null;});
  // A checkout of its own: every stand, with copies of the files the applier may write.
  const WRITTEN={zarathustra:['objects.json'],aesthetics:['accepted.json','field.json','media.json'],population:['population.json'],antiquity:['objects.json']};
  function checkout(){
    dir=mkdtempSync(join(tmpdir(),'tos-quest-'));
    mkdirSync(join(dir,'bonsai','locales'),{recursive:true});
    for(const name of readdirSync(join(root,'bonsai'))){
      if(name==='locales'){for(const file of readdirSync(join(root,'bonsai','locales')))copyFileSync(join(root,'bonsai','locales',file),join(dir,'bonsai','locales',file));continue;}
      if(!WRITTEN[name]){symlinkSync(join(root,'bonsai',name),join(dir,'bonsai',name));continue;}
      mkdirSync(join(dir,'bonsai',name));
      for(const file of readdirSync(join(root,'bonsai',name)))
        if(WRITTEN[name].includes(file))copyFileSync(join(root,'bonsai',name,file),join(dir,'bonsai',name,file));else symlinkSync(join(root,'bonsai',name,file),join(dir,'bonsai',name,file));
    }
    for(const name of ['ToS','access'])symlinkSync(join(root,name),join(dir,name));
    return dir;
  }
  function bridge(journal){
    const appended=[];
    const fetch=async(url,init={})=>{
      const path=new URL(url).pathname,body=init.body?JSON.parse(init.body):undefined;
      if(/^\/[a-z-]+\/$/.test(path))return new Response('<!doctype html>',{headers:{'set-cookie':'tos_bridge=k; Path=/; HttpOnly'}});
      if(init.headers?.cookie!=='tos_bridge=k')return Response.json({error:'bridge_person_only'},{status:403});
      if(path==='/__bridge/v1/hello')return Response.json({schema:'tos.bridge.v1',person:true,window:1000});
      if(path==='/__bridge/v1/query'){if(body.view==='review')return Response.json({groups:[]});const {limit=100,offset=0}=body;return Response.json({proposals:journal.decided.slice(offset,offset+limit)});}
      if(path==='/__bridge/v1/records')return Response.json({rows:body.ids.filter(id=>journal.records[id]).map(id=>({id,record:journal.records[id]}))});
      if(path==='/__bridge/v1/acts'){for(const record of body){appended.push(record);journal.records[record.id]=record;}return Response.json({appended:body,failure:null});}
      return Response.json({error:'bridge_unknown'},{status:404});
    };
    return {fetch,appended};
  }
  const journalOf=items=>({decided:items.map(([id])=>({proposal:id,review:`r-${id}`,decision:'accept'})),
    records:Object.fromEntries(items.flatMap(([id,record])=>[[id,record],[`r-${id}`,review(`r-${id}`)]]))});

  it('writes each accepted form into its own stand: a link of Zarathustra, a link of Aesthetics, a name of Population',async()=>{
    const home=checkout();
    const member='m-22bkqcngks',name=profiles.population.titled.find(item=>item.id===member).entry.name;
    const items=[['z1',proposal('z1',{link:zLink})],['a1',proposal('a1',{link:aLink})],
      ['n1',proposal('n1',{title:{reading:member,from:name,to:{ru:'Ачьютананда Татачарья Даш',en:'Achyutananda Tatacharya Dash',es:'Achyutananda Tatacharya Dash',de:'Achyutananda Tatacharya Dash','zh-Hans':'阿丘塔南达·塔塔查里亚·达什'}}},'reading')],
      ['x1',proposal('x1',{link:{...aLink,from:{w:'nowhere',loc:'1'}}})]];
    const journal=journalOf(items),{fetch,appended}=bridge(journal);
    const result=await applyAccepted({root:home,bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(result.added.map(link=>link.form).sort()).toEqual(['act:a1','act:z1']);
    expect(result.edited.map(item=>item.proposal)).toEqual(['n1']);
    // A link whose places no stand holds belongs to no stand: it waits, and nothing is written for it.
    expect(result.refused).toEqual([]);
    const zObjects=readFileSync(join(home,'bonsai','zarathustra','objects.json'),'utf8');
    const written=acceptedLinksOf(JSON.parse(zObjects))[0];
    expect(written).toMatchObject({kind:'develops',anchors:{from:'affirmation',to:'becoming'},quotes:zLink.quotes,cite:{from:{held:'witnesses'}}});
    expect(written.from.c).toBe('III.04');
    const accepted=readFileSync(join(home,'bonsai','aesthetics','accepted.json'),'utf8');
    expect(formatObjects(JSON.parse(accepted))).toBe(accepted);
    expect(acceptedLinksOfStand({accepted:JSON.parse(accepted)})[0]).toMatchObject({kind:'prepares',anchors:{from:'plato.symposium:beautiful-itself',to:'plato.symposium:ascent'}});
    const population=readFileSync(join(home,'bonsai','population','population.json'),'utf8');
    expect(JSON.parse(population).members[member].name).toEqual({ru:'Ачьютананда Татачарья Даш',en:'Achyutananda Tatacharya Dash'});
    expect(layoutOf(population)).toBeTypeOf('function');
    expect(appended.map(record=>record.id).sort()).toEqual(['applied-aesthetics-a1','applied-population-n1','applied-zarathustra-z1']);
    // Each written into its stand once: the next pass finds nothing to do.
    const again=await applyAccepted({root:home,bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect([again.added.length,again.edited.length,again.refused.length]).toEqual([0,0,0]);
  });

  it('follows the bridge for every stand, taking its key from a stand\'s page, not from a page named null',async()=>{
    const home=checkout(),{fetch:inner}=bridge(journalOf([['z1',proposal('z1',{link:zLink})]])),asked=[],controller=new AbortController();
    const fetch=async(url,init={})=>{
      const path=new URL(url).pathname;asked.push(path);
      if(path==='/__bridge/v1/events'){controller.abort();throw new Error('stopped');}
      return inner(url,init);
    };
    await followBridge({root:home,stand:null,bridge:'http://127.0.0.1:8742',fetch,log:()=>{},signal:controller.signal,retryMs:0});
    expect(asked[0]).toBe('/aesthetics/');
    expect(asked).not.toContain('/null/');
    expect(acceptedLinksOf(JSON.parse(readFileSync(join(home,'bonsai','zarathustra','objects.json'),'utf8'))).map(link=>link.form)).toEqual(['act:z1']);
  });

  it('reframes an Aesthetics conception\'s fragment and keeps its locus a string',async()=>{
    const home=checkout();
    const target=anchor('aesthetics','plato.symposium:ascent'),to={...target.cites[0],s:1100,e:1500};
    const items=[['f1',proposal('f1',{fragment:{reading:target.id,index:0,from:target.cites[0],to,opening:'ἐπ᾽ ἐκείνου τοῦ καλοῦ',closing:'καθαρόν, ἄμεικτον',meta:{ru:'211c',en:'211c'}}},'reading')]];
    const {fetch}=bridge(journalOf(items));
    const result=await applyAccepted({root:home,stand:'aesthetics',bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(result.refused.map(item=>item.reason)).toEqual([]);
    const field=JSON.parse(readFileSync(join(home,'bonsai','aesthetics','field.json'),'utf8'));
    const conception=field.conceptions.find(item=>item.id===target.id);
    expect(conception.formula.cite[0]).toEqual(to);
    expect(conception.locus).toBe('211c');
  });

  it('serves a stand that did not exist when the code was written',async()=>{
    const home=checkout();
    // «Агора»: a new bonsai made of a field, its library and its alignment, with an accepted module. No code names it.
    const stand=join(home,'bonsai','agora');mkdirSync(stand);
    const field=JSON.parse(readFileSync(join(root,'bonsai','aesthetics','field.json'),'utf8'));
    const kept=field.conceptions.filter(item=>['plato.symposium:ascent','plato.symposium:beautiful-itself'].includes(item.id));
    writeFileSync(join(stand,'field.json'),`${JSON.stringify({...field,conceptions:kept,links:[]},null,1)}\n`);
    for(const name of ['library.json','alignment.json'])cpSync(join(root,'bonsai','aesthetics',name),join(stand,name));
    writeFileSync(join(stand,'accepted.json'),formatObjects({schema:'tos.bonsai.accepted.v1',links:[]}));
    writeFileSync(join(stand,'bonsai.json'),`${JSON.stringify({schema:'tos.bonsai.v1',id:'agora',title:{ru:'Агора',en:'Agora'},
      modules:[{id:'field',path:'field.json'},{id:'library',path:'library.json'},{id:'alignment',path:'alignment.json'},{id:'accepted',path:'accepted.json'}]},null,2)}\n`);
    const items=[['g1',{...proposal('g1',{link:aLink}),targets:['agora:reading:plato.symposium:ascent']}]];
    const {fetch,appended}=bridge(journalOf(items));
    const result=await applyAccepted({root:home,bridge:'http://127.0.0.1:8742',fetch,readPlace});
    expect(result.added.map(link=>link.form)).toEqual(['act:g1']);
    expect(appended.map(record=>record.id)).toEqual(['applied-agora-g1']);
    expect(acceptedLinksOf(JSON.parse(readFileSync(join(stand,'accepted.json'),'utf8')))).toHaveLength(1);
  });
});

describe('the map of any stand draws what was accepted',()=>{
  const link=(extra)=>({kind:'develops',from:affirmation,to:becoming,words:'Утверждение вырастает из становления.',accepted:{proposal:'p1'},...extra});
  it('between the nodes of the two entries the link names',()=>{
    const library={nodes:[{id:'demo:affirmation',coreId:'affirmation'},{id:'core:becoming',coreId:'becoming'}]};
    expect(acceptedMapEdges(library,[link({anchors:{from:'affirmation',to:'becoming'}})],'zarathustra')).toEqual([{id:'zarathustra:accepted:p1',from:'demo:affirmation',to:'core:becoming',
      kind:'develops',accepted:true,label:{ru:'развивает',en:'develops'},body:{ru:'Утверждение вырастает из становления.',en:'Утверждение вырастает из становления.',cite:[affirmation,becoming]}}]);
  });
  it('or, for a link without them, between two nodes that cite its places; never a link the map cannot hold',()=>{
    const library={nodes:[{id:'aesthetics:reading:x',body:{cite:[affirmation]}},{id:'aesthetics:reading:y',body:{cite:[becoming]}}]};
    expect(acceptedMapEdges(library,[link()],'aesthetics').map(edge=>[edge.from,edge.to])).toEqual([['aesthetics:reading:x','aesthetics:reading:y']]);
    expect(acceptedMapEdges({nodes:[]},[link()],'aesthetics')).toEqual([]);
  });
});

describe('a name corrected in every language',()=>{
  it('keeps the original spelling and every other word of the name',async()=>{
    const {applyEdit}=await import('../../../../bonsai/lib/canon-edits.mjs');
    const member='m-26cjafmqg6',name=profiles.population.titled.find(item=>item.id===member).entry.name;
    expect(name.original).toBe('張君勱');
    const made=applyEdit(proposal('n2',{title:{reading:member,from:name,to:words('Чжан Цзюньмай (Карсун Чанг)','Zhang Junmai (Carsun Chang)')}},'reading'),contexts.population);
    expect(made.population.members[member].name).toEqual({ru:'Чжан Цзюньмай (Карсун Чанг)',en:'Zhang Junmai (Carsun Chang)',original:'張君勱'});
  });
});

describe('the desk names what an edit changes in the stand\'s own words',async()=>{
  const {Window}=await import('happy-dom');
  const {formState,renderForm}=await import('./canon-form-view.mjs');
  it('a person\'s name on Population: the kind of entry, the name as it stands, the ID one hover away',()=>{
    const member='m-22bkqcngks',name=profiles.population.titled.find(item=>item.id===member).entry.name;
    const record=proposal('n1',{title:{reading:member,from:name,to:words('Ачьютананда Татачарья Даш','Achyutananda Tatacharya Dash')}},'reading');
    const result=checkForm(record,contexts.population);
    expect(result.problems).toEqual([]);
    const note={kind:'note',at:'2026-12-10T03:01:00.000Z',body:{form:'title',ok:result.ok,problems:result.problems,card:result.card}};
    const box=renderForm(new Window().document,formState([record],new Map([[record.id,note]])),'ru');
    expect(box.querySelector('.ad-form-where .ad-label').textContent).toBe('Имя');
    const entry=box.querySelector('.ad-form-entry');
    expect([entry.textContent,entry.title]).toEqual(['Achyutananda Tatacharya Dash',member]);
    expect(box.querySelector('.ad-form-status').textContent).toBe('Форма заполнена: имя на всех языках');
  });
});
