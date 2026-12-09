# TOS-D-0090 Live Interface Changes with Rollback

## Index Metadata

- Decision ID: TOS-D-0090
- Original date: 2026-12-09
- Surface classes: access, access/web
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: source-first authority, bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

The agent interface lets an agent propose and the person accept (TOS-D-0089),
which is right for the Tree's data: a link, a reading or a word of the Tree
must not change because a model said so. How the Tree is shown is another
matter. When the person says «сделай карту плотнее» or «добавь панель
источников», waiting for a proposal, a review, a build and a publication for a
change of layout makes the conversation with the agent slow without protecting
anything. On 2026-12-09 Dionysus decided: the canon (the Tree's data) changes
only through «Принять»; the interface the agent changes freely, with rollback.

## Decision

In the person's own checkout the interface is `access/web` (the stands' pages,
styles and scripts). An agent changes it directly:

- `access/web/tools/local-loop.sh` serves the stands live from source (Vite in
  front of the person's bridge, `access/web/tools/interface-live/`); a saved
  change is on the page at once. The bridge keeps the act journal and MCP; the
  live server passes the page's `/__bridge/` and `/mcp` to it and listens on
  127.0.0.1 only. `--built` keeps the former mode.
- Each change is one local git commit of `access/web` only, made by
  `node access/web/tools/interface-live/changes.mjs record "<the person's
  words>"`, carrying the words in its message (`ToS-Interface: change`,
  `ToS-Said`). Nothing outside `access/web` — `bonsai/`, `ToS/` — is ever in
  such a commit, whatever else is changed or staged.
- The page's «Интерфейс» panel lists the changes and takes back the newest one
  («Откатить», Ctrl+Alt+Z: its exact inverse as a new commit) or returns the
  interface to any earlier point («Вернуть сюда», `git restore` of
  `access/web` to that commit, as a new commit). Changes not yet committed are
  committed first, so a rollback never loses work; a rollback can itself be
  taken back.

These commits are the person's local work; landing them on `main` follows the
ordinary route.

## Options Considered

- Changes as proposals with «Принять», like the Tree's data: every view tweak
  waits for review, and the person reviews code instead of looking at the
  page.
- A separate undo store beside Git: a second history of the same files.
- Rebuilding the site after each change: a minute and a half per step instead
  of a hot reload.

## Rationale

A change of view is judged by looking at it and is fully reversible, so the
safeguard is rollback, not prior acceptance; Git is already the checkout's
history and gives exact, inspectable, reversible steps. Keeping the commits to
`access/web` keeps the boundary of TOS-D-0089 mechanical: the Tree's data
still has the act desk as its only way in.

## Consequences

- The live mode needs the browser rules built
  (`access/deploy/cloudflare-worker/generated`), as a build does.
- A layer of the public corpus is served from a built site when there is one.
- Commits of the person's own edits to `access/web` that are not interface
  changes are not in the panel; «Вернуть сюда» restores all of `access/web`.
- Removal condition of the transitional runner: as for TOS-D-0089, the local
  loop gives way when the installed product starts the bridge, the applier
  and the live interface itself.

## Source Surfaces

- `access/web/tools/interface-live/changes.mjs`, `vite-plugin.mjs`, `panel.mjs`
- `access/web/vite.config.ts`
- `access/web/tools/local-loop.sh`

## Validation

`npx vitest run tools/interface-live` in `access/web`; a live run of
`local-loop.sh`: a change of a stand's style shown without reload, recorded,
taken back from the panel and returned to a point.
