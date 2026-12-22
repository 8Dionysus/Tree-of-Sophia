# TOS-D-0106 The Knower Bonsai and the Foundation of an Oeuvre

## Index Metadata

- Decision ID: TOS-D-0106
- Original date: 2026-12-07
- Surface classes: bonsai, access/web
- ToS layers: derived projection
- Tree classes: none
- Guard families: source-first authority, review separation, bounded downstream seams
- Posture: accepted by explicit operator instruction for the planting
  (2026-12-07); the first-edition route for the addresses of units accepted by
  the operator's choice on 2026-12-08

## Context

The four bonsai stands each measure a different thing: Zarathustra one work read
in depth, Antiquity one epoch as a library, Aesthetics one question put to many
authors, the Population the people a corpus is written by. The operator asked
for a fifth, the Knower: one thought of Nietzsche's — *der Erkennende*, *wir
Erkennenden* — followed through everything he wrote. The core of the
Zarathustra stand already lists "Nietzsche's other works after *Zarathustra*"
as its next stage. The operator asked that the foundation come first: all the
works and fragments, their links and branches.

The Tree holds text for one Nietzsche work (*Zarathustra*), identities for
seven, and nothing of the posthumous notebooks. The reference edition scholars
cite Nietzsche by is the Colli–Montinari critical edition; its digital form,
eKGWB at Nietzsche Source, gives every work, aphorism, notebook group and
fragment a stable siglum (`GM-III-24`, `NF-1881,11[141]`). Its texts are
licensed CC BY-NC-ND 4.0, and the Tree's rights record for it
(`tos.rights.ekgwb.za-i-vorrede-1.v1`) allows sigla and locators as public
metadata while keeping text local. The site's `robots.txt` closes the text pages
under `/texts/` to automated readers and leaves the contents page open.

## Decision

The Knower bonsai is planted at `bonsai/knower/` with its foundation first and
its stand closed. Its main module is the oeuvre, `oeuvre.json`
(`tos.bonsai.oeuvre.v1`), described in `bonsai/CORE.md`, "A core of a thought":
everything one author wrote as a reference edition divides it.

- The edition's contents page is observed once
  (`bonsai/review/knower/observe.mjs`, with its URL, date, digest and size), and
  every one of its 250 entries is placed exactly once: 33 works under the
  edition's own categories (published, private prints, manuscripts prepared for
  print, unpublished writings), 176 notebook groups, and 41 years of letters in
  a declared ring. Writings the edition does not hold (the early, philological
  and lecture material) form a ring stated as a gap. The posthumous compilation
  *Der Wille zur Macht* is excluded with its reason; its notes are read in their
  groups.
- The branches are the numbering runs of the notebook groups: the edition starts
  the group numbers again at 1 in 1875, 1880, 1882 and 1885, and the planting
  derives the five runs from the observed order rather than authoring them. A
  work's place on a branch is the stand's proposal by order of composition, its
  words not yet checked against the first editions' title pages.
- The chronology dates Nietzsche's lifetime and the notes of every notebook group
  by the year the edition labels the group with, approximate, in the edition's
  words.
- A siglum is a locator. The module holds no text. The addresses of units inside
  works and groups have a file format (`addresses/<siglum>.json`) and come only
  by a lawful route: the stand reads no page the site closes to automated
  readers.
- The graft map resolves the seven works the Tree holds and Zarathustra's four
  parts to the one Tree work; the others are proposed for minting.

### The route for addresses (2026-12-08)

Offered the choice between a request to Nietzsche Source and the public-domain
first editions as witnesses, the operator chose the first editions. The request
stays unsent.

- The units of a published work are addressed from a first edition the Tree
  holds. The stand does not decide which edition is the first: the Tree's claim
  of the work's first publication
  (`ToS/source-witnesses/chronology/friedrich-nietzsche/first-publication/`)
  does, and an edition is first when that claim names it as a stage. A later
  edition gives no addresses; the checker refuses an address file read from one
  until the operator decides otherwise. Asked whether the 1892 *Genealogie* and
  the 1906 *Antichrist* might give addresses, the operator answered on
  2026-12-08: first editions only. Their addresses wait for witnesses of the
  first prints (1887 and 1895).
