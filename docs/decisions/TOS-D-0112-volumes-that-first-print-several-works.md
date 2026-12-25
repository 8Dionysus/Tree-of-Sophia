# TOS-D-0112 Volumes that first print several Works

## Index Metadata

- Decision ID: TOS-D-0112
- Original date: 2026-12-25
- Surface classes: contracts, scripts/validation
- ToS layers: source witnesses
- Tree classes: none
- Guard families: source-first authority
- Posture: accepted for the first editions the operator asked to add

## Context

*Der Antichrist* and *Nietzsche contra Wagner* first went on sale in one book:
volume VIII of *Nietzsche's Werke*, Leipzig 1895. The Tree now holds it as page
images. More such volumes are ahead, among them the posthumous writings of 1896.

The rules until now covered a book with one Work. The later links between
Expression, Edition and Item could stand in a batch inside a Work only, so a
volume with two Works had no home for them. The unit maps already allow
several maps on one Item.

The words for a first print knew an edition made by others after the author's
death. Nietzsche lived until 1900 and took no part in the edition of 1895.

## Decision

**The volume is a Collection.** It holds one Edition, one Item and one claim
`contains_work` for each Work that the Tree describes from it. Each Work keeps
its own Expression.

**The volume keeps its own links.** A topology batch may stand in the home of a
Collection as well as in the home of a Work. The claims `embodied_by` and
`exemplified_by` stand beside the volume. The claim `has_expression` stays with
the Work. A Collection's batch may name Expressions of its members; any other
record it links must lie in the Collection.

**Each Work has its own unit map on the Item**, named `<work>.unit-page-map.json`.

**A chapter without numbers is a series of one title.** In *Nietzsche contra
Wagner* some chapters have numbered sections and some have none. Each chapter is
a series named after its title. Where it prints numbers, the units are the
numbers. Where it prints none, the title heads its only unit. A preface with a
printed title follows the same rule.

**A new posture, `author_lifetime_editorial_public`,** says that others prepared
the first print without the author while the author lived.

## Options Considered

Two Editions, one for each Work, would describe one book twice and give one Item
two owners. Keeping the links of the volume in the batch of one of its Works
would make the other Work depend on it.

A map of chapters beside a map of sections would give one passage two addresses.

Calling the edition of 1895 posthumous would repeat a date that is wrong.

## Rationale

The volume is what a library holds, so it is the thing to identify once. The
Works meet in it but do not own it. The Rust check now follows that: a batch
answers for the records of its own home, and an Expression is the one record a
volume shares with a Work.

## Consequences

- Volumes IX and X of 1896, or a journal volume with several pieces, need no new
  rule.
- The first-publication claim of *Der Antichrist*, written in July, still says
  `posthumous_editorial_public` and calls the print posthumous. Its batch is bound
  by digest. The correction is a revision of that claim and is not made here.
- Older maps leave out unnumbered prefaces, such as the one to Richard Wagner in
  *Die Geburt der Tragödie*. They keep their units; a later version of a map can
  add such a preface.
- The earlier wording of the chronology contract stays in `ToS/contracts/history/`,
  because earlier batches cite its digest.

## Boundaries

The volume also reprints *Der Fall Wagner* and *Götzen-Dämmerung* and prints a
choice of poems. None of them is described yet. The editor's own statements, such
as the earlier books behind each section of *Nietzsche contra Wagner*, stand in the
Item's metadata snapshot as his report.

## Validation

`cargo test --locked -p tos-validation --lib` holds the rule on batch homes.
`tos-ops-mechanics-plan --witness-structure-validate` reads both maps of the
volume.
