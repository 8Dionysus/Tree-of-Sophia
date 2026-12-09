# TOS-D-0095 The Sound Language

## Index Metadata

- Decision ID: TOS-D-0095
- Original date: 2026-12-09
- Surface classes: access/web, access/app, access/contracts
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

The application (access/app) speaks only with its eyes: a proposal of an agent
waits in a counter, an accepted link appears on the map, an interface edit
rolls back with a toast. On 2026-12-09 Dionysus asked for useful, pleasant,
light but memorable sounds that give the Tree its atmosphere: unique, never
tiring, only helping. The application is being made quieter at the same time,
so the sounds must not add noise.

## Decision

- One contract, `access/contracts/sound.v1.json`: a few voices, each with one
  meaning, the actions of the keymap (TOS-D-0093) or the events it answers,
  its tier and its notes. Every action of the keymap has a voice or a written
  reason to be silent; a test holds it so.
- Voices sound from what happened, not from a button: a decision after the
  journal wrote it (`tos-action` from the act desk), an undo after the
  interface history took it, a proposal when the journal's open count grows,
  an interface edit when its history changes from elsewhere, a leaf when the
  path's progress grows. Moving about sounds with its chord and with the
  pointer: the shell hears hover, drag, wheel, clicks, `details` toggles and
  dialogs at the document, so no stand needs code of its own.
- All notes come from one tuning, Pythagorean Dorian on D (pure fifths and
  fourths), so the voices are one family: lyre, bronze, glass, air, wood. The
  seal of the canon (accept) is the one leitmotif and never moves; the others
  turn to another degree of the mode on each play.
- Synthesized on the device by `access/web/src/sound.mjs` (Web Audio, no
  imports, no samples, no network). Its `plan` decides without audio; its
  `schedule` plays on any audio context, so the palette page and its
  recordings (`access/web/tools/sound/`) use the very code the application
  plays.
- Every touch answers by default, in a whisper. Modes: off, quiet (what waits
  for the person and the seal of the canon), full, the default (and a whisper
  for each touch of the space: a star under the pointer, the sky turned,
  settled or zoomed, a sheet opened or closed, a level of a source unfolded or
  folded, a lens changed, any other button); the agent's hand is a separate
  choice. (First made quiet by default; on trying it Dionysus found almost no
  sound while exploring, so the whispers became the default.) A voice repeated within a minute is quieter each time (to a
  fifth); the same voice is not repeated within 300 ms, so a burst is one
  sound. A hidden window plays only a proposal; prefers-reduced-motion
  silences the voices that accompany motion.
- What an agent did sounds with the same voice, softer, darker and a little to
  the right: the person hears who acted.
- Alt+V (Alt+М) steps the mode; F1 holds the mode, the volume and the hand.
  The choice is kept in the path's progress (`learn.json` `sound`), one for
  every door. The application's window may play before a key
  (`--autoplay-policy=no-user-gesture-required`) so the Tree can wake aloud.

## Options Considered

- Recorded samples: heavier, licensed, and fixed; synthesis varies each play
  and weighs a few kilobytes.
- Sounds bound to buttons: a click that changed nothing would still sound,
  and the same act made by keyboard, palette or an agent would not.
- A sound for every action: the default would be noise; frequent events fade
  and moving about is a choice instead.

## Rationale

A sound is a second channel for what the eyes may miss: the agent's proposal
while the person reads, the seal of the canon, a step taken back. Short
abstract sounds with a learned meaning (earcons) in one tuning become a
language the person learns once and hears without attention.

## Consequences

- A new action enters the keymap and the sound contract together; the test
  fails otherwise.
- The agent's hand (TOS-D-0092) sounds through `tos-sound` with
  `{event: 'agent.hand', by: 'agent'}` once that branch lands; until then the
  voice exists and is off by default.
- Android takes the same contract and engine.

## Source Surfaces

- `access/contracts/sound.v1.json`, `access/contracts/keymap.v1.json` (Alt+V)
- `access/web/src/sound.mjs`, `access/web/src/sound.test.mjs`
- `access/web/tools/sound/page.mjs`, `access/web/tools/sound/record.mjs`
- `access/app/learn/shell.js`, `shell.css`, `plugin.mjs`; `access/app/tos-app.mjs`
- `access/web/src/public-research/act-desk.mjs`

## Validation

`npx vitest run src/sound.test.mjs src/keymap.test.mjs` in `access/web`;
`node tools/sound/record.mjs <dir>` renders every voice and a scene offline
with their peaks; a live run in the application on AbyssPC: a proposal by the
lesson agent, accept and reject, Alt+Z and Alt+Shift+Z, a leaf of the path,
Alt+V through the modes.
