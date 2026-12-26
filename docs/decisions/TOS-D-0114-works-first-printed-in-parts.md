# TOS-D-0114 Works first printed in parts

## Index Metadata

- Decision ID: TOS-D-0114
- Original date: 2026-12-26
- Surface classes: contracts, scripts/validation
- ToS layers: source witnesses
- Tree classes: none
- Guard families: source-first authority
- Posture: accepted by explicit operator instruction

## Context

Nietzsche's lectures *Über die Zukunft unserer Bildungsanstalten* first came out in
twelve issues of a weekly journal, from the last issue of 1893 to May 1894. The issues
belong to two volumes, other articles stand between the parts, and a lecture can break
off in one issue and go on in the next. The *Fünf Vorreden zu fünf ungeschriebenen
Büchern* came out one by one: in a journal in 1895, in a volume of the works in 1896 and
in another edition in 1921.

The first-publication claim could already hold several stages. The page map could not say
that a series goes on in another volume, or that other matter interrupts it.

The operator chose addresses from the very first prints, for all authors and journals.

## Decision

**The date of such a Work runs from the first part printed to the last.** Its claim is a
`staged_sequence`. Every stage names the Edition that printed the part and the date.

**A volume of a journal is a Collection** with one Edition and one Item, like a volume of
collected writings (TOS-D-0112). It lies under the name of the journal and not under an
author. Each issue that was read has its own `official_publication_on` claim beside the
Edition, with the date at the head of the issue. The date says what the issue prints; it
does not prove the day of sale.

**An Expression follows the print.** One text brought out in instalments is one
Expression, also when two volumes carry it. Parts that came out in unrelated books have
an Expression for each book, limited to the part, as the parts of *Also sprach
Zarathustra* do.

**A map can go on from another map.** In `source-unit-page-map.schema.json` a series may
name in `continues_map_ref` the map of the volume in which it begins. Its units are
counted on from there. The unit keeps one address: the place where its heading stands.

**A map can list instalments.** `instalments` names every run of pages that carries the
series, in order, with the issue where there is one. A run that opens in the middle of a
unit says which one in `resumes_unit_key`.

**A part added after the Work was in print keeps the rule of TOS-D-0111.** The planned
introduction to the lectures first came out in 1903. It is no stage. The Edition of 1903
says in a claim of its own that it printed this part first.

**A new posture, `author_lifetime_and_posthumous_editorial_public`,** says that others
prepared the prints without the author, some of them in the author's lifetime and some
after the author's death.

## Options Considered

The first book that holds the whole text gives simpler maps, and it is not the first
print. For the five prefaces the Tree knows no such book.

An Edition for each issue would follow the calendar closely. Libraries keep, bind and
digitize volumes, so one scan would then belong to many Editions. The claims about the
issues carry the same dates.

An address for every fragment of a lecture would give one text several addresses, and
later editions print it unbroken.

A list of journal parts kept by a bonsai would leave the knowledge outside the Tree.

## Rationale

The place where a heading stands can be checked on the page, and later editions keep the
heading. So it carries the address, and the breaks between issues are a property of the
print. Keeping them in the map lets a reader find every page of a lecture and lets the
check see a missing run.

## Consequences

- The Rust check reads all maps before it judges one. It refuses a series that continues a
  map of another Expression or another series, instalments that leave a gap at either end
  or overlap, a unit that begins outside them, and a run that resumes another unit than
  the last one begun.
- The map a series continues has to be one map and the earlier one. So a `map_id` names a
  single map, the issues of a series stand in the order of their dates, and the first
  issue of the continuing series is dated after the last issue of the one it continues. A
  series without dated issues cannot continue another map yet.
- A claim about added parts now rests on the Work whose map it cites. Before, a volume
  with maps of several Works was judged by the first map found.
- *Die Philosophie im tragischen Zeitalter der Griechen* had two parts in a journal before
  1896. Its claim still names them in the warning. The rule applies to it once the Tree
  holds these issues.
- An Item that only continues a unit, with no heading of its own, cannot have a map yet,
  because a series needs at least one unit start.
- The earlier wordings of the two contracts stay in `ToS/contracts/history/`, because
  recorded events cite their digests.

## Boundaries

A model read the pages, and no person has repeated the reading. That a print is the first
stays an unreviewed conclusion of the discovery runs. The other contents of the journals
and volumes are not described.

## Validation

`cargo test --locked --no-default-features --features mechanics -p tos-ops-mechanics-plan
--test unit_maps_native` holds the rules on maps.
`cargo test --locked -p tos-validation --lib` holds the rules on stages and dates.
