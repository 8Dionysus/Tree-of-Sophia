// The canon form of a proposal at the act desk (TOS-D-0090): the person sees each end of a link as its quotation with
// the work, locator, edition and licence, and «Принять» stays closed until the form is filled. The proposer's part is
// checked here on the device; the bonsai's part (the sources, the locators, each quotation against the witness's
// text) comes from the bonsai's applier as a note on the proposal, at the person's bridge with their checkout.
import {citationLine,formOf,proposerProblems} from '../../../../bonsai/lib/canon-forms.mjs';
import FORMS from '../../../contracts/canon-forms.v1.json' with {type:'json'};

const FIELD_LABELS=new Map(FORMS.forms.flatMap(form=>form.fields.map(field=>[field.path,field.label])));
const labelOf=(path,locale)=>{
  const key=path.replace(/^cite\.(from|to)\./,'cite.*.');
  const label=FIELD_LABELS.get(path)??FIELD_LABELS.get(key);
  const end=/^cite\.from|quotes\.from|link\.from/.test(path)?1:/^cite\.to|quotes\.to|link\.to/.test(path)?2:0;
  const name=label?(label[locale]??label.en):path;
  return key.startsWith('cite.*')&&end?`${name} (${locale==='ru'?'место':'place'} ${end})`:name;
};

/** The newest form note the bonsai wrote on a proposal, from the acts that target it. */
export const formNote=acts=>(acts??[]).filter(Boolean).map(act=>act.record??act).filter(act=>act?.kind==='note'&&act.body?.form)
  .sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]??null;

/**
 * The form state of a group's proposals: whether a form applies, whether it is filled, and what is missing.
 * `notes` maps a proposal's ID to its newest form note. Without a note the bonsai has not checked the form yet:
 * the form is not filled, and the person is told why.
 */
export function formState(records,notes=new Map()){
  const formed=records.filter(record=>formOf(record));
  if(!formed.length)return {applies:false,ok:true,problems:[],card:null};
  const problems=[];let card=null,pending=false;
  for(const record of formed){
    const own=proposerProblems(record);
    problems.push(...own.map(item=>({...item,proposal:record.id})));
    const note=notes.get(record.id);
    if(!note){if(!own.length)pending=true;continue;}
    card??=note.body.card??null;
    if(!note.body.ok)for(const item of note.body.problems??[])
      if(!problems.some(known=>known.proposal===record.id&&known.path===item.path))problems.push({...item,proposal:record.id});
  }
  return {applies:true,ok:!problems.length&&!pending,pending,problems,card,record:formed[0]};
}

const TEXT={
  filled:['Форма заполнена: оба места, цитаты и источники проверены','The form is filled: both places, their quotations and their sources are checked'],
  missing:['Нельзя принять — форма не заполнена:','Cannot be accepted — the form is not filled:'],
  pending:['Бонсай ещё не проверил источники. Принять можно у вашего моста с запущенным применителем (access/web/tools/local-loop.sh).','The bonsai has not checked the sources yet. It can be accepted at your bridge with the applier running (access/web/tools/local-loop.sh).'],
  reason:['Обоснование','Reason'],
  kinds:{repeats:['повторяет','repeats'],varies:['варьирует','varies'],develops:['развивает','develops'],contrasts:['противопоставлено','contrasts with'],
    echoes:['отзывается','echoes'],answers:['отвечает','answers'],recalls:['напоминает','recalls'],prepares:['подготавливает','prepares']},
  who:{proposer:['предлагающий','proposer'],bonsai:['бонсай','bonsai'],review:['решение','review']},
};

/** The form as the person reads it: both ends with their sources, the reason, and what is missing. */
export function renderForm(doc,state,locale='ru'){
  const ru=locale==='ru',say=pair=>ru?pair[0]:pair[1];
  const el=(tag,cls,text)=>{const node=doc.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  const box=el('div','ad-form');box.dataset.filled=String(state.ok);
  const link=state.record?.body?.change?.link,card=state.card;
  if(link){
    const kind=TEXT.kinds[link.kind];
    const ends=el('ol','ad-form-ends');
    for(const end of ['from','to']){
      const quote=card?.quotes?.[end]??link.quotes?.[end]??'';
      const line=card?.[end]?citationLine(card[end],quote,ru?'ru':'en'):`«${quote}» — ${link[end]?.w??'?'} ${link[end]?.loc??''}`.trim();
      ends.append(el('li','ad-form-end',line));
    }
    box.append(el('p','ad-form-kind',kind?say(kind):String(link.kind??'')),ends);
  }
  const statement=state.record?.body?.change?.statement;
  if(statement){const reason=el('p','ad-form-reason');reason.append(el('span','ad-label',say(TEXT.reason)),doc.createTextNode(` ${statement}`));box.append(reason);}
  if(state.ok)box.append(el('p','ad-form-status',say(TEXT.filled)));
  else{
    if(state.problems.length){
      box.append(el('p','ad-form-status',say(TEXT.missing)));
      const list=el('ul','ad-form-missing');
      for(const item of state.problems)list.append(el('li','',`${labelOf(item.path,ru?'ru':'en')} · ${say(TEXT.who[item.who]??[item.who,item.who])}: ${item.problem}`));
      box.append(list);
    }
    if(state.pending)box.append(el('p','ad-form-status',say(TEXT.pending)));
  }
  return box;
}
