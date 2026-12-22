// A navigation projection of the public bonsai, not a second store of claims.
// Links between stands use resolved grafts only. A name match never merges people.
import {join} from 'node:path';
import {materialId} from '../../src/public-research/collection-address.mjs';
import {makeAesthetics} from '../../src/public-research/aesthetics-library.mjs';
import {makePopulation} from '../../src/public-research/population-library.mjs';
import {citedPlaces} from '../../src/public-research/research-index.mjs';
import {corpusAuthorName,corpusWorkTitle} from '../../src/observatory/human-presentation.mjs';
import {checked,digest,json,key,passage,standOf,workPath} from './corpus.mjs';
import {hasLocaleForm} from '../../src/public-research/locale.mjs';
import {libraryLocale} from '../../src/corpus-reader/public-links.mjs';
import {languages,select} from './html.mjs';

const forms = (list,fn) => Object.fromEntries(list.map(lang => [lang,fn(lang)]));
const both = fn => forms(['ru','en'],fn);
const names = (list, separator=' · ') => both(lang => list.map(x => select(x,lang)).filter(Boolean).join(separator));
const asArray = value => Array.isArray(value) ? value : value ? [value] : [];
const qualified = (stand,id) => stand + ':' + id;
const short = id => key(id.replaceAll(':','-'));
export const subjectPath = (s,lang) => s.document ? workPath(s.document,lang) :
  `/read/${s.languages?.includes(lang)?lang:'en'}/${s.stand}/${s.kind}/${short(s.local)}/`;
export const standPath = (stand,lang) => `/read/${libraryLocale(stand,lang)}/${key(stand)}/`;
export const returnToStand = (s,lang) => `/${s.itemStand??s.stand}/?lang=${lang}` +
  (s.item ? '&experience=reference&item='+encodeURIComponent(s.item) : '');
