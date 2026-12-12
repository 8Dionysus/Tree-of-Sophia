# Aesthetics: the research batches and their layer

The Aesthetics bonsai grows from research registers made outside the repository.
This folder keeps the first batch as records, the tool that brings its four
registers into one shape, and the hand-made decisions that tool reads. The
bonsai itself is [`bonsai/aesthetics/`](../../aesthetics/bonsai.json).

## The first batch

Four registers of 6–7 November 2026, one for each group of areas, and a media
pass over each. Each register was made by a separate research pass with its own
columns, status words and local IDs.

| Register | Areas | Concepts | Readings | Links | Works | Authors | Sources |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A | 1–12, the categories | 211 | 178 | 185 | 209 | 190 | 92 |
| B | 13–20 | 63 | 229 | 90 | 139 | 199 | 143 |
| C | 21–28 | 74 | 179 | 124 | 79 | 76 | 87 |
| D | 29–36 | 68 | 224 | 63 | 125 | 125 | 125 |

A reading is a register's account of one place of a work: the work, the place
by its locator, the thesis in the register's words and what to keep apart from
it. A register's words are a paraphrase, never the work's text.

## What is kept

- [`registry/`](registry/) holds every row of every content sheet as it stands
  in its workbook, one JSON object per line under the sheet's own column names;
  the first line names the sheet and its columns. Cover sheets hold counts only
  and are left out.
- [`layer/`](layer/) holds the same content in one shape. It is what the bonsai
  is grown from and what an independent reading of a place starts from.
- [`inputs/`](inputs/) holds the decisions made by hand: the 36 areas with their
  groups and questions as the assignment states them and their English titles
  and questions, the English title of every concept, the author records that
  are one person under two spellings, the work records that are one work under
  two titles, and the names and IDs of authors and works whose registers give
  none in Latin script.
- [`readings/`](readings/) holds the readers' records: one file for each pass
  in which a reader opened places in the works themselves. A record names its
  reader, the works it read with their Tree identities, and for each place the
  conception it bears out: the concepts, the locator, the formula, the thesis,
  the verdict and the registers' readings it grew from. For a work of the
  public corpus the formula is named by the words that open and close it; for
  a work the corpus does not hold, by a place of
  [`bonsai/aesthetics/fragments.json`](../../aesthetics/fragments.json).
- [`provenance.json`](provenance.json) names the workbooks read, with their
  sizes and SHA-256. The workbooks are not kept here.

## The layer

| File | Holds |
| --- | --- |
| `areas.json` | the 36 areas: group A–D, title, question; scope and boundary where register A states them |
| `concepts.json` | 407 concepts: the registers' 416 records, nine of them the same concept named alike in two registers; each register's own account of the concept stays under `said` |
| `agents.json` | 501 authors from 590 records |
| `works.json` | 499 works from 552 records |
| `readings.json` | the 810 readings |
| `links.json` | the 462 links between concepts (432) and between readings (30) |
| `sources.json` | the 447 points of access the registers read from |
| `distinctions.json`, `materials.json`, `editions.json` | what register A alone keeps |
| `historical-nodes.json` | what register C alone keeps |
| `corrections.json` | what the media pass found wrong in the registers, and whether the layer applies it |
| `keys.json` | each register ID of an author, a work or a concept, and the layer record it belongs to |

Keys stay unique across registers: a register's own ID after the letter of its
register (`A:E021`, `C:A-I001`). The registers reuse IDs: 132 reading IDs name
different readings in different registers.

An author's ID is a slug of the name in Latin script, a work's ID the author's
ID and a slug of the original title (`immanuel-kant.kritik-der-urteilskraft`),
in the Tree's habit for German (`ue`, `oe`, `ae`).

**Joining.** Author records are one person when their original or Russian name
agrees. Work records of different registers are one work when the first author
agrees and so does a form of the original title, or the Russian title and the
year. Two records of one register stay two works unless the register joins them
itself. Concepts are joined only when their names agree exactly; `inputs/`
holds the rest. *Kritik der Urteilskraft* stands in all four registers and
carries 38 readings.

**Basis of a reading** (`basis`): `primary` — the register read the chosen
place in the work or a translation of it (683); `secondary` — in a study (96);
`abstract` (19); `bibliography` (7); `hypothesis` (5). The basis says where the
register read, not whether the reading holds.

