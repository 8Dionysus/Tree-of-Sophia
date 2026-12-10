// What the Tree offers an agent, read from its own contracts at the moment of asking. A contract that a branch has
// not landed yet is simply absent; a new contract row appears here without editing the kit.
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

const read = path => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; } };
const ru = value => (value && typeof value === 'object') ? (value.ru ?? value.en ?? Object.values(value)[0]) : value;

export function capabilities(repo) {
  const contracts = join(repo, 'access', 'contracts');
  const out = {repo, contracts: existsSync(contracts) ? readdirSync(contracts).filter(name => name.endsWith('.json')).sort() : []};

  const keymap = read(join(contracts, 'keymap.v1.json'));
  if (keymap) out.keys = {decision: keymap.decision, grammar: keymap.grammar?.map(g => `${g.family}: ${g.chord} — ${g.means}`),
    bindings: keymap.bindings.map(b => ({chord: b.chord, id: b.id, label: ru(b.label), scope: b.scope, agent: b.agent ?? 'press', does: b.does}))};

  const pages = read(join(contracts, 'page-commands.v1.json'));
  if (pages) out.page_commands = pages.commands.map(c => ({id: c.command_id, availability: c.availability, effect: c.effect}));

  const kinds = read(join(contracts, 'act-kinds.v1.json'));
  if (kinds) out.acts = {kinds: kinds.kinds.map(k => ({name: k.name, does: k.description, grounds: k.grounds, body: k.body_required})),
    categories: kinds.categories, decisions_belong_to: 'the person (review)'};

  const roles = read(join(contracts, 'agent-roles.v1.json'));
  if (roles) out.agent_roles = roles.roles.map(r => ({id: r.id, name: ru(r.name), does: r.does, appends: r.appends, refuses: r.refuses}));

  const forms = read(join(contracts, 'canon-forms.v1.json'));
  if (forms) out.canon_forms = forms.forms.map(f => ({id: f.id, kind: f.kind, category: f.category, description: f.description,
    proposer_fills: f.fields.filter(x => x.who === 'proposer').map(x => ({path: x.path, rule: x.rule})),
    bonsai_fills: f.fields.filter(x => x.who === 'bonsai').map(x => x.path)}));

  const edits = join(repo, 'access', 'web', 'tools', 'interface-edits', 'cli.mjs');
  if (existsSync(edits)) out.interface_edits = {cli: 'node access/web/tools/interface-edits/cli.mjs', verbs: ['commit <слова>', 'undo', 'rollback <коммит|base>', 'redo <коммит отката>', 'log [--json]'],
    rule: 'облик меняется свободно и с откатом (TOS-D-0090); канон — только через «Принять»'};
  if (existsSync(join(repo, 'bonsai', 'lib', 'canon-ready.mjs'))) out.canon_ready = 'node bonsai/lib/cli.mjs canon-ready <stand>';

  out.authority = 'Агент предлагает; данные Древа (канон) меняет только «Принять» человека. Рука агента помечает свои события, и стол рассмотрения их не принимает.';
  return out;
}

/** Playbooks are SKILL.md folders: one source for Claude Code skills, Codex skills, MCP prompts and tos_kit_playbook. */
export function playbooks(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, {withFileTypes: true}).filter(entry => entry.isDirectory()).map(entry => {
    const path = join(dir, entry.name, 'SKILL.md');
    if (!existsSync(path)) return null;
    const body = readFileSync(path, 'utf8');
    const front = /^---\n([\s\S]*?)\n---\n/.exec(body)?.[1] ?? '';
    const field = key => new RegExp(`^${key}:\\s*(.*)$`, 'm').exec(front)?.[1]?.trim() ?? '';
    return {name: field('name') || entry.name, description: field('description'), path, body: body.replace(/^---\n[\s\S]*?\n---\n/, '').trim()};
  }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
}