- An address file may be read from a Tree record: a structure map of a held
  first edition, bound by its path, digest and the graft's Tree revision, with
  the witness's edition and item, what the list covers and the record's review
  carried over. *Jenseits von Gut und Böse* is addressed this way from the
  Tree's map of the 1886 Naumann edition: 299 numbered units, among them 65a,
  73a and 237a; the preface and the closing poem are not numbered and stay open.
  The map is a model-reviewed candidate; no person has reviewed it.
- A hierarchical map (chapters numbered each from 1) is read series by series:
  a unit is `<siglum>-<series>-<number>`, the series `main` dropping its name,
  and the numbers a series passes over between two mapped units are listed as
  `skipped`. These numbers have no assigned page in this map. The Tree's maps of *Der Fall
  Wagner* (1888), *Götzen-Dämmerung* (1889) and *Ecce homo* (1908), made the
  same day (commit `2f2b49a632`) and model-reviewed only, give 12, 139 and 73
  units. In “Sprüche und Pfeile” the item lacks labels 26–27. Labels 28–36
  appear only on a leaf from another setting. The map leaves all eleven
  unresolved. The stand uses that revision for its maps and the same contract
  digests. Each address file identifies the claim behind its first-edition
  designation and preserves that claim’s epistemic and review status.
- Every work the route names carries a `witness`: `mapped` (*Jenseits*, *Der
  Fall Wagner*, *Götzen-Dämmerung*, *Ecce homo*: 523 units together),
  `stand` (Zarathustra's four parts, kept whole by the Zarathustra stand from
  the DTA first editions; the first print of part IV was private, so the stand's
  1891 witness of it is marked as no first edition), `held` (a first edition
  held without a structure map; none now), `later` (*Zur Genealogie der Moral*, 1892; *Der Antichrist*,
  1906) and `open` (*Die Geburt der Tragödie*, 1872, found in the Deutsches
  Textarchiv by an earlier discovery and not acquired; the archive did not answer
  on 2026-12-08).
- The same claims date the ten works and parts they cover by first publication,
  a named facet of a work's time, with each claim's ordering warning kept as the
  situation's note. Wikidata stays unused.
- The notebooks have no first editions. Their addresses, and those of the works
  the Tree holds no first edition of, stay open.

## Options Considered

Planting the core of the thought straight from a search for *Erkennende* would
fit the thought to the places a word search finds before the whole oeuvre is
in view, and a thought can be carried by other words.

Crawling the edition's text pages for the addresses of every aphorism and
fragment would give the full address space at once, against the site's stated
rule for automated readers.

Keeping the works as a plain library (`tos.bonsai.library.v1`) would give
titles and authors but no edition order, categories, notebook groups, rings,
branches or completeness check.

Dating works from Wikidata would give every work a year at once; its values for
the posthumous works confuse completion with publication.

For the addresses: a request to Nietzsche Source would give the critical
edition's own units for the works and the notebooks alike, under its licence and
on its answer; the first editions give the works' units under the Tree's own
witness and claim discipline, and nothing for the notebooks. Admitting a later
edition where the first is not held (the 1892 *Genealogie*, whose numbering a
reader might trust) would fill more addresses sooner and blur which edition a
unit was read from.

## Rationale

A thought followed through time needs the whole oeuvre placed before any reading:
what the edition holds, what it leaves out and in which order the notes came.
The completeness check covers the 250 entries in the observed contents.
Individual fragments, works outside that index and the missing early
writings remain outside its scope. Deriving the branches from the
edition's numbering keeps them out of the stand's interpretation.

## Consequences

