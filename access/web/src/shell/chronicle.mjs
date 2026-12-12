// The chronicle (Летопись, TOS-D-0102): the Tree answers what a person does for it. A remark, a decision on a link,
// a proposal of their own, a look of their own — each is heard at once (a voice of the sound language, one line), and
// each first time of a new kind is a milestone (веха): a page set like a book, an epigraph from the material itself, a
// gift that is of use, a motif of its own. What grows from a remark later (an agent answers it, proposes from it) comes
// back to the person as the remark's fruit.
//
// The chronicle is a view of the act journal, never a second store: contributions are read from the page's journal
// (browser or bridge); the progress keeps only the marks earned and how far each door's journal was read. Nothing here
// knows a bonsai, and nothing here appends an act, decides or touches the canon (access/contracts/milestones.v1.json).
//
// Quiet outside play: in the original and the reference modes a milestone glows on the strip and waits in the chronicle;
// its page rises by itself only in the learning mode, where the Tree is a game by the person's own choice.
import contract from '../../../contracts/milestones.v1.json' with {type: 'json'};
import deployment from '../../../profiles/deployment-profile.default.v1.json' with {type: 'json'};
import {localeValue} from '../public-research/locale.mjs';

export const CHRONICLE_CONTRACT = contract;
// Both budgets are the deployment profile's (measured there): the journal's own window, and how many newest acts the
// first read of a page takes. Acts that arrive later are always read back to the cursor, whatever their number.
const READ_WINDOW = deployment.bridge.max_window_records, READ_MAX = deployment.web.chronicle_read_rows;

const words = (value, max = 280) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '';
export const byPerson = record => record?.author?.type === 'human';
const actIdsOf = record => [...(record.parents ?? []), ...(record.targets ?? []).filter(target => /^act:/.test(target)).map(target => target.slice(4))];

/** What a record contributes, by the contract's kinds and decisions: {type, id, seq, at, targets, text, reason} or null. */
export function contributionOf(record, rules = contract) {
  if (!byPerson(record) || record.withdrawn) return null;
  for (const [type, rule] of Object.entries(rules.contributions)) {
    if (!rule.kinds?.includes(record.kind)) continue;
    if (rule.decisions && !rule.decisions.includes(record.body?.decision)) continue;
    const body = record.body ?? {};
    return {type, id: record.id, at: record.at ?? null, targets: [...(record.targets ?? [])],
      text: words(body.observation ?? body.text ?? body.change?.statement ?? record.intent), reason: words(body.reason ?? '')};
  }
  return null;
}

/**
 * The person's chronicle from journal rows ({seq, record}, any order): their remarks with what grew from each, the
 * threads they accepted (with the proposal's statement where the journal still holds it), the reasons of every
 * decision, their own proposals. `proposalOfReview` maps a review's id to the proposals it decided (the journal's
 * `decided` fold).
 */
export function chronicleOf(rows, {proposalOfReview = new Map(), olderProposals = new Map(), rules = contract} = {}) {
  const sorted = [...rows].filter(row => row?.record?.id).sort((a, b) => a.seq - b.seq);
  // recent() returns raw acts. Every withdrawal points backwards, so a newer withdrawal
  // of a withdrawal restores the original act without another request per row.
  const withdrawn = new Set();
  for (let i = sorted.length - 1; i >= 0; i--) {
    const {record} = sorted[i];
    if (record.withdrawn) withdrawn.add(record.id);
    if (record.kind === 'withdrawal' && !withdrawn.has(record.id))
      for (const target of record.targets ?? []) if (target.startsWith('act:')) withdrawn.add(target.slice(4));
  }
  const active = sorted.filter(row => !withdrawn.has(row.record.id));
  const records = new Map(active.map(row => [row.record.id, row.record]));
  const remarks = [], threads = [], reasons = [], proposals = [];
  const remarkOf = new Map();
  for (const {seq, record} of active) {
    const found = contributionOf(record, rules);
    if (found) {
      found.seq = seq;
      if (found.type === 'remark') { found.fruits = []; remarks.push(found); remarkOf.set(found.id, found); }
      else if (found.type === 'proposal') proposals.push(found);
      else {
        reasons.push(found);
        if (found.type === 'accept') {
          // A review decides a whole group: every proposal it accepted is a thread of its own.
          const decided = [proposalOfReview.get(record.id) ?? []].flat();
          const proposals = decided.map(id => records.get(id) ?? olderProposals.get(id)).filter(Boolean);
          // Accepted with an edit, the thread reads as the person corrected it (as bonsai/lib/accepted-links.mjs does).
          const edit = record.body?.decision === 'accept-with-edit' ? words(record.body?.edit ?? '') : '';
          for (const proposal of proposals)
            threads.push({...found, statement: edit || words(proposal?.body?.change?.statement ?? proposal?.intent ?? ''), places: [...(proposal?.grounds ?? proposal?.targets ?? [])]});
        }
      }
    }
    // What another hand did from a remark of the person's: an answer, a proposal, a review that names it.
    if (!byPerson(record) && rules.contributions.fruit.from_kinds.includes(record.kind)) for (const id of actIdsOf(record)) {
      const remark = remarkOf.get(id);
      if (remark && !remark.fruits.some(fruit => fruit.id === record.id))
        remark.fruits.push({id: record.id, seq, at: record.at ?? null, kind: record.kind, by: words(record.author?.role ?? record.author?.id ?? 'agent', 60),
          text: words(record.body?.change?.statement ?? record.body?.text ?? record.intent)});
    }
  }
  return {remarks, threads, reasons, proposals, withdrawn};
}

