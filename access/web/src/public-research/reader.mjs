import {resolveLocale,copyLocale,initialLocale,localeText,localeLabels,localeValue,loadLocale} from './locale.mjs';
import {STANDS} from './stands.mjs';
import {touchControls} from '../view-gestures.mjs';
import {setUiLanguage} from '../observatory/ui-i18n.mjs';
import {mountCorpusEntry} from '../corpus-reader/host.mjs';
import {createCorpusNotebook} from '../corpus-reader/notebook.mjs';
import {createRetainedPublicCorpusProvider} from '../corpus-reader/retained-public-provider.mjs';
import {decodeReadingRoute, encodeReadingRoute} from '../corpus-reader/route.mjs';
import {mountResearchExperience} from './experience-view.mjs';
import {mountCognitiveSession} from './cognitive-session.mjs';
import {mountKnowing} from './knowing-map.mjs';
import {connectResearchPage} from './page-agent.mjs';
import {mountActionLayer} from './action-layer.mjs';
import {mountActDesk} from './act-desk.mjs';
import {androidBuild,mountAndroidSurface} from '../platform/android.mjs';
import {keepPlace} from '../home/world-memory.mjs';
import {mountWorldDoor} from '../home/world-keys.mjs';
import {createControlPrefs} from './control-prefs.mjs';
// How this device steers the stand: one set of preferences for the space, its keys and the reading size.
const controlPrefs=createControlPrefs();
import {createActJournal} from '../act-journal/journal.mjs';
import {openActStore} from '../act-journal/store.mjs';
import {openActJournal} from '../act-journal/bridge.mjs';
import {mirrorWorkspace} from '../act-journal/workspace-mirror.mjs';
import {mountPublicAgentBridge} from './agent-bridge.mjs';
import {labelRepository,repositoryLink} from '../repository-link.mjs';
import {libraryLocale} from '../corpus-reader/public-links.mjs';
import {mountAcceptedLinks} from './accepted-links-view.mjs';
import {createPublicResearchOwners, mountPublicWorkspaceView} from './workspace-view.mjs';
import {initializePublicReaderRules} from './bootstrap.mjs';
import {yieldToPage} from './prepare.mjs';
import {warmFog} from './map-preparation.mjs';
import {createPublicSpace} from './space-library.mjs';
import {mountPublicResearchSpace} from './public-space.mjs';
import './public-research.css';
import {publicCorpusWorkCount} from './corpus-work-count.mjs';

const root = document.querySelector('#public-research') ?? document.querySelector('#public-reader-host');
import {corpusProfile,loadBonsai} from './bonsai.mjs';
const profile = ['antiquity','aesthetics','population'].includes(root?.dataset.profile) ? root.dataset.profile : 'zarathustra';
const requestedLocale=new URLSearchParams(location.search).get('lang');
let savedLocale;try{savedLocale=localStorage.getItem('tos.public-research.locale.v1');}catch{}
let locale=initialLocale({requested:requestedLocale,saved:savedLocale,system:navigator.languages??[navigator.language]});
// The page speaks its reader's language from its first word; English and Russian need no catalog.
try{await loadLocale(locale);}catch{locale=copyLocale(locale);}
let english=copyLocale(locale)==='en';
setUiLanguage(locale);
const copy = {
  zarathustra: {
    title: 'Заратустра', eyebrow: 'Читать и исследовать',
    intro: 'Одно произведение. Много возвращений к его словам.',
    description: 'Читайте доступные издания, отмечайте точные места и сохраняйте собственные мысли в общем блокноте.',
    question: 'С каким вопросом вы пришли к Заратустре?', placeholder: 'Например: что меняется, когда человек становится творцом собственных ценностей?',
    other: 'Античность', status: 'Данные о корпусе загружаются по запросу.',
  },
  aesthetics: {title:'Эстетика',eyebrow:'Читать и исследовать',intro:'Вопросы эстетики в произведениях и голосах.',description:'Читайте места произведений и их трактовки.',question:'Какой вопрос вы хотите исследовать?',placeholder:'',other:'Античность',status:'Данные о корпусе загружаются по запросу.'},
  population: {title:'Популяция',eyebrow:'Читать и исследовать',intro:'Все, чьи тексты есть в корпусе Древа, от древних мудрецов до философов, которые пишут сегодня.',description:'Находите авторов по любому имени, смотрите, когда они жили и какие узлы исследования их держат.',question:'Что вы хотите узнать о людях корпуса?',placeholder:'',other:'Античность',status:'Данные о корпусе загружаются по запросу.'},
  antiquity: {
    title: 'Античность', eyebrow: 'Читать и исследовать',
    intro: 'Один вопрос проходит сквозь разные тексты и голоса.',
    description: 'Сопоставляйте доступные источники, сохраняйте точные места и возвращайтесь к своей линии исследования.',
    question: 'Какой вопрос вы хотите пронести через античные тексты?', placeholder: 'Например: что делает жизнь хорошей?',
    other: 'Заратустра', status: 'Данные о корпусе загружаются по запросу.',
  },
};
const copyEn={
  zarathustra:{title:'Zarathustra',eyebrow:'Read and explore',intro:'One work. Many returns to its words.',description:'Read available editions, mark exact passages, and keep your own thoughts in a shared notebook.',question:'What question brings you to Zarathustra?',placeholder:'For example: what changes when a person creates their own values?',other:'Antiquity',status:'Corpus details load when requested.'},
  aesthetics:{title:'Aesthetics',eyebrow:'Read and explore',intro:'Questions of aesthetics across works and voices.',description:'Read places in works and their conceptions.',question:'What question would you like to explore?',placeholder:'',other:'Antiquity',status:'Corpus details load when requested.'},
  population:{title:'Population',eyebrow:'Read and explore',intro:'Everyone whose texts are in the Tree’s corpus, from the sages of antiquity to philosophers writing today.',description:'Find authors by any of their names, see when they lived and which research nodes hold them.',question:'What would you like to know about the people of the corpus?',placeholder:'',other:'Antiquity',status:'Corpus details load when requested.'},
  antiquity:{title:'Antiquity',eyebrow:'Read and explore',intro:'One question moves across texts and voices.',description:'Compare available sources, save exact places, and return to your own line of inquiry.',question:'What question will you carry through ancient texts?',placeholder:'For example: what makes a life good?',other:'Zarathustra',status:'Corpus details load when requested.'},
};
const stringsFor=()=>english?localeLabels(copyEn[profile],locale):copy[profile];
let strings=stringsFor();
document.title=`${strings.title} · ${english?localeText('Tree of Sophia',locale):'Древо Софии'}`;