**Grounding of a link** (`grounding`): `work` — the register says the relation
stands in the named work (267); `compiler` — the compiler's own comparison
(186); `study` — on a study of the work (8); `route` — a route of the register
(1). `mode` keeps the register's own word.

**Corrections.** The media pass opened sources again and found errors in the
registers. The layer applies the 14 corrections of register B that the pass
confirmed against the publication: ten author names (among them four co-authors
of one article with invented given names, and one article attributed to another
author), one title, and the attribution inside one thesis and two links. The
register's own value stays beside the corrected one (`register_names`,
`register_title`, `register_thesis`, `register_locus`). Ten remarks on register
A are attached to their records as `remarks` and change nothing. Three records
of register C were rewritten in the media workbook; the layer takes the later
reading. For register B the pass also recorded, reading by reading, whether it
reached the digital place of the text (`place_check`): 122 of 229 reached.

Later source-backed author date corrections live in `inputs/agents.json`.
The unifier preserves the workbook wording in the registry and under
`register_dates`, and records the correction and source digest in the layer.
`python3 bonsai/review/aesthetics/unify.py --refresh-agent-dates` reapplies
these decisions to an existing layer after checking the original registry;
add `--check` to verify without writing. The full workbook rebuild applies
them too. A removed or contradicted death
year is unknown, not an inferred current status or public-domain finding.

Source-backed qualifications of a work's language or translator are authored
in `inputs/works.json`. The original wording remains in the registry and in
the work's `register_languages`; the layer records the reason and source
digest. Apply them to an existing layer with
`python3 bonsai/review/aesthetics/unify.py --refresh-work-languages`, or add
`--check` to verify. A full workbook rebuild applies them as well. An
unconfirmed translator remains unknown until the specific edition is sourced.

Source-backed corrections to an agent name, work note, source read, reading locus, thesis or qualification are recorded in `inputs/works.json` under `record_corrections`. The
original register value remains in `register_predecessors`, alongside a
source-digested correction. Run `python3 bonsai/review/aesthetics/unify.py
--refresh-record-corrections` to apply them to an existing layer, or add
`--check` to verify. A full workbook rebuild also applies them.

When a published source corrects the contributor list, the authored
`authorship_corrections` in `inputs/works.json` retain the former register
attribution and any conflicting source. A newly sourced contributor is not
given invented dates or a register row, and the existing work ID stays stable.
The sourced order is stored separately and used in the public library and claims.
`python3 bonsai/review/aesthetics/unify.py --refresh-authorship-corrections`
applies the decision to the existing layer; add `--check` to verify it. The
full workbook rebuild also applies the decision.

## Planting

```sh
node bonsai/lib/layers.mjs fetch access/public-corpus     # the corpus texts the formulas are found in
node bonsai/review/aesthetics/plant.mjs                   # write bonsai/aesthetics/{field,library,identities}.json
node bonsai/review/aesthetics/chronology.mjs --fetch      # the lives of the authors (Wikidata) and the datings of the works (the register)
node bonsai/lib/cli.mjs align-corpus aesthetics --write   # the cited places in the corpus translations
node bonsai/lib/cli.mjs check aesthetics
```

`plant.mjs` writes the areas and concepts from the layer and `inputs/`, and a
conception from a record under `readings/` alone. It finds each formula in its
corpus unit by the words that open and close it and refuses a span that opens
or closes inside a sentence. Where the record keeps a work in the places
module, it takes the place the record names and refuses one the module does
not hold or one without sentence-like outer punctuation. This punctuation
check cannot establish sentence boundaries in the source; the reader must
verify those against the printed page. `--check` says whether the stored
modules are what the records give.

A work outside the public corpus enters through `fragments.json`: the exact
text of each cited place in the original and in the translations whose rights
allow it, every witness with its edition, source, licence and rights, and the
way the texts were gathered and corrected under `provenance`. The first such
work is the *Kritik der Urtheilskraft*: its places are read in volume V of the
Akademie edition and compared with the page images of the scan, with
Bernard's English of 1914 beside them. Burke's *Inquiry* follows in its
English: the words of the transcription the registers read, compared with the
scan of the Boston edition of 1865, whose pages the places name. Hogarth's
*Analysis of Beauty* is read the same way against a scan of its first edition
of 1753. The module holds a place only as the formula of a conception.

