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
  the operator's choice on 2026-12-08; ten more first editions on that route on
  2026-12-24 and two on 2026-12-25; the parts of a work first printed in a later
  edition on 2026-12-25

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
  work's place on a branch is the stand's proposal by order of composition.
- The chronology dates Nietzsche's lifetime and the notes of every notebook group
  by the year the edition labels the group with, approximate, in the edition's
  words.
- A siglum is a locator. The module holds no text. The addresses of units inside
  works and groups have a file format (`addresses/<siglum>.json`) and come only
  by a lawful route: the stand reads no page the site closes to automated
  readers.
- The graft map resolves the works the Tree holds, found by their records, and
  Zarathustra's four parts to the one Tree work; the others are proposed for
  minting.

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
  same day and model-reviewed only, give 12, 139 and 73 units. In “Sprüche und Pfeile” the item lacks labels 26–27. Labels 28–36
  appear only on a leaf from another setting. The map leaves all eleven
  unresolved. Each address file identifies the claim behind its first-edition
  designation and preserves that claim’s epistemic and review status.
- Every work the route names carries a `witness`: `mapped` (a first edition
  whose structure map gives the addresses), `stand` (Zarathustra's four parts,
  kept whole by the Zarathustra stand from the DTA first editions; the first
  print of part IV was private, so the stand's 1891 witness of it is marked as
  no first edition), `held` (a first edition held without a structure map),
  `later` (only a later edition held) and `open` (an open witness found and not
  yet acquired).
- The same claims date the works and parts they cover by first publication, a
  named facet of a work's time, with each claim's ordering warning kept as the
  situation's note. Wikidata stays unused.
- The notebooks have no first editions. Their addresses, and those of the works
  the Tree holds no first edition of, stay open.

### Ten more first editions (2026-12-24)

The operator asked that the Knower feed on all of Nietzsche's works. Ten first
editions were read into the Tree for it: *Sokrates und die griechische
Tragoedie* (1871), *Die Geburt der Tragödie* (1872), *David Strauss* (1873),
*Ein Neujahrswort* (1873), *Vom Nutzen und Nachtheil der Historie* (1874),
*Schopenhauer als Erzieher* (1874), *Vermischte Meinungen und Sprüche* (1879),
*Der Wanderer und sein Schatten* (1880), *Morgenröthe* (1881) and *Zur
Genealogie der Moral* (1887). The stand is grafted at the Tree revision that
holds them.

- The route reads several claim files, one for each batch of first-publication
  claims, and each is a source of its own in the chronology. It reads the
  section maps made on page images (TOS-D-0109) as it reads the hierarchical
  ones.
- *Menschliches, Allzumenschliches* II is one entry of the edition and two works
  of the Tree: the author joined it in 1886 from two books printed apart. The
  entry lists them as `parts`, `MA-II-VM` and `MA-II-WS`, and each part has its
  own Tree work, witness, dating and address file. The whole has none, and the
  preface of 1886 stays open.
- The claim for *Zur Genealogie der Moral* gives 1887 and names the print by its
  label alone, without an edition record. The held Naumann edition counts as
  that print because its own claim gives 1887 as the year on its title page. The
  route names this claim, the planting stops when the two years differ, and the
  witness keeps it as `title_page`. It is the stand's inference; the Tree's
  claim stays as recorded.
- Twelve works and parts are now `mapped`, with 1986 units; two first prints
  without numbered sections are `held`; *Der Antichrist* (1906) alone is
  `later`; none is `open`. Nineteen works and parts are dated. *Morgenröthe*
  306–308 have no address, because the mapped scan lacks their page. No person
  has checked any map.

### Two more first editions (2026-12-25)

The operator asked to go on with *Richard Wagner in Bayreuth* (1876) and *Die
fröhliche Wissenschaft* (1882) and to put *Menschliches, Allzumenschliches* I
(1878) aside, because no open copy of its first print was found. Both books are
read from library scans, the TU Wien's and the Zentralbibliothek Zürich's, and
the stand is grafted at the Tree revision that holds them. Fourteen first
editions are now mapped with 2402 numbered units; twenty-one works and parts are
dated.