/** What the chronicle shows as a milestone's epigraph, from the act that earned it. */
function epigraphOf(id, chronicle) {
  if (id === 'first-remark') return chronicle.remarks[0]?.text;
  if (id === 'first-thread') return chronicle.threads[0]?.statement || chronicle.threads[0]?.reason;
  if (id === 'reasoned-refusal') return chronicle.reasons.find(item => item.type === 'reject')?.reason;
  if (id === 'remark-bore-fruit') { const remark = chronicle.remarks.find(item => item.fruits.length); return remark ? `${remark.text} → ${remark.fruits[0].text}` : ''; }
  return '';
}
function actOf(id, chronicle) {
  if (id === 'first-remark') return chronicle.remarks[0]?.id;
  if (id === 'first-thread') return chronicle.threads[0]?.id;
  if (id === 'reasoned-refusal') return chronicle.reasons.find(item => item.type === 'reject')?.id;
  if (id === 'remark-bore-fruit') return chronicle.remarks.find(item => item.fruits.length)?.fruits[0].id;
  return undefined;
}

/**
 * The milestones newly earned: not yet among `marks`, their condition met by the chronicle or by a kept look
 * (`look`: {sha, subject} of the newest edit of the interface in force long enough). Each with the mark to keep.
 */
export function newlyEarned(chronicle, marks = {}, {look = null, now = new Date(), live = false, door = null, rules = contract} = {}) {
  const at = now.toISOString(), out = [];
  for (const milestone of rules.milestones) {
    if (marks[milestone.id] || (milestone.app_only && !live) || (milestone.door && milestone.door !== door)) continue;
    const when = milestone.when ?? {};
    let met = false, mark = {at};
    if (when.contribution === 'remark') met = chronicle.remarks.length > 0;
    else if (when.contribution === 'accept') met = chronicle.threads.length > 0;
    else if (when.contribution) met = chronicle.reasons.some(item => item.type === when.contribution);
    else if (when.fruit) met = chronicle.remarks.some(item => item.fruits.length > 0);
    else if (when.look === 'kept' && look?.sha) { met = true; mark = {at, sha: look.sha, source: door, epigraph: words(look.subject, 400)}; }
    if (!met) continue;
    if (!mark.epigraph) { const epigraph = words(epigraphOf(milestone.id, chronicle), 400); if (epigraph) mark.epigraph = epigraph; }
    const act = actOf(milestone.id, chronicle); if (act) mark.act = act;
    out.push({milestone, mark});
  }
  return out;
}

/** The newest edit of the look in force for at least `keptMs`, from the interface history, or null. */
export function keptLook(state, {keptMs, now = Date.now()} = {}) {
  const edit = (state?.commits ?? []).find(commit => commit.kind === 'edit' && commit.active && now - Date.parse(commit.at) >= keptMs);
  return edit ? {sha: edit.sha, subject: edit.subject} : null;
}