const h = (tag, cls, value) => { const node = document.createElement(tag); if (cls) node.className = cls; if (value !== undefined) node.textContent = value; return node; };
const button = (label, cls = '') => { const node = h('button', cls, label); node.type = 'button'; return node; };
const link = (label, href, cls = '') => { const node = h('a', cls, label); node.href = href; return node; };
const publicEntryEnabled=document.body?.dataset.publicEntry==='enabled';
const readerLanguage=()=>libraryLocale(profile,locale);
const routeBase = location.pathname.startsWith(import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : '/';
const profileUrl = name => `${routeBase}${name}/`;
// The site's own address greets the reader with every bonsai to choose from.
const homeUrl = () => {
  const url = new URL(routeBase === '/' ? '/' : `${routeBase}home/`, location.href);
  if (locale !== 'en') url.searchParams.set('lang', locale);
  url.searchParams.set('from', profile);
  return url.href;
};
const toolbar = h('nav', 'main-tools pr-toolbar');
const readerRoot = h('main', 'pr-page pr-space-page');
readerRoot.id = 'public-reader-host';
const header = h('header', 'header pr-header');
const wordmark = h('a', 'pr-wordmark');
// Android can start dragging the home link while a delayed tap is in flight.
wordmark.draggable=false;
touchControls(wordmark,'a.pr-wordmark',{preventDrag:true});
header.append(wordmark, toolbar);
const libraryLabel=()=>locale==='ru'?'Книги и скачивание':localeText('Books and downloads',locale);
const libraryLink=publicEntryEnabled?link(libraryLabel(),`/read/${readerLanguage()}/${profile}/`,'experience-button pr-library-menu-link'):null;
const githubLink=publicEntryEnabled?repositoryLink({menu:true}):null;
const hero = h('section', 'pr-hero');
const eyebrow = h('p', 'pr-eyebrow', strings.eyebrow);
const title = h('h1', '', strings.title);
const intro = h('p', 'pr-intro', strings.intro);
const description = h('p', 'pr-description', strings.description);
const actions = h('div', 'pr-actions');
// The site's bonsai sit side by side: the current one is marked, every other is a link.
const spacesNav = h('nav', 'pr-spaces');
const standTitle = stand => english ? localeValue(stand.title, locale) : stand.title.ru;
const spaceLinks = STANDS.map(stand => {
  const node = stand.id === profile ? h('span', 'pr-space-current') : link('', profileUrl(stand.id), 'pr-switch');
  if (stand.id === profile) node.setAttribute('aria-current', 'page');
  return { stand, node };
});
const labelSpaces = () => {
  wordmark.textContent=english?localeText('Tree of Sophia',locale):'Древо Софии';
  wordmark.href=homeUrl();
  spacesNav.setAttribute('aria-label', english ? localeText('Spaces',locale) : 'Пространства');
  for (const { stand, node } of spaceLinks) {
    node.textContent = standTitle(stand);
    if (stand.id !== profile) { node.href = locale==='en'?profileUrl(stand.id):`${profileUrl(stand.id)}?lang=${locale}`; node.setAttribute('aria-label', `${english ? localeText('Explore',locale) : 'Перейти'}: ${standTitle(stand)}`); }
  }
};
labelSpaces();
spacesNav.append(...spaceLinks.map(item => item.node));
const updatePublicEntryControls=()=>{
  if(githubLink)labelRepository(githubLink,locale);
  if(libraryLink){libraryLink.textContent=libraryLabel();libraryLink.href=`/read/${readerLanguage()}/${profile}/`;libraryLink.setAttribute('aria-label',libraryLink.textContent);}
};
updatePublicEntryControls();
// Leaving for another bonsai or for the choice of them first keeps this one's question and place.
const leaveLinks = () => [wordmark, ...spaceLinks.filter(item => item.stand.id !== profile).map(item => item.node),libraryLink].filter(Boolean);
toolbar.append(spacesNav);
const questionLabel = h('label', 'pr-question-label', strings.question);
const question = document.createElement('textarea');
question.className = 'pr-question';
question.rows = 2;
question.maxLength = 4000;
question.placeholder = strings.placeholder;
question.autocomplete = 'off';
questionLabel.append(question);
// The question's status speaks only when something happened: saving, saved, a conflict or an error.
const saveState = h('p', 'pr-save-state', '');saveState.setAttribute('role', 'status');
saveState.setAttribute('role', 'status');
saveState.setAttribute('aria-live', 'polite');
const resolveQuestionConflict = button(english ? localeText('Keep this draft and load the saved question',locale) : 'Сохранить этот черновик и открыть сохранённый вопрос', 'pr-question-recover');
resolveQuestionConflict.hidden = true;
const questionHistory = document.createElement('details');
questionHistory.className = 'pr-question-history';
const questionHistoryTitle = h('summary', '', english ? localeText('Previous questions',locale) : 'Предыдущие вопросы');
const questionHistoryList = h('div', 'pr-question-history-list');
questionHistory.append(questionHistoryTitle, questionHistoryList);
const status = h('p', 'pr-provider-state', strings.status);
status.setAttribute('role', 'status');
const journeys = h('section', 'pr-journeys');
journeys.hidden = true;
hero.append(eyebrow, title, intro, description, actions, questionLabel, saveState, resolveQuestionConflict, questionHistory, status, journeys);
root.replaceWith(readerRoot);

const DB_NAME = 'tos-public-research-v1';
const QUESTION_KEY = 'tos.public-research.question.v1';
const QUESTION_HISTORY_PREFIX = 'tos.public-research.question-history.v1:';
const routeKey = name => `tos.public-research.last-route.${name}.v1`;
const notebook = createCorpusNotebook({dbName: DB_NAME});
let entry;
let agentBridge;
let workspaceView;
let publicOwners;
let spaceView;
let experience;
let cognitive;
let knowing;
let pageAgent;
// One act journal per browser: tickets, proposals and agent acts across every stand. It reads its records in the
// background after the first view.
let actJournal;
let actionLayer;
let actDesk;
let researchTrail;
let mediaWall;
let workplaces;
let deviceHandoff;
let collector;
let agentsBoard;
let offline;
let agentField;
let skyWindow;
let heldView;
let highlight;
let skyAgents;
let returnGateway;
let talk;
let branches;
let stopWorkspaceMirror;
let stopAcceptedLinks;
let appDisposed=false,saveCamera;
function updatePageTitle(subject=''){
  const brand=english?localeText('Tree of Sophia',locale):'Древо Софии';
  document.title=[subject,strings.title,brand].filter(Boolean).join(' · ');
}
let saveTimer = null;
let questionTouched = false;
let questionSequence = 0;
let questionWrite = Promise.resolve();
let questionExpected;
let allowProfileLeave = false;
let resolveQuestionReady;
const questionReady = new Promise(resolve => { resolveQuestionReady = resolve; });
const questionListeners = new Set();
const notifyQuestion = () => { for (const listener of questionListeners) listener(question.value); };
const historyId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
let corpusWorkCount;
function refreshProviderStatus(){status.textContent=corpusWorkCount===false?(english?localeText('The public corpus could not be reached. Open the reader to check source availability.',locale):'Не удалось связаться с публичным корпусом. Откройте чтение, чтобы проверить доступность источника.'):Number.isInteger(corpusWorkCount)?(english?localeText("{0} works are listed. Text is loaded in bounded passages.",locale,[corpusWorkCount]):`Произведений в списке: ${corpusWorkCount}. Текст загружается небольшими фрагментами.`):strings.status;}

function validRoute(value) {
  if (typeof value !== 'string' || !value.startsWith('#reading=')) return null;
  try { decodeReadingRoute(value); return value; } catch { return null; }
}

// Profiles choose a catalog and keep their own last route. Explicit source
// addresses, including an unavailable one, must reach the provider unchanged.

function persistQuestion() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!questionTouched) return questionWrite.then(() => true, () => true);
  const sequence = questionSequence;
  const value = question.value;
  questionWrite = questionWrite.catch(() => {}).then(async () => {
    if (!(await questionReady)) throw new Error('Notebook storage is unavailable.');
    await notebook.setPreference(QUESTION_KEY, value, {expectedValue: questionExpected,
      archivePreviousKey: `${QUESTION_HISTORY_PREFIX}${historyId()}`});
    questionExpected = value;
  });
  return questionWrite.then(() => {
    if (sequence === questionSequence) {
      questionTouched = false;
      resolveQuestionConflict.hidden = true;
      saveState.textContent = english ? localeText('Saved in the shared notebook on this device.',locale) : 'Сохранено в общем блокноте на этом устройстве.';
      if (questionHistory.open) void renderQuestionHistory();
    }
    return true;
  }).catch(error => {
    if (sequence === questionSequence) {
      resolveQuestionConflict.hidden = error?.code !== 'conflict';
      saveState.textContent = error?.code === 'conflict'
        ? (english ? localeText('This question changed in another tab. Keep this draft before loading the saved question.',locale) : 'Вопрос изменился в другой вкладке. Сохраните этот черновик перед открытием общего вопроса.')
        : (english ? localeText('Could not save. Your text remains here until you leave.',locale) : 'Не удалось сохранить. Текст останется здесь, пока вы не уйдёте со страницы.');
    }
    return false;
  });
}

