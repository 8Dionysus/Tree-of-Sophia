# TOS-D-0098 The Tree's Shell on Every Page

## Index Metadata

- Decision ID: TOS-D-0098
- Original date: 2026-12-10
- Surface classes: access/web, access/app, access/contracts
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

The keymap (TOS-D-0093), the sound language (TOS-D-0095), F1 and the quiet
strip with what waits for a decision were built as the desktop application's
layer: `access/app/learn/shell.js`, served and injected by the live dev
server's plugin. The published site and every page outside the application had
none of them, although they are mechanics of the Tree, not of the application
or of any bonsai. The strip counted proposals by asking the bridge over HTTP,
and the server polled the bridge every two seconds to tell the page.

On 2026-12-10 Dionysus asked to carry the most useful mechanics into the Tree
itself, independent of particular bonsai, with every window holding only what
it needs there, beautiful and intuitive.

## Decision

- The shell is the site's own module, `access/web/src/shell/shell.mjs`, with
  its style and the person's progress (`progress.mjs`). Every stand and the
  home load it after their first paint; the Android build keeps its own
  surface.
- What the strip holds follows what the page has, never a stand's name:
  «Решения» where the page keeps an act journal and a review desk, the sound
  and «?» everywhere, and the application's own items (the door to the hub,
  «Облик» with its way back, the path) only inside the application, which the
  live server marks with `<meta name="tos-app">`.
- Proposals are counted from the page's own act journal (browser or bridge)
  through its subscription; the server no longer polls the bridge for the page.
- Progress has one shape (`tos.learn.v1`): the application keeps it in
  `learn.json` for every door, the published site in the browser's storage.
- The published site starts with the sound quiet and shows no hints; the
  visitor turns the sound up from the strip or with Alt+V.
- The shell speaks the page's language: Russian and English authored, Spanish,
  German and Simplified Chinese from the site's catalogs.
- The shell names the actions it has on the page (`data-actions`); an agent's
  `tos.keys.map` lists a shell chord only when it works there.
- Other owners extend the strip through `window.tosShell.addItem` rather than
  a second bar.

## Options Considered

- Keep the shell in the application: the Tree's own pages would stay without
  its keys and voice, and every new mechanic would be built twice.
- Inject the application's script into the published build: a dev-server
  route cannot serve a static site, and the script spoke Russian only.

## Rationale

The keymap and the sound language are the Tree's grammar of action. A grammar
that holds in one window only is a feature of that window; one shell, one
module, one test and one set of words makes it the Tree's.

## Consequences

- The application's plugin serves only the path of initiation and its
  endpoints; the shell's files moved out of `access/app/learn/`.
- A new item of the Tree's chrome is added to the shell or through `addItem`.
- The keymap's shell bindings name `access/web/src/shell/shell.mjs` as owner.

## Source Surfaces

- `access/web/src/shell/shell.mjs`, `shell.css`, `progress.mjs`, `shell.test.mjs`
- `access/web/src/public-research/app.mjs`, `access/web/src/home/home.mjs`
- `access/web/src/public-research/page-agent.mjs`, `access/contracts/keymap.v1.json`
- `access/app/learn/plugin.mjs`
- `access/web/src/public-research/locales/{es,de,zh-Hans}.json`

## Validation

`npx vitest run` in `access/web`; `npm run build:public-research` with its
first-view budget; a live run in the application and on the built site: the
strip on each stand and the home, Alt chords from a field, F1, the sound
modes, a proposal arriving with its voice and its number.