// ---------------------------------------------------------------- the surface
const W = {
  chronicle: {ru: 'Летопись', en: 'Chronicle'},
  chronicleTitle: {ru: 'Летопись: ваш вклад в Древо и вехи', en: 'The chronicle: your contribution to the Tree and its milestones'},
  kicker: {ru: 'Alt+Y · летопись', en: 'Alt+Y · chronicle'},
  head: {ru: 'Ваш след в Древе', en: 'Your trace in the Tree'},
  milestoneKicker: {ru: 'Веха · новая страница Летописи', en: 'A milestone · a new page of the chronicle'},
  milestones: {ru: 'Вехи', en: 'Milestones'},
  remarks: {ru: 'Замечания', en: 'Remarks'}, threads: {ru: 'Нити', en: 'Threads'}, reasons: {ru: 'Доводы', en: 'Reasons'},
  empty: {ru: 'Летопись пока пуста. Она начнётся с вашего первого замечания, решения или облика.', en: 'The chronicle is empty for now. It begins with your first remark, decision or look.'},
  waits: {ru: 'ждёт ответа', en: 'waits for an answer'},
  grew: {ru: 'выросло', en: 'grew'},
  accepted: {ru: 'принято', en: 'accepted'}, rejected: {ru: 'отклонено', en: 'declined'},
  gift: {ru: 'Дар', en: 'Gift'},
  open: {ru: 'Открыть Летопись', en: 'Open the chronicle'},
  close: {ru: 'Закрыть · Esc', en: 'Close · Esc'},
  later: {ru: 'Позже', en: 'Later'},
  restore: {ru: 'Вернуть мой облик', en: 'Restore my look'},
  restored: {ru: 'Ваш облик возвращён. Страница обновится сама.', en: 'Your look is back. The page will refresh itself.'},
  restoreFailed: {ru: 'Облик не вернулся: {0}', en: 'The look did not come back: {0}'},
  lookOnlyApp: {ru: 'Облик возвращают в приложении.', en: 'A look is restored in the application.'},
  fruitOf: {ru: 'ответ', en: 'an answer'},
};

/**
 * Mount the chronicle inside the shell's shadow root. `ctx` is what the shell lends: {shadow, el, lang, store,
 * getProgress, setProgress, hear, say, getJson, live, door, onChange}. Returns {connect, interfaceState, open,
 * close, isOpen, has, hot, dispose}.
 */
