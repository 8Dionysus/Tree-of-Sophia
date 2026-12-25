# TOS-D-0109 Section maps of books kept page by page

## Index Metadata

- Decision ID: TOS-D-0109
- Original date: 2026-12-24
- Surface classes: contracts
- ToS layers: source witnesses
- Tree classes: none
- Guard families: source-first authority
- Posture: accepted within the operator-requested section maps

## Context

A section map says on which page of an edition each numbered section begins. The
map contracts expect a book in one PDF or DjVu file: they bind the map to the
digest of that file.

The Bavarian State Library gives its books as one image for each page. Six first
editions of Nietzsche entered the Tree that way on 2026-12-24, with 108 to 214
files each. No single file exists to which their maps could be bound.

## Decision

Such a book gets its own contract,
[`page-image-numbered-unit-page-map.schema.json`](../../ToS/contracts/page-image-numbered-unit-page-map.schema.json).

- The map binds the page inventory of the Item. The inventory holds the digest of
  every page file, and the order of its files is the order of the pages.
- Each section names the image file on which its number stands, the place of that
  file in the inventory and the printed page of the edition.
- The anchor of a section belongs to that one image file. A page file has one
  page, so the anchor always says page 1.
- The contract states how the numbers were read: by a model, with no person
  repeating it.
- Parts without a printed number, such as a foreword or a dialogue, are not in the
  map. The event beside the map names them.

## Options Considered

Putting the digest of the whole set where the older contract expects a file would
name a file that does not exist. Joining the images into a PDF would create a new
file that the library never published. Widening the older contract would touch
four of its fixed statements, among them the one that machine candidates came
first and a model looked only at the gaps.

## Rationale

A reader who follows an address should reach the exact image that shows the
number, and a changed image should be noticed. Both follow from the inventory and
the file named beside each section.

The printed page stands in the map because scholars cite these editions by it.

## Consequences

- The maps already in the Tree keep their contracts.
- Series keep the names of the older maps: `main`, `preface`, `essay-1`. The 1887
  and the 1892 editions of *Zur Genealogie der Moral* can be compared by them.
- A reader of maps has to learn the new `schema_version`. The Knower bonsai will
  be the first to need it.

## Boundaries

A map proposes pages. It holds no text of an edition, gives no line and no end of
a section, and accepts nothing as reviewed.

## Validation

No native check reads these maps yet, and the full corpus audit does not open
them. Before this change they were checked with a script outside Git: against the
three schemas, the records of their Items and the bytes of the images.

Since 2026-12-25 `--witness-structure-validate` checks these maps too
([TOS-D-0111](TOS-D-0111-unit-maps-and-parts-printed-first-later.md)).