function scheduleQuestionSave() {
  questionTouched = true;
  questionSequence += 1;
  notifyQuestion();
  clearTimeout(saveTimer);
  saveState.textContent = english ? localeText('Saving…',locale) : 'Сохраняется…';
  saveTimer = setTimeout(() => void persistQuestion(), 250);
}

async function refreshQuestion() {
  if (!(await questionReady)) return false;
  try {
    await questionWrite.catch(() => {});
    if (questionTouched) return false;
    const sequence = questionSequence;
    const value = await notebook.getPreference(QUESTION_KEY);
    if (questionTouched || sequence !== questionSequence) return false;
    questionExpected = value;
    const next = typeof value === 'string' ? value : '';
    // Sessions refresh every second; listeners hear only a question that changed.
    if (question.value !== next) { question.value = next; notifyQuestion(); }
    return true;
  } catch { return false; }
}

async function ensureCurrentQuestion() {
  return (await persistQuestion()) && (await refreshQuestion());
}

let questionHistoryRender = 0;
let restoringHistoryQuestion = false;
async function renderQuestionHistory() {
  const request = ++questionHistoryRender;
  const openGroups = new Set([...questionHistoryList.querySelectorAll('details[open]')].map(node => node.dataset.historyGroup));
  try {
    const packet = await notebook.exportPacket();
    if (appDisposed || request !== questionHistoryRender) return;
    const entries = packet.preferences.filter(item => item.key.startsWith(QUESTION_HISTORY_PREFIX)
      && typeof item.value?.value === 'string').sort((a, b) => String(b.value.changedAt).localeCompare(String(a.value.changedAt)));
    const groups = [];
    for (const item of entries) {
      const previous = groups.at(-1)?.at(-1), at = Date.parse(item.value.changedAt), previousAt = Date.parse(previous?.value.changedAt);
      // Group only presentation by editing time. Every original snapshot remains
      // independently visible and restorable; no saved preference is rewritten.
      if (previous && !item.value.unsaved && !previous.value.unsaved && Number.isFinite(at)
        && Number.isFinite(previousAt) && previousAt - at >= 0 && previousAt - at < 120_000) groups.at(-1).push(item);
      else groups.push([item]);
    }
    const renderEntry = item => {
      const row = h('div', 'pr-question-history-entry');
      const kind = item.value.unsaved ? (english ? localeText('Draft preserved after a conflict',locale) : 'Черновик, сохранённый после конфликта')
        : (english ? localeText('Saved editing snapshot',locale) : 'Сохранённый снимок редактирования');
      const date = new Date(item.value.changedAt);
      const timestamp = Number.isFinite(date.getTime()) ? date.toLocaleString(locale) : item.value.changedAt;
      row.append(h('small', '', [kind, timestamp].filter(Boolean).join(' · ')), h('p', '', item.value.value));
      const restore = button(english ? localeText('Use this question',locale) : 'Сделать текущим вопросом', 'pr-question-restore');
      const feedback = h('p', 'pr-save-state'); feedback.setAttribute('role', 'status');
      restore.disabled = item.value.value.length > 4000;
      restore.addEventListener('click', async () => {
        if (restoringHistoryQuestion) return;
        if (workspaceView?.hasUnsavedDraft?.()) {
          feedback.textContent = english ? localeText('Save or export the current thought draft before changing its question.',locale)
            : 'Сохраните или экспортируйте текущий черновик мысли перед сменой его вопроса.';
          return;
        }
        restoringHistoryQuestion = true; restore.disabled = true;
        try {
          const sequence = questionSequence, currentText = question.value;
          if (!(await persistQuestion())) {
            feedback.textContent = english ? localeText('The saved question could not be changed. Your current text remains here.',locale)
              : 'Не удалось сменить сохранённый вопрос. Текущий текст остаётся здесь.';
            return;
          }
          if (sequence !== questionSequence || currentText !== question.value) {
            feedback.textContent = english ? localeText('Your question changed while saving. The current edits remain here; choose the snapshot again when ready.',locale)
              : 'Во время сохранения вопрос изменился. Новые правки остаются здесь; выберите снимок снова, когда будете готовы.';
            return;
          }
          if (!(await setQuestion(item.value.value))) {
            feedback.textContent = english ? localeText('The saved question could not be changed. Your current text remains here.',locale)
              : 'Не удалось сменить сохранённый вопрос. Текущий текст остаётся здесь.';
            return;
          }
          question.focus();
        } catch {
          feedback.textContent = english ? localeText('This snapshot could not be restored. Both saved versions remain in history.',locale)
            : 'Не удалось восстановить снимок. Обе сохранённые версии остаются в истории.';
        } finally { restoringHistoryQuestion = false; restore.disabled = item.value.value.length > 4000; }
      });
      row.append(restore, feedback); return row;
    };
    const rows = groups.map(items => {
      if (items.length === 1) return renderEntry(items[0]);
      const group = h('details', 'pr-question-history-group'); group.dataset.historyGroup = items.at(-1).key;
      group.open = openGroups.has(group.dataset.historyGroup);
      const snippet = items[0].value.value.slice(0, 100);
      group.append(h('summary', '', `${items.length} ${english ? localeText('editing snapshots',locale) : 'снимков редактирования'} · ${snippet}${items[0].value.value.length > 100 ? '…' : ''}`), ...items.map(renderEntry));
      return group;
    });
    questionHistoryList.replaceChildren(...(rows.length ? rows : [h('p', '', english ? localeText('No earlier saved questions.',locale) : 'Ранее сохранённых вопросов нет.')]));
  } catch { if (request === questionHistoryRender) questionHistoryList.textContent = english ? localeText('Could not load previous questions.',locale) : 'Не удалось загрузить предыдущие вопросы.'; }
}

