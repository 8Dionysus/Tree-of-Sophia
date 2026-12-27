# TOS-D-0115 The Core of a Thought

## Index Metadata

- Decision ID: TOS-D-0115
- Original date: 2026-12-26
- Surface classes: contracts, scripts/validation
- ToS layers: derived projection
- Tree classes: none
- Guard families: source-first authority, review separation
- Posture: accepted by the operator's choice of the first circle and of exact
  phrases; extended on 2026-12-26 to several circles by the operator's choice of the
  second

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
`bonsai/lib/thought.mjs`. It holds the thought's concepts, one conception for each
place, and links between conceptions. The statuses, verdicts and admissions are those of the
field, and the check of them is shared.

**A circle is complete.** It names the classes of the seed's words it takes. Every
place of the circle has a conception or a written reason why it has none, and
the books read without such a place are listed. A gap can then be told from silence.

**A core grows circle by circle.** Each circle belongs to one concept and has a rule
that a machine can apply: which words count, how many of them a section needs, and up
to which year it was written. A place belongs to the first circle whose rule takes it,
so a new circle changes nothing in the ones before. The first circle's concept is the
knower; the second's is knowledge, and a link may cross from one to the other. The
second circle is read in parts, the early works first.

**A place has two times.** `dating` is the first print, from the Tree's claim.
`written` is the interval the records leave for the writing: the years of the work's
branch and no later than the first print, or the year the print itself names. A part
added in a later edition belongs to the branch whose years hold that edition. The
core is ordered by the second. The preface *Ueber das Pathos der Wahrheit*, first
printed in 1921 with the year 1872 under its title, stands before the books of 1874.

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
- A rule for the second circle by judgement, taking the sections that matter most. No
  one could check what was left out. A count of words and a year can be recomputed.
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
- `bonsai/review/knower/claims/`, `bonsai/review/knower/readings/`,
  `bonsai/review/knower/thought.mjs`
- `bonsai/knower/thought.json`, `bonsai/knower/fragments.json`

## Follow-Up Route

The later places of the second circle, a person's review of the readings, and the
export of admitted conceptions through the source owners' routes.

## Verification

`node bonsai/review/knower/plant.mjs --check`, `node bonsai/lib/cli.mjs check knower`,
and `bonsai-thought.test.mjs` in `access/web`.