export function mountChronicle(ctx) {
  const {shadow, el, lang, store, hear, say, getJson, live, door, onChange = () => {}} = ctx;
  const t = (key, ...values) => localeValue(W[key], lang()).replace(/\{(\d+)\}/g, (match, index) => index < values.length ? String(values[index]) : match);
  const say1 = (rule, ...values) => localeValue({ru: rule.ru, en: rule.en}, lang()).replace(/\{(\d+)\}/g, (match, index) => String(values[index] ?? match));
  const panel = el('section', {className: 'chronicle', role: 'dialog', hidden: true});
  const card = el('aside', {className: 'mark-card', role: 'status', hidden: true});
  shadow.append(card, panel);
  const SEEN = 'tos.chronicle.seen.v1';
  const seen = () => { try { return localStorage.getItem(SEEN) ?? ''; } catch { return ''; } };
  let acts = null, unsubscribe = null, rows = new Map(), lastSeq = 0, proposalOfReview = new Map(), chronicle = chronicleOf([]), look = null, disposed = false;
  let cardTimer = 0, lookTimer = 0, reading = Promise.resolve(), decidedPending = false;
  const marks = () => ctx.getProgress().marks ?? {};
  const learning = () => !!document.querySelector('.is-cognitive:not([hidden])');

  let olderProposals = new Map();
  async function readDecided(fresh = []) {
    const present = new Set(), accepted = new Set();
    for (const {record} of [...rows.values(), ...fresh]) {
      present.add(record.id);
      if (record.kind === 'review' && contributionOf(record)?.type === 'accept') accepted.add(record.id);
    }
    // The fold pages by offset: read it to its total, so no accepted thread loses its statement. A failed page keeps
    // the map as it was and says so: the caller holds back what depends on it until a read succeeds.
    const map = new Map(), older = new Map();
    decidedPending = true;
    for (let offset = 0; ;) {
      const decided = await Promise.resolve().then(() => acts.query({view: 'decided', limit: READ_WINDOW, offset})).catch(() => null);
      if (!Array.isArray(decided?.proposals)) return false;
      const page = decided.proposals;
      // The act being accepted can predate this window. Fetch only proposals for
      // visible human decisions, bounded by the same page size as the bridge.
      const missing = [];
      for (const {review, proposal} of page) {
        if (!accepted.has(review)) continue;
        if (!map.has(review)) map.set(review, []);
        map.get(review).push(proposal);
        if (!present.has(proposal)) missing.push(proposal);
      }
      if (missing.length) {
        const found = await Promise.resolve().then(() => acts.records
          ? acts.records(missing) : Promise.all(missing.map(id => acts.record(id)))).catch(() => null);
        if (!found || missing.some((id, index) => found[index]?.id !== id)) return false;
        for (const proposal of found) older.set(proposal.id, proposal);
      }
      offset += page.length;
      if (page.length < READ_WINDOW || offset >= (decided?.total ?? 0)) break;
    }
    proposalOfReview = map; olderProposals = older; decidedPending = false;
    return true;
  }
  // Keep incomplete history separate. The cursor and milestones belong to a complete snapshot.
  let loading = null;
  async function readAll() {
    const snapshot = loading;
    while (snapshot.size < READ_MAX) {
      const before = snapshot.size ? Math.min(...snapshot.keys()) : Number.MAX_SAFE_INTEGER;
      const limit = Math.min(READ_WINDOW, READ_MAX - snapshot.size);
      const page = await Promise.resolve().then(() => acts.recent({before, limit})).catch(() => null);
      if (disposed || snapshot !== loading || !Array.isArray(page)) return false;
      for (const row of page) snapshot.set(row.seq, row);
      if (page.length < limit) break;
    }
    // A review and the older proposal it decided must be available together.
    if (!(await readDecided(snapshot.values())) || disposed || snapshot !== loading) return false;
    rows = snapshot; loading = null;
    lastSeq = Math.max(0, ...rows.keys());
    recompute();
    const since = ctx.getProgress().read?.[door] ?? null;
    if (since !== null) answer([...rows.values()].filter(row => row.seq > since && !byPerson(row.record)));
    await award({announce: false});
    await remember();
    if (!panel.hidden) render();
    onChange();
    return true;
  }
  const recompute = () => { chronicle = chronicleOf([...rows.values()], {proposalOfReview, olderProposals}); };

  // What the person did answers at once; what grew from their remark answers when it arrives.
  function answer(fresh) {
    for (const {record} of fresh) {
      if (chronicle.withdrawn.has(record.id)) continue;
      const found = contributionOf(record);
      if (found) {
        const rule = contract.contributions[found.type];
        if (rule.voice_event) hear(rule.voice_event, {key: found.id});
        say(say1(rule));
      }
    }
    const freshIds = new Set(fresh.map(row => row.record.id));
    for (const remark of chronicle.remarks) for (const fruit of remark.fruits) if (freshIds.has(fruit.id)) {
      hear(contract.contributions.fruit.voice_event, {by: 'agent', key: fruit.id});
      say(say1(contract.contributions.fruit, fruit.text || t('fruitOf')), {label: t('open'), run: () => open()});
    }
  }

  /** Write the milestones newly earned; a milestone of this visit sounds and rises (in play) or glows (elsewhere). */
  async function award({announce}) {
    const earned = newlyEarned(chronicle, marks(), {look, live, door});
    if (!earned.length) return;
    const update = Object.fromEntries(earned.map(item => [item.milestone.id, item.mark]));
    ctx.setProgress(await store.write({marks: update}).catch(() => ({...ctx.getProgress(), marks: {...marks(), ...update}})));
    onChange();
    if (!announce) return;
    const first = earned[0];
    hear(first.milestone.voice_event, {key: first.milestone.id});
    if (learning()) showCard(first.milestone, first.mark);
  }
  async function remember() {
    if (!lastSeq) return;
    const read = ctx.getProgress().read ?? {};
    if ((read[door] ?? 0) >= lastSeq) return;
    ctx.setProgress(await store.write({read: {[door]: lastSeq}}).catch(() => ctx.getProgress()));
  }

  async function connect(next) {
    // A journal that cannot list its acts (an older bridge, a test double) leaves the chronicle to the look alone.
    if (!next || next === acts || disposed || typeof next.recent !== 'function') return;
    unsubscribe?.(); acts = next; rows = new Map(); lastSeq = 0; loading = new Map();
    proposalOfReview = new Map(); olderProposals = new Map(); decidedPending = false; recompute();
    // Subscribe before taking the snapshot. Notifications wait for it, including its progress writes.
    reading = reading.then(() => { if (!disposed && next === acts) return readAll(); }).catch(() => {});
    unsubscribe = acts.subscribe?.(() => void heardJournal()) ?? null;
    await reading;
  }
  function heardJournal() {
    reading = reading.then(async () => {
      if (!acts || disposed) return;
      // Finish a failed initial page before draining anything that arrived during the outage.
      if (loading && !(await readAll())) return;
      // Read back to the cursor, a window at a time, so a burst of acts larger than one window is never skipped.
      const unseen = new Map();
      let before = Number.MAX_SAFE_INTEGER;
      for (;;) {
        // A page that fails ends this drain with the cursor where it was; the next notification reads it all again.
        const page = await Promise.resolve().then(() => acts.recent({before, limit: READ_WINDOW})).catch(() => null);
        if (!Array.isArray(page)) return;
        for (const row of page) if (row.seq > lastSeq) unseen.set(row.seq, row);
        if (page.length < READ_WINDOW || page.some(row => row.seq <= lastSeq)) break;
        before = Math.min(...page.map(row => row.seq));
      }
      const fresh = [...unseen.values()].sort((a, b) => a.seq - b.seq);
      if (!fresh.length && !decidedPending) return;
      // A decision needs the decided fold; if it cannot be read, nothing moves and the next notification tries again.
      if ((decidedPending || fresh.some(row => ['review', 'withdrawal'].includes(row.record.kind))) && !(await readDecided(fresh))) return;
      for (const row of fresh) rows.set(row.seq, row);
      lastSeq = Math.max(lastSeq, ...fresh.map(row => row.seq));
      recompute();
      if (fresh.some(row => row.record.kind === 'withdrawal')) card.hidden = true;
      answer(fresh);
      await award({announce: true});
      await remember();
      if (!panel.hidden) render();
      onChange();
    }).catch(() => {});
    return reading;
  }

  /** The application's interface history: a look kept long enough earns «Свой облик». */
  async function interfaceState(state) {
    const milestone = contract.milestones.find(item => item.when?.look === 'kept');
    if (!live || !state || !milestone || (milestone.door && milestone.door !== door)) return;
    const keptMs = milestone?.kept_after_ms ?? 600000;
    clearTimeout(lookTimer);
    look = keptLook(state, {keptMs});
    if (look && !marks()[milestone.id]) await award({announce: true});
    // A look still young is checked again the moment it has been kept long enough, without waiting for a refresh.
    if (marks()[milestone.id] || disposed) return;
    const young = (state.commits ?? []).find(commit => commit.kind === 'edit' && commit.active && Date.now() - Date.parse(commit.at) < keptMs);
    if (young) lookTimer = setTimeout(() => void interfaceState(state), Math.max(0, Date.parse(young.at) + keptMs - Date.now()) + 50);
  }

  // ---------------------------------------------------------------- the page of a milestone
  function showCard(milestone, mark) {
    clearTimeout(cardTimer);
    card.replaceChildren(
      el('p', {className: 'kicker', textContent: t('milestoneKicker')}),
      el('h2', {textContent: localeValue({ru: milestone.ru, en: milestone.en}, lang())}),
      mark.epigraph ? el('blockquote', {className: 'epigraph', textContent: mark.epigraph}) : null,
      el('p', {className: 'gift'}, el('span', {className: 'gift__name', textContent: `${t('gift')}. `}), localeValue({ru: milestone.gift.ru, en: milestone.gift.en}, lang())),
      el('div', {className: 'mark-card__row'},
        el('button', {type: 'button', className: 'link', textContent: t('later'), onclick: () => { card.hidden = true; }}),
        el('button', {type: 'button', className: 'link', textContent: t('open'), onclick: () => { card.hidden = true; open(); }})));
    card.hidden = false;
    cardTimer = setTimeout(() => { card.hidden = true; }, 16000);
  }

  // ---------------------------------------------------------------- the chronicle itself
  const has = () => Object.keys(marks()).length > 0;
  const newest = () => Object.values(marks()).map(mark => mark.at).sort().at(-1) ?? '';
  const hot = () => has() && newest() > seen();
  const date = at => { try { return new Date(at).toLocaleDateString(lang(), {day: 'numeric', month: 'long', year: 'numeric'}); } catch { return at?.slice(0, 10) ?? ''; } };
  const gifted = section => contract.milestones.some(item => item.gift.section === section && marks()[item.id]);

  // The gift stays earned, but a withdrawn act must no longer be quoted on its page.
  function canQuote(item, mark) {
    if (!mark.act) return true;
    // The progress store can outlive this window or come from another door.
    if (item.id === 'remark-bore-fruit') return chronicle.remarks.some(r => r.fruits.some(f => f.id === mark.act));
    if (item.id === 'first-remark') return chronicle.remarks.some(r => r.id === mark.act);
    if (item.id === 'first-thread') return chronicle.threads.some(t => t.id === mark.act && (t.statement || t.reason) === mark.epigraph);
    return chronicle.reasons.some(r => r.id === mark.act);
  }
  function render() {
    const earned = contract.milestones.filter(item => marks()[item.id]);
    const head = el('header', {className: 'help__head'},
      el('div', {}, el('p', {className: 'kicker', textContent: t('kicker')}), el('h2', {textContent: t('head')})),
      el('button', {type: 'button', className: 'icon', title: t('close'), ariaLabel: t('close'), textContent: '×', onclick: close}));
    const pages = earned.length ? el('section', {className: 'pages'}, el('h3', {textContent: t('milestones')}),
      ...earned.map(item => { const mark = marks()[item.id];
        return el('article', {className: 'page'},
          el('p', {className: 'page__date', textContent: date(mark.at)}),
          el('h4', {textContent: localeValue({ru: item.ru, en: item.en}, lang())}),
          mark.epigraph && canQuote(item, mark) ? el('blockquote', {className: 'epigraph', textContent: mark.epigraph}) : null,
          el('p', {className: 'gift'}, el('span', {className: 'gift__name', textContent: `${t('gift')}. `}), localeValue({ru: item.gift.ru, en: item.gift.en}, lang())),
          item.gift.action === 'restore-look' && mark.sha && mark.source === door ? el('button', {type: 'button', className: 'level is-on', textContent: t('restore'), onclick: () => void restoreLook(mark.sha)}) : null); }))
      : el('p', {className: 'why', textContent: t('empty')});
    const sections = [];
    if (gifted('remarks') && chronicle.remarks.length) sections.push(el('section', {className: 'family'}, el('h3', {textContent: t('remarks')}),
      el('ul', {}, ...chronicle.remarks.slice().reverse().map(remark => el('li', {className: 'is-here entry'},
        el('span', {className: 'what', textContent: remark.text}),
        el('span', {className: 'why', textContent: remark.fruits.length && gifted('remarks') && marks()['remark-bore-fruit']
          ? remark.fruits.map(fruit => `${t('grew')}: ${fruit.text || fruit.kind} (${fruit.by})`).join(' · ')
          : remark.fruits.length ? `${t('grew')}: ${remark.fruits.length}` : t('waits')}))))));
    if (gifted('threads') && chronicle.threads.length) sections.push(el('section', {className: 'family'}, el('h3', {textContent: t('threads')}),
      el('ul', {}, ...chronicle.threads.slice().reverse().map(thread => el('li', {className: 'is-here entry'},
        el('span', {className: 'what', textContent: thread.statement || thread.reason}),
        el('span', {className: 'why', textContent: thread.places.join(' ↔ ')}))))));
    if (gifted('reasons') && chronicle.reasons.length) sections.push(el('section', {className: 'family'}, el('h3', {textContent: t('reasons')}),
      el('ul', {}, ...chronicle.reasons.slice().reverse().map(item => el('li', {className: 'is-here entry'},
        el('span', {className: 'what', textContent: item.reason}),
        el('span', {className: 'why', textContent: `${t(item.type === 'reject' ? 'rejected' : 'accepted')} · ${date(item.at)}`}))))));
    panel.replaceChildren(head, el('div', {className: 'chronicle__body'}, pages, ...sections));
  }
  async function restoreLook(sha) {
    if (!live) return say(t('lookOnlyApp'));
    try { await getJson('/__interface/v1/rollback', {to: sha}); hear('interface.changed'); say(t('restored')); }
    catch (error) { say(t('restoreFailed', error.message)); }
  }
  function open() {
    render(); panel.hidden = false; card.hidden = true;
    try { localStorage.setItem(SEEN, newest()); } catch { /* this visit only */ }
    onChange();
    panel.querySelector('button')?.focus();
  }
  function close() { panel.hidden = true; onChange(); }
  const onKey = event => { if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); event.stopPropagation(); close(); } };
  window.addEventListener('keydown', onKey, {capture: true});

  return {
    connect, interfaceState, open, close, has, hot, heard: () => reading,
    toggle: () => panel.hidden ? open() : close(),
    get isOpen() { return !panel.hidden; }, get chronicle() { return chronicle; }, title: () => t('chronicleTitle'), label: () => t('chronicle'),
    dispose() { disposed = true; unsubscribe?.(); clearTimeout(cardTimer); clearTimeout(lookTimer); window.removeEventListener('keydown', onKey, {capture: true}); card.remove(); panel.remove(); },
  };
}