async function retainQuestionDraftAndRefresh() {
  const value = question.value, sequence = questionSequence;
  try {
    await notebook.setPreference(`${QUESTION_HISTORY_PREFIX}${historyId()}`,
      {value, changedAt:new Date().toISOString(), unsaved:true}, {expectedValue:undefined});
    if (sequence !== questionSequence || value !== question.value) {
      saveState.textContent = english ? localeText('A copy of the earlier draft was saved. The current edits remain here.',locale) : 'Копия прежнего черновика сохранена. Текущие изменения остаются здесь.';
      return;
    }
    questionTouched = false;
    if (!(await refreshQuestion())) { questionTouched = true; throw new Error('Could not load the saved question.'); }
    resolveQuestionConflict.hidden = true;
    saveState.textContent = english ? localeText('Your draft is in Previous questions; the shared saved question is shown.',locale) : 'Черновик сохранён в предыдущих вопросах; показан общий сохранённый вопрос.';
    if (questionHistory.open) await renderQuestionHistory();
  } catch {
    saveState.textContent = english ? localeText('Could not preserve the draft. Your text remains here.',locale) : 'Не удалось сохранить черновик. Ваш текст остаётся здесь.';
  }
}

function confirmDraftNavigation() {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog'); dialog.className = 'pr-draft-dialog';
    dialog.setAttribute('aria-labelledby', 'pr-draft-dialog-title');
    const heading = h('h2', '', english ? localeText('Unsaved research draft',locale) : 'Несохранённый черновик исследования'); heading.id = 'pr-draft-dialog-title';
    const description = h('p', '', english
      ? localeText('Your research draft and selected sources are not saved. Stay to save or copy them, or leave and discard this draft.',locale)
      : 'Черновик исследования и выбранные источники не сохранены. Останьтесь, чтобы сохранить или скопировать их, либо перейдите и потеряете этот черновик.');
    const stay = button(english ? localeText('Keep editing',locale) : 'Продолжить работу');
    const leave = button(english ? localeText('Leave and discard draft',locale) : 'Перейти и потерять черновик');
    let finished = false;
    const finish = result => { if (finished) return; finished = true; dialog.close(); dialog.remove(); resolve(result); };
    stay.addEventListener('click', () => finish(false)); leave.addEventListener('click', () => finish(true));
    dialog.addEventListener('cancel', event => { event.preventDefault(); finish(false); });
    dialog.append(heading, description, stay, leave); document.body.append(dialog);
    try { dialog.showModal(); stay.focus(); } catch { dialog.remove(); resolve(false); }
  });
}

