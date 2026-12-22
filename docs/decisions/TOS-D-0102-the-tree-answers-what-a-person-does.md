# TOS-D-0102 The Tree Answers What a Person Does

## Index Metadata

- Decision ID: TOS-D-0102
- Original date: 2026-12-10
- Surface classes: access/web, access/contracts
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

The Tree has three modes (`access/web/src/public-research/experience-view.mjs`):
the original map, the reference and the learning mode («Небо, которое
открывают ваши связи»). A person's remarks, decisions on links and proposals
already go into the act journal, but nothing answered them: the work vanished
into the desk without a sound or a trace.

On 2026-12-10 Dionysus set the posture of play in ToS: the original Tree does
not impose a game, it is a space for acquaintance; play rewards actions
(remarks, work on links, work on the Tree) and answers them warmly; it never
tests the person in an endless loop of questions; a look of one's own is marked
once, with a useful or pleasant payload, sound and style, never a cheap
achievement; the material teaches by itself. Debates with agents
(«Палестра») and trials are separate spaces, outside this decision.

## Decision

- Every contribution of the person is answered at once in every mode: a voice
  of the sound language and one line on the strip. A remark, an accepted
  thread and a refusal with its reason each have their own words.
- What grows from a person's remark (an agent's proposal, answer or note that
  names it) returns to the person as the remark's fruit, with its own voice,
  once, on the first page that reads it.
- The chronicle (Летопись, Alt+Y, an item on the shell's strip) is a view of the
  act journal, never a second store. It shows milestones as pages of a book
  (date, epigraph from the act itself, gift) and, as gifts are earned, the
  person's remarks with their fruits, threads and reasons.
- A milestone is earned once, never counted, never repeated
  (`access/contracts/milestones.v1.json`): first remark, first thread,
  reasoned refusal, remark that bore fruit, and «Свой облик» — a look of the
  interface kept for ten minutes in the application, whose gift is a way back
  to exactly that look.
- Outside the learning mode a milestone only glows on the strip; its page rises
  by itself only in the learning mode, where the person chose play.
- The progress keeps only the marks and how far each door read its journal
  (`tos.learn.v1` `marks`, `read`).

## Options Considered

- Badges, points, streaks: counting rewards the count, not the thought, and
  turns acquaintance into a test.
- A separate store of contributions: a second truth beside the journal that
  would drift from it.
- Pages of milestones everywhere: they would interrupt a visitor who came to
  read, not to play.

## Rationale

The chronicle answers the act, not the score. Its words come from the person's
own remark or decision, its gifts open views of their own work, and nothing in
it decides, appends or touches the canon. One contract owns the kinds, voices
and texts, so a stand or an agent cannot invent a reward.

## Consequences

- The shell lends the chronicle its store, sound and line; the strip shows
  «Летопись» only once there is something in it.
- New milestones are added to the contract with a voice in
  `access/contracts/sound.v1.json`; the keymap carries `tos.app.chronicle`.
- Deep unfolding, echo and the doors to «Палестра» and trials follow in their
  own changes.

## Source Surfaces

- `access/contracts/milestones.v1.json`, `access/contracts/sound.v1.json`,
  `access/contracts/keymap.v1.json`
- `access/web/src/shell/chronicle.mjs`, `chronicle.test.mjs`, `shell.mjs`,
  `shell.css`, `progress.mjs`
- Design: https://claude.ai/artifact/E8p9JfR4rBb9XVenPoECBP

## Validation

`npx vitest run` in `access/web` (chronicle, shell, sound, keymap); a live run
in the application: a remark answered with its voice, a milestone page in the
learning mode, «Свой облик» after ten minutes and its way back.
