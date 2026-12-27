# TOS-D-0115 The Core of a Thought

## Index Metadata

- Decision ID: TOS-D-0115
- Original date: 2026-12-26
- Surface classes: contracts, scripts/validation
- ToS layers: derived projection
- Tree classes: none
- Guard families: source-first authority, review separation
- Posture: accepted by the operator's choice of the first circle and of exact
  phrases

## Context

The Knower bonsai (TOS-D-0106) held the foundation of a core: Nietzsche's whole
oeuvre, the first editions the Tree maps, their units, and a reading list of the
places where the words of the thought stand. The core itself had only a rule in
`bonsai/CORE.md`. The core of a field, grown for Aesthetics, is cut by areas and
concepts and has no time. A thought of one author moves from book to book, and what
matters is the order of its places and what each does to the ones before.

The operator chose the sections that name the knower himself as the first circle,
and exact German phrases from the first editions as the formulas.

## Decision

**A thought has a core of its own form,** `tos.bonsai.thought.v1`, checked by
`bonsai/lib/thought.mjs`. It holds one concept, one conception for each place, and
links between conceptions. The statuses, verdicts and admissions are those of the
field, and the check of them is shared.

**A circle is complete.** The core names the class of the seed's words it takes.
Every place of that class has a conception or a written reason why it has none, and
the books read without such a place are listed. A gap can then be told from silence.

**A place has two times.** `dating` is the first print, from the Tree's claim.
`written` is the interval the records leave for the writing: the years of the work's
branch and no later than the first print, or the year the print itself names. A part
added in a later edition belongs to the branch whose years hold that edition. The
core is ordered by the second. The preface *Ueber das Pathos der Wahrheit*, first
printed in 1921 with the year 1872 under its title, stands first.

**A link leads from the later place to the earlier** by one of the registry's five
developments: expands, narrows, redefines, inverts, rejects. The registry asks for the
dimension of the comparison and for what was added, bounded, kept or reversed, so a
link carries both. `text` is claimed only where the work itself refers to the other
place. A comparison of ours is a `hypothesis`.

**A formula is whole sentences of the first edition,** transcribed from the page
image, with edition, source and rights. For *Zarathustra* it is the units of the
stand that keeps the text.

**Making and reading stay apart.** The maker's claims and the readers' verdicts are
separate files. A reader reads the place in the original, with the claim and without
the maker's reasons. A revised claim enters as the reader wrote it. The module is
derived from both.

## Options Considered

- The form of a field, with one area. It would need library entries, areas and research
  records that a single thought does not have, and it cannot say what came first.
- Order by the first print. Works left unpublished would stand decades after the
  thoughts they came before.
- A core of every place about knowing at once. The operator chose the
  figure first; the other places make the second circle.
- Locators without phrases. A reader of the core could not check a thesis against the
  words.

## Rationale

A thesis about a thought's development is only as good as the order of its places and
the exact words at each end. Both are now checked by a machine, and what remains for a
reader is the meaning.

## Consequences

- Another thought, or another author, can use the form: the module takes the oeuvre and
  the circle as they are.
- `written` is an interval of years. Two places of the same years are put in an order
  that claims nothing.
- The conceptions are the stand's proposals, read by models. They are not exported to
  the Tree and not admitted there.

## Source Surfaces

- `bonsai/CORE.md`, "A core of a thought"
- `bonsai/lib/thought.mjs`, `bonsai/lib/graft.mjs`, `bonsai/lib/field.mjs`
- `bonsai/review/knower/thought.json`, `bonsai/review/knower/readings/`,
  `bonsai/review/knower/thought.mjs`
- `bonsai/knower/thought.json`, `bonsai/knower/fragments.json`

## Follow-Up Route

The second circle, a person's review of the readings, and the export of admitted
conceptions through the source owners' routes.

## Verification

`node bonsai/review/knower/plant.mjs --check`, `node bonsai/lib/cli.mjs check knower`,
and `bonsai-thought.test.mjs` in `access/web`.