async function switchProfiles(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const link = event.currentTarget, destination = link.href;
  try {
    if (workspaceView?.hasUnsavedDraft?.() && !(await confirmDraftNavigation())) return;
    if (!(await persistQuestion())) return;
    const currentRoute = validRoute(location.hash);
    if (currentRoute) await notebook.setPreference(routeKey(profile), currentRoute);
    allowProfileLeave = true;
    const stand = spaceLinks.find(item => item.node === link)?.stand;
    if (stand) window.tosCosmos?.carry?.(stand.id);
    location.assign(destination);
  } catch {
    allowProfileLeave = false;
    status.textContent = english ? localeText('Could not save this profile before switching.',locale) : 'Не удалось сохранить состояние профиля перед переключением.';
  }
}

// A chosen language speaks once its catalog has come; of several chosen in a row, the last one speaks. Choosing
// again the language already speaking is the last choice too: a catalog still on its way is then let go.
let languageRequest=0;
async function setLanguage(value,{updateUrl=true}={}){
  value=resolveLocale(value,null);if(!value)return;
  const request=++languageRequest;
  if(value===locale)return;
  try{await loadLocale(value);}catch{return;}
  if(request!==languageRequest||value===locale)return;
  locale=value;english=copyLocale(locale)==='en';try{localStorage.setItem('tos.public-research.locale.v1',locale);}catch{};strings=stringsFor();document.documentElement.lang=locale;refreshProviderStatus();
  labelSpaces();
  if(questionLabel.firstChild?.nodeType===Node.TEXT_NODE)questionLabel.firstChild.nodeValue=strings.question;
  question.placeholder=strings.placeholder;
  saveState.textContent=questionTouched?(english?localeText('Your question has unsaved changes.',locale):'В вопросе есть несохранённые изменения.'):'';
  questionHistoryTitle.textContent=english?localeText('Previous questions',locale):'Предыдущие вопросы';
  resolveQuestionConflict.textContent=english?localeText('Keep this draft and load the saved question',locale):'Сохранить этот черновик и открыть сохранённый вопрос';
  if(questionHistory.open)void renderQuestionHistory();
  updatePublicEntryControls();
  if(updateUrl){const url=new URL(location.href);if(locale==='en')url.searchParams.delete('lang');else url.searchParams.set('lang',locale);history.replaceState(history.state,'',url);}
  setUiLanguage(locale);
  updatePageTitle();
  experience?.refreshLocale();cognitive?.refreshLocale();knowing?.refreshLocale();spaceView?.refreshLocale();workspaceView?.refreshLocale?.();agentBridge?.refreshLocale?.();actionLayer?.refreshLocale();
}

function mountJourneys(items, documentIds) {
  if (!Array.isArray(items)) return;
  const usable = items.filter(item => item && typeof item === 'object'
    && ['id', 'title', 'question', 'documentId', 'versionId', 'unitId'].every(key => typeof item[key] === 'string' && item[key].trim().length > 0 && item[key].length <= 2048)
    && documentIds.includes(item.documentId));
  if (!usable.length) return;
  const heading = h('h2', 'pr-journeys-title', english ? localeText('Reading paths',locale) : 'Показательные маршруты');
  journeys.setAttribute('aria-labelledby', 'pr-journeys-heading');
  heading.id = 'pr-journeys-heading';
  const list = h('div', 'pr-journey-list');
  for (const item of usable) {
    const card = h('article', 'pr-journey');
    const name = h('h3', '', item.title);
    const prompt = h('p', '', item.question);
    const details = h('details', 'pr-journey-details');
    details.append(h('summary', '', english ? localeText('Explore the question and voices',locale) : 'Развернуть вопрос и голоса'));
    const openPlace = async target => {
      try {
        if (!window.tosPublicResearch?.getQuestion().trim() && !(await window.tosPublicResearch?.setQuestion(item.question))) return;
        await window.tosPublicResearch?.open({documentId: target.documentId, versionId: target.versionId, unitId: target.unitId});
      } catch {
        status.textContent = english ? localeText('This reading path could not be opened.',locale) : 'Не удалось открыть этот маршрут чтения.';
      }
    };
    if (typeof item.readingHypothesis === 'string') {
      details.append(h('h4', '', english ? localeText('A reading to test',locale) : 'Чтение для проверки'), h('p', '', item.readingHypothesis));
    }
    if (typeof item.strongAlternative === 'string') {
      details.append(h('h4', '', english ? localeText('A strong alternative',locale) : 'Сильная альтернатива'), h('p', '', item.strongAlternative));
    }
    if (Array.isArray(item.steps)) {
      const steps = h('ol', 'pr-journey-steps');
      for (const step of item.steps) {
        const row = h('li', 'pr-journey-step');
        row.append(h('h4', '', step.title), h('small', 'pr-journey-voice', step.voice), h('p', '', step.prompt));
        const openStep = button(english ? localeText('Read the source',locale) : 'Прочитать источник', 'pr-journey-open');
        openStep.addEventListener('click', () => void openPlace(step));
        row.append(openStep); steps.append(row);
      }
      details.append(steps);
    }
    details.append(h('p', '', english
      ? localeText('Return to your question, select two exact grounds, and save your thesis with an objection in My research.',locale)
      : 'Вернитесь к своему вопросу: выберите два точных основания и сохраните тезис с возражением в «Моём исследовании».'));
    const open = button(english ? localeText('Start reading',locale) : 'Начать чтение', 'pr-journey-open');
    open.addEventListener('click', () => { details.open = true; void openPlace(item); });
    card.append(name, prompt, open, details);
    list.append(card);
  }
  journeys.replaceChildren(heading, list);
  journeys.hidden = false;
}