- The book of 1882 numbers its prelude in rhymes and its four books apart. The
  prelude is a series of its own (`FW-vorspiel-1` to `-63`); the sections of the
  four books are the work itself (`FW-1` to `FW-342`).
- The preface, the fifth book (343–383) and the songs were first printed in 1887.
  They stay without an address. A work has one witness, and a second first print
  for a part of it is a question the contract does not answer yet.
- *Richard Wagner in Bayreuth* has a second edition of the same year. The year on
  the title page cannot tell the two apart; the words “Zweite Auflage” can. The
  mapped copy has none.

### Parts first printed in a later edition (2026-12-25)

Asked how one work takes addresses from two first prints, the operator wanted a
rule for the whole Tree and no exception for one book. The Tree's rule is
[TOS-D-0111](TOS-D-0111-unit-maps-and-parts-printed-first-later.md): the later
edition says in its own claim which units it printed first.

- The stand keeps such parts as a stratum of the work, with its own witness,
  dating and address file. The work's first edition stays its witness.
- `plant.mjs` takes from the later edition's map only the units its claim names,
  and refuses a claim that is not set against the work's first edition. The check
  refuses a unit that stands in two lists.
- *Die fröhliche Wissenschaft* has the stratum of 1887: the preface 1–4, sections
  343–383 and the songs 1–14, 59 units. With them the stand has 2461.
- *Die Geburt der Tragödie* has the stratum of 1886, the seven sections of the
  *Versuch einer Selbstkritik*, and *Morgenröthe* that of 1887, the five sections
  of its preface. With them the stand has 2473. The title page of 1886 prints no
  year; the Tree's claim takes it from library catalogues and says so.
- The songs carry titles and no numbers. The unit of a song is its place in the
  series; the title stands in the Tree's map.

### *Menschliches, Allzumenschliches* I (2026-12-25)

An open copy was found after all: the Basel University Library shows the book of 1878
and the first volume of 1886. The first edition gives the 638 sections. The edition
of 1886 repeats them on the same pages and adds a preface of eight sections and an
epilogue of two poems, which are its stratum. Fifteen first editions are now mapped,
the stand has 3121 units, and twenty-two works and parts are dated. The second
volume of 1886 has a preface of its own, which stays without an address.

### *Idyllen aus Messina*, *Der Antichrist*, *Nietzsche contra Wagner* (2026-12-25)

The Austrian National Library shows the journal volume of 1882 and volume VIII of the
works of 1895. The second is the first edition of *Der Antichrist* and the first one of
*Nietzsche contra Wagner* on sale; how the Tree holds such a volume is
[TOS-D-0112](TOS-D-0112-volumes-that-first-print-several-works.md). The three works add
8, 63 and 18 units. Eighteen first editions are now mapped, the stand has 3210 units,
and twenty-four works and parts are dated. No work rests on a later edition alone any
more.

The Tree's claim of July calls the print of 1895 posthumous, and Nietzsche died in 1900.
The stand quotes a claim's warning word for word. It does not change the quotation; its
own remark follows it and names the words it answers. When the Tree corrects the claim,
planting stops until the remark is removed, so the remark cannot outlive its reason.

### The corrected claim about *Der Antichrist* (2026-12-26)

The Tree now corrects that claim with a later one, and the July claim stays as recorded
([TOS-D-0113](TOS-D-0113-corrections-of-first-publication-claims.md)). The stand dates
*Der Antichrist* by the new claim, which names the edition. The remark is gone, and so
is the code for remarks: a stand that finds an error in a claim asks the Tree to
correct it. Planting stops when a route names a claim that another one corrects.

### *Die Philosophie im tragischen Zeitalter der Griechen* and *Über Wahrheit und Lüge* (2026-12-26)

Volume X of the works of 1896 printed both texts whole for the first time. They were
written about 1873, and Nietzsche left them unpublished. Under
[TOS-D-0112](TOS-D-0112-volumes-that-first-print-several-works.md) the volume needs no
new rule. The two works add 21 and 3 units. Twenty first editions are now mapped, the
stand has 3234 units, and twenty-six works and parts are dated. *Die Philosophie* has a
second preface in this edition, which dates it to the end of 1879; it is a unit of its
own, and the date stays a statement of the edition. Two parts had stood in a journal
before. The Tree does not hold those issues, so the work keeps the date of the whole
and the claim's warning names them.