A reader's pass over places: read the registers' readings of a place in
`layer/readings.json`, open the place in the work, decide what the place
itself says, and write the record. Readings of one place from different
registers meet in one conception, and a register's reading of several
sections grows into the conception of each section it bears out. The verdict
is `confirmed` where the register's reading stands as it is, `revise` where
the place bears out a different placing, verb or concept, with a note of what
changed, and `reconstruction` where a link holds through two sentences of the
place taken together. A conception or a link the reader makes from the text
with no register behind it is `undecided`: the stand holds it back until
another reader has read the place.

### The planting line

Works outside the corpus are planted many at a time by `planting/`: one work
is one packet under `planting/packets/<work id>/`, made by one reader and read
again by a second. [planting/AGENTS.md](planting/AGENTS.md) holds the laws of
the line, `planting/MAKER.md` and `planting/SECOND-READER.md` each reader's
route.

```sh
python3 bonsai/review/aesthetics/planting/kit.py queue        # what waits, by wave (queue.json, not tracked)
python3 bonsai/review/aesthetics/planting/kit.py ready        # whether this checkout can plant (the corpus texts are fetched)
python3 bonsai/review/aesthetics/planting/drive.py line --max 2 --count 3   # run readers on the next works
python3 bonsai/review/aesthetics/planting/kit.py status
node bonsai/review/aesthetics/plant.mjs                       # plant the accepted packets
```

`kit.py` writes the text of a place out of a fetched transcription, sets it
beside the page-indexed OCR of the scan and keeps the reader's judgment of
every difference; its gate recomputes that comparison from the fetched files
and checks the rights by their dates, that every waiting register reading is
grown or left with a reason, that a thesis hedges or negates only where the
place does, and that the planting goes through. A packet is planted when its
gate is open and the second reader confirms every conception and link; what
the second reader does not confirm after one return to the maker leaves the
reading and stays under `left`, marked disputed, for a reader to take up. The queue classifies leads as free in all jurisdictions, free in some, quotation or locator-only. A separate status records whether a work is held, unread, already planted, in the corpus or waiting. The register date and sourced lives guide this ordering; the gate determines rights from the actual edition and every participant. Each witness records the basis for each jurisdiction. Fetched files stay outside the checkout (`~/.cache/tos-planting`).

## Rebuilding the layer

```sh
pip install openpyxl
python3 bonsai/review/aesthetics/unify.py --batch "<folder of the first batch>"
node bonsai/lib/cli.mjs check aesthetics
```

The folder holds the four `Estetika_*_Reestr.xlsx` workbooks and `media/` with
the four `m_*.xlsx`. The tool stops on a sheet it does not know and on an
author or a work it cannot name. The check compares the readings, links,
sources, concepts, authors and works with the register rows, and checks the
references it traverses in those records and in the keys index.

## What the layer does not claim

Nothing here is admitted to the bonsai or to the Tree. A reading enters
`bonsai/aesthetics/` only after its place has been read independently in the
work itself and stands as a citation of that place; the registers' paraphrases
then remain here as the record of where the reading came from. The media
workbooks' own content — works of art, reproductions, bindings — is not in the
layer; it is read when the bonsai's media are planted.

`chronology.mjs --fetch` fetches the Wikidata identities explicitly named by
packet participants. `chronology.mjs --fetch-queue` inventories the layer's
work authors and looks for a Wikidata work whose author (`P50`) identifies an
exactly named candidate. `lives.json` keeps unsearched and unresolved people
explicitly; an unresolved name is not a Wikidata identification. A rate limit
stops the search and retains completed entries. Resume with the same command;
`--retry-unresolved` also revisits names for which the earlier bounded search
found no link. `--fetch-queue-batch` checks exact author and work labels in
Wikidata SPARQL before admitting any unique P50-linked identity. `--fetch-queue-dates` separately admits a unique exact-name match only when both register lifetime years agree with Wikidata. A known birth without a death is not treated as a closed life.

`--fetch-queue-relations` persists an exact-label/P50 search per author so a
rate limit leaves completed searches intact. `--fetch-queue-catalogue` follows
an exact work and author through Open Library's author record to its linked
Wikidata identity, checking the labels and human identity before admitting it. Where the catalogue has no identifier bridge, it requires a unique Wikidata human matching both catalogued life endpoints.
Both retain a bounded search as unresolved when no unique identity is found;
neither turns an unresolved search into a claim of absence.