async function setQuestion(value) {
  if (typeof value !== 'string' || value.length > 4000) throw new TypeError('Question must be a string of at most 4000 characters.');
  if (value === question.value && !questionTouched) return true;
  question.value = value;
  questionTouched = true;
  questionSequence += 1;
  notifyQuestion();
  return persistQuestion();
}

async function openAddress(address) {
  const returnFocus = document.activeElement;
  if (!address || typeof address !== 'object' || Array.isArray(address)
    || Object.keys(address).some(key => !['documentId', 'versionId', 'unitId', 'revision', 'reference', 'snapshotRevision'].includes(key))
    || ['documentId', 'versionId'].some(key => typeof address[key] !== 'string' || !address[key].trim() || address[key].length > 2048)
    || ['unitId', 'revision'].some(key => address[key] !== undefined && (typeof address[key] !== 'string' || !address[key].trim() || address[key].length > 2048))
    || (address.snapshotRevision !== undefined && !/^[a-f0-9]{64}$/.test(address.snapshotRevision))
    || (address.reference !== undefined && (!address.reference || typeof address.reference !== 'object' || Array.isArray(address.reference)))) {
    throw new TypeError('Open requires documentId and versionId, with an optional exact unitId, revision, or reference.');
  }
  if (!(await persistQuestion())) return null;
  const target = {documentId: address.documentId, versionId: address.versionId};
  if (address.unitId !== undefined) target.unitId = address.unitId;
  if (address.revision !== undefined) target.revision = address.revision;
  if (address.reference !== undefined) target.reference = address.reference;
  if (address.snapshotRevision !== undefined) target.snapshotRevision = address.snapshotRevision;
  return entry?.open(target, {returnFocus}) ?? null;
}

async function restoreQuestion() {
  try {
    const savedQuestion = await notebook.getPreference(QUESTION_KEY);
    questionExpected = savedQuestion;
    if (!appDisposed && !questionTouched && typeof savedQuestion === 'string') question.value = savedQuestion;
    resolveQuestionReady(true);
  } catch {
    resolveQuestionReady(false);
    saveState.textContent = english ? localeText('Notebook storage is unavailable. Your question may not persist.',locale) : 'Блокнот недоступен. Вопрос может не сохраниться.';
  }
}

