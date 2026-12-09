# TOS-D-0093 One Keymap for the Person and Agents

## Index Metadata

- Decision ID: TOS-D-0093
- Original date: 2026-12-09
- Surface classes: access/web, access/app, access/contracts
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

The stands grew keys one owner at a time: Ctrl+K in the action layer, L, /, O,
B, F, G, ] and [ in the space, Alt with a digit in the workplaces, Ctrl+Z in
the workspace. The application (access/app) adds places of its own: review,
the interface panel with its way back, the hub and the path of initiation.
Nothing said which chords were taken, which belong to GNOME or Chromium, or
which an agent may press.

On 2026-12-09 Dionysus asked for keyboard control designed fundamentally and
ahead: only right combinations with a useful payload, so useful that agents
prefer them to clicks; a light interface; the same actions later on Android,
with the PC version under his own system first.

## Decision

- One registry, `access/contracts/keymap.v1.json`. A binding names its chord
  (physical `KeyboardEvent.code`), scope, action, a precondition (`when`), a
  result that can be checked (`does`), a mnemonic, its touch form and who may
  press it (`press`, a tool, or `person-only`).
- A grammar of families, so a new action has its place before it exists:
  a bare key is a verb on what is in sight; Shift is its stronger form; Ctrl
  is text and history (palette, undo, confirm); Alt with a letter goes to a
  place of the application and works in fields too; Alt with Shift inverts it;
  Alt with a digit is a workplace; Alt with ↑/↓ walks the open list; Escape
  closes one layer; F1 lists what works here.
- Reserved chords keep places for actions to come (tickets, journal, agents,
  space, compare, note, propose, canon forms, map, sources, the agent's hand).
  Chords GNOME, Chromium or text fields own are listed and refused.
- `access/web/src/keymap.mjs` reads the registry with no imports; a test
  refuses a clash where scopes meet, a forbidden or reserved chord bound, a
  stand key missing from the registry, or a binding without a touch form.
- Agents press the same chords through `tos.keys.press` and read what works
  now through `tos.keys.map`. A pressed chord reaches the page as a person's
  keydown and answers whether an owner handled it, so one chord replaces a
  search for a control, its coordinates and a click. The decision chords
  (accept, reject) are person-only: the page ignores them from an agent, as
  the bridge refuses an agent's review act (TOS-D-0089).
- The palette shows each action's chord; F1 shows them by family.

## Options Considered

- Keep keys with their owners and document them: clashes and browser
  collisions would be found by people, not by a test.
- Ctrl chords for places: Chromium owns most Ctrl letters.
- Russian mnemonics on Russian letters: the stand already keys by physical
  code with Latin mnemonics; labels show both letters instead.

## Rationale

A chord is the shortest deterministic path from intent to result for a person
and an agent alike. A registry with preconditions and results turns it into an
API an agent can plan with, and a test keeps it free of collisions as it grows.

## Consequences

- A new keyboard action enters the registry first; the test fails otherwise.
- The touch forms are named now and implemented with the Android version.
- Remapped keys (control settings) keep their registry binding through `remap`.

## Source Surfaces

- `access/contracts/keymap.v1.json`
- `access/web/src/keymap.mjs`, `access/web/src/keymap.test.mjs`
- `access/web/src/public-research/action-layer.mjs`, `act-desk.mjs`, `page-agent.mjs`
- `access/app/learn/shell.js`, `access/app/hub/hub.js`

## Validation

`npx vitest run src/keymap.test.mjs` in `access/web`; a live run in the
application: every Alt chord from a field and from the space, the review walk
and decision by keyboard, F1, and an agent's `tos.keys.press`.