### The lectures on education and the *Fünf Vorreden* (2026-12-26)

Both works first came out in parts
([TOS-D-0114](TOS-D-0114-works-first-printed-in-parts.md)): the lectures in eleven issues
of a journal from December 1893 to May 1894, the prefaces in 1895, 1896 and 1921. The
stand lists the editions that printed a work this way as its `prints`. A print has its
own witness, date and address file, as a stratum has. The two stay apart, because the
prints together are the first publication of the work, and a stratum is what a later
edition added to a work already in print. The planned introduction to the lectures, first
printed in 1903, is such a stratum.

A lecture that several issues carry is one unit, addressed in the print it began in. A
reader of a place needs the pages of every issue, so the check of the reading takes each
run of pages from the Tree's map. The two works add 12 units. The stand has 3246, and
twenty-eight works and parts are dated.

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

For *Menschliches* II: one address file for the whole entry would need two
sources and two witnesses in one record, and one witness for the whole would
claim that a volume of 1886 was first printed in 1879 or 1880. For the
*Genealogie*: a new version of the Tree's claim that names the edition would
settle the match in the Tree itself. It is the source owner's step and stays
possible; the witness then no longer needs its `title_page`.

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
Tree records they are read from; the export gives 199 unreviewed claims. The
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

On 2026-12-24 a model read the other eight mapped first editions the same way,
under the same criterion: *Geburt der Tragödie*, the three *Unzeitgemässe*, the
two books of *Menschliches* II, *Morgenröthe* and *Genealogie*. The record now
holds 351 places in twelve works. The new part is 274 places with 367 words; 286
of the words name knowing, 81 only recognise. The two passes of recognition gave
the same words. A search for words broken by a line's end found the ones
both had lost behind a speck of dirt, and one of these is a place of the figure
(*Genealogie* III 24). The same search over the four works read earlier found
nothing missing. Every place of the figure was compared with the scan, and so was
the unit of every word on a page where a unit begins.

The record names the day of reading for each witness, and a scan kept as page
images by the hash of its inventory, since it has no single file. The sense
*recognising* also takes the separated *anerkennen* (“erkennt … an”), whose
verb the criterion leaves out when it is written as one word.

On 2026-12-25 *Richard Wagner in Bayreuth* and *Die fröhliche Wissenschaft* were
read the same way. The record now holds 423 places with 566 words in fourteen
works; the new part is 72 places with 104 words, of which 81 name knowing and 23
only recognise. Three texts were compared, two passes of recognition and the
text layer of the file. They differ on six words, five of them broken by a
line's end; these and every place of the figure were compared with the scan.

The parts of *Die fröhliche Wissenschaft* first printed in 1887 were read on the
same day with two passes of recognition: 21 places with 33 words, of which 29
name knowing and 4 only recognise. The passes differ on three words. These,
every place of the figure and every word that only recognises were compared with
the scan. The songs hold none of the words, and neither does printed page XII,
which the held copy lacks and which was read from a second scan. The record now
holds 444 places with 599 words.

The *Versuch einer Selbstkritik* and the preface to *Morgenröthe* were read on the
same day with two passes, which agree on every word. They add four places with
four words, two in each piece, and all four were compared with the scan. All name
knowledge or the act and none the figure; one of them is Schopenhauer's, quoted.
The record now holds 448 places with 603 words.

*Menschliches, Allzumenschliches* I (1878) was read on the same day in the library's
own recognition and in one pass of ours. The two differ on one word. This word, the
seven places of the figure and the nineteen words that only recognise were compared
with the page images. The book adds 96 places with 135 words, of which 116 name
knowing. The preface of 1886 has one place, in its fourth section, and the epilogue
none. The record now holds 545 places with 739 words.