async function start() {
  if(appDisposed)return;
  const provider = createRetainedPublicCorpusProvider({baseUrl: `${import.meta.env.BASE_URL}public-corpus/`, profile: corpusProfile(profile), fetch: globalThis.fetch.bind(globalThis)});
  if(document.documentElement.dataset.siteTheme!=='noon')warmFog();
  const manifestPromise=provider.describe().catch(() => null);
  // Share this attempt even if it fails before the manifest or rules arrive.
  const bonsaiPromise=loadBonsai(profile);
  const publicSpacePromise=Promise.all([manifestPromise,initializePublicReaderRules()])
    .then(([manifest])=>createPublicSpace({profile,provider,manifest,bonsaiPromise}));
  const [manifest,publicSpace] = await Promise.all([
    manifestPromise,
    publicSpacePromise,
    restoreQuestion(),
    bonsaiPromise,
  ]);
  if(appDisposed)return;
  // Yield after hashing and indexing so that input can reach the flight
  // between preparation of the library and construction of the map.
  await yieldToPage();
  if(appDisposed)return;
  const profileInfo = manifest?.profiles?.[profile];
  const corpusInfo = manifest?.profiles?.[corpusProfile(profile)];
  const activeRoute = validRoute(location.hash);
  if(appDisposed)return;
  if (location.hash !== (activeRoute ?? '')) history.replaceState(history.state, '', `${location.pathname}${location.search}${activeRoute ?? ''}`);
  entry = mountCorpusEntry({root: readerRoot, provider, notebook, toolbar, locale: () => locale, onUiLocaleChange:setLanguage, route: true, dbName: DB_NAME,
    onLibraryRequest:()=>spaceView?.openCollection(),
    onReturnFocusFallback:()=>spaceView?.restoreFocus?.(),
    onReadingLocation(address) {
      const saved = validRoute(encodeReadingRoute(address));
      if (saved) void notebook.setPreference(routeKey(profile), saved).catch(() => {
        saveState.textContent = english ? localeText('Could not save this reading position.',locale) : 'Не удалось сохранить это место чтения.';
      });
    }});
  entry.opener.disabled = true;
  const narrowReader=readerRoot.querySelector('.corpus-open-narrow');if(narrowReader)narrowReader.disabled=true;
  window.tosPublicResearch = Object.freeze({profile, getQuestion: () => question.value, setQuestion, ensureCurrentQuestion,
    refreshQuestion, subscribeQuestion(listener) { questionListeners.add(listener); return () => questionListeners.delete(listener); },
    open: openAddress, openLibrary:()=>entry.open(), reader: entry.reader, provider, notebook: entry.notebook,
    get acts(){return actJournal;},
    // The application's own layer (access/app) reaches the desk and the palette through these, never their insides.
    get desk(){return actDesk??null;}, get actions(){return actionLayer??null;}});
  publicOwners = createPublicResearchOwners();
  spaceView = await mountPublicResearchSpace({host:readerRoot,header,profile,locale:()=>locale,library:publicSpace.library,
    bindings:publicSpace.bindings,documentBindings:publicSpace.documentBindings,groundTargets:publicSpace.groundTargets,routeGroundTargets:publicSpace.routeGroundTargets,graphPredecessors:publicSpace.graphPredecessors,api:window.tosPublicResearch,
    addToQuestion:(range,options)=>agentBridge.addGround(range,options),
    workspace:publicOwners.workspace,shelf:publicOwners.shelf,question:questionLabel,saveState,status,journeys:profileInfo?.journeys??[],index:publicSpace.index,controlPrefs});
  if(appDisposed){spaceView.destroy();return;}
  // A frame before the toolbar, reading column and restored camera are
  // in place would measure and paint every label twice.
  spaceView.coverMap(true);
  await yieldToPage();
  if(appDisposed)return;
  saveState.after(resolveQuestionConflict, questionHistory);
  header.addEventListener('public-space-locale',onPublicSpaceLocale);
  agentBridge = mountPublicAgentBridge({root:spaceView.agentRoot, questionLabel, api:window.tosPublicResearch, notebook:entry.notebook,
    workspace:publicOwners.workspace, shelf:publicOwners.shelf, locale:()=>locale});
  workspaceView = mountPublicWorkspaceView({root:spaceView.workspaceRoot, api:window.tosPublicResearch, notebook:entry.notebook,
    workspace:publicOwners.workspace, shelf:publicOwners.shelf, locale:()=>locale,
    graphSpaceContext:{profile,libraryFingerprint:publicSpace.library.fingerprint,pristineGraphs:spaceView.pristineGraphs,reload:()=>window.location.reload()}});
  workspaceView.connectAgentBridge(agentBridge);
  // The learning mode is the sky opened by the person's own links; a stand offers it once it has that sky.
  const learning=profile==='zarathustra';
  experience=mountResearchExperience({root:readerRoot,header,profile,locale:()=>locale,index:publicSpace.index,space:spaceView,api:window.tosPublicResearch,notebook:entry.notebook,learning,onTitleChange:updatePageTitle,
    onCognitive:detail=>{if(cognitive)void cognitive.record(detail.action,detail).catch(error=>console.error('Research event',error));}});
  if(libraryLink)header.querySelector('.rb-menu')?.append(libraryLink,githubLink);
  // The agent session lives in the sky's journal.
  knowing=learning?mountKnowing({root:experience.cognitiveRoot,index:publicSpace.index,locale:()=>locale,notebook:entry.notebook,profile,fragments:spaceView.fragments,getSession:()=>cognitive,
    onOpenReference:id=>{experience.open(id);experience.setMode('reference');},onOpenSpace:id=>{experience.open(id);experience.setMode('original');},
    onChange:value=>spaceView?.actions?.setOwnSkyState?.(value)}):null;
  if(knowing)spaceView.markTerms?.(experience.cognitiveRoot);
  cognitive=mountCognitiveSession({root:knowing?.agentRoot??experience.cognitiveRoot,notebook:entry.notebook,index:publicSpace.index,api:window.tosPublicResearch,locale:()=>locale,profile,workspace:publicOwners.workspace,onHelpChange:value=>knowing?.setHelpLevel(value),getSelection:()=>experience.getState(),versionContext:experience.versionContext,isActive:()=>experience.getState().mode==='cognitive',onOpen:(id,options)=>experience.open(id,options)});
  // The person's bridge serves this page from their own machine and keeps the journal; otherwise the browser does.
  actJournal=openActJournal({browser:()=>createActJournal({store:openActStore()})});
  stopWorkspaceMirror=publicOwners.workspace?mirrorWorkspace(publicOwners.workspace,actJournal,{sessionId:'local'}):null;
  pageAgent=connectResearchPage({index:publicSpace.index,space:spaceView,experience,session:cognitive,api:window.tosPublicResearch,workspace:publicOwners.workspace,acts:actJournal,actTier:()=>actDesk?.tier()??'propose',viewState:()=>actionLayer?.context()??null,viewControl:()=>actionLayer,controlKeys:()=>controlPrefs?.get?.().keys,locale:()=>locale});
  actionLayer=mountActionLayer({shell:spaceView.root,header,space:spaceView,experience,registry:pageAgent.registry,acts:actJournal,api:window.tosPublicResearch,locale:()=>locale,controls:controlPrefs});
  actDesk=mountActDesk({shell:spaceView.root,actionLayer,space:spaceView,acts:actJournal,registry:pageAgent.registry,api:window.tosPublicResearch,locale:()=>locale,profile});
  // At the person's bridge, links accepted at the desk reach the map once the bonsai's applier writes them (TOS-D-0089).
  stopAcceptedLinks=mountAcceptedLinks({profile,library:publicSpace.library,space:spaceView,acts:actJournal});
  const placeOf=()=>{
    if(location.hash)return location.href;
    return actionLayer.linkTo(actionLayer.currentTarget());
  };
  mountAndroidSurface({stand:profile,getAddress:placeOf});
  // The world of the site's own address lays its path and chooses the next step from the places walked (TOS-D-0100).
  keepPlace(profile,placeOf);
  saveCamera=rememberCamera();
  mountWorldDoor({href:homeUrl});
  workspaceView?.render();
  if (manifest && corpusInfo) {
    const workCount = publicCorpusWorkCount(profile, manifest);
    corpusWorkCount=workCount;refreshProviderStatus();
    entry.opener.disabled = false;
    readerRoot.querySelector('.corpus-open-narrow')?.removeAttribute('disabled');
  } else {
    corpusWorkCount=false;refreshProviderStatus();
    entry.opener.disabled = true;
    readerRoot.querySelector('.corpus-open-narrow')?.setAttribute('disabled','');
  }
  // A first projection is enough to start the arrival. The optional tools
  // can load after that paint on both web and Android.
  spaceView.coverMap(false);
  await new Promise(resolve=>requestAnimationFrame(()=>window.setTimeout(resolve,0)));
  if(appDisposed)return;
  if(publicEntryEnabled)document.documentElement.dataset.ready='true';
  // Parsing and mounting optional tools during the convergence used to
  // steal its first frames. A held flight can wait for the reader too.
  await window.tosCosmos?.done(spaceView);
  if(appDisposed)return;
  // The Tree's shell (TOS-D-0098): the strip, its keys, the sound and F1, the same on every page of the Tree.
  if(!androidBuild)void import('../shell/shell.mjs').then(({mountTreeShell})=>appDisposed?null:mountTreeShell({acts:actJournal,desk:actDesk,locale:()=>locale})).catch(error=>console.error('Tree shell',error));
  const {mountSecondaryResearchSurfaces}=await import('./secondary-surfaces.mjs').catch(error=>{
    console.error('Secondary research tools unavailable',error);return {};
  });
  if(appDisposed||!mountSecondaryResearchSurfaces)return;
  const surfaces=mountSecondaryResearchSurfaces({shell:spaceView.root,actionLayer,acts:actJournal,actDesk,space:spaceView,registry:pageAgent.registry,experience,api:window.tosPublicResearch,locale:()=>locale,profile,
    getSession:()=>cognitive?.context?.()?.session_id??null,exportWork:()=>workspaceView?.exportAll?.()});
  ({branches,talk,returnGateway,skyAgents,highlight,heldView,skyWindow,agentField,offline,agentsBoard,collector,deviceHandoff,workplaces,mediaWall,researchTrail}=surfaces);
}

