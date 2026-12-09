# TOS-D-0090 The Live Interface with a Way Back

## Index Metadata

- Decision ID: TOS-D-0090
- Original date: 2026-12-09
- Surface classes: access/web
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: source-first authority, bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

The agent interface lets an agent propose and the person accept (TOS-D-0089),
but how the stands look — the map, the panels, the reader — changes only by a
pull request, CI and a publication. The person wants to say «сделай карту
плотнее» or «добавь панель источников» and see it at once, as long as nothing
is lost and every step can be taken back.

On 2026-12-09 Dionysus decided: the canon (the Tree's data — fragments, links,
sources) changes only through «Принять»; the interface the agent changes
freely, with a way back.

## Decision

In the person's own checkout, under `npm run live` (`access/web/tools/local-loop.sh
--live`):

- The stands are served by the Vite dev server on the loopback, so a change of
  the site's source shows on the open page at once (styles without a reload,
  modules with one). The person's bridge stays behind the page for the act
  journal, MCP and the accepted links: the dev server relays `/__bridge/v1/` to
  it with the person's key, only for a page of its own origin.
- The interface is `access/web/src/`, `access/web/public/` and the stands' page
  shells. An agent records each change of it as one local commit marked
  `ToS-Interface: edit`, with the person's words as its subject
  (`access/web/tools/interface-edits/cli.mjs commit "<words>"`).
- Paths of the canon — `bonsai/`, `ToS/`, `access/contracts/` — never enter an
  interface commit. They are left as they are and named in the answer; they
  change only through «Принять» (TOS-D-0089) and the owners' routes.
- A step back is a commit too: `git revert` of interface commits, marked
  `ToS-Interface: undo` with `ToS-Interface-Reverts` naming them. One step back,
  back to any point (the state right after a chosen edit, or before every
  edit), and «Вернуть» — the revert of a step back — are offered by the panel
  «Интерфейс» on every live page and by the same command. A step back that does
  not apply cleanly changes nothing and says so.
- The panel and its API live in `access/web/tools/interface-edits/`, outside the
  interface's own paths, in a shadow root with no imports from the site, so no
  interface edit can break the way back.

Nothing is pushed. What the person wants to keep goes to the public site by
the ordinary route: a pull request of those commits.

## Options Considered

- Rebuild the static site on every change: tens of seconds per step instead of
  under one.
- Undo by `git reset`: fast, but a step back would erase history, and «Вернуть»
  would depend on the reflog.
- Let the agent commit anything it touched: the canon would slip into the
  interface's history and its rollback.

## Rationale

The person's look-and-feel experiments are personal work on a derived
projection; they never touch source, review or canon, so they need no
acceptance step — only visibility and reversibility. Git already gives both:
each change has an author, words and a diff, and reverts keep the whole path.
Keeping the canon's paths out of interface commits holds the boundary of
TOS-D-0089 mechanically, not by convention.

## Consequences

- `npm run live` needs the browser rules built (`local-loop.sh` stops at once
  when they are missing) and the public-research site built once: the bridge
  serves it, and the live server takes the stands' layers, and the public
  corpus when `access/web/public` lacks it, from that build.
- Every open panel refreshes itself when the interface's history changes,
  whoever changed it.
- Interface commits land on whatever branch the checkout has; the person keeps
  or drops them like any other commit.
- An agent that forgets to commit leaves the change visible in the panel as
  «не зафиксировано» with a button to record it; a step back over such a file
  is refused until it is recorded.
- Removal condition of the transitional runner: as for TOS-D-0089, `local-loop.sh`
  gives way when the installed product starts the bridge and the live server itself.

## Source Surfaces

- `access/web/tools/interface-edits/` (`edits.mjs`, `cli.mjs`, `plugin.mjs`, `panel.js`, `panel.css`)
- `access/web/vite.config.ts`
- `access/web/tools/local-loop.sh`, `access/web/package.json`

## Validation

`npx vitest run tools/interface-edits` in `access/web`; a live run: an agent's
change of a stand's style committed from the shell, seen on the open page
without a reload, taken back and returned from the panel.