The volume of 1895 and the pages of the *Idyllen* were read on the same day with two
passes, which agree on every one of the words. *Der Antichrist* adds 17 places with 19
words, of which 14 name knowing. *Nietzsche contra Wagner* adds three words, all
*Erkenntniss*, and each stands in a chapter taken from an earlier book. The eight poems
hold none. Both places of the figure, the five words that only recognise and the three
of *Nietzsche contra Wagner* were compared with the page images. The record now holds
565 places with 761 words.

The two texts of 1896 were read on 2026-12-26 with two passes, which differ on one
letter. *Die Philosophie* adds 30 places with 38 words, of which 32 name knowing; four
of the 38 are cited from Schopenhauer, Kant, African Spir and the saying of Delphi.
*Über Wahrheit und Lüge* adds five places with seven words, and all name knowing. The
words that only recognise, the cited ones and the words broken by the end of a page were
compared with the page images. The record now holds 600 places with 806 words.

The lectures and the prefaces were read on the same day in the prints of 1893, 1894, 1895,
1896, 1903 and 1921, with two passes and, where a file has one, its text layer. The
Fraktur of the journals is read badly: both passes missed four words. Two other texts in
Antiqua, both in the volume of 1896, showed them: the reprint of the lectures, and an
earlier version of the preface on the Greek state. All 48 words were then compared with the
page images. The lectures with their introduction add 21 places with 27 words, of which 12
name knowing. The prefaces add 16 places with 21 words, of which 14 name knowing. In the
lectures a philosopher, his companion and the narrator speak, and the record says whose
word each is. It now holds 637 places with 854 words.

Two words of these texts had first been missed: one was broken by the end of a page, the
other had a stray mark after its hyphen. The rule that joins broken words was made
stricter and run once more over the recognition of the earlier first editions. It found
no word missing from the record.

What the record shows is an order in time, not yet a reading. In the works read,
*der Erkennende* names a person first in *Richard Wagner in Bayreuth* (5, 10),
five years before *Morgenröthe* (450, 459, 550), where the twelve works read
before had put its first place. The earlier *Historie* (1) has a participle beside
another noun, as have *Vermischte Meinungen* (98, 170), where it belongs to wisdom
and not to a person; the *Erkenner* belongs to the Shadow's speech that opens *Der
Wanderer*. *Geburt*, *David Strauss* and *Schopenhauer als Erzieher* name only
knowledge and the act, and so do the two unpublished texts of about 1873 and the lectures.
The first of the *Fünf Vorreden*, written in 1872 and printed in 1921, has the participle
beside another noun: man as an animal that knows. By the time of writing it is the earliest
of these places.
*Menschliches* I (1878), read after them, stands between
the two: the figure is a person twice (107, 252) and five times a participle
beside another noun (18, a quotation; 32, 251, 254, 618). Of the mapped works *Die
fröhliche Wissenschaft* names the figure most often: fourteen times in eleven
sections, one of them beside another noun (107). Its parts of 1887 add six in five
sections (343, 344, 351, 355, 380). *Der Antichrist* names a person twice (13, 38),
the second time counting Nietzsche among all who know. Of the books Nietzsche
put on sale, only the preface to the second volume of *Menschliches* is unread. Of those
he left unpublished, the smaller early pieces are unread, and the notebooks have no first editions. No person has reviewed the reading.

## Source Surfaces

- `bonsai/lib/oeuvre.mjs`, `bonsai/lib/graft.mjs`, `bonsai/lib/cli.mjs`
- `bonsai/knower/`, including `addresses/JGB.json`
- read from the Tree: `ToS/source-witnesses/chronology/friedrich-nietzsche/first-publication/work-chronology-claims.jsonl`,
  the edition records under `ToS/source-witnesses/`, the structure maps of the
  twenty mapped first editions, from *Geburt der Tragödie* (1872) to *Ecce homo*
  (1908), and of the later editions of *Die Geburt der Tragödie* (1886),
  *Menschliches, Allzumenschliches* I (1886), *Morgenröthe* (1887) and
  *Die fröhliche Wissenschaft* (1887), of the first prints of the lectures on education
  (1893, 1894, 1903) and of the *Fünf Vorreden* (1895, 1896, 1921),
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