// Keep the camera in this tab. An incoming shared link, new revision or
// different target always uses the view chosen by that address.
function rememberCamera(){
  const sky=spaceView.sky?.();
  if(!sky?.capturePose)return;
  const key='tos.map.camera.v1.'+profile;
  const frame=()=>JSON.stringify([spaceView.index?.revision,spaceView.actions.lens(),spaceView.actions.routeState(),
    actionLayer.currentTarget().id,experience.getState().mode,location.hash]);
  try{
    const nav=performance.getEntriesByType('navigation')[0]?.type;
    const prior=nav==='back_forward'?history.state?.mapCamera:null;
    const saved=prior??((window.tosCosmos?.handoff||nav==='reload'||nav==='back_forward')?JSON.parse(sessionStorage.getItem(key)):null);
    if(saved?.frame===frame()){
      if(saved.w===innerWidth&&saved.h===innerHeight)sky.restorePose(saved.pose);
      else{
        const {yaw,pitch,zoom,pan}=saved.pose;
        sky.lookAt({yaw,pitch,zoom,pan:{x:pan[0]*innerWidth/saved.w,y:pan[1]*innerHeight/saved.h}});
      }
    }
  }catch{} // Denied storage or a stale pose leaves the natural fit intact.
  // Reading innerWidth on pagehide can force layout of the departing
  // graph. The viewport of a settled pose is valid until the next resize.
  let lastPose,viewport;
  function save(){
    if(appDisposed)return;
    try{
      if(!viewport){
        viewport={w:innerWidth,h:innerHeight};
        window.addEventListener('resize',()=>{viewport=null;},{once:true});
      }
      const mapCamera={frame:frame(),pose:sky.capturePose(),...viewport};
      const serialized=JSON.stringify(mapCamera);
      if(serialized===lastPose&&history.state?.mapCamera)return;
      sessionStorage.setItem(key,serialized);
      history.replaceState({...history.state,mapCamera},'');
      lastPose=serialized;
    }catch{}
  }
  // Save settled moves, then capture one final target before teardown if
  // the reader left while the camera was still approaching it.
  // Replacing history can flush layout. Wait until the settled frame has
  // been presented, with an immediate final save on pagehide.
  let pending;
  sky.onRest?.(()=>{clearTimeout(pending);pending=setTimeout(save,0);});
  return ()=>{clearTimeout(pending);save();};
}

const onPublicSpaceLocale=event=>setLanguage(event.detail?.locale);
const onSwitchProfile=event=>void switchProfiles(event);
function disposeApp() {
  if(appDisposed)return;
  appDisposed=true;clearTimeout(saveTimer);window.tosCosmos?.reset?.();window.tosShell?.dispose();
  for(const node of leaveLinks())node.removeEventListener('click',onSwitchProfile);
  header.removeEventListener('public-space-locale',onPublicSpaceLocale);
  question.removeEventListener('input',scheduleQuestionSave);
  window.removeEventListener('pagehide',onPageHide);
  window.removeEventListener('beforeunload',onBeforeUnload);
  branches?.destroy();
  talk?.destroy();
  returnGateway?.destroy();
  skyAgents?.destroy();
  highlight?.destroy();
  heldView?.destroy();
  skyWindow?.destroy();
  agentField?.destroy();
  offline?.destroy();
  agentsBoard?.destroy();
  collector?.destroy();
  deviceHandoff?.destroy();
  workplaces?.destroy();
  mediaWall?.destroy();
  researchTrail?.destroy();
  actDesk?.destroy();
  actionLayer?.destroy();
  pageAgent?.destroy();
  void stopWorkspaceMirror?.();stopAcceptedLinks?.();
  actJournal?.dispose();
  cognitive?.destroy();
  knowing?.destroy();knowing=null;
  experience?.destroy();
  agentBridge?.destroy();
  workspaceView?.destroy();
  spaceView?.destroy();
  delete window.tosPublicResearch;
  void persistQuestion().finally(() => Promise.resolve(entry?.destroy()).finally(() => notebook.close()));
}
function onPageHide(event) {
  saveCamera?.();
  if (event.persisted) allowProfileLeave = false;
  else {
    // Detach once before disposing thousands of labels. A page retained
    // by history must instead keep its complete live projection.
    readerRoot.remove();
    disposeApp();
  }
}
function onBeforeUnload(event) {
  if (allowProfileLeave) { allowProfileLeave = false; return; }
  if (questionTouched || workspaceView?.hasUnsavedDraft?.()) { event.preventDefault(); event.returnValue = ''; }
}
for(const node of leaveLinks())node.addEventListener('click',onSwitchProfile);
window.addEventListener('pagehide',onPageHide);
window.addEventListener('beforeunload',onBeforeUnload);
question.addEventListener('input', scheduleQuestionSave);
resolveQuestionConflict.addEventListener('click', () => void retainQuestionDraftAndRefresh());
questionHistory.addEventListener('toggle', () => { if(questionHistory.open)void renderQuestionHistory(); });
if(import.meta.hot)import.meta.hot.dispose(disposeApp);

void start().catch(error => {
  console.error('Public reader startup failed',error);
  if (publicEntryEnabled && !document.dispatchEvent(new CustomEvent('tos-entry-failed', {cancelable: true, detail: {error}}))) return;
  const message = h('p', 'pr-error', english ? localeText('The reader could not start. Reload the page to try again.',locale) : 'Не удалось запустить читатель. Перезагрузите страницу.');
  readerRoot.append(message);
  window.tosCosmos?.done();
});