export function subjects(repo, corpus) {
  const load = file => json(join(repo,'bonsai',file+'.json'));
  const nodes = new Map(), bindings = new Map(), omitted = [], sourceReturn = new Map();
  const grafts = new Map(), paired = new Map(), ranges = new Map(), fragments = new Map();
  const glossary=[], timeline=new Map();
  function add(stand,local,kind,title,details={}) {
    const id = details.document?.id ?? details.treeRef ?? qualified(stand,local);
    checked(!nodes.has(id) && (title?.ru || title?.en), `duplicate or untitled record ${id}`);
    const node = {id,stand,local,kind,title,links:new Set(),...details};
    nodes.set(id,node);
    return node;
  }
  function bind(a,b) {
    if (!a || !b || a === b) return;
    a.links.add(b.id); b.links.add(a.id);
  }
  function useWork(stand,id,identity) {
    const doc = identity?.status === 'resolved' && corpus.documents.get(identity.tree);
    if (!doc) return null;
    grafts.set(qualified(stand,id),doc.id);
    const node=nodes.get(doc.id);
    if(node.stand!==stand)(node.alsoIn??=new Set()).add(stand);
    return node;
  }
  for (const d of corpus.documents.values()) {
    add(standOf(d),d.id,'work',forms(languages,l => corpusWorkTitle(d,l)),{document:d});
  }

  // Antiquity uses one collection for the reference view, the route and the source reader.
  const antique = load('antiquity/collection'), ids = load('antiquity/identities');
  const antiquity = new Map();
  for (const entry of [...antique.entities,...antique.eras,...antique.passages,...antique.questions]) {
    const doc = entry.kind === 'work' && useWork('antiquity',entry.id,ids.works[entry.id]);
    const node = doc || add('antiquity',entry.id,entry.kind,entry.title);
    const item=materialId(entry);
    Object.assign(node,{record:entry,meta:entry.meta,voice:entry.voice,question:entry.workMap?.question ?? entry.question,
      prose:[entry.body,...(entry.readingSteps??[]).map(step=>step.body)],
      sources:entry.sourceRefs,aliases:[entry.title.ru,entry.title.en],item,
      cites:entry.body?.cite});
    antiquity.set(entry.id,node);
  }
  for (const entry of antique.terms) {
    const node=add('antiquity','lexical:'+entry.id,'term',entry.title,{
      record:entry,question:entry.question,meta:entry.lemma,prose:[entry.body],aliases:[entry.lemma,...entry.aliases],
      sources:[{url:entry.source?.url,label:entry.source?.title}],item:'antiquity:catalog:lexical:'+entry.id,
    });
    antiquity.set('lexical:'+entry.id,node);
  }
  for (const node of antiquity.values()) {
    const r=node.record;
    const refs=[r.workId,r.work,r.translator,r.school,...asArray(r.about),...asArray(r.concepts),
      ...asArray(r.positions).map(p=>p.passage),...asArray(r.uses).map(u=>u.part),
      ...asArray(r.related).map(id=>'lexical:'+id)];
    if (r.kind !== 'work' || !node.document) refs.push(r.author);
    if (r.period) refs.push(antique.eras.find(e=>e.period===r.period)?.id);
    for (const ref of [...refs,...asArray(r.works)]) bind(node,antiquity.get(typeof ref==='string'?ref:ref?.en));
  }
  // The first branches have distinct live items for the source and its reading.
  // A passage can take on different readings in several branches.
  const initialReadings=new Map(load('antiquity/first-branches').branches.flatMap(b=>
    b.nodes.map(n=>[b.id+':'+n.id,n])));
  for (const branch of antique.branches) {
    const node = add('antiquity',branch.id,'route',branch.title,{question:branch.question,prose:[branch.summary],
      record:branch,item:'antiquity:route:'+branch.id,entryTitle:branch.rootTitle});
    const moves=new Map();
    for(const move of branch.nodes) {
      const place=antiquity.get(move.id),key=branch.id+':'+move.id,live=initialReadings.get(key);
      checked(place?.kind==='passage','branch without a passage '+key);
      const reading=add('antiquity','reading:'+key,'interpretation',move.title,{
        record:move.reading,question:move.question,prose:[move.reading],cites:move.reading.cite,
        meta:place.title,proposed:true,item:live?materialId(place.record):undefined,
      });
      if(live) {
        checked(live.title.en===move.title.en&&live.title.ru===move.title.ru,'reading title changed '+key);
        place.item='antiquity:source:'+move.id;
        place.entryTitle=forms(languages,l=>select(move.source.workTitle,l)+' · '+move.source.locator);
      }
      moves.set(move.id,reading);
      bind(node,reading);
      bind(place,reading);
    }
    for (const x of [...branch.nodes.map(n=>n.id),...branch.questions.map(q=>q.en??q)]) bind(node,antiquity.get(x));
    for (const edge of branch.edges) {
      const a=moves.get(edge.from),b=moves.get(edge.to);
      checked(a&&b,'unresolved branch transition '+branch.id);
      const relation=add('antiquity',['edge',branch.id,edge.from,edge.to].join(':'),'relation',edge.label,{
        record:edge,prose:[edge.body],directed:[a.id,b.id],
      });
      for(const peer of [node,a,b,antiquity.get(edge.from),antiquity.get(edge.to)])bind(relation,peer);
    }
  }
  // The author of the edition is named as the catalogue gives it, including collective corpora.
  const witnesses=load('zarathustra/witnesses');
  const authors = new Map();
  for (const d of corpus.documents.values()) {
    const node=nodes.get(d.id);
    const author = antiquity.get(node.record?.author);
    if (!authors.has(d.author)) {
      const label=forms(languages,lang=>corpusAuthorName(d.author,lang));
      const matching = author?.kind==='author' && author.title.en===label.en;
      const work=d.id===witnesses.work.tree?witnesses.work:null;
      const local=work?.authorRef??('credit-'+digest(d.author).slice(0,16));
      authors.set(d.author,matching ? author : add(node.stand,local,'author',label,{
        credit:true,treeRef:work?.authorRef,aliases:work?.authorAliases,
      }));
    }
    node.author=authors.get(d.author);
    bind(node,node.author);
  }

  const z=nodes.get(witnesses.work.tree);
  checked(z,'the stand witness needs a public work');
  z.aliases=[...Object.values(witnesses.work.title),...(witnesses.work.alternateTitles??[])];
  z.item='work';
  z.meta=witnesses.work.title.de;
  z.sources=witnesses.work.relatedEditions;
  const chapters=new Map(), subject=id=>nodes.get(qualified('zarathustra',id));
  for (const chapter of witnesses.chapters) {
    const data=load('zarathustra/witnesses/'+chapter.key);
    const node=add('zarathustra',chapter.key,'chapter',{...chapter.titles,...both(l=>chapter.titles[l]??chapter.titles.de)},{
      chapter:chapter.key,meta:chapter.titles.de,aliases:Object.values(chapter.titles),entries:[],omitted:[],
    });
    chapters.set(chapter.key,node); bind(node,z);
    for (const lang of ['de','ru','en']) {
      const bound=witnesses.corpus[lang==='de'?'dta':lang], edition=corpus.editions.get(bound.versionId);
      const rows=data.units[lang]??[];
      checked(edition?.version.revision===bound.revision && rows.length===(chapter.units[lang]??0),
        `refresh the public corpus for ${chapter.key} / ${lang}`);
      const locations=rows.map(([id,,content])=>{
        const hit=corpus.locations.get(id);
        checked(hit?.edition===edition && hit.unit.text===content,`stale witness ${chapter.key} / ${lang} / ${id}`);
        return hit;
      });
      if (!locations.length) node.omitted.push(lang);
      else node.entries.push({lang,first:locations[0],count:locations.length});
    }
    // Only use the stand's own alignment. Never infer missing translations from ordinals.
    for (const row of data.rows) {
      const siblings=['de','ru','en'].flatMap(lang=>(row[lang]??[]).map(i=>data.units[lang][i][0]));
      for (const id of siblings) paired.set(id,siblings);
    }
  }
  // A voice segment can contain a quotation in someone else's voice.
  const voices=new Map();
  for(const records of Object.values(load('zarathustra/core/voices')))for(const segment of records){
    const speaker=segment.speaker;
    const first=corpus.locations.get(segment.u[0]),last=corpus.locations.get(segment.u.at(-1));
    checked(first&&last&&first.edition===last.edition&&first.unit.ordinal<=last.unit.ordinal,'invalid voice range');
    for(let i=first.unit.ordinal-1;i<last.unit.ordinal;i++){
      const id=first.edition.units[i].id;
      if(!voices.has(id))voices.set(id,[]);
      voices.get(id).push({speaker:qualified('zarathustra',speaker),layer:segment.layer,mode:segment.mode});
    }
  }
  const core = Object.fromEntries(['concepts','figures','proposed','links','chains'].map(k=>[k,load('zarathustra/core/'+k)]));
  for (const [kind,records] of [['concept',core.concepts],['figure',core.figures],['proposal',core.proposed]]) {
    for (const r of records) {
      const formula=r.conception?.formulas?.[0] ?? r.voice?.[0];
      const node=add('zarathustra',r.id,r.type==='tos.entity.thought-image'?'image':kind,r.title,{
        item:r.id,record:r,question:r.question ?? r.essence?.question,
        prose:[r.conception?.thesis,r.essence?.who,r.reading?.reading,r.conception?.answer,r.essence?.answer],
        cites:[formula?.cite,...asArray(r.conception?.thesis?.cite),...asArray(r.reading?.grounds)].filter(Boolean),
        speaker:formula?.speaker,proposed:kind==='proposal',type:r.type,
      });
      bind(node,z);
    }
  }
  for (const r of [...core.links,...core.chains]) {
    if (r.admission!=='map') { omitted.push({stand:'zarathustra',id:r.id,reason:r.admission}); continue; }
    const from=subject(r.from),to=subject(r.to);
    const node=add('zarathustra',r.id,r.steps?'route':'relation',
      r.title ?? names([from?.title,r.verb,to?.title],' '),{
        item:r.id,record:r,question:r.question,prose:[r.sense,r.answer],cites:r.grounds,
        directed:from&&to?[from.id,to.id]:undefined,
        steps:r.steps?.map(step=>names([subject(step.from)?.title,step.verb,subject(step.to)?.title],' ')),
      });
    bind(node,from);bind(node,to);
    for(const step of r.steps??[]) { bind(node,subject(step.from)); bind(node,subject(step.to)); }
  }
  for (const r of load('zarathustra/core/place-relations').relations) {
    if(r.admission!=='stand-proposal'){omitted.push({stand:'zarathustra',id:r.id,reason:r.admission});continue;}
    const a=subject(r.from.speaker),b=subject(r.to.speaker);
    const title=names([a?.title,b?.title,r.from.cite.c,r.to.cite.c],' · ');
    const node=add('zarathustra',r.id,'relation',title,{record:r,prose:[r.sense,r.limit],proposed:true,
      cites:[r.from.cite,r.to.cite],item:r.id});
    bind(node,a);bind(node,b);
  }
  for (const stand of ['zarathustra','antiquity']){
    const {terms,editions}=load(stand+'/terms');
    for(const term of terms){
      const {original,renderings,gloss}=term;
      const labels=forms(languages,l=>renderings[l]?.tos?.term??original.lemma);
      const node=stand==='antiquity'?antiquity.get('lexical:'+term.id):
        add(stand,'lexical:'+term.id,'term',labels,{meta:original.lemma,aliases:[original.lemma],prose:[]});
      checked(node,'unknown term '+term.id);
      node.prose.push(gloss);
      node.cites=term.first;
      node.renderings=forms(languages,l=>asArray(renderings[l]?.witness).map(r=>({term:r.term,edition:editions[r.edition]?.label})));
      if(stand==='zarathustra')bind(node,subject(term.concept));
    }
  }
  for (const node of nodes.values()) if (node.speaker) node.voice=subject(node.speaker)?.title;

  const field=load('aesthetics/field'),library=load('aesthetics/library'),graft=load('aesthetics/identities');
  const admitted=records=>records.filter(r=>{
    if(r.admission==='map')return true;
    omitted.push({stand:'aesthetics',id:r.id,reason:r.admission});return false;
  });
  const conceptions=admitted(field.conceptions),relations=admitted(field.links);
  const ae=makeAesthetics({field:{...field,conceptions,links:relations},library,chronology:load('aesthetics/chronology')});
  const all=new Map(), lookup=new Map(conceptions.map(r=>[r.id,r]));
  const aeConcepts=new Map(field.concepts.map(r=>[r.id,r]));
  for (const item of ae.nodes) {
    if (item.kind==='fragment') continue;
    const legacy=item.legacyId,record=lookup.get(item.id.slice('aesthetics:reading:'.length));
    const agent=item.kind==='figure'&&graft.agents[legacy];
    const existing=agent?.status==='resolved'?nodes.get(agent.tree)
      : item.kind==='work'&&useWork('aesthetics',legacy,graft.works[legacy]);
    if(existing&&agent) {
      checked(existing.kind==='author','different type for the same agent');
      (existing.alsoIn??=new Set()).add('aesthetics');
      if(!existing.item)Object.assign(existing,{item:item.id,itemStand:'aesthetics'});
    }
    const node=existing || add('aesthetics',legacy??item.id.replace(/^aesthetics:/,''),item.kind==='figure'?'author':item.kind,item.title,{
      item:item.id,question:item.question,prose:[record?.thesis,record?.distinction],meta:item.locus,
      voice:item.voice,record,aliases:[item.title?.original,...(aeConcepts.get(legacy)?.terms??[])],
      cites:record?.formula?.cite,
    });
    bindings.set(qualified('aesthetics',item.id),node.id);
    all.set(item.id,node);
  }
  for(const item of ae.nodes) {
    const node=all.get(item.id);
    for(const id of [...asArray(item.concepts),...asArray(item.agents),item.author,item.workId]) bind(node,all.get('aesthetics:catalog:'+id));
  }
  for(const edge of ae.atlas.edges) {
    const a=all.get(edge.from),b=all.get(edge.to);
    if(!a||!b)continue;
    if(edge.kind==='relates'){
      const r=relations.find(r=>'aesthetics:relation:'+r.id===edge.id);
      const node=add('aesthetics',edge.id,'relation',names([a.title,edge.label,b.title],' '),
        {prose:[r?.sense,r?.basis],directed:[a.id,b.id]});
      for (const neighbour of [a,b,...edge.grounds.map(id=>all.get(id))]) bind(node,neighbour);
    } else bind(a,b);
  }
  // The map uses the concepts with readings. Keep the remaining authored terms
  // addressable, with their areas and without manufacturing a reading for them.
  for (const area of field.areas){
    const route='aesthetics:route:'+area.id;
    if(!all.has(route))all.set(route,add('aesthetics','route:'+area.id,'question',area.title,{
      question:area.question,glossaryOnly:true,
    }));
  }
  for(const concept of field.concepts) {
    const id='aesthetics:catalog:'+concept.id;
    if(!all.has(id)) {
      const term=add('aesthetics',concept.id,'concept',concept.title,{
        aliases:concept.terms,glossaryOnly:true,
      });
      all.set(id,term);
      glossary.push(term);
    }
    for(const area of concept.areas)bind(all.get(id),all.get('aesthetics:route:'+area));
  }

  // A fragment has a different witness from a reading edition, even for the same work.
  // Keep its own named location and the limits on displaying each language.
  for (const stand of ['antiquity','aesthetics','zarathustra']) {
    const catalogue = id => stand==='antiquity' ? antiquity.get(id) : stand==='aesthetics'
      ? all.get('aesthetics:catalog:'+id) : subject(id);
    const archive=load(stand+'/fragments');
    for (const [w,places] of Object.entries(archive.places)) {
      const book=archive.works[w], parent=catalogue(w)??add(stand,w,'work',book.title,{meta:book.author});
      for (const [loc,place] of Object.entries(places)) {
        const id='fragment-'+digest(JSON.stringify([w,loc])).slice(0,24);
        const node=add(stand,id,'fragment',names([book.title,place.label??loc]),{
          fragment:{book,place,loc,w},meta:book.author,
        });
        fragments.set(JSON.stringify([stand,w,loc]),node);
        bind(node,parent);
      }
    }
    const history=load(stand+'/chronology'), events=[];
    timeline.set(stand,events);
    for (const [id,event] of Object.entries(history.situations)) {
      const refs=[...Object.entries(history.lives),...Object.entries(history.compositions.works),
        ...Object.entries(history.compositions.passages??{})];
      const owners = new Set(refs.filter(([,ref])=>ref===id).map(([name])=>catalogue(name)).filter(Boolean));
      if (stand==='zarathustra' && id.includes('.friedrich-nietzsche.')) owners.add(z);
      const entry={id,label:event.label,statement:event.statement,dating:event.dating,
        sources:(event.sources??[]).map(ref=>history.sources[ref]).filter(Boolean),owners:[...owners].map(n=>n.id)};
      for(const owner of owners)(owner.history??=[]).push(entry);
      events.push(entry);
    }
    const alignment=load(stand+'/alignment');
    function verify(id,version,work) {
      const edition=corpus.locations.get(id)?.edition;
      checked(edition && edition.document.id===work.documentId && version?.versionId===edition.version.id &&
        version.revision===edition.version.revision, 'stale alignment for '+id);
    }
    function connect(id,sibling) {
      if (!paired.has(id)) paired.set(id,[]);
      if(!paired.get(id).includes(sibling)) paired.get(id).push(sibling);
    }
    for (const [id,{w,t}] of Object.entries(alignment.units)) {
      const work=alignment.works[w];
      verify(id,work.original,work);
      for(const [vid,entry] of Object.entries(t)) {
        const translation=work.translations.find(v=>v.versionId===vid);
        // Alignments can carry adjacent units as context. Only link the units a pair uses.
        const used=new Set(entry.pairs.flatMap(([,targets])=>targets.map(([index])=>index)));
        for(const i of used) {
          const ref=entry.u[i];
          verify(ref,translation,work);
          connect(id,ref);connect(ref,id);
        }
      }
    }
  }

  // Unadjudicated names stay in the public register under their own IDs; no Person claims.
  const population=makePopulation({population:load('population/population')});
  const pop = new Map();
  for(const item of population.nodes.filter(r=>r.kind==='tradition')){
    const node=add('population',item.batch??item.region,item.batch?'register':'region',item.title,
      {item:item.id,members:[],register:true});
    pop.set(item.id,node);
  }
  for(const edge of population.atlas.edges)bind(pop.get(edge.from),pop.get(edge.to));
  for(const item of population.nodes.filter(r=>r.kind==='figure')) {
    const home=pop.get('population:node:'+item.home);
    checked(home,`unbound register entry ${item.id}`);
    key(item.legacyId);
    home.members.push(item);
    for(const batch of item.batches)bind(home,pop.get('population:node:'+batch));
  }

  for (const node of nodes.values()) {
    const wording=[node.title,node.question,node.voice,...(node.prose??[]),...(node.steps??[])].filter(v=>v?.en||v?.ru||typeof v==='string'&&v.trim());
    node.languages=languages.filter(lang=>lang==='en'||lang==='ru'||node.document||
      (!node.fragment&&!node.register&&libraryLocale(node.stand,lang)===lang&&wording.length&&wording.every(field=>hasLocaleForm(field,lang))));
    const seen=new Set(), explicit=asArray(node.cites);
    node.quotes=[];node.pointers=[];
    for(const cite of [...explicit,...citedPlaces(node.record)]) {
      if(!cite || typeof cite!=='object') continue;
      const locator=JSON.stringify([cite.w,cite.c,cite.u,cite.s,cite.e,cite.loc]);
      if(seen.has(locator))continue;
      seen.add(locator);
      const hit=passage(corpus.locations,cite);
      if(!hit) {
        checked(!cite.u, 'unresolved unit citation at '+node.id);
        const target=fragments.get(JSON.stringify([node.stand,cite.w,cite.loc]));
        bind(node,target);
        node.pointers.push({w:cite.w,loc:cite.loc,id:target?.id});
        continue;
      }
      const documentId=hit.edition.document.id;
      const work=grafts.get(qualified(node.stand,cite.w));
      checked(!work || documentId===work,`citation of a different work in ${node.id}`);
      bind(node,nodes.get(documentId));
      if (cite.c && node.stand==='zarathustra') bind(node,chapters.get(cite.c));
      // Bind quotations to the selected text revision. Offsets alone must never silently
      // move a quotation to a revised text.
      const {edition,unit,last,start,end}=hit, v=edition.version;
      const hash=digest(JSON.stringify([v.id,v.revision,unit.id,start,last.id,end]));
      if (!ranges.has(hash)) ranges.set(hash,{...hit,hash,refs:new Set()});
      const range=ranges.get(hash);
      range.refs.add(node.id);
      node.quotes.push(range);
      for(let i=unit.ordinal-1;i<last.ordinal;i++) {
        const id=edition.units[i].id;
        if(!sourceReturn.has(id))sourceReturn.set(id,new Set());
        sourceReturn.get(id).add(node.id);
      }
    }
    if(node.item){
      const address=qualified(node.itemStand??node.stand,node.item);
      checked(!bindings.has(address)||bindings.get(address)===node.id,'conflicting public targets for '+address);
      bindings.set(address,node.id);
    }
  }
  const byUnit=new Map();
  for(const range of ranges.values()){
    if(!byUnit.has(range.unit.id))byUnit.set(range.unit.id,[]);
    byUnit.get(range.unit.id).push(range);
  }
  return {nodes,chapters,sourceReturn,omitted,paired,bindings,witnesses,ranges,glossary,timeline,byUnit,voices};
}