`node bonsai/lib/cli.mjs check knower` checks the oeuvre against its chronology
and graft map, its address files and witnesses against the first-edition route,
and the planted modules and address files against the review folder and the
Tree records they are read from; the export gives 188 unreviewed claims. The
repository tests discover its manifest on disk. The site has no Knower page,
browser registration or loader. A test checks the browser registry against
the world’s list of open stands.

The next steps: the acquisition of the open *Geburt der Tragödie* when the
archive answers; discovery of first-edition witnesses for the works the Tree
holds none of; the unnumbered pieces of the mapped works (prefaces, epilogues,
the poems) and the skipped sayings of *Götzen-Dämmerung*; and a person's review
of the maps.
Later editions give no addresses, by the operator's answer of 2026-12-08;
whether the notebooks are requested from Nietzsche Source remains the
operator's.

The lexical criterion of the seed (`bonsai/review/knower/forms.mjs`) was set by
the stand at the operator's request on 2026-12-08. It reads the stem
erkenn-/erkann- by what follows it, not by the capital letter, in three classes —
the knower as a figure (the inflected participle and *Erkenner*), knowledge
(*Erkenntniss* in every spelling and its compounds) and knowing as an act (the
verb's own forms) — and leaves ungathered the other verbs that only contain the
stem (*verkennen*, *anerkennen*, *wiedererkennen*), the negated participle
(*unerkannt*) and the stem's other words (*erkenntlich*, *erkennbar*). Over the
Zarathustra first editions it gathers 60 places in 36 chapters; the 16 places of
the figure were read in context, and each names the knower. The seed stays a
reading list: no place enters the core unread.

On 2026-12-22 the seed was extended to the four first editions the Tree maps,
and the criterion gained two forms their text showed it had missed: the genitive
*des Erkennens* and a compound the verb opens (*Erkennen-Wollen*). The
Zarathustra places did not change. The scans' bytes stay outside Git, so the
reading is kept as a record, `bonsai/review/knower/seed-reading.json`: the unit,
the scan page and the word as printed, never the edition's text. Two passes of
recognition read every page. They agree on *Der Fall Wagner*,
*Götzen-Dämmerung* and *Ecce homo*; in *Jenseits* the second added two places.
A model read all the places in context and checked those of the figure on the
scan; no person has reviewed them. The knower stands as a figure in six places
of *Jenseits* (26, 71, 101, 205, 229, 230) and twice in one section of
*Götzen-Dämmerung* (“Streifzüge” 46), and not in *Der Fall Wagner* or *Ecce
homo*, where only knowledge and the act are named. Two of the places stand in
the postscript and the epilogue of *Der Fall Wagner*, which have no address yet.

## Source Surfaces

- `bonsai/lib/oeuvre.mjs`, `bonsai/lib/graft.mjs`, `bonsai/lib/cli.mjs`
- `bonsai/knower/`, including `addresses/JGB.json`
- read from the Tree: `ToS/source-witnesses/chronology/friedrich-nietzsche/first-publication/work-chronology-claims.jsonl`,
  the edition records under `ToS/source-witnesses/`, the structure maps of the
  first editions of *Jenseits* (1886), *Der Fall Wagner* (1888),
  *Götzen-Dämmerung* (1889) and *Ecce homo* (1908),
  `bonsai/zarathustra/witnesses.json`
- `bonsai/review/knower/`
- `bonsai/CORE.md`, `bonsai/README.md`
- `access/web/src/public-research/bonsai.test.mjs` and `bonsai-oeuvre.test.mjs`

## Validation

`bonsai-oeuvre.test.mjs` covers the oeuvre's contract against its chronology and
graft map, the completeness of its placement, its refusals, the address-file
contract, the derivation of the branches, the reading of the contents page, the
equality of the stored modules with what the review folder gives, and the
first-edition route: the witness states, first editions read from the Tree's
claims, the addresses read from flat and hierarchical maps with their skipped
numbers, the datings by first publication and the
refusal of a later edition; and the lexical criterion with the places it
gathers.
`bonsai.test.mjs` runs the shared module and export checks on every bonsai.
