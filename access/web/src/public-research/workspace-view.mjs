import {androidBuild,downloadText} from '../platform/android.mjs';
import {localeText,localeLabels,copyLocale} from './locale.mjs';
import {createBrowserResearchWorkspace} from '../research-workspace-rust.ts';
import {createCorpusNotebook} from '../corpus-reader/notebook.mjs';
import {referenceKey, validateReference} from '../corpus-reader/model.mjs';
import {createResearchShelfStore} from '../research-shelf/storage.mjs';
import {describeSourceLocator, ensureSourceRecord, resolveSourceLocator} from './source-address.mjs';
import {createCompareAndSwapPersistence} from './workspace-persistence.mjs';
import {applyGraphSpace, exportGraphSpace, graphKeyInfo, inspectGraphSpace, shouldReloadImportedGraph, validateGraphSpace} from './graph-transfer.mjs';
import './workspace-view.css';
import {isEnglish, kindLabel, actionLabel, proposalDisplay, hypothesisTitle, researchQuestionLine, displayPublicError, workspaceConflictLabel} from './presentation-i18n.mjs';

export const PUBLIC_WORKSPACE_SCHEMA = 'tos.public_research.personal_workspace.v1';
export const PUBLIC_WORKSPACE_VERSION = 1;
export const THOUGHT_DRAFT_SCHEMA = 'tos.public_research.thought_draft.v1';
export const WORKSPACE_KEY = 'tos-research-workspace-v1';
const MAX_EXPORT_BYTES = 12_000_000;
const MAX_NOTE_TEXT = 4_000;
const OBJECTION_PREFIX = 'Objection to thesis: ';
const REVISION_PREFIX = 'Revises earlier thesis: ';
const MAX_OBJECTION_TEXT = MAX_NOTE_TEXT - OBJECTION_PREFIX.length;
const MAX_REVISION_TEXT = MAX_NOTE_TEXT - REVISION_PREFIX.length;
const thoughtTitle = value => value.slice(0, 512).replace(/[\uD800-\uDBFF]$/, '');
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const only = (value, fields) => object(value) && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
const makeId = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`;
const el = (tag, className = '', value) => { const node = document.createElement(tag); if (className) node.className = className; if (value !== undefined) node.textContent = value; return node; };
const btn = (label, className = '') => { const node = el('button', className, label); node.type = 'button'; return node; };
const json = value => JSON.stringify(value);
const equal = (left, right) => json(left) === json(right);

export function createPublicResearchOwners() {
  const workspace = createBrowserResearchWorkspace({persistence: createCompareAndSwapPersistence(globalThis.localStorage, WORKSPACE_KEY)});
  const shelf = createResearchShelfStore();
  return {workspace, shelf};
}

function labels(locale) {
  return (copyLocale(locale() || 'ru')==='en') ? localeLabels({
    heading: 'My research', intro: 'Your questions and interpretations stay personal. Every source link reopens its exact text version. A manual-entry label does not verify that the author is human.',
    thesis: 'Thesis', objection: 'Objection', revision: 'Reply or revised thesis', grounds: 'Exact grounds', save: 'Save this thought',
    replyGrounds: 'Reply · exact grounds', chooseReplyGrounds: 'Choose at least one exact source for the reply.',
    replyGroundsHint: 'Choose the passages supporting this reply; sources are not inherited automatically.',
    empty: 'No personal hypotheses yet.', proposals: 'Source-linked proposals', history: 'Recent workspace history', graph: 'My research links',
    source: 'Exact source', open: 'Open exact text', review: 'Local proposal · pending review · not canon', summary: 'Research summary; the exact sources for each part are available in My research.',
    export: 'Export complete research', exportDraft: 'Export unsaved workspace state', exportForm: 'Export thought form', importForm: 'Import thought form', import: 'Import complete research', preview: 'Review import', apply: 'Apply available imports',
    add: 'Add selected passage', question: 'Question', pick: 'Open the reader, select a passage, and add it here. A thesis needs at least two exact grounds.', graphSpace: 'Tree graphs and layout',
    noProposal: 'No proposals yet.', emptyGrounds: 'Select exact passages above before saving.', undo: 'Undo research action', redo: 'Redo research action',
  },locale) : {
    heading: 'Моё исследование', intro: 'Ваши вопросы и выводы остаются личными. Каждая ссылка открывает точную версию текста. Метка ручного ввода не удостоверяет, что автор — человек.',
    thesis: 'Тезис', objection: 'Возражение', revision: 'Ответ или пересмотренный тезис', grounds: 'Точные основания', save: 'Сохранить эту мысль',
    replyGrounds: 'Ответ · точные основания', chooseReplyGrounds: 'Выберите хотя бы один точный источник для ответа.',
    replyGroundsHint: 'Выберите фрагменты, подтверждающие ответ: источники не наследуются автоматически.',
    empty: 'Личных гипотез пока нет.', proposals: 'Предложения с источниками', history: 'Последние действия', graph: 'Связи моего исследования',
    source: 'Точный источник', open: 'Открыть точный текст', review: 'Личное предложение · ожидает проверки · не канон', summary: 'Конспект исследования; точные источники каждой части доступны в разделе «Моё исследование».',
    export: 'Экспорт полного исследования', exportDraft: 'Экспорт несохранённого исследования', exportForm: 'Экспорт формы мысли', importForm: 'Импорт формы мысли', import: 'Импорт полного исследования', preview: 'Проверить импорт', apply: 'Применить доступный импорт',
    add: 'Добавить выбранный фрагмент', question: 'Вопрос', pick: 'Откройте чтение, выберите место и добавьте его здесь. Для тезиса нужны два точных основания.', graphSpace: 'Графы Древа и раскладка',
    noProposal: 'Предложений пока нет.', emptyGrounds: 'Перед сохранением выберите точные фрагменты.', undo: 'Отменить действие исследования', redo: 'Вернуть действие исследования',
  };
}

/** A separate form draft never masquerades as a complete research packet. */
export function validateThoughtDraft(value) {
  if (!only(value, ['schema','version','exportedAt','question','fields','sources','selections'])
    || value.schema !== THOUGHT_DRAFT_SCHEMA || value.version !== 1 || typeof value.exportedAt !== 'string' || !Number.isFinite(Date.parse(value.exportedAt))
    || typeof value.question !== 'string' || value.question.length > 4_000 || !only(value.fields, ['thesis','objection','revision'])
    || !Array.isArray(value.sources) || value.sources.length > 8 || !only(value.selections, ['grounds','objection','revision'])) throw new TypeError('The thought form draft is invalid.');
  for (const [name, limit] of [['thesis',MAX_NOTE_TEXT],['objection',MAX_OBJECTION_TEXT],['revision',MAX_REVISION_TEXT]])
    if (typeof value.fields[name] !== 'string' || value.fields[name].length > limit) throw new TypeError('A thought form field is invalid.');
  const ids = new Set();
  for (const source of value.sources) {
    if (!object(source) || typeof source.id !== 'string' || !source.id || ids.has(source.id)) throw new TypeError('A thought form source id is invalid.');
    ids.add(source.id);
  }
  for (const name of ['grounds','objection','revision']) {
    const selected = value.selections[name];
    if (!Array.isArray(selected) || new Set(selected).size !== selected.length || selected.some(id => !ids.has(id))) throw new TypeError('A thought form source selection is invalid.');
  }
  return value;
}

export function workspaceEmpty(packet) {
  return !packet.selected_lens && !packet.excluded_edge_ids?.length && !packet.route_snapshots?.length
    && !packet.hypotheses?.length && !packet.proposals?.length && !packet.notes?.length && !packet.journal?.length;
}

function ownerConflicts(current, incoming, owner) {
  const conflicts = [];
  const by = (rows, key) => new Map((rows || []).map(row => [row[key], row]));
  if (owner === 'workspace') {
    const currentRows = current;
    if (equal(currentRows, incoming)) return conflicts;
    if (workspaceEmpty(incoming)) return conflicts;
    if (workspaceEmpty(currentRows)) return conflicts;
    conflicts.push('The current research workspace is non-empty and differs from this packet.');
    return conflicts;
  }
  const records = by(current.records, 'id');
  for (const item of incoming.records || []) if (records.has(item.id) && !equal(records.get(item.id), item)) conflicts.push(`shelf record: ${item.id}`);
  const collections = by(current.collections, 'id');
  for (const item of incoming.collections || []) if (collections.has(item.id) && !equal(collections.get(item.id), item)) conflicts.push(`shelf collection: ${item.id}`);
  return conflicts;
}

/** Keep each existing notebook record and select only equal or new incoming records. */
export function planNotebookImport(current, incoming) {
  const packet = {...incoming}, counts = {}, conflicts = [];
  for (const [name, key] of [['notes', 'id'], ['readings', 'slot'], ['preferences', 'key']]) {
    const existing = new Map((current[name] || []).map(item => [item[key], item]));
    const tally = {added: 0, equal: 0, skipped: 0};
    packet[name] = (incoming[name] || []).filter(item => {
      if (!existing.has(item[key])) { tally.added++; return true; }
      if (equal(existing.get(item[key]), item)) { tally.equal++; return true; }
      tally.skipped++; conflicts.push(`${name}: ${item[key]}`); return false;
    });
    counts[name] = tally;
  }
  return {packet, counts, conflicts};
}

/** Count actual additions, not owners whose packets merely happen to match. */
export function importAvailability({incoming,current,conflicts,notebookPlan,graph}) {
  const c = notebookPlan.counts;
  const notebook = c.notes.added + c.readings.added + c.preferences.added;
  const shelf = conflicts.shelf.length ? 0 : ['records','collections'].reduce((sum,kind) => {
    const present = new Set(current.shelf[kind].map(item => item.id));
    return sum + incoming.shelf[kind].filter(item => !present.has(item.id)).length;
  }, 0);
  const workspace = !conflicts.workspace.length && !workspaceEmpty(incoming.workspace) && !equal(current.workspace,incoming.workspace) ? 1 : 0;
  const graphRecords = graph.addable;
  return {notebook,shelf,workspace,graph:graphRecords,total:notebook+shelf+workspace+graphRecords};
}

/** Undo or redo a just-saved thought as one UI action while its group is current. */
export function changeResearchHistory(workspace, direction, group) {
  if (!['undo', 'redo'].includes(direction)) throw new TypeError('Unknown research history action.');
  const expectedState = direction === 'undo' ? 'applied' : 'undone';
  const grouped = group?.state === expectedState && group.revision === workspace.summary().revision;
  const steps = grouped ? group.actions : 1;
  let changed = 0;
  for (let index = 0; index < steps; index++) {
    if (!workspace[direction]()) break;
    changed++;
  }
  const complete = grouped && changed === steps;
  return {changed, grouped:complete, group:complete
    ? {...group, state:direction === 'undo' ? 'undone' : 'applied', revision:workspace.summary().revision} : null};
}

/** Read an explicit proposal target, or label the deterministic legacy agent pattern as inferred. */
export function proposalResponseTarget(proposal, proposals) {
  const explicit = proposals.find(item => item.id === proposal.targetId);
  if (explicit) return {proposal:explicit, inferred:false};
  if (proposal.actorOrigin !== 'agent' || !proposal.id.startsWith('agent-')
    || !proposal.id.endsWith('-objection') || !/^Objection:/i.test(proposal.statement)) return null;
  const legacy = proposals.find(item => item.id === proposal.id.slice(0, -'-objection'.length)
    && item.actorOrigin === 'agent' && item.parentHypothesisId === proposal.parentHypothesisId);
  return legacy ? {proposal:legacy, inferred:true} : null;
}

export async function validateAggregate(value) {
  const baseFields = ['schema', 'version', 'exportedAt', 'notebook', 'workspace', 'shelf'];
  const fields = object(value) && Object.hasOwn(value, 'graphSpace') ? [...baseFields, 'graphSpace'] : baseFields;
  if (!only(value, fields)
    || value.schema !== PUBLIC_WORKSPACE_SCHEMA || value.version !== PUBLIC_WORKSPACE_VERSION
    || typeof value.exportedAt !== 'string' || !Number.isFinite(Date.parse(value.exportedAt))) throw new TypeError('Unsupported complete research packet.');
  const graphSpace = validateGraphSpace(value.graphSpace);
  const workspace = createBrowserResearchWorkspace({persistence: false});
  let checkedWorkspace;
  try { workspace.importPacket(json(value.workspace)); checkedWorkspace = JSON.parse(workspace.exportPacket()); }
  finally { workspace.dispose(); }
  const notebook = createCorpusNotebook({indexedDB: null, dbName: 'tos-public-research-import-check-v1'});
  let checkedNotebook;
  try { await notebook.importPacket(value.notebook); checkedNotebook = await notebook.exportPacket(); }
  finally { await notebook.close(); }
  const shelf = createResearchShelfStore({adapter: 'memory'});
  let checkedShelf;
  try { await shelf.import(value.shelf); checkedShelf = await shelf.exportPacket(); }
  finally { await shelf.close(); }
  const result = {schema: PUBLIC_WORKSPACE_SCHEMA, version: PUBLIC_WORKSPACE_VERSION,
    exportedAt: new Date(value.exportedAt).toISOString(), notebook: checkedNotebook, workspace: checkedWorkspace, shelf: checkedShelf,
    ...(graphSpace ? {graphSpace} : {})};
  if (new TextEncoder().encode(json(result)).byteLength > MAX_EXPORT_BYTES) throw new TypeError('The complete research packet exceeds 12 MB.');
  return result;
}

async function sourceFingerprint(locators) {
  const bytes = new TextEncoder().encode(JSON.stringify([...new Set(locators)].sort()));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return `sha256:${[...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('')}`;
}

const toRefs = sources => sources.map(source => {
  if (!source || typeof source !== 'object') throw new TypeError('An exact source selection is invalid.');
  const reference = validateReference(source.reference);
  return {reference, key: referenceKey(reference), source};
});

const stepPrefixes = {thesis:'', objection:OBJECTION_PREFIX, revision:REVISION_PREFIX};
export const stepLimit = role => MAX_NOTE_TEXT - stepPrefixes[role].length;

function currentWorkspace(workspace) {
  if (!workspace.persistenceEnabled?.()) return;
  const stored = globalThis.localStorage.getItem(WORKSPACE_KEY);
  if (workspace.persistenceError() || (stored !== null && stored !== workspace.exportPacket())) {
    throw Object.assign(new Error('The research workspace changed in another tab.'), {code:'workspace-conflict'});
  }
}

// Prepare all references before touching the journal. The old form submits
// one chain. A reader can also respond later to a specific step of a chain.
export async function saveGroundedSteps({api, workspace, shelf, steps, current=()=>true}) {
  currentWorkspace(workspace);
  const refs = new Map();
  const prepared = steps.map(({role, body, title, sources, ...step})=>{
    if (!Object.hasOwn(stepPrefixes, role) || !body.trim() || body.length > stepLimit(role) || !sources.length) {
      throw new TypeError('A grounded step needs a claim and a source.');
    }
    const keys = new Set();
    for (const item of toRefs(sources)) {
      refs.set(item.key, item);
      keys.add(item.key);
    }
    return {...step, role, body:body.trim(), title, keys};
  });
  for (const {reference, key} of refs.values()) {
    const result = await api.provider.resolve({reference});
    if (result.status !== 'exact' || referenceKey(result.reference) !== key) {
      throw new Error('Cannot save stale source references.');
    }
  }
  const locators = new Map();
  for (const {key, reference, source} of refs.values()) {
    locators.set(key, await ensureSourceRecord(shelf, reference, source.title));
  }
  for (const step of prepared) {
    step.sourceRefs = [...step.keys].map(key=>locators.get(key));
    step.dataFingerprint = await sourceFingerprint(step.sourceRefs);
  }

  let previous;
  for (const {role, body, title, targetId, parentId, sourceRefs, dataFingerprint} of prepared) {
    currentWorkspace(workspace);
    if (!current()) throw new Error('The draft changed while its sources were being checked.');
    const id = makeId(role), fromId = parentId || previous;
    const label = role==='objection' ? 'Objection: ' : role==='revision' ? 'Reply or revised thesis: ' : '';
    const link = role==='thesis' ? {kind:'interpretation', targetId:id} : {kind:'relation', fromId, toId:id};
    workspace.addGroundedHypothesis({id, kind:'interpretation', title:thoughtTitle(title || label+body), body, targetId}, {
      id:makeId(fromId ? role+'-link' : 'ground'), parentHypothesisId:id, ...link, statement:stepPrefixes[role]+body,
      sourceRefs, evidenceRefs:sourceRefs, confidencePosture:{value:'unknown', meaning:'maker_declared_uncertainty_not_truth_probability'},
      actorOrigin:'human', basePageRevision:0, baseWorkspaceRevision:workspace.summary().revision, dataFingerprint,
    });
    currentWorkspace(workspace);
    previous = id;
  }
  return previous;
}

/** Check generated proposal statements before saving the thought to its existing owners. */
export async function savePublicThought({thesis, grounds, objection, objectionSources, revision, revisionSources, api, workspace, shelf, notebook, labels: t}) {
  const inputText = (value, limit, field) => {
    if (typeof value !== 'string') throw new TypeError(`${field} must be text.`);
    const checked = value.trim();
    if (checked.length > limit) throw new TypeError(`${field} must contain at most ${limit} characters.`);
    return checked;
  };
  const claim = inputText(thesis, MAX_NOTE_TEXT, 'The thesis');
  const objectionText = inputText(objection, MAX_OBJECTION_TEXT, 'The objection');
  const revisionText = inputText(revision, MAX_REVISION_TEXT, 'The revision');
  if (!claim) throw new TypeError('The thesis must not be empty.');
  if (!Array.isArray(grounds) || grounds.length < 2) throw new TypeError(t().pick);
  if (objectionText && (!Array.isArray(objectionSources) || objectionSources.length < 1)) throw new TypeError('Choose an exact source for the objection.');
  if (revisionText && revisionSources !== undefined && (!Array.isArray(revisionSources) || revisionSources.length < 1)) {
    throw Object.assign(new TypeError('Choose an exact source for the reply.'), {code:'missing-reply-source'});
  }

  const objectionStatement = objectionText ? `${OBJECTION_PREFIX}${objectionText}` : '';
  const revisionStatement = revisionText ? `${REVISION_PREFIX}${revisionText}` : '';
  for (const [field, value] of [['the thesis proposal', claim], ['the objection proposal', objectionStatement], ['the revision proposal', revisionStatement]]) {
    if (value.length > MAX_NOTE_TEXT) throw new TypeError(`${field} exceeds the 4,000-character workspace statement limit.`);
  }
  const groundRefs = toRefs(grounds), objectionRefs = objectionText ? toRefs(objectionSources) : [];
  // Existing programmatic callers without the new argument keep their old
  // fallback; the UI always supplies an explicit selection for a reply.
  const revisionRefs = revisionText ? (revisionSources === undefined
    ? (objectionRefs.length ? objectionRefs : groundRefs) : toRefs(revisionSources)) : [];
  const describeRefs = refs => refs.map(({reference,source}) => {
    const {start,end} = reference.selector;
    return [source.title || reference.unitId, source.versionLabel || reference.versionId,
      end > start ? `${start}–${end}` : reference.unitId].filter(Boolean).join(' · ');
  }).join('; ');
  const summaryLabel = t().summary || 'Research summary; exact sources for each part are available in My research.';
  const sourceLabel = t().source || 'Exact source';
  const noteText = `${summaryLabel}\n\n${t().thesis}: ${claim}\n${sourceLabel}: ${describeRefs(groundRefs)}`
    + (objectionText ? `\n\n${t().objection}: ${objectionText}\n${sourceLabel}: ${describeRefs(objectionRefs)}` : '')
    + (revisionText ? `\n\n${t().revision}: ${revisionText}\n${sourceLabel}: ${describeRefs(revisionRefs)}` : '');
  await saveGroundedSteps({api, workspace, shelf, steps:[
    {role:'thesis', body:claim, title:`${api.getQuestion().trim() || t().thesis}: ${claim}`, sources:grounds},
    ...(objectionText ? [{role:'objection', body:objectionText, sources:objectionSources}] : []),
    ...(revisionText ? [{role:'revision', body:revisionText, sources:revisionRefs.map(item=>item.source)}] : []),
  ]});
  for (const item of groundRefs) await notebook.putNote({id: makeId('research-ground'), kind: 'note', reference: item.reference,
    quote: item.source.quote || undefined, text: noteText});
}

export function mountPublicWorkspaceView({root, api, notebook, workspace, shelf, locale = () => 'ru', graphSpaceContext = null} = {}) {
  if (!root || !api || !notebook || !workspace || !shelf) throw new TypeError('The personal workspace needs the shared Rust workspace, notebook, and shelf owners.');
  const t = () => labels(locale);
  const section = el('details', 'pr-workspace'); section.setAttribute('aria-labelledby', 'pr-workspace-title');
  const title = el('summary', 'pr-workspace-title', t().heading); title.id = 'pr-workspace-title';
  const intro = el('p', 'pr-workspace-intro', t().intro);
  const toolbar = el('div', 'pr-workspace-toolbar');
  const undo = btn(t().undo, 'pr-workspace-button'); const redo = btn(t().redo, 'pr-workspace-button');
  const addSource = btn(t().add, 'pr-workspace-button'); addSource.disabled = true;
  const exportButton = btn(t().export, 'pr-workspace-button pr-workspace-primary');
  const draftExportButton = btn(t().exportDraft, 'pr-workspace-button'); draftExportButton.hidden = true;
  const exportFormButton = btn(t().exportForm, 'pr-workspace-button');
  const importFormButton = btn(t().importForm, 'pr-workspace-button');
  const importFormFile = document.createElement('input'); importFormFile.type = 'file'; importFormFile.accept = 'application/json,.json'; importFormFile.hidden = true;
  const importButton = btn(t().import, 'pr-workspace-button');
  const importFile = document.createElement('input'); importFile.type = 'file'; importFile.accept = 'application/json,.json'; importFile.hidden = true;
  const content = el('div', 'pr-workspace-content');
  const status = el('p', 'pr-workspace-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const preview = el('div', 'pr-workspace-import-preview');
  toolbar.append(undo, redo, addSource, exportButton, draftExportButton, exportFormButton, importFormButton, importFormFile, importButton, importFile);
  section.append(title, intro, toolbar, status, preview, content);
  root.append(section);

  let sourceItems = [];
  let sourcePicker = null;
  let proposalForm = null;
  let pendingImport = null;
  let importRevision = null;
  let unsubSources = null;
  let savingThought = false;
  let lastThoughtGroup = null;
  const message = value => {
    const error = workspace.persistenceError?.();
    draftExportButton.hidden = !error;
    if (!error) { status.textContent = value; return; }
    const english = (copyLocale(locale() || 'ru')==='en');
    const warning = english
      ? localeText(`Another tab changed this research workspace. Your current draft is not saved. Export it before reloading.`,locale)
      : `В другой вкладке изменилась рабочая область. Текущий черновик не сохранён. Экспортируйте его перед перезагрузкой.`;
    status.textContent = value && !String(value).includes(warning) ? `${value} ${warning}` : (value || warning);
  };
  const updateQuestionLine = () => {
    const line = proposalForm?.querySelector('.pr-workspace-question');
    if (line) line.textContent = researchQuestionLine(api.getQuestion(), locale);
  };
  const unsubscribeQuestion = api.subscribeQuestion?.(updateQuestionLine);
  const resolveAndOpen = async reference => {
    const checked = validateReference(reference);
    const result = await api.provider.resolve({reference: checked});
    if (result.status !== 'exact') throw new Error(t().open + ': source is stale or unavailable.');
    const exact = result.reference;
    await api.open({documentId: exact.target.workId, versionId: exact.versionId, unitId: exact.unitId,
      revision: exact.target.textLayerSha256, reference: exact});
  };
  const sourceLabel = source => {
    const selector = source.reference?.selector;
    const range = Number.isSafeInteger(selector?.start) && Number.isSafeInteger(selector?.end) && selector.end > selector.start
      ? `${selector.start}–${selector.end} ${isEnglish(locale) ? localeText('characters',locale) : 'знаков'}` : '';
    return [source.title, source.versionLabel, range].filter(Boolean).join(' · ');
  };
  const sourceButton = source => {
    const action = btn(isEnglish(locale) ? localeText('Open',locale) : 'Открыть', 'pr-workspace-source-link');
    action.setAttribute('aria-label', `${t().open}: ${sourceLabel(source)}`);
    action.addEventListener('click', () => void resolveAndOpen(source.reference).catch(error => message(displayPublicError(error, locale))));
    return action;
  };
  const subscribeSourceList = bridge => {
    sourcePicker = bridge; addSource.disabled = !bridge?.addSelectedSource;
    unsubSources?.();
    unsubSources = bridge?.subscribeSources?.(sources => {
      sourceItems = sources;
      if (proposalForm) { const current = proposalForm; current.replaceWith(renderForm()); }
    }) || null;
  };
  const selectedRefs = (group) => [...group.querySelectorAll('input[type="checkbox"]:checked')].map(input => sourceItems.find(source => source.id === input.value)).filter(Boolean);
  const renderForm = () => {
    const previous = proposalForm;
    const previousFields = previous ? [...previous.querySelectorAll('.pr-workspace-field textarea')].map(node => node.value) : [];
    const previousGroups = previous ? [...previous.querySelectorAll('.pr-workspace-source-picker')].map(group => [...group.querySelectorAll('input:checked')].map(node => node.value)) : [];
    const form = el('form', 'pr-workspace-editor'); proposalForm = form;
    const question = el('p', 'pr-workspace-question', researchQuestionLine(api.getQuestion(), locale));
    const thesisLabel = el('label', 'pr-workspace-field', t().thesis); const thesis = document.createElement('textarea'); thesis.maxLength = MAX_NOTE_TEXT; thesis.rows = 3; thesis.required = true; thesis.value = previousFields[0] ?? ''; thesisLabel.append(thesis);
    const sourceGroup = el('fieldset', 'pr-workspace-source-picker'); sourceGroup.append(el('legend', '', t().grounds));
    if (!sourceItems.length) sourceGroup.append(el('p', 'pr-workspace-muted', t().pick));
    for (const source of sourceItems) { const row = el('div', 'pr-workspace-source-row'); const label = el('label', 'pr-workspace-checkbox'); const input = document.createElement('input'); input.type = 'checkbox'; input.value = source.id; label.append(input, el('span', '', sourceLabel(source))); row.append(label, sourceButton(source)); sourceGroup.append(row); }
    const objectionLabel = el('label', 'pr-workspace-field', t().objection); const objection = document.createElement('textarea'); objection.maxLength = MAX_OBJECTION_TEXT; objection.rows = 2; objection.value = previousFields[1] ?? ''; objectionLabel.append(objection,
      el('small', 'pr-workspace-muted', (copyLocale(locale() || 'ru')==='en') ? localeText("Up to {0} characters.",locale,[MAX_OBJECTION_TEXT]) : `До ${MAX_OBJECTION_TEXT} знаков.`));
    const objectionGroup = el('fieldset', 'pr-workspace-source-picker'); objectionGroup.append(el('legend', '', `${t().objection} · ${t().grounds}`));
    for (const source of sourceItems) { const label = el('label', 'pr-workspace-checkbox'); const input = document.createElement('input'); input.type = 'checkbox'; input.value = source.id; label.append(input, el('span', '', sourceLabel(source))); objectionGroup.append(label); }
    const revisionLabel = el('label', 'pr-workspace-field', t().revision); const revision = document.createElement('textarea'); revision.maxLength = MAX_REVISION_TEXT; revision.rows = 2; revision.value = previousFields[2] ?? ''; revisionLabel.append(revision,
      el('small', 'pr-workspace-muted', (copyLocale(locale() || 'ru')==='en') ? localeText("Up to {0} characters.",locale,[MAX_REVISION_TEXT]) : `До ${MAX_REVISION_TEXT} знаков.`));
    const revisionGroup = el('fieldset', 'pr-workspace-source-picker'); revisionGroup.append(el('legend', '', t().replyGrounds), el('p', 'pr-workspace-muted', t().replyGroundsHint));
    for (const source of sourceItems) { const label = el('label', 'pr-workspace-checkbox'); const input = document.createElement('input'); input.type = 'checkbox'; input.value = source.id; label.append(input, el('span', '', sourceLabel(source))); revisionGroup.append(label); }
    for (const group of [sourceGroup, objectionGroup, revisionGroup]) {
      const priorIds = previousGroups.shift() || [];
      for (const input of group.querySelectorAll('input[type="checkbox"]')) input.checked = priorIds.includes(input.value);
    }
    const save = btn(t().save, 'pr-workspace-button pr-workspace-primary');
    save.type = 'submit'; save.disabled = savingThought;
    form.append(question, thesisLabel, sourceGroup, objectionLabel, objectionGroup, revisionLabel, revisionGroup, save);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (savingThought) return;
      const submitted = {thesis: thesis.value, grounds: selectedRefs(sourceGroup), objection: objection.value, objectionSources: selectedRefs(objectionGroup), revision: revision.value, revisionSources: selectedRefs(revisionGroup)};
      const signature = draftSignature(); savingThought = true; save.disabled = true; undo.disabled = true; redo.disabled = true;
      void saveThought(submitted).then(() => {
        if (draftSignature() === signature) { proposalForm = null; render(); }
      }).catch(error => message(error?.code === 'missing-reply-source' ? t().chooseReplyGrounds : displayPublicError(error, locale))).finally(() => {
        savingThought = false;
        const currentSave = proposalForm?.querySelector('button[type="submit"]'); if (currentSave) currentSave.disabled = false;
        const summary = workspace.summary(); undo.disabled = !summary.can_undo; redo.disabled = !summary.can_redo;
      });
    });
    return form;
  };

  const draftSignature = () => json({fields: [...(proposalForm?.querySelectorAll('.pr-workspace-field textarea') || [])].map(node => node.value),
    groups: [...(proposalForm?.querySelectorAll('.pr-workspace-source-picker') || [])].map(group => [...group.querySelectorAll('input:checked')].map(node => node.value))});
  const hasUnsavedDraft = () => Boolean((proposalForm && ([...proposalForm.querySelectorAll('.pr-workspace-field textarea')].some(node => node.value.trim())
    || proposalForm.querySelector('.pr-workspace-source-picker input:checked'))) || sourcePicker?.hasUnsavedSources?.());

  async function saveThought({thesis, grounds, objection, objectionSources, revision, revisionSources}) {
    if (api.ensureCurrentQuestion && !(await api.ensureCurrentQuestion())) throw new Error('The research question has unsaved changes or changed in another tab.');
    await savePublicThought({thesis, grounds, objection, objectionSources, revision, revisionSources, api, workspace, shelf, notebook, labels: t});
    await api.reader?.refreshNotebook?.();
    if (workspace.persistenceError?.()) throw new Error('The research workspace changed in another tab. Export your unsaved workspace draft before reloading.');
    lastThoughtGroup = {state:'applied', revision:workspace.summary().revision,
      actions:1 + (objection.trim() ? 1 : 0) + (revision.trim() ? 1 : 0)};
    render(); message(isEnglish(locale) ? localeText('Saved locally. Earlier hypotheses remain in history; proposals are pending review.',locale) : 'Сохранено на этом устройстве. Прежние гипотезы остаются в журнале; предложения ожидают проверки.');
  }

  const renderGraph = state => {
    const graph = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); graph.setAttribute('class', 'pr-workspace-graph'); graph.setAttribute('role', 'img'); graph.setAttribute('aria-label', t().graph);
    const nodes = state.hypotheses; const width = Math.max(720, 172 + Math.max(0, nodes.length - 1) * 137);
    graph.setAttribute('viewBox', `0 0 ${width} 210`); graph.style.width = `${width}px`;
    const index = new Map(nodes.map((node, i) => [node.id, {x: 86 + i * 137, y: 94, node, ordinal: i + 1}]));
    const edges = state.proposals.filter(proposal => proposal.kind === 'relation' && index.has(proposal.fromId) && index.has(proposal.toId));
    for (const edge of edges) {
      const from = index.get(edge.fromId), to = index.get(edge.toId); const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(from.x)); line.setAttribute('y1', '94'); line.setAttribute('x2', String(to.x)); line.setAttribute('y2', '94'); line.setAttribute('class', 'pr-workspace-edge'); graph.append(line);
    }
    for (const [i, entry] of [...index.values()].entries()) {
      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g'); group.setAttribute('class', 'pr-workspace-node'); group.setAttribute('transform', `translate(${entry.x} 94)`);
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); circle.setAttribute('r', '32'); group.append(circle);
      const caption = document.createElementNS('http://www.w3.org/2000/svg', 'text'); caption.setAttribute('y', '53'); caption.setAttribute('text-anchor', 'middle'); caption.textContent = `${entry.ordinal}`; const nodeTitle = document.createElementNS('http://www.w3.org/2000/svg', 'title'); nodeTitle.textContent = hypothesisTitle(entry.node, locale); group.append(nodeTitle); group.append(caption); graph.append(group);
    }
    if (!nodes.length) { const empty = document.createElementNS('http://www.w3.org/2000/svg', 'text'); empty.setAttribute('class', 'pr-workspace-graph-empty'); empty.setAttribute('x', '18'); empty.setAttribute('y', '28'); empty.textContent = t().empty; graph.append(empty); }
    return graph;
  };
  const referenceButton = (locator, index) => {
    const label = `${t().open} ${index + 1}`;
    const button = btn(label, 'pr-workspace-source-link');
    void describeSourceLocator(locator, shelf, api.provider, locale()).then(result => {
      if (!button.isConnected) return;
      button.textContent = `${label} · ${result.label}`;
      button.dataset.state = result.status;
    }).catch(() => {});
    button.addEventListener('click', () => void resolveSourceLocator(locator, shelf, api.provider).then(result => {
      if (result.status !== 'exact') throw new Error('This saved source is stale or unavailable. It was not retargeted.');
      return resolveAndOpen(result.reference);
    }).then(() => { button.dataset.state = 'exact'; }).catch(() => {
      button.dataset.state = 'stale'; button.textContent = `${label} · ${(copyLocale(locale())==='en') ? localeText('changed or unavailable',locale) : 'изменился или недоступен'}`;
      message((copyLocale(locale())==='en') ? localeText('This saved source is stale or unavailable. It was not retargeted.',locale) : 'Сохранённый источник изменился или недоступен. Адрес не переназначен.');
    }));
    return button;
  };
  function render() {
    const state = workspace.getState(); const summary = workspace.summary();
    draftExportButton.hidden = !workspace.persistenceError?.();
    if (workspace.persistenceError?.()) message(status.textContent);
    undo.disabled = savingThought || !summary.can_undo; redo.disabled = savingThought || !summary.can_redo;
    content.replaceChildren();
    const form = renderForm(); content.append(form);
    const graphSection = el('section', 'pr-workspace-panel'); const graphScroll = el('div', 'pr-workspace-graph-scroll'); graphScroll.append(renderGraph(state));
    graphSection.append(el('h3', '', t().graph), graphScroll); content.append(graphSection);
    const hypotheses = el('section', 'pr-workspace-panel'); hypotheses.append(el('h3', '', t().heading));
    if (!state.hypotheses.length) hypotheses.append(el('p', 'pr-workspace-muted', t().empty));
    for (const [hypothesisIndex, hypothesis] of state.hypotheses.entries()) {
      const card = el('article', 'pr-workspace-card'); card.dataset.hypothesisId = hypothesis.id;
      card.append(el('h4', '', `${hypothesisIndex + 1}. ${hypothesisTitle(hypothesis, locale)}`), el('p', '', hypothesis.body), el('small', 'pr-workspace-muted', hypothesis.posture?.canon === false ? (isEnglish(locale) ? localeText('personal · unreviewed · not canon',locale) : 'личное · не проверено · не канон') : (isEnglish(locale) ? localeText('personal',locale) : 'личное')));
      hypotheses.append(card);
    }
    content.append(hypotheses);
    const proposals = el('section', 'pr-workspace-panel'); proposals.append(el('h3', '', t().proposals));
    if (!state.proposals.length) proposals.append(el('p', 'pr-workspace-muted', t().noProposal));
    for (const proposal of state.proposals) {
      const card = el('article', 'pr-workspace-card pr-workspace-proposal');
      card.dataset.proposalId = proposal.id; card.tabIndex = -1;
      card.append(el('h4', '', kindLabel(proposal.kind, locale)), el('p', '', proposalDisplay(proposal, locale)), el('small', 'pr-workspace-muted', t().review));
      if (proposal.statement.startsWith(REVISION_PREFIX)) card.append(el('p', 'pr-workspace-muted', isEnglish(locale)
        ? localeText('These are the sources saved with the reply. Earlier records may have inherited sources from the objection or thesis.',locale)
        : 'Это источники, сохранённые с ответом. В старых записях они могли наследоваться от возражения или тезиса.'));
      const targetMatch = proposalResponseTarget(proposal, state.proposals);
      if (targetMatch) {
        const targetProposal = targetMatch.proposal;
        const prefix = targetMatch.inferred
          ? (isEnglish(locale) ? localeText('Possible objection to (legacy record)',locale) : 'Возможное возражение к (старая запись)')
          : /^Objection:/i.test(proposal.statement)
          ? (isEnglish(locale) ? localeText('Objection to',locale) : 'Возражение к')
          : (isEnglish(locale) ? localeText('Related proposal',locale) : 'Связанное предложение');
        const statement = Array.from(targetProposal.statement);
        const excerpt = statement.slice(0, 180).join('') + (statement.length > 180 ? '…' : '');
        const target = btn(`${prefix}: ${excerpt}`, 'pr-workspace-source-link');
        target.addEventListener('click', () => {
          const card = [...proposals.querySelectorAll('[data-proposal-id]')].find(item => item.dataset.proposalId === targetProposal.id);
          card?.scrollIntoView({block:'nearest'}); card?.focus({preventScroll:true});
        });
        card.append(target);
      }
      const refs = [...new Set([...proposal.sourceRefs, ...proposal.evidenceRefs])];
      const links = el('div', 'pr-workspace-reference-list'); refs.forEach((ref, index) => links.append(referenceButton(ref, index)));
      if (!refs.length) links.append(el('span', 'pr-workspace-muted', isEnglish(locale) ? localeText('No source references.',locale) : 'Ссылок на источники нет.'));
      card.append(el('h5', '', t().source), links); proposals.append(card);
    }
    content.append(proposals);
    const history = el('section', 'pr-workspace-panel'); history.append(el('h3', '', t().history));
    for (const entry of state.journal.slice(-12).reverse()) {
      const target = entry.targetId ? state.hypotheses.find(item => item.id === entry.targetId)?.title || entry.targetId : '';
      history.append(el('p', 'pr-workspace-history-row', `${entry.sequence}. ${actionLabel(entry.action, locale)}${target ? ` · ${target}` : ''}`));
    }
    content.append(history);
  }

  const exportPacket = async ({draft = false} = {}) => {
    if (api.ensureCurrentQuestion && !(await api.ensureCurrentQuestion())) throw new Error('The question changed in another tab; copy your unsaved text before exporting.');
    const localWorkspace = workspace.exportPacket();
    const savedWorkspace = globalThis.localStorage.getItem(WORKSPACE_KEY);
    const staleWorkspace = savedWorkspace !== null && savedWorkspace !== localWorkspace;
    const packet = {schema: PUBLIC_WORKSPACE_SCHEMA, version: PUBLIC_WORKSPACE_VERSION, exportedAt: new Date().toISOString(),
      notebook: await notebook.exportPacket(), workspace: JSON.parse(!draft && staleWorkspace ? savedWorkspace : localWorkspace), shelf: await shelf.exportPacket(),
      graphSpace: exportGraphSpace(globalThis.localStorage)};
    const serialized = JSON.stringify(packet, null, 2);
    if (new TextEncoder().encode(serialized).byteLength > MAX_EXPORT_BYTES) throw new TypeError('The complete research export exceeds 12 MB.');
    await downloadText(`tos-public-research${draft ? '-unsaved-draft' : ''}-${new Date().toISOString().slice(0, 10)}.json`, serialized, 'application/json');
    const formNotice = (hasUnsavedDraft() || (sourcePicker?.selectedSources?.().length ?? 0) > 0) ? (isEnglish(locale)
      ? localeText(' An open thought form or temporary source selection is not included; export that form separately.',locale)
      : ' Открытая форма мысли или временная подборка источников в этот файл не включена; экспортируйте форму отдельно.') : '';
    if (androidBuild) {
      if (formNotice) message(formNotice.trim());
      return;
    }
    message((isEnglish(locale)
      ? (draft ? 'Unsaved workspace draft, source shelf and tree graphs were exported.' : `Complete notebook, workspace, source shelf and tree graphs/layout downloaded.${staleWorkspace ? ' The workspace was read from the latest saved state because this tab is older.' : ''}`)
      : (draft ? 'Несохранённый черновик, полка источников и графы Древа экспортированы.' : `Полный экспорт блокнота, исследования, полки источников и графов Древа скачан.${staleWorkspace ? ' Исследование взято из последнего сохранённого состояния: эта вкладка устарела.' : ''}`)) + formNotice);
  };

  const exportThoughtForm = async () => {
    if (api.ensureCurrentQuestion && !(await api.ensureCurrentQuestion())) throw new Error('The question changed in another tab; copy your unsaved text before exporting.');
    const fields = [...(proposalForm?.querySelectorAll('.pr-workspace-field textarea') || [])].map(node => node.value);
    const groups = [...(proposalForm?.querySelectorAll('.pr-workspace-source-picker') || [])].map(group => [...group.querySelectorAll('input:checked')].map(node => node.value));
    const packet = validateThoughtDraft({schema:THOUGHT_DRAFT_SCHEMA,version:1,exportedAt:new Date().toISOString(),question:String(api.getQuestion() || ''),
      fields:{thesis:fields[0] || '',objection:fields[1] || '',revision:fields[2] || ''},sources:sourcePicker?.selectedSources?.() || [],
      selections:{grounds:groups[0] || [],objection:groups[1] || [],revision:groups[2] || []}});
    const serialized = JSON.stringify(packet, null, 2);
    if (new TextEncoder().encode(serialized).byteLength > MAX_EXPORT_BYTES) throw new TypeError('The thought form exceeds the export limit.');
    await downloadText(`tos-thought-form-${new Date().toISOString().slice(0,10)}.json`, serialized, 'application/json');
    if (androidBuild) return;
    message(isEnglish(locale) ? localeText('Thought form exported separately; it remains unsaved until you save the thought.',locale) : 'Форма мысли экспортирована отдельно; сама мысль остаётся несохранённой до нажатия «Сохранить».');
  };
  const importThoughtForm = async file => {
    if (file.size > MAX_EXPORT_BYTES) throw new TypeError('The thought form exceeds the import limit.');
    const packet = validateThoughtDraft(JSON.parse(await file.text()));
    if (api.ensureCurrentQuestion && !(await api.ensureCurrentQuestion())) throw new Error('The question changed in another tab; copy your unsaved text before importing.');
    if (String(api.getQuestion() || '') !== packet.question) throw Object.assign(new Error(isEnglish(locale)
      ? localeText("This form belongs to a different question: {0}. Set that question before restoring the form.",locale,[packet.question])
      : `Эта форма относится к другому вопросу: ${packet.question}. Сначала установите тот вопрос, затем восстановите форму.`), {code:'thought-form-question'});
    const fields = [...(proposalForm?.querySelectorAll('.pr-workspace-field textarea') || [])];
    if (fields.some(node => node.value.trim()) || proposalForm?.querySelector('.pr-workspace-source-picker input:checked')) throw Object.assign(new Error(isEnglish(locale)
      ? localeText('Save or export the current form before replacing it.',locale) : 'Сначала сохраните или экспортируйте текущую форму, прежде чем её заменить.'), {code:'thought-form-occupied'});
    if (!sourcePicker?.importSources) throw new Error('The source selector is unavailable.');
    const ids = sourcePicker.importSources(packet.sources);
    const currentFields = [...proposalForm.querySelectorAll('.pr-workspace-field textarea')];
    currentFields.forEach((node,index) => { node.value = packet.fields[['thesis','objection','revision'][index]]; });
    const groups = [...proposalForm.querySelectorAll('.pr-workspace-source-picker')];
    for (const [index,name] of ['grounds','objection','revision'].entries()) {
      const selected = new Set(packet.selections[name].map(id => ids.get(id)));
      for (const input of groups[index].querySelectorAll('input[type="checkbox"]')) input.checked = selected.has(input.value);
    }
    message(isEnglish(locale) ? localeText('Thought form restored; review it before saving.',locale) : 'Форма мысли восстановлена; проверьте её перед сохранением.');
  };

  const packetCounts = packet => ({notes: packet.notebook.notes.length, readings: packet.notebook.readings.length, preferences: packet.notebook.preferences.length,
    hypotheses: packet.workspace.hypotheses.length, proposals: packet.workspace.proposals.length,
    shelfRecords: packet.shelf.records.length, collections: packet.shelf.collections.length, graphs: packet.graphSpace?.entries?.filter(item => graphKeyInfo(item.key)?.kind === 'graph').length ?? 0});
  const currentPackets = async () => ({notebook: await notebook.exportPacket(), workspace: JSON.parse(workspace.exportPacket()), shelf: await shelf.exportPacket(), graphSpace: exportGraphSpace(globalThis.localStorage)});
  const assessImport = async input => {
    const incoming = await validateAggregate(input); const current = await currentPackets();
    const currentStorage = globalThis.localStorage.getItem(WORKSPACE_KEY);
    const workspaceMatchesStorage = currentStorage === null
      ? workspaceEmpty(current.workspace)
      : currentStorage === workspace.exportPacket();
    const notebookPlan = planNotebookImport(current.notebook, incoming.notebook);
    const conflicts = {
      workspace: ownerConflicts(current.workspace, incoming.workspace, 'workspace'),
      notebook: notebookPlan.conflicts,
      shelf: ownerConflicts(current.shelf, incoming.shelf, 'shelf'),
    };
    const graph = inspectGraphSpace(globalThis.localStorage, incoming.graphSpace, graphSpaceContext);
    const currentShelfRecords = new Map(current.shelf.records.map(record => [record.id, record]));
    const incomingShelfRecords = new Map(incoming.shelf.records.map(record => [record.id, record]));
    const requiredShelfIds = new Set(incoming.workspace.proposals.flatMap(proposal => [...proposal.source_refs, ...proposal.evidence_refs])
      .filter(locator => locator.startsWith('research-shelf:')).map(locator => locator.slice('research-shelf:'.length)));
    for (const id of requiredShelfIds) {
      const existing = currentShelfRecords.get(id), incomingRecord = incomingShelfRecords.get(id);
      const exactTextRecord = record => {
        if (!record || record.type !== 'text') return false;
        try { validateReference(record.target?.reference); return true; } catch { return false; }
      };
      if (exactTextRecord(existing) && (!incomingRecord || JSON.stringify(validateReference(existing.target.reference)) === JSON.stringify(validateReference(incomingRecord.target.reference)))) continue;
      if (!incomingRecord || conflicts.shelf.length) conflicts.workspace.push(`workspace source address ${id} cannot be imported because its shelf owner packet is unavailable or conflicted.`);
    }
    if (!workspaceMatchesStorage) conflicts.workspace.push('The workspace changed in another tab; reopen and review the file again.');
    const expected = {notebookRevision: current.notebook.revision, shelfGeneration: current.shelf.generation, workspaceStorage: currentStorage, graphStorage: graph.snapshot};
    return {incoming, current, conflicts, expected, graph, notebookPlan};
  };
  const renderImportPreview = assessment => {
    preview.replaceChildren(); pendingImport = assessment; importRevision = assessment.expected;
    const summary = packet => { const c = packetCounts(packet); return isEnglish(locale) ? localeText("notes {0}, readings {1}, hypotheses {2}, proposals {3}, shelf addresses {4}, collections {5}, graph packets {6}",locale,[c.notes,c.readings,c.hypotheses,c.proposals,c.shelfRecords,c.collections,c.graphs]) : `заметки: ${c.notes}, чтения: ${c.readings}, гипотезы: ${c.hypotheses}, предложения: ${c.proposals}, адреса на полке: ${c.shelfRecords}, коллекции: ${c.collections}, графы: ${c.graphs}`; };
    const ownerName = owner => ({workspace:isEnglish(locale)?localeText('Research workspace',locale):'Исследование',notebook:isEnglish(locale)?localeText('Notebook',locale):'Блокнот',shelf:isEnglish(locale)?localeText('Source shelf',locale):'Полка источников'})[owner];
    const conflictText = conflict => workspaceConflictLabel(conflict,locale);

    preview.append(el('p', '', isEnglish(locale) ? localeText("Incoming: {0}. Current: {1}.",locale,[summary(assessment.incoming),summary(assessment.current)]) : `В файле: ${summary(assessment.incoming)}. Сейчас: ${summary(assessment.current)}.`));
    const list = el('ul', 'pr-workspace-conflicts');
    const available = importAvailability(assessment);
    let conflictCount = 0;
    for (const owner of ['workspace', 'notebook', 'shelf']) {
      if (owner === 'notebook') {
        const c = assessment.notebookPlan.counts;
        const skipped = c.notes.skipped + c.readings.skipped + c.preferences.skipped;
        conflictCount += skipped;
        list.append(el('li', skipped ? 'pr-workspace-stale' : 'pr-workspace-owner-ok', isEnglish(locale)
          ? localeText("Notebook: add {0} notes, {1} reading positions, {2} settings; keep current records and skip {3} conflicts. Original file remains unchanged.",locale,[c.notes.added,c.readings.added,c.preferences.added,skipped])
          : `Блокнот: добавить заметок ${c.notes.added}, позиций чтения ${c.readings.added}, настроек ${c.preferences.added}; сохранить текущие записи и пропустить конфликтов: ${skipped}. Исходный файл не изменится.`));
        for (const conflict of assessment.notebookPlan.conflicts) {
          const [kind, key] = conflict.split(': ');
          if (kind === 'preferences' && key === 'tos.public-research.question.v1') {
            const current = assessment.current.notebook.preferences.find(item => item.key === key)?.value;
            const incoming = assessment.incoming.notebook.preferences.find(item => item.key === key)?.value;
            list.append(el('li', 'pr-workspace-stale', isEnglish(locale)
              ? localeText("Question conflict. Current: {0} · In file: {1}",locale,[String(current ?? ''),String(incoming ?? '')])
              : `Конфликт вопроса. Сейчас: ${String(current ?? '')} · В файле: ${String(incoming ?? '')}`));
          } else list.append(el('li', 'pr-workspace-stale', conflictText(conflict)));
        }
        continue;
      }
      const items = assessment.conflicts[owner];
      if (!items.length) {
        const ownerAvailable = available[owner] > 0;
        list.append(el('li', 'pr-workspace-owner-ok', `${ownerName(owner)}: ${ownerAvailable ? (isEnglish(locale) ? localeText('ready for additive import.',locale) : 'готово к добавлению данных.') : (isEnglish(locale) ? localeText('no new records.',locale) : 'новых записей нет.')}`));
      }
      for (const conflict of items) { conflictCount++; list.append(el('li', 'pr-workspace-stale', `${ownerName(owner)}: ${conflictText(conflict)}`)); }
    }
    if (assessment.incoming.graphSpace) {
      const graphName = info => info.kind === 'graph'
        ? (isEnglish(locale) ? localeText("Graph {0} ({1})",locale,[info.profile,info.fingerprint.slice(0, 8)]) : `Граф ${info.profile} (${info.fingerprint.slice(0, 8)})`)
        : info.kind === 'owners'
          ? (isEnglish(locale) ? localeText("Graph bindings {0} ({1})",locale,[info.profile,info.fingerprint.slice(0, 8)]) : `Связи графа ${info.profile} (${info.fingerprint.slice(0, 8)})`)
          : (isEnglish(locale) ? localeText("Graph positions {0}",locale,[info.profile]) : `Позиции графа ${info.profile}`);
      const graphAvailable = assessment.graph.addable > 0;
      if (graphAvailable) { list.append(el('li', 'pr-workspace-owner-ok', `${t().graphSpace}: ${isEnglish(locale) ? localeText("{0} records ready for additive import",locale,[assessment.graph.addable]) : `к добавлению: ${assessment.graph.addable} записей`} `)); }
      else if (assessment.graph.equal) list.append(el('li', 'pr-workspace-owner-ok', `${t().graphSpace}: ${isEnglish(locale) ? localeText('already equal; current state kept',locale) : 'данные совпадают; сохранено текущее состояние'}`));
      else if (!assessment.graph.conflicts.length) list.append(el('li', 'pr-workspace-owner-ok', `${t().graphSpace}: ${isEnglish(locale) ? localeText('no records in this file',locale) : 'в файле нет записей'}`));
      for (const entry of assessment.graph.conflicts) {
        conflictCount++;
        const detail = entry.status === 'blocked'
          ? (isEnglish(locale) ? localeText('skipped because its graph record conflicts; current data is kept',locale) : 'пропущено: исходный граф конфликтует; текущие данные сохранены')
          : (isEnglish(locale) ? localeText('differs from current browser data; original will be kept',locale) : 'отличается от данных браузера; исходная запись будет сохранена');
        list.append(el('li', 'pr-workspace-stale', `${t().graphSpace} · ${graphName(entry)}: ${detail}`));
      }
    } else {
      list.append(el('li', 'pr-workspace-stale', t().graphSpace + ': ' + (isEnglish(locale) ? localeText('not included in this older v1 file',locale) : 'не включены в этот старый файл v1')));
    }
    preview.append(list);
    const apply = btn(t().apply, 'pr-workspace-button pr-workspace-primary'); apply.disabled = available.total === 0;
    apply.addEventListener('click', () => void applyImport().catch(error => message(displayPublicError(error, locale))));
    const cancel = btn(isEnglish(locale) ? localeText('Close preview',locale) : 'Закрыть просмотр', 'pr-workspace-button');
    cancel.addEventListener('click', () => { pendingImport = null; importRevision = null; preview.replaceChildren(); message(''); });
    preview.append(apply, cancel);
    message(!available.total ? (isEnglish(locale) ? localeText('No new records are available to import.',locale) : 'Новых записей для импорта нет.') : (isEnglish(locale) ? (conflictCount ? 'Conflicting records will be kept; available additions can be imported.' : 'All included sections are valid for additive import.') : (conflictCount ? 'Конфликтующие записи останутся без изменений; доступные записи можно добавить.' : 'Все включённые разделы проверены для добавления.')));
  };
  const applyImport = async () => {
    if (!pendingImport || !importRevision) return;
    if (api.ensureCurrentQuestion && !(await api.ensureCurrentQuestion())) throw new Error('The research question has unsaved changes or changed in another tab.');
    const fresh = await assessImport(pendingImport.incoming);
    if (fresh.expected.workspaceStorage !== importRevision.workspaceStorage || fresh.expected.notebookRevision !== importRevision.notebookRevision || fresh.expected.shelfGeneration !== importRevision.shelfGeneration || JSON.stringify(fresh.expected.graphStorage) !== JSON.stringify(importRevision.graphStorage)) {
      renderImportPreview(fresh); message(isEnglish(locale) ? localeText('Research changed after preview. Review the refreshed conflicts before importing.',locale) : 'Исследование изменилось после просмотра. Перед импортом проверьте обновлённые конфликты.'); return;
    }
    if (!importAvailability(fresh).total) { renderImportPreview(fresh); return; }
    const currentProfile = graphSpaceContext?.profile;
    const incomingGraphKeys = fresh.graph.entries.filter(item => item.status === 'missing' || item.status === 'pristine').map(item => item.key);
    if (hasUnsavedDraft() && shouldReloadImportedGraph(incomingGraphKeys, currentProfile)) {
      message(isEnglish(locale) ? localeText('Save or copy your research draft before importing: applying this graph reloads the page.',locale) : 'Сохраните или скопируйте черновик исследования перед импортом: применение графа перезагрузит страницу.');
      return;
    }
    const outcomes = [];
    if (fresh.conflicts.shelf.length) outcomes.push(isEnglish(locale) ? localeText('Source shelf: skipped due to conflicts',locale) : 'Полка источников: пропущена из-за конфликтов');
    else {
      const shelfResult = await shelf.import(fresh.incoming.shelf, {expectedGeneration: fresh.expected.shelfGeneration});
      outcomes.push(isEnglish(locale) ? localeText("Source shelf: added {0} addresses and {1} collections",locale,[shelfResult.counts.records,shelfResult.counts.collections]) : `Полка источников: добавлено адресов ${shelfResult.counts.records}, коллекций ${shelfResult.counts.collections}`);
    }
    const notebookResult = await notebook.importPacket(fresh.notebookPlan.packet, {expectedRevision: fresh.expected.notebookRevision});
    await api.reader?.refreshNotebook?.();
    const nc = fresh.notebookPlan.counts, skippedNotebook = nc.notes.skipped + nc.readings.skipped + nc.preferences.skipped;
    outcomes.push(isEnglish(locale)
      ? localeText("Notebook: added {0} notes, {1} reading positions and {2} settings; {3} conflicts kept current (revision {4})",locale,[nc.notes.added,nc.readings.added,nc.preferences.added,skippedNotebook,notebookResult.revision])
      : `Блокнот: добавлено заметок ${nc.notes.added}, позиций ${nc.readings.added}, настроек ${nc.preferences.added}; текущие записи сохранены при конфликтах: ${skippedNotebook} (версия ${notebookResult.revision})`);
    if (fresh.conflicts.workspace.length) outcomes.push(isEnglish(locale) ? localeText('Research workspace: skipped due to conflicts',locale) : 'Исследование: пропущено из-за конфликтов');
    else if (equal(fresh.current.workspace, fresh.incoming.workspace) || workspaceEmpty(fresh.incoming.workspace)) outcomes.push(isEnglish(locale) ? localeText('Research workspace: already equal or empty; current state kept',locale) : 'Исследование: данные совпадают или пусты; сохранено текущее состояние');
    else { workspace.importPacket(JSON.stringify(fresh.incoming.workspace)); outcomes.push(isEnglish(locale) ? localeText('Research workspace: imported atomically',locale) : 'Исследование: импортировано целиком'); }
    const graphResult = applyGraphSpace(globalThis.localStorage, fresh.incoming.graphSpace, graphSpaceContext);
    if (fresh.incoming.graphSpace) outcomes.push(isEnglish(locale)
      ? localeText("Tree graphs/layout: added {0}, already equal {1}, conflicts kept {2}",locale,[graphResult.added.length,graphResult.equal.length,graphResult.conflicts.length])
      : `Графы Древа и раскладка: добавлено ${graphResult.added.length}, совпадало ${graphResult.equal.length}, конфликтов сохранено ${graphResult.conflicts.length}`);
    pendingImport = null; preview.replaceChildren(); render(); message(outcomes.join(' · '));
    const questionValue = fresh.incoming.notebook.preferences.find(item => item.key === 'tos.public-research.question.v1')?.value;
    if (typeof questionValue === 'string') await api.refreshQuestion?.();
    if (shouldReloadImportedGraph(graphResult.added, currentProfile)) {
      try { globalThis.sessionStorage?.setItem('tos.public-research.import-result.v1', outcomes.join(' · ')); } catch { /* import already completed */ }
      if (typeof graphSpaceContext?.reload === 'function') graphSpaceContext.reload();
      else globalThis.location?.reload?.();
    }
  };

  addSource.addEventListener('click', () => {
    const added = sourcePicker?.addSelectedSource?.();
    const english = (copyLocale(locale())==='en');
    message(added ? (english ? localeText('Exact passage added to your grounds.',locale) : 'Точный фрагмент добавлен к основаниям.') : (english ? localeText('Select a new passage in the reader before adding it.',locale) : 'Чтобы добавить новое основание, выберите другой фрагмент в читателе.'));
  });
  const changeHistory = direction => {
    if (savingThought) return;
    const before = new Set(workspace.getState().hypotheses.map(item => item.id));
    const result = changeResearchHistory(workspace, direction, lastThoughtGroup);
    if (!result.changed) return;
    const after = new Set(workspace.getState().hypotheses.map(item => item.id));
    root.dispatchEvent(new CustomEvent('public-research-workspace-history', {bubbles:true, detail:{direction,
      removedHypothesisIds:[...before].filter(id => !after.has(id)), restoredHypothesisIds:[...after].filter(id => !before.has(id))}}));
    lastThoughtGroup = result.group;
    if (result.grouped) {
      message(isEnglish(locale)
        ? localeText('The saved thought’s research actions changed together. Source notebook notes remain in place.',locale)
        : 'Действия сохранённой мысли изменены вместе. Заметки у источников остаются на месте.');
    }
    render();
  };
  undo.addEventListener('click', () => changeHistory('undo'));
  redo.addEventListener('click', () => changeHistory('redo'));
  section.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z'
      || event.target?.closest?.('input,textarea,select,[contenteditable="true"]')) return;
    event.preventDefault(); event.stopPropagation(); changeHistory(event.shiftKey ? 'redo' : 'undo');
  });
  exportButton.addEventListener('click', () => void exportPacket().catch(error => message(displayPublicError(error, locale))));
  draftExportButton.addEventListener('click', () => void exportPacket({draft: true}).catch(error => message(displayPublicError(error, locale))));
  exportFormButton.addEventListener('click', () => void exportThoughtForm().catch(error => message(displayPublicError(error, locale))));
  importFormButton.addEventListener('click', () => { importFormFile.value = ''; importFormFile.click(); });
  importFormFile.addEventListener('change', () => { const file = importFormFile.files?.[0]; importFormFile.value = ''; if (file) void importThoughtForm(file).catch(error => message(['thought-form-question','thought-form-occupied'].includes(error?.code) ? error.message : displayPublicError(error, locale))); });
  importButton.addEventListener('click', () => { importFile.value = ''; importFile.click(); });
  importFile.addEventListener('change', async () => {
    const file = importFile.files?.[0]; importFile.value = ''; if (!file) return;
    if (file.size > MAX_EXPORT_BYTES) { message(isEnglish(locale) ? localeText('The complete research file exceeds 12 MB.',locale) : 'Файл исследования превышает 12 МБ.'); return; }
    try { const assessment = await assessImport(JSON.parse(await file.text())); renderImportPreview(assessment); }
    catch (error) { pendingImport = null; preview.replaceChildren(); message(displayPublicError(error, locale)); }
  });
  render();
  try {
    const previousResult = globalThis.sessionStorage?.getItem('tos.public-research.import-result.v1');
    if (previousResult) {
      section.open = true; message(previousResult); globalThis.sessionStorage.removeItem('tos.public-research.import-result.v1');
      root.dispatchEvent(new CustomEvent('public-research-import-result', {bubbles:true}));
    }
  } catch { /* the result remains in the current session when storage is unavailable */ }
  const unsubscribeWorkspace = workspace.subscribe(() => { render(); section.open=true; });
  let destroyed = false;
  const refreshLocale = () => { title.textContent=t().heading; intro.textContent=t().intro; undo.textContent=t().undo; redo.textContent=t().redo; addSource.textContent=t().add; exportButton.textContent=t().export; draftExportButton.textContent=t().exportDraft; exportFormButton.textContent=t().exportForm; importFormButton.textContent=t().importForm; importButton.textContent=t().import; render(); if (pendingImport) renderImportPreview(pendingImport); else message(''); };
  return {workspace, shelf, connectAgentBridge: subscribeSourceList, render, refreshLocale, hasUnsavedDraft, exportAll: () => exportPacket(), destroy() {
    if (destroyed) return;
    destroyed = true; unsubscribeQuestion?.(); unsubSources?.(); unsubscribeWorkspace(); section.remove(); workspace.dispose(); void shelf.close();
  }};
}
