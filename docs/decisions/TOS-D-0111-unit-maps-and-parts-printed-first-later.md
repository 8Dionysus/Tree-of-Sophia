# TOS-D-0111 Unit maps, and parts first printed in a later edition

## Index Metadata

- Decision ID: TOS-D-0111
- Original date: 2026-12-25
- Surface classes: contracts, scripts/validation
- ToS layers: source witnesses
- Tree classes: none
- Guard families: source-first authority
- Posture: accepted for the rule on added parts and the map of titles, both requested by the operator

## Context

*Die fröhliche Wissenschaft* came out in 1882 with a prelude and four books. The
edition of 1887 added a preface, a fifth book and fourteen songs. The Work's
first-publication claim says 1882, and that is wrong for a third of the text as
it is read today. *Die Geburt der Tragödie*, *Menschliches, Allzumenschliches*
and *Morgenröthe* have such additions too.

The songs carry titles and no numbers. The page maps in the Tree take printed
numbers only, and each of their contracts serves one kind of container.

No native check read the maps, apart from one map of *Jenseits von Gut und Böse*.

## Decision

**One map contract for new editions.**
[`source-unit-page-map.schema.json`](../../ToS/contracts/source-unit-page-map.schema.json)
serves a book in one paged file and a book kept page by page.

- A series says what heads its units: printed numbers or printed titles.
- A title stands in the map as the edition prints it, and its key is its place in
  the series. A title is a label, as in a table of contents.
- A number may carry a letter, as `65a` does.
- Every number that a series passes over is listed with the reason.
- A series has the same name in the first edition and in later ones.

**An edition says which parts it printed first.** Its `publication-claims.jsonl`
carries a claim with the predicate `first_publication_of_parts`. The object
follows
[`first-publication-of-parts.schema.json`](../../ToS/contracts/first-publication-of-parts.schema.json):
the date, the parts as ranges of units in the edition's own map, and the earlier
editions that lack them. The Work keeps its one first-publication claim and its
date.

**A native check reads all of it.** `tos-ops-mechanics-plan
--witness-structure-validate` finds every map by its place under an Item. It
compares the map with its Item, Edition, inventory, rights, anchors and event.
It then compares each claim about added parts with the maps it cites. A part
that an earlier map already holds is refused.

## Options Considered

Dating the added parts inside the Work's chronology claim would change a claim
that other records already cite, and would mix the date of a Work with the dates
of its parts. A second Work for the fifth book would cut one book in two. A list
of exceptions kept by the bonsai would leave the knowledge outside the Tree,
where no other reader finds it.

Adding titles to the older map contracts would have to be done twice, once for
each container.

## Rationale

The edition is the witness that shows the added parts, so the statement belongs
to the edition. Two maps make it checkable: the later one has the units and the
earlier one lacks them. The same rule fits every other enlarged book without a
new contract.

Position alone does not identify a poem, because editions reorder poems. The
check therefore compares titled units by their titles.

## Consequences

- The older maps keep their contracts and are checked from now on.
- A claim about added parts needs a unit map of every earlier edition it names,
  and it names each earlier edition that the Tree has mapped.
- An edition counts as earlier when its dates say so: the day it came out if a claim
  gives it, else the year on its title page. Two editions of one year stay undecided.
- A part reworked from an earlier print, such as a poem from a journal, says so in
  `earlier_form`.
- The new predicate has no mapping in the semantic vocabulary yet. The graph
  carries the claim as unmapped, like the predicate `publication_role`.

## Boundaries

The check compares records. It opens no scan. Whether a number was read
correctly, whether a poem is a new work, and whether an unknown earlier print
exists stays a matter of review.

## Validation

`cargo test --locked --no-default-features --features mechanics -p
tos-ops-mechanics-plan --test unit_maps_native` runs the check over an invented
book printed twice. `--witness-structure-validate` runs it over the maps in the
Tree.
