#!/usr/bin/env node
// Interface edits from the command line (TOS-D-0090) — what an agent in the person's checkout calls after changing how
// the stands look:
//
//   node access/web/tools/interface-edits/cli.mjs commit "сделай карту плотнее"   record the change as one commit
//   node access/web/tools/interface-edits/cli.mjs undo                           one step back
//   node access/web/tools/interface-edits/cli.mjs rollback <commit|base>         back to a point
//   node access/web/tools/interface-edits/cli.mjs redo <undo commit>             take a step back back
//   node access/web/tools/interface-edits/cli.mjs log [--json]                   the interface's history
//
// The page under `npm run live` reloads by itself; the panel «Интерфейс» on it offers the same steps back.
import {fileURLToPath} from 'node:url';
import {commitEdit, undoLast, rollbackTo, redo, snapshot, repoRoot, InterfaceEditRefusal} from './edits.mjs';

const repo = repoRoot(fileURLToPath(new URL('.', import.meta.url)));
const [command, ...rest] = process.argv.slice(2);

function report(result) {
  if (result.commit) console.log(`интерфейс: ${result.commit.slice(0, 9)}${result.files ? ` (${result.files.length} файл.)` : ''}`);
  else console.log('интерфейс: менять нечего');
  if (result.canon?.length) console.log(`канон не тронут — меняется только через «Принять»: ${result.canon.join(', ')}`);
  if (result.other?.length) console.log(`вне интерфейса, оставлено как есть: ${result.other.join(', ')}`);
}

try {
  switch (command) {
    case 'commit': report(commitEdit(repo, {subject: rest.join(' ')})); break;
    case 'undo': report(undoLast(repo)); break;
    case 'rollback': {
      const to = rest[0] === 'base' ? snapshot(repo).base : rest[0];
      if (!to) throw new InterfaceEditRefusal('Назовите точку: коммит правки или base.');
      report(rollbackTo(repo, to));
      break;
    }
    case 'redo': report(redo(repo, rest[0] ?? '')); break;
    case 'log': {
      const state = snapshot(repo);
      if (rest.includes('--json')) { console.log(JSON.stringify(state, null, 2)); break; }
      for (const commit of state.commits) console.log(
        `${commit.short}  ${commit.active ? '●' : '○'} ${commit.kind.padEnd(4)}  ${commit.at.slice(0, 19).replace('T', ' ')}  ${commit.subject}`);
      if (state.pending.interface.length) console.log(`не зафиксировано: ${state.pending.interface.join(', ')}`);
      break;
    }
    default:
      console.log('usage: cli.mjs commit <words> | undo | rollback <commit|base> | redo <undo commit> | log [--json]');
      process.exit(command ? 2 : 0);
  }
} catch (error) {
  if (!(error instanceof InterfaceEditRefusal)) throw error;
  console.error(`интерфейс: ${error.message}${error.paths ? `\n  ${error.paths.join('\n  ')}` : ''}`);
  process.exit(1);
}
