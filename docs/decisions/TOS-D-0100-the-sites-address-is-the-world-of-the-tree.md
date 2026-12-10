# TOS-D-0100 The Site's Address Is the World of the Tree

## Index Metadata

- Decision ID: TOS-D-0100
- Original date: 2026-12-10
- Surface classes: access/web, access/webmcp, bonsai manifests
- ToS layers: access
- Tree classes: none
- Guard families: source-first authority, derived projection
- Posture: accepted by explicit operator instruction

## Context

The site's own address listed four stands as cards, from a list written in the
code. The operator asked that entering ToS feel like entering a carefully made
game: one space where the stands grow as branches of one Tree, where what waits
for the person, the path walked and the next step live inside the world, and
where a new stand appears by itself. The interface rule stays: in each place
only what that place needs, beautiful and quiet, the rest on request.

## Decision

1. **The stands come from the bonsai.** A stand is any bonsai whose manifest
   (`tos.bonsai.v1`) names a stand path and whose page the site has
   (`access/web/<id>/index.html`). `access/web/tools/world/stands.mjs` reads them
   when the site is built and gives the browser `virtual:tos-world`; the build's
   pages, every stand's bar (`STANDS`) and the world take their list from it. A
   manifest gains `summary`, the one line the world shows; titles and summaries
   in Spanish, German and Chinese come from the display catalogs.
2. **One Tree, a branch per stand, in the order the Tree grew them.** The
   earliest graft (`graft.grafted`) grows lowest; each next branch turns by the
   golden angle. A branch carries a twig for every ring of its graft map
   (works, agents, places…) and leaves in proportion to each ring: lit where the
   Tree already holds the identity (`resolved`), in bud where its source owner's
   route would still have to mint it. The leaves show the graft as the bonsai
   record it; they claim nothing about canon.
3. **The screen is a function of the data and the camera.** `world-grow.mjs`
   computes the Tree from the world alone; the page draws it through the stands'
   camera mathematics (`constructor/sky-camera.mjs`). The Tree rests turned so
   that no branch points at the eye; choosing a branch turns it toward the eye
   and unfolds its name. Nothing moves while nothing changes: the Tree grows in
   once, the camera eases only when turned, reduced motion skips both.
4. **What waits, what was walked, what is next live in the world.** At the
   person's bridge a ring at a branch tip and a number at its name count the
   proposals in review that concern that stand. The places walked in each stand
   are remembered in this browser only (`world-memory.mjs`) and lie as stones
   along the roots. The next step is one: a stand where proposals wait, else
   where the reader stopped, else the first branch not yet walked; its branch
   turns toward the eye once the Tree has grown.
5. **One language of action.** The world's keys are in the one registry
   (TOS-D-0093) under the scope `world`: ← → walk the branches, Enter goes in,
   O frames the Tree, = and − bring it nearer and farther. Alt+W, from any
   stand, returns to the world with that stand's branch turned toward the eye.
   An agent reads and moves the same world through `window.tosWorld` and the
   WebMCP tools `tos.world.look`, `tos.world.focus`, `tos.world.turn` (with
   `predict`) and `tos.world.enter`.

## Options Considered

- Keep the cards and add counters: a list, not a world; the stands stay a menu
  written in code.
- A three-dimensional engine for the home page: a library in the first view for
  what the stands' own camera already computes.
- Size branches by the stands' full graphs: exact, but each stand's catalog would
  load before the first view. The graft map is small, uniform across bonsai and
  says how far each is grafted onto the Tree.

## Rationale

The Tree is the project's own image of itself; the stands are bonsai grafted
from it. Making the address the Tree lets the person see at once what grows
where, how far each bonsai has come into the Tree, what waits for them and
where to go, without a panel. Reading everything from the bonsai keeps the
world honest and lets a new stand join with its manifest and page alone.

## Consequences

- A new stand needs its bonsai manifest (with `stand.path` and `summary`) and its
  page; the build, the bars and the world take it.
- The world's first view stays within the home page's budget
  (`tools/first-view-budget.json`); its keys, agent verbs and the bridge load
  after the first view.
- The sound of the world comes from what happened (`space.select`,
  `space.settle`, `door.open`); its key actions are silent in the sound contract.

## Source Surfaces

- `access/web/tools/world/stands.mjs`, `access/web/vite.config.ts`
- `access/web/src/home/world.mjs`, `world-grow.mjs`, `world-memory.mjs`,
  `world-keys.mjs`, `world-agent.mjs`, `home.mjs`, `home.css`
- `access/web/src/public-research/stands.mjs`, `app.mjs`
- `access/contracts/keymap.v1.json`, `access/contracts/sound.v1.json`
- `bonsai/*/bonsai.json` (`summary`), `bonsai/locales/*.json`

## Validation

- `npx vitest run src/home` in `access/web`; the whole suite stays green.
- `node tools/first-view-budget.mjs dist` after a build.
- A live run on the person's machine: the Tree grows in, the next branch turns,
  ← → and Enter, Alt+W from a stand, `tosWorld.look()` matches the screen.
