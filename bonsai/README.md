# Bonsai

A bonsai is the mini-Tree of one public stand. It keeps everything the stand
reads — navigation, chronology, places, lens settings — in the shapes of the
Tree of Sophia, so that the stand can grow and experiment on its own while
every finding stays ready to hand to the Tree. The Tree itself grows
independently; a bonsai records where it was grafted from and reports how far
the Tree has moved since.

The [full-kernel implementation plan](IMPLEMENTATION_PLAN.md) connects the
existing philosophical core, reader, research workspace, references and three
experience modes, with preservation, implementation order and working acceptance
routes.

| Bonsai | Stand | Holds |
| --- | --- | --- |
| [`antiquity/`](antiquity/bonsai.json) | `/antiquity/` | the collection and its fifteen branches, the first six branches, the alignment of the corpus works they cite and the places of other works, the Tree's object types of its own words, the chronology of lives, phases and writings, places, the graft map, the authors' portraits |
| [`zarathustra/`](zarathustra/bonsai.json) | `/zarathustra/` | the book's witnesses (German first editions, Common's English, Antonovsky's Russian of 1913) aligned paragraph by paragraph and sentence by sentence, the places of other works its map cites, the alignment of the corpus works it cites, the Tree's object types of its own words, the [philosophical core](CORE.md) of the book, the [word layer, today's spelling and the origin of every lemma](review/philology/README.md#the-word-layer), the chronology of the book's four parts, of the texts its map rests on and of the thought of eternal recurrence, their places, the graft map, images of works sharing its motifs; the map itself is grafted from the [constructor atlas](../access/web/constructor/README.md) |
| [`aesthetics/`](aesthetics/bonsai.json) | `/aesthetics/` | the [core of the field](CORE.md#a-core-across-works): thirty-six areas with their questions, 407 concepts, the first conceptions read in the works themselves and the links resting on them; the library of the works and authors those conceptions cite; the alignment of the corpus works they cite; the graft map; images of its areas, authors and works, with the copies of their files in its layer store. It grows from the research batches kept under [review/aesthetics/](review/aesthetics/README.md) |
| [`population/`](population/bonsai.json) | `/population/` | the [core of a population](CORE.md#a-core-of-a-population): every author of the philosophical corpus, from the registers of persons and works, each member grown from the register rows the identity resolution joined, with its kind, names, the registers' statuses and the reader's verdict; their lives and years of activity in the registers' words or as the line's readers gave them; the graft map. It grows from the research layer kept under [review/population/](review/population/README.md) ([TOS-D-0086](../docs/decisions/TOS-D-0086-research-registers-memory-layer-and-claims.md)) |
| [`knower/`](knower/bonsai.json) | `/knower/`, not open | the [core of a thought](CORE.md#a-core-of-a-thought), Nietzsche's *der Erkennende* followed through everything he wrote: what each place that names the knower says of him, and what the early places on knowledge say of it, in whose voice and when, on exact sentences of the first editions, and how later places move earlier ones; under it the foundation, the oeuvre as the eKGWB edition divides it — 33 works under the edition's categories, 176 notebook groups, the letters as a declared ring, the early writings as a stated gap — each by its siglum and placed once, on five branches derived from the edition's numbering runs; the lifetime and the notebook groups' datings; the graft map. It is planted from [review/knower/](review/knower/README.md) ([TOS-D-0106](../docs/decisions/TOS-D-0106-knower-bonsai-and-the-oeuvre-foundation.md)) |
| [`shared/`](shared/coastlines.json) | Antiquity and Zarathustra | Natural Earth coastlines under the map of places |

[`zarathustra/held.json`](zarathustra/held.json) keeps whole the stars and links removed by the strict rebuild of 1 November 2026, together with their texts, verdicts, reasons and places, and the earlier texts of what stays. The audit found 19 of the 128 earlier links grounded in a named place in the book; the remaining readings and comparisons are held to grow together with the operator, and the stand neither shows nor binds them.

The stands under [`access/web/src/public-research/`](../access/web/src/public-research/)
read their bonsai through one adapter, `bonsai.mjs`. They present what a bonsai
holds and never write to it.

The display catalogs under [`locales/`](locales/) provide Spanish, German and
Simplified Chinese forms alongside the modules' Russian and English wording.
[`lib/locales.mjs`](lib/locales.mjs) resolves these interface languages and the
stand's display messages. The public adapter applies them after constructing
the existing library identity. A translated label does not change a source's
wording, dating, coordinates, identity, review status or export; quoted evidence
and the text of an edition retain their own languages.

## What a bonsai holds

Each `bonsai/<stand>/bonsai.json` is a manifest (`tos.bonsai.v1`): the stand
it serves, its posture, its graft, its modules and its lenses.

- **Graft.** The Tree revision and the digests of the Tree contracts and
  registries the bonsai was shaped by. A changed contract or registry is drift
  to review, not a silent change.
- **Modules.** Each names its file, role and format. A module may be
  `borrowed` from another owner; the manifest then names the files it rests on.
- **Lenses.** Each lens of the stand says whether a star's position on it
  *measures* something (years, longitude and latitude, a distance by a named
  criterion) or only *groups* (by branch, by kind). The stand marks each lens
  accordingly. A proximity lens names its criteria here, so a stand can try
  another criterion by editing its bonsai.
- **Depth.** On the lenses that group, the third dimension reads the step of
  interpretation the stand already names: a source lies deepest, a reading
  before it, a comparison of readings before that, a personal record nearest.
  `depth` names the steps with their depth and words, and the pose the space
  rests in so that its depth shows; the planes of the steps appear, named,
  while the space turns. The lenses that measure keep the space flat, since a
  turned scale would no longer measure. Depth orders and groups; it measures
  nothing, and a stand can read it otherwise by editing its bonsai.

### Chronology (`tos.bonsai.chronology.v1`)

A chronology holds *situations*, as the Tree models what a dating is about: a
phase of a life (`biographical-phase`) or a process such as the writing of a
work (`historical-process`). Each key is the Tree identity the bonsai proposes
for the situation, and each carries exactly one dating — a value of the Tree's
[`historicalDate`](../ToS/contracts/historical-claim.schema.json):

| Kind | Used for | Example |
| --- | --- | --- |
| `date-assertion` | one dated year, month or day | Cicero, *On Duties*: `"-0043"` (44 BCE); the thought of eternal recurrence: `"1881-08"` |
| `interval-assertion` | a span with both bounds, or one bound only | *Zarathustra* I: `"1883-01"`–`"1883-02"`; Deleuze, *Nietzsche and Philosophy*: written by `"1962"` |
| `relative-order` | written *during* another dated situation | the *Meno*: during Plato's dialogues between the early and the middle; the *Letter to Menoeceus*: during Epicurus' life; the *Outlines*: during Sextus' years of activity |
| `unknown-date` | a date the sources leave open | — |

"Within the author's life" is therefore not a display fallback: it is a stated
dating, `relative-order` `during` the author's lifetime phase, whose own
interval comes from a named source; the stand shows it as such, and no firmer
than that interval. A source that dates a
person only by activity ("flourished in the 3rd century") gives a phase of
activity, not a lifetime; a corpus of many hands has no life at all. Years are
astronomical (1 BCE = 0, 2 BCE = −1), as the Tree requires of comparable
values; dates are taken as the sources give them, and the bonsai asserts no
calendar. Each
situation also says what its source states (`statement`, in Russian and
English), which sources it rests on, how firmly it stands (`footing`: on a
study, on a summary of scholarship, on a source citing none) and whether it is
`reported` by a source or `inferred` by the bonsai. `lives` and
`compositions` map an author, a work or a passage to its situation.

### Places (`tos.bonsai.places.v1`)

Places carry their label and gazetteer identities — Pleiades for the ancient
world, Wikidata otherwise — with the representative point the gazetteer
publishes (longitude, latitude in WGS84). The point is for display; the Tree has
no admitted geometry contract yet, so the export carries the gazetteer identity,
not the point. Each situation's entry says on what basis it stands: the source
states where the work was written (`composition`) or where an event took place
(`event`), or only where the author lived and worked in the dated span
(`activity`), from which the place is inferred. Where the sources leave the
place open the entry says so (`unknown`) with what they do say, names no place
and exports nothing. Every entry has its statement, sources and footing.

### The work's own text instead of a retelling

A stand never retells a work in its own words. What a work says, narrates or
has a speaker say is shown as an exact fragment of it; the stand's own words
remain only for what a quotation cannot give — a reading, a reconstructed
argument, a distinction, a link between two places, a question, a method of
reading, historical or editorial context. An authored form is therefore
`{ru, en, cite}`: its own words in both languages, the places it rests on, or
both; a form whose words only retold a place keeps the place alone. A citation
names a place in the **original**:

- in a work the bonsai keeps as witnesses: `{"w": "also-sprach-zarathustra", "c":
  "III.02", "u": [first unit, last unit], "s": start, "e": end}` — the start in
  the first unit and the end in the last are optional and count characters of
  the unit's exact text;
- in a work of the public corpus: `{"w": "apology", "u": [first, last], "s",
  "e"}` with the corpus unit ids of the original-language version;
- in a work outside both: `{"w": "ethica", "loc": "III.P6"}`, its canonical
  locator, whose text `fragments.json` holds.

The place in a translation is never chosen by hand: the stand finds it through
the alignment of the witnesses, so a new translation needs an alignment, not
another round of hand-picked paragraphs. A cited span runs over whole sentences
of the original. The pass that took both stands from retelling to citation
keeps its briefs, records and tools in [review/](review/README.md).

### Witnesses (`tos.bonsai.witnesses.v1`)

`zarathustra/witnesses.json` and `zarathustra/witnesses/<chapter>.json` keep
the book chapter by chapter in three witnesses: the German first editions
(the pivot, in the Tree's technical-markup units of the Deutsches Textarchiv
transcription), Common's English (the public corpus units) and Antonovsky's
Russian of 1913 (the Wikisource transcription, with the bonsai's own unit
IDs and selected transcription errors corrected against the 1913 scan). Each
unit is `[id, kind, text, section]`; the German units add the public corpus
units they map onto, so a place opens in the Tree's reader.
`rows` join the units of the three witnesses that translate one another, and
each row holds the sentence pairs inside it. The manifest records every
witness's edition, sources (URLs, digests, revisions), licence, attribution and
rights basis; the module is shared under CC BY-SA 4.0, like the DTA text and
the Wikisource transcription it holds. The censored edition of 1913 lacks three
chapters and the second half of *The Awakening*; the rows show those places as
left out.

### Alignment (`lib/align.mjs`)

The alignment was originally made by the bonsai's own mechanism.
Paragraphs are joined by length (Gale and Church) with small costs for what a
translation keeps — questions, exclamations, an opening mark, a name the work
repeats, verse — and then by words: an IBM Model 1 trained on the confident
one-to-one pairs of the first pass charges each candidate group for the words
it cannot account for (Moore). Every group keeps its shape (1:1, 1:2, 2:1, 2:2,
1:3, 3:1, up to 1:6 for verse, a unit without counterpart); a run of left-out
units opens once and extends more cheaply, so a long omission reads as one gap
rather than as false matches. Inside each group sentences are aligned the same
way. Greek and Latin end their sentences on their own marks: Greek on the full
stop and on its question mark ";", not on the raised dot "·", which joins
clauses inside a sentence and which a translation renders as a colon or a
semicolon. A third witness
checks the two pairings against each other: a pivot unit agrees when its
English and Russian counterparts meet in the direct English–Russian alignment.
The manifest records the receipt — group shapes, sentence pairs, the triangle
and the groups whose words the model cannot account for, to review first.

```sh
node bonsai/lib/cli.mjs align zarathustra          # align again, report what differs
node bonsai/lib/cli.mjs align zarathustra --write  # store the new rows and receipt
```

The stands' tests align the stored texts again and flag changes. In proofread
chapters the original sentence correspondences are retained and their offsets
adjusted, so the result can differ from a fresh automatic alignment; the
manifest's receipt describes the original run.

### Places of other works (`tos.bonsai.fragments.v1`) and corpus alignment (`tos.bonsai.corpus-alignment.v1`)

`fragments.json` holds the exact text of each cited place of a work that is
neither a witness nor in the public corpus, in the original and in
translations, each witness with its edition, the URL its text was taken from,
licence, attribution and rights basis: public domain, public domain with a
licence of the digital copy, a licensed protected edition, a short quotation of a protected work under the
quotation right, or the locator alone where no exact text can be shown
lawfully. A licensed edition records the licence URL, the precise edition, the source URL and digest, and an explanation; its independent review stays in the packet. The rights record names a separate `{basis, law}` for each jurisdiction (`russia`, `usa`, `eu`) and the reasoning. Older witnesses carry a shared `basis` and jurisdictional statements. With no jurisdiction signal the reader shows text only when all three bases permit text. A place may link its own page in a witness
(`links`, by language) or a page where a work cited by locator alone can be
found (`url`); an unpaginated source can identify its exact section, chapter,
paragraph, folio, leaf, verse or manuscript under `address` (original) or
`addresses` (by translation language). The address carries its kind, value
and the same source URL. A link says what it opens (`opens`: the whole work, the
page a quotation is taken from, or where the book can be found). A place may
take a language from another witness of the work (`witness`, by language), as
where the usual translation lacks the book the place is in; a work names the languages it has no witness in and why
(`absent`), and the module keeps how the texts were gathered and corrected
(`provenance`).

`alignment.json` gives, for each cited unit of a corpus original, its
counterparts in the corpus translations and the sentence pairs inside them:
identifiers and offsets only, since the texts stay in the corpus. It is made
by `lib/corpus-align.mjs` from the units the stand's content cites (its own
modules and the modules it borrows). A translation divided like its original
pairs by the shared reference, one divided more finely by the sections inside
the original's section, one divided more coarsely by the book that holds the
original's sections (they are aligned together against it), one that is a
single long text by aligning the sentences of the whole work. A unit that names no place of the work — an
edition's numbered chunk of a long chapter ("Unit 59") — is aligned with the
unit before it, on whichever side it stands, so a chapter one edition cuts
into pieces still meets its whole counterpart. Inside each run the sentences
are paired by `align.mjs` in two passes, by length and then by the words a
model trained on the confident pairs can account for. A Greek or Latin period
may meet up to six sentences of a modern translation, as a verse line may. An edition's notes, which the corpus
keeps at the end of a unit with their numbers in 〔 〕, are not its text and
take no part in the pairing. In each language a version whose notes run into
its sentences ("artsA less well attested reading…") comes after one whose notes
stand apart, so a stand shows the cleaner text first. The receipt names, for
each version, how it was paired, the sentences on both sides, the group shapes,
the training pairs and the share of words the model accounts for — the first
place to look when a pairing seems wrong. Where a translator reorders or
merges sentences of the original, a monotone alignment cannot follow, and the
counterpart shown may be the neighbouring sentence; the parallel reading of
the whole place shows the context.

When a specific original and translation unit name the same numbered place but
their reference labels differ, a revision-bound translation scope can list
`localReferencePairs`. Each listed pair is aligned independently using both
complete units and the same sentence mechanism; only that original unit's
mapping is replaced. A pair may also include the first sentence of the next
translation unit when the current unit ends mid-sentence and the next starts
with its continuation; the returned offsets still address the unchanged units.
The receipt records the pair and its local alignment
statistics separately. Shared numbers alone do not establish textual
correspondence, and a sentence may include adjacent material: the candidate
still needs source review. Original and translation texts and their offsets
remain in the unchanged corpus.

A local pair may add `sentenceAnchors` when length and automatically learned
word links select the wrong sentence. Each anchor lists exact keywords in the
original and in the translation, as checked in the two specified revisions.
The aligner compares Unicode-normalized, case-insensitive words and requires one
shortest matching group of up to three consecutive sentences on each side.
Matches must occur in the same order and may not overlap. The ordinary sentence
aligner fills the intervals between them. If a translation sentence starts
before the printed reference, `precedingTranslationSentences` offers up to three
sentences from the immediately preceding unit. The receipt records these inputs
and the result keeps the offsets of each contributing unit.

When an edition joins multiple passages in one sentence, a local pair with
`sentenceAnchors` may also declare `sourceClauseStarts` or `targetClauseStarts`.
Each opening is an ordered list of words immediately after a colon, semicolon
or Greek middle dot. An opening must occur exactly once within the selected
reference. The same aligner then pairs the resulting clauses and preserves their
offsets in the original units.

If a digital transcription joins two sentences where an inspected printing
separates them, a local pair with `sentenceAnchors` may declare
`verifiedTargetSentenceBreaks`. Each entry records exact adjacent `before` and
`after` text and an HTTPS `source` for the printed page. The text on the two
sides, separated by one space, must occur exactly once inside a sentence of the
revision-bound translation reference; missing or ambiguous evidence stops the
alignment. This option cannot be combined with preceding or following unit
continuations. It separates the existing characters for pairing, retaining their
original unit offsets and punctuation. It does not correct the corpus text or
substitute a page reference for independent source review.

When a translation covers only part of a corpus work, a stand may declare its
`translation-scopes.json` entry with the source URL, exact original and
translation versions and text-layer revisions, and first and last original unit IDs. The mechanism checks
those bindings and aligns only that range; a cited fragment outside it has no
counterpart in that witness. The range is an unreviewed source-bound proposal,
not a manually chosen translation of each quotation.
The same source-bound scope may cover the whole original where a translation
joins unusually many source sentences into one. Its optional
`maxSourceSentences` (4–6) lets the alignment mechanism consider those group
shapes; it does not select a passage or assess the resulting correspondence.
For a reviewed `handoverUnitIds` entry, `completePreviousUnitIds` may also
request the beginning of a translation sentence when its continuation is
paired separately across a reference boundary. It retains the existing
unit IDs and offsets and applies only when the preceding unit ends mid-sentence
and the following one begins with its continuation.
When review finds an alignment unreliable across a witness, the stand may set
`withheld: true` on a scope bound to both exact revisions and the entire
original. It records the reason and leaves the witness in the corpus, but
offers no sentence pairs for that version in cards until the alignment is
repaired and reviewed. Changed revisions invalidate the scope.

```sh
node bonsai/lib/cli.mjs align-corpus antiquity          # align again, report whether the module matches
node bonsai/lib/cli.mjs align-corpus antiquity --write  # store the new module
```

### Objects of thought (`tos.bonsai.objects.v1`)

`zarathustra/objects.json` says what the stand's own words are in the Tree's
[entity registry](../ToS/doctrine/semantic-interchange/entity-types.v1.json):
a tension is a problem, articulated by its question, and the perspectives on it
are the positions that address it; a concept's perspectives are its aspects; a
reading is a conception, of the concept it interprets; a symbol or a character
is an image of thought that presents the readings it supports; an inquiry has
its argument and, where it has one, the objection to it; the foundation has its
distinctions and its method; every question of a material, a relation, a route
or a lens is a question. Each object names the form that holds its words —
never a copy of them — and the places of text it rests on. Relations come only
from the Tree's [relation registry](../ToS/doctrine/semantic-interchange/relation-types.v1.json),
each within its domain and range, and only where the stand's own structure
gives them, each with its basis in the stand: an edge that compares, questions
or develops does not say which relation of the registry it means, and stays
without one. The links between places of texts that the stand's words name —
one place repeats, varies, develops, contrasts with or echoes another — have no
relation in the registry yet and are kept as the stand's proposal with both
places; the stand shows both places beside the words that link them. Theses,
premises and the steps of an inference are not yet set apart in the Zarathustra
stand.

`antiquity/objects.json` does the same for the Antiquity collection, whose
arguments already name the role of each step: a step is a thesis (a premise,
claim, condition, definition, consequence, explanation, qualification, reply or
conclusion — premise and conclusion being roles of a thesis within a step, as
the Tree has it), an objection, a distinction, a problem or a question; where
premises support a conclusion the argument has an inference step with those
premises and that conclusion, and the argument is for its conclusions; an
objection that tests, answers or qualifies a thesis objects to it. A question
of the collection is a problem articulated by its question, with the positions
that address it; a term is a lexeme and each of its uses an occurrence of it.
The first branches repeat the collection's branches and are typed there.
Nothing here is admitted to the Tree.

A link the person accepted at the act desk of their own bridge is written into
these links by `lib/apply-accepted.mjs` (`node bonsai/lib/cli.mjs
apply-accepted [<stand>] --bridge <url> [--follow]`,
[TOS-D-0089](../docs/decisions/TOS-D-0089-accepted-links-written-into-the-local-bonsai.md)):
`{kind, from, to, form: "act:<proposal>", words, accepted}`, with the person's
edit as its words where they made one. `form` names the proposal in the
person's journal; the link is checked like the others and stays the stand's
proposal. The module's builder keeps such links when it writes the module
again.

Such a link is written only when it fills the link form of
[`access/contracts/canon-forms.v1.json`](../access/contracts/canon-forms.v1.json)
([TOS-D-0091](../docs/decisions/TOS-D-0091-canon-forms-of-proposals.md)): the
proposer gives both quotations and the reason, `lib/canon-forms.mjs` completes
each end from the bonsai and `ToS/source-witnesses/` and checks the
quotations, and the written link keeps `quotes`, `cite` (locator, witness
version and revision), `proposed` and the decision's `reason`. `node
bonsai/lib/cli.mjs canon-ready <stand>` lists what the bonsai lacks for the
form; `locators.json` (`tos.bonsai.locators.v1`, made by `node
bonsai/lib/cli.mjs locators <stand> --write` from the corpus) gives the human
locator of each unit the stand's readings cite.

The stand's own words have forms too
([TOS-D-0097](../docs/decisions/TOS-D-0097-canon-forms-of-the-stands-words.md)):
a reading's title, an image's screen reader text and caption, and the
fragment a reading shows. `lib/canon-edits.mjs` checks them and makes the
change; the applier writes a filled one into `collection.json` or
`media.json` in its own layout (`lib/canon-writers.mjs`), with es, de and
zh-Hans in `locales/`, only when the stand's check finds no new problem. A use
in `media.json` may carry `alt` and `caption` (`{ru, en}`).

These are the project's mechanics, not one stand's
([TOS-D-0099](../docs/decisions/TOS-D-0099-the-quest-journal-on-every-stand.md)).
[`access/contracts/stand-anchors.v1.json`](../access/contracts/stand-anchors.v1.json)
declares by kind of module which entries a proposal can join (a collection's
readings, a field's conceptions, a core's concepts and figures), which it can
retitle or rename (a person's name in a population), and where accepted links
are kept: `objects.json`, else `accepted.json` (`tos.bonsai.accepted.v1`, the
same records). `lib/stand-profile.mjs` reads that map and finds each
proposal's stand; one applier without a stand named follows the whole journal.
A stand built from these modules takes proposals with no code; a new kind of
module adds its shapes to the contract or to its `bonsai.json` (`journal`).

What the person accepted goes on to the Tree as a scion
([TOS-D-0101](../docs/decisions/TOS-D-0101-the-scion-accepted-in-a-stand-goes-to-the-trees-intake.md)):
`node bonsai/lib/cli.mjs scion [--write|--check]` (`lib/scion.mjs`) walks
every bonsai, takes the accepted links of its `objects` module (or, for a
stand without one, its `accepted` module) and writes one intake pass,
[`ToS/candidate-intake/stand-scions/`](../ToS/candidate-intake/stand-scions/README.md):
an unreviewed `tos_semantic_relation_claim_v1` per link whose kind the
Tree's relation registry names (`text_place_<kind>`), the occurrences both
ends stand at as identities to mint, the person's decision as a stand
admission, and the links the registry has no relation for as residue. The
applier writes the pass again after every link it writes (`--no-scion`
leaves it). The pass is a candidate, never canon; titles, image words and
fragments stay the stand's words and do not travel.

### Philosophical core (`tos.bonsai.core.v1`)

`zarathustra/core/` holds the thought of the book as [CORE.md](CORE.md)
describes it. `voices.json` says who speaks, sings, narrates or dreams in every
paragraph and to whom, embedded speech with the voice that carries it.
`figures.json` holds the figures of the book's world with their names,
appearances, formula and position; `concepts.json` each concept with the Tree's
question, the book's formula in the voice that says it, the thesis, the book's
answer, dimensions, development and the voices against it; `occurrences/` the
places of each concept's words. `links.json` and `chains.json` hold the claims
between them, named by the book's verbs, each with its places, the maker's
status, the independent reviewer's verdict and the stand's admission (`map`,
`held`, `rejected`); a revision keeps the maker's wording beside it.
`proposed.json` lists the nodes the grown nodes propose. `control.json` holds
the cases the core must keep: a figure's sentence stays in its voice, embedded
speech stays with its speaker, a repeated scene keeps both outcomes.

The core is assembled by
[`review/zarathustra-graph/graph-words/assemble.py`](review/zarathustra-graph/graph-words/assemble.py)
from the grown nodes and the verdicts. The check reads every place against the
witnesses, every claim against its statuses, every registry relation against its
domain and range, and runs the control cases. Nothing here is admitted to the
Tree.

### Core of a field (`tos.bonsai.field.v1`) and its library (`tos.bonsai.library.v1`)

`aesthetics/field.json` holds a discipline cut across many works, as
[CORE.md](CORE.md#a-core-across-works) describes it. An area is a region of
navigation with its question, in Russian and English. A concept is a subject
any author can address: the twelve categories of the first group are typed as
categories, every other concept is a candidate until a reading types it. A
conception is one work's answer: the concepts it is a conception of, its work
and authors, the voice that gives it where the author lets another speak, the
locator, the formula as citations of the original, our thesis beside it and,
where one is needed, the distinction that keeps it apart. A link joins concepts
or conceptions by a verb and rests on conceptions the field holds. Every
conception and link carries what is claimed (`text`, `reconstruction`,
`hypothesis`), the verdict of a named reader who read the place, and the
stand's admission, which may rest only on that verdict. Every record names
under `grew_from` the research records it grew from.

`aesthetics/library.json` names the works and authors the conceptions cite. A
citation names a work by its library ID (`plato.symposium`); the graft map says
which Tree work that is, and the corpus alignment is made from the cited units
as for the other stands. A work the public corpus does not hold is cited by
places of `aesthetics/fragments.json` (`{w, loc}`), each place the formula of
a conception in the original with the translations beside it.

The modules are written by
[`review/aesthetics/plant.mjs`](review/aesthetics/plant.mjs) from the research
layer and the readers' records. The check reads the field against the Tree's
entity and relation registries and the library, and reads the exact words of
every formula in the original where the corpus is fetched. Nothing here is
admitted to the Tree.

### Core of a population (`tos.bonsai.population.v1`)

`population/population.json` holds a population as
[CORE.md](CORE.md#a-core-of-a-population) describes it. A member is keyed by its
ID (`m-` and ten base32 characters of the SHA-256 of the register row it was
founded on) and holds its kind, which `kinds` types in the Tree's entity
registry (agent or organization); its names in Russian, in Latin script and in
the original script where a row gives one; the register's statuses and roles;
the reader's verdict; the phases of its life in the stand's chronology; its gaps
(`name:latin`, `life:unchecked`, `identity:queue`, …); and under `grew_from` the
register rows it grew from (`T3-15:T3-15-A001`). `batches` counts each batch's
rows and names its register as the site's copy keeps it (`register`).
`redirects` maps a merged ID to the member it joined. `chronology.json` dates each phase in the register's own
words, with the register's line as `source_wording` and the register's rows (kept
in R2) as its source; `identities.json` names the Tree agent each member stands
for.

The modules are written by
[`review/population/plant.mjs`](review/population/plant.mjs) from the review
layer, the identity resolution and the ledger. The check reads every member
against the kinds, the chronology and the graft map, and, through `cli.mjs
check`, the review folder: every register row in exactly one member or left out
with a reason, every member ID in the ledger, every control case held. Nothing
here is admitted to the Tree.

The stand opens in the research space the other stands share
([TOS-D-0087](../docs/decisions/TOS-D-0087-the-population-in-the-research-space.md)):
`population-library.mjs` makes its library of regions, research nodes and
members, `population-tree.mjs` stands the regions as the trunks of one grove
with the nodes branching in tiers by table, and the members, too many for a star
each, stand as dots on the sky until one is chosen. A member is found by any of
its names, and its card (`population-card.mjs`) shows its names, its years in
the words of the register or of the line's readers with their source and
footing, the verdict that is not given, and each register row with its node.
Its tree in the site's choice is a banyan (`access/web/public/trees/population.svg`).

### Core of a thought (`tos.bonsai.thought.v1`)

`knower/thought.json` follows one thought of one author from place to place, as
[CORE.md](CORE.md#a-core-of-a-thought) describes it. `concepts` names the thought
and what it speaks of, each with its question and what joins a conception to it.
`circles` are the readings the core grew by: each belongs to one concept (`of`),
has a `rule` (`forms`, the classes of words that count; `least`, how many a
section needs; `until`, the last year it may have been written in), lists its
`places` and, under `silent`, the texts read that have none. A
conception's `at` is its address in the oeuvre: a work's siglum, with the year of
the `stratum` or `print` where the text has one, and a `unit`, an unnumbered
`piece` or a `chapter` another stand keeps. Its `formula` cites whole sentences:
places of `knower/fragments.json` for the first editions the Tree maps, units of
the Zarathustra stand's witnesses for *Zarathustra*. A link goes from the later
conception to the earlier; `relation` is one of the registry's five developments,
`verb` its word, `dimension` says in what respect the two are compared and
`change` what became different. `outside` gives the reason for every place of the
circle that has no conception.

The module is grown by [`review/knower/thought.mjs`](review/knower/thought.mjs)
from the makers' claims (`claims/`, one file for each circle) and the readers'
verdicts (`readings/`). Datings, years, order and admissions are derived. The check reads
the core against the oeuvre, its chronology and addresses, the cited sentences
and the Tree's registries. Nothing here is admitted to the Tree.

### The oeuvre of one author (`tos.bonsai.oeuvre.v1`)

`knower/oeuvre.json` holds the foundation of a core of a thought, as
[CORE.md](CORE.md#a-core-of-a-thought) describes it: everything one author wrote
as a reference edition divides it. `edition` names the edition, its locator
pattern (`https://www.nietzschesource.org/#eKGWB/{siglum}`), its rights posture
(`locator-only`: sigla are public metadata, the edition's text stays out) and
its contents as observed — every entry with the edition's category and label,
and the page's URL, date, digest and size. `works` keys each work by its
siglum with its category, branch, titles in German, Russian and English, the
Tree work it stands for in the graft map and the stand's placement on its
branch, and, where the stand's first-edition route names it, its `witness` —
`mapped`, `stand`, `held`, `later` or `open`, with the Tree edition and whether
the Tree's claim of first publication names that edition as a stage — and its
`dating`, the situation of its first publication. Where the claim names the
first print in words alone, the witness also gives `title_page`, the edition's
own claim of its title-page year by which the stand matched the two. A work
joined from books printed apart lists them as `parts`, each with a siglum of its
own (`MA-II-VM`), its Tree work, witness, dating and addresses. A work that first
came out in parts, in the issues of a journal or one piece at a time, lists the
editions that printed them as `prints`
([TOS-D-0114](../docs/decisions/TOS-D-0114-works-first-printed-in-parts.md)): each has
the year of the print as its `id`, a label, a witness that cites the work's claim of
first publication with the stages it stands for, a dating and an address file. The
work then has only a dating, from the first print to the last. Parts that a later
edition printed first are the work's `strata`: each has the year of that print as
its `id`, a label, a witness that cites the edition's own claim of those parts
([TOS-D-0111](../docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md)),
a dating and an address file. The address file of a print or a stratum is
`addresses/<siglum>-<id>.json`. A unit stands in one list only. `nachlass` keys
each notebook group (`NF-1881,11`) with its year, number, branch and dating; `rings` hold what the stand keeps apart: a declared ring
names its sigla, a gap says what the edition does not hold, an exclusion says
why. `branches` are derived from the edition's own divisions, for Nietzsche the
runs in which the notebook groups are numbered from 1 again.

The check places every entry of the observed contents exactly once — as a work,
a notebook group or in a ring — and nothing else, and reads every category,
branch, dating and Tree work an entry names. A work or a group may name
`addresses/<siglum>.json` (`tos.bonsai.oeuvre.addresses.v1`): its units in
order, read from one observed page with its digest, or from a Tree record — a
structure map of a held witness, flat or by series — with its path, digest and
Tree revision, the witness's edition and item, the first-publication claim
and its epistemic and review status, what the list `covers`
(`numbered`, `headed` for units under a printed number or title, or `all`), the numbers a series passes over (`skipped`) and the
record's review. A unit read from a map is `<siglum>-<unit>`, or
`<siglum>-<series>-<unit>` in a work numbered chapter by chapter. An address read from a witness of the Tree must come from a
first edition; a later edition gives addresses only for the parts it printed first
([TOS-D-0106](../docs/decisions/TOS-D-0106-knower-bonsai-and-the-oeuvre-foundation.md)).
Until then a work's address space is open. The module holds no text.

The modules are written by
[`review/knower/plant.mjs`](review/knower/plant.mjs) from the observed contents,
the stand's authored catalogue and the Tree records its first-edition route
names; `cli.mjs check knower` reports a module or address file that no longer
equals what they give. Nothing here is admitted to the Tree.

### Graft map (`tos.bonsai.identities.v1`)

Modules use the bonsai's own IDs for works, agents and places. `identities.json`
maps each to the Tree identity it stands for, `resolved` where the Tree already
holds it and `to-mint` where the Tree's own route would have to create it.
When the Tree renames or mints differently, only this map changes. A
medium's work stands for a Tree Artifact and its image for a Tree
representation, in the sections `artifacts` and `representations`.

### Media (`tos.bonsai.media.v1`)

`media.json` holds the images a stand shows on its cards, in three levels. A
work is the object its holder keeps (an engraving, a painting, a manuscript
leaf), with the provider's own titles (the preferred one, the one written on
the object, the series), the statements of who made it, its dating as a Tree
`historicalDate` in the provider's own words, its size, the holder's record
and what it depicts. An image is one reproduction of a work, with its pixel
size and the rights statement the provider gives for it, in one of two forms:
an IIIF Image API 3 or 2 service on a host listed in
[`lib/media-hosts.mjs`](lib/media-hosts.mjs), which the page reads from the
provider; or the provider's file and its smaller copy, which the stand keeps
as its own copies under `media/` in its layer store (`layers.json`, R2) and the
page reads from the site (`/__research/layers/sha256/<hex>`). The second form
serves providers whose files carry no CORS headers, such as the Met, and holds
exactly the bytes the observation fingerprinted. A stand shows an image under
the Public Domain Mark or CC0, or one its provider flags as free to use (the
Met's `isPublicDomain`, the National Gallery of Art's `openaccess`, the Saint
Louis Art Museum's `Rights`, the public-domain status a Wikimedia Commons file's
structured data states). A work is keyed by its provider and the holder's
number, or, where that number names it only within one museum, by the
provider's own item: a Commons artwork's Wikidata item, an SMB object's ObjID. A
use binds an image to a subject of the stand in a role: `author-portrait`,
`book-response` (a work made about the book), `motif` (a work of its own
showing what the text names), `era-material`, `object-of-analysis` or
`comparison`. A subject is a collection entry where the stand keeps a
collection, and a core record where it keeps a core: a concept, a figure, a
proposed node, a state of a chain or a link. Provider texts are kept word for word,
with their language; the module holds no words of the stand's own about a
medium. A card shows the image whole and small, with its caption from these
facts and links to the record and the rights statement, and opens it over the
stand at the full detail its service serves. A link's card shows its images as
a strip of small copies: the link's own where the module binds images to the
link, else those of its two ends under each end's name.

Every entry comes from a provider observation made by the Tree's media bridges
(`tos-native-owner-command acquisition`, operation `media.observe`); one command
attaches it to a card:

```sh
node bonsai/lib/cli.mjs media add antiquity observation.json \
  --subject cicero --role author-portrait \
  --artifact european-printmaking/rijksmuseum-amsterdam/rp-p-2007-362
```

It stores the work, the image and the use, names their Tree Artifact and
representation in the graft map (`to-mint` until the Tree's media planting
holds them) and checks the bonsai. For a file image it fetches the file and
its smaller copy, keeps them only if their bytes match the observation's
fingerprints (`media.observe` with `"files": true`), and enters them in the
stand's layers.json; the stand's other layers must be fetched first, and
`node bonsai/lib/layers.mjs send <stand>` or the Publish Bonsai workflow takes
the new copies on to R2. It fetches a provider's files only from that
provider's file hosts in `lib/media-hosts.mjs` (`FILE_HOSTS`). A new provider's
image service host joins `MEDIA_HOSTS` there with its first medium: the site's
Content-Security-Policy admits images from those hosts alone.

### Media names (`tos.bonsai.media-names.v1`)

A reader sees a work in their own language alone: the language the interface
speaks to them in, as `translationLanguage` in [`lib/locales.mjs`](lib/locales.mjs)
gives it. The providers write their records in their own languages (the Met in
English, the Rijksmuseum in Dutch, Berlin in German; `PROVIDER_LANGUAGES` in
[`lib/media.mjs`](lib/media.mjs) names the language of a record that tags none),
so `media-names.json` holds the Tree's own names of each work in the stands'
languages: its titles, its series and who made it, keyed by the work, and the
names of its holders. A caption shows, part by part, the Tree's name in the
reader's language where it has one, else the provider's words where they are in
that language, and nothing in any other language; the words written on the
object stand as written. The check asks every work to be named in English and
Russian (its title always, its series and makers where the provider gives
them, and its holder), and `media add` lists what a new work still needs.

### Layers kept in R2 (`tos.bonsai.layers.v1`)

A stand's generated layers live in R2, in `tos-public-layers` under
`sha256/<hex>` ([storage](../docs/STORAGE.md)). Git keeps `layers.json`, the
digest manifest: the declared paths, each file's SHA-256 and size, and the
rights each group of files carries. The Zarathustra word layer is kept this way:
its tokens, spelling, origins, histories and renderings. So is the bulk of the public corpus
snapshot: `access/public-corpus/layers.json` names its pages, indexes, document
manifests and analyses, and its `root` points to `access/web/public/public-corpus/`.

```sh
node bonsai/lib/layers.mjs fetch bonsai/zarathustra     # bring the files into a checkout
node bonsai/lib/layers.mjs status bonsai/zarathustra    # present, missing or different
```

`fetch` takes each file from R2 when `R2_ENDPOINT`, `R2_ACCESS_KEY_ID` and
`R2_SECRET_ACCESS_KEY` are set, else from the site's copy
(`https://treeofsophia.com/__research/layers/sha256/<hex>`), else from the
`layers/transfer` branch, and writes only bytes that match their digest.
`layers.mjs homes` lists the homes of a checkout: every directory whose
`layers.json` is a layers manifest, tracked or new. The site's build
(`vite build --mode public-research`) writes the site's copy of every home into
its output, `layers/sha256/<hex>`, after its pages; it brings each missing file
from the same stores first and stops at a file no store holds, so a built site
holds every layer its pages address. A checkout without the files tests the
stand without its word layer;
the check then verifies the manifest, and with the files present it checks them
like any module. Without the corpus files the stands read no corpus texts, and
the check leaves the places a stand cites in the corpus unchecked.

After regenerating a layer, `layers.mjs manifest bonsai/<stand>` writes the
new digests and `layers.mjs send bonsai/<stand>` puts every file that no store
holds yet on `layers/transfer`, one commit holding objects named
`sha256/<hex>`. The pull request carries only the manifest. Once it lands, the
publication from main fetches the files, checks them, puts what R2 lacks into
R2, reads each back, builds the site with its copy of the layers and keeps on
the transfer branch only what R2 still lacks.

## Check and export

```sh
node bonsai/lib/cli.mjs check
node bonsai/lib/cli.mjs export antiquity --out antiquity.export.json
```

`check` validates each module and checks the bonsai's export against the Tree
contracts in the current checkout (`ToS/contracts/`) and against the Tree's
relation registry (`ToS/doctrine/semantic-interchange/`): each claim's
predicate must take the claim's schema and assertion layer, and the kinds of
its subject and object must fall within the predicate's domain and range. It
then reports drift since the graft: changed contracts and registries, and —
where `ToS/source-witnesses/` is checked out — identities the bonsai calls
resolved that the Tree no longer holds, or proposes to mint that the Tree now
has. It fails only on a broken module, an export the Tree refuses, or a
relation registry it cannot read.

`export` writes a packet (`tos.bonsai.export.v1`) and never writes into
`ToS/`: provisional identity records for historical processes, events and
places, datings as `tos_source_temporal_claim_v1`, the work of a process as
`tos_source_relation_claim_v1`, the place of a situation and the person of a
life phase as `tos_historical_context_claim_v1` with their basis, scope and
time scope, and the list of every identity they refer to with its graft
status; phases, agents and works to mint are listed there, not recorded. Every
claim is `unreviewed` and `public_metadata_only`. Taking a candidate into the Tree is the Tree's own
[declared source-claim creation](../mechanics/growth-cycle/parts/branch-growth-cycle/README.md#declared-source-claim-creation),
with its delegation, evidence and review.

`lib/source-requests.mjs` prepares explicitly mapped owner requests. Claim
requests use the public owner grammar by default. A caller selecting
`{owner: 'private'}` must also supply the private owner's selected
`claim.statement` forms; the resulting creation request preserves the native
preview's exact dependencies and input bindings. This adapter neither issues
a grant nor chooses a missing predicate, endpoint identity or source version.
Lexical Occurrence context names the cited chapter and work; the complete
stand interpretation and assessment remain in its retained uses, with their
original scope.

The check also reads the witnesses (every chapter listed, each unit in
exactly one row, every sentence span inside its unit, the rights of each
witness), the places of other works (a rights basis for every witness, no text
for a work cited by locator only, short quotations short), the corpus
alignment (known works and well-formed pairs) and the objects of thought (every
type and relation in the Tree's registries, every relation within its domain and
range, every place an object rests on or a link joins found in the witnesses or
among the places of other works).

The library under [`lib/`](lib/) is plain JavaScript without dependencies:
`time.mjs` reads and checks the Tree's date grammar and words a dating for the
reader, `chronology.mjs` resolves situations to spans, `places.mjs` reads and
checks places, `schema.mjs` validates against the Tree's JSON Schemas,
`export.mjs` builds the packet and `graft.mjs` checks a bonsai on disk;
`align.mjs` aligns witnesses, `realign.mjs` aligns a stored witnesses module
again, `witnesses.mjs` reads it and finds a cited place in every witness,
`corpus-align.mjs` aligns the corpus works a stand cites, `fragments.mjs` checks
the places of other works and the corpus alignment, and `objects.mjs` checks the
objects of thought against the Tree's registries. The
stands' tests in `access/web` run the same check on every bonsai, so the
browser lane fails when a module or its export no longer fits the Tree.

## Growing a bonsai

- Never retell a work: cite the place in the original and let the stand show
  it. Write own words only for what the place cannot say by itself.
- Never edit a witness's text or pick a translation's place by hand. Correct
  a text at its source and bring it in again; improve the alignment through
  the mechanism, align again and review what changed.
- A new translation of a witnessed work needs only its units and the
  alignment: add the witness, align, check the triangle and the groups to
  review.
- Bring in a translation or a place of another work only with its rights
  basis recorded: never a text the law forbids, and never leave out a text it
  allows.

- Add or correct a dating or place in its module with its source, footing and
  statement; never store a fallback the display would invent.
- Keep a module's material IDs when it moves or changes; saved personal graphs
  of the stand depend on them.
- When the Tree gains an identity the bonsai proposed, mark it `resolved` in
  the graft map; when a Tree contract changes, run the check and record the
  new digest in the manifest once the bonsai fits it.
- A new stand gets its own `bonsai/<stand>/` with a manifest; its stand reads it
  through `bonsai.mjs`.
