# The philosophical core of a bonsai

| | |
| --- | --- |
| Version | 1, 2026-11-01 |
| Instance | [`zarathustra/core/`](zarathustra/core/) — *Also sprach Zarathustra* |
| Posture | a stand's proposal; read by the stand, exported as candidates, never written into `ToS/` |
| Shaped by | [Knowledge model](../ToS/doctrine/KNOWLEDGE_MODEL.md), [Knowledge assessment](../ToS/doctrine/KNOWLEDGE_ASSESSMENT.md), [Common core contract](../ToS/doctrine/COMMON_CORE_CONTRACT.md), [Golden growth kernel](../ToS/zarathustra/GOLDEN_GROWTH_KERNEL.md), the entity and relation registries of [`semantic-interchange/`](../ToS/doctrine/semantic-interchange/) |

The core measures the thought of one work. For every thought it holds the place
where the work thinks it, the voice in which it is thought, the other thoughts it
holds together with, how it changes from one part of the work to the next, and
what the strongest counter-reading changes. The work's own sentence stands at the
centre of each thought; own words are written only for what a place cannot say by
itself.

The core grows from the invariants of the work towards its contested readings.
What the text settles — who speaks, to whom, in which scene, with which words —
comes first and is checked first. Concepts are drawn out of the thoughts the work
states; no thought is fitted to a concept prepared in advance. Once the stable
layer is gathered, the differences between readings become visible, and they too
form a finite set of kinds.

## Principles of a node

Confirmed by Dionysus on 2026-10-31.

1. **The work's formula is the centre.** A node is carried by the strongest
   sentence the work gives it, quoted with its place and its speaker. Beside it
   stands one line of ours: the thesis that sentence affirms.
2. **The question belongs to the Tree, the answer to the work.** A node asks a
   question about human life that can be put to any author; the answer is the
   work's, with its places. The question is the continuity criterion by which
   other works' conceptions join the same crosscutting concept.
3. **Dimensions grow out of the work.** A node's aspects are those the work opens
   (the earth, the will, the future for the overman), never a template of facets.
4. **Links are named by verbs.** A link says what happens at its place: *meets,
   recognises, mocks, saves, follows, becomes, teaches, objects, blesses*. The
   verb is the work's predicate; a registry relation is added only where it fits
   exactly.
5. **The antithesis is spoken by a voice.** A thought against the node is held as
   a position in the voice of the figure who speaks it, with the work's reply.

A transformation is a **chain**: steps with a verb and a place at every step.

**Affirmative writing.** A thought is stated as it is affirmed. A negation is
written where the work itself negates, and then in the work's words (the lion's
*heiliges Nein* in I.02, Zarathustra's rebuke of the animals' *Leier-Lied* in
III.13).

## Layers

| Layer | Holds | Settled by |
| --- | --- | --- |
| 0. Places | the witnesses, their units and alignment ([`witnesses`](zarathustra/witnesses.json)) | the source |
| 1. The work's world | voices, figures, scenes, occurrences, refrains | the text, read paragraph by paragraph; disputes concern boundaries |
| 2. Thought | crosscutting concepts and the work's conceptions, formulas and theses, aspects, positions, images, problems and questions, motifs | reading, with places |
| 3. Links | claims between the objects of layers 1–2, and chains | reading, with places on both ends |
| 4. Assessment | the maker's proposal, the independent verdict, the stand's admission | an independent reviewer and the stand |
| 5. Views | node tabs, routes, lenses, export | derived; carries no significance of its own |

Size, brightness and position on screen add nothing to a claim's weight. A view
may give size, brightness or the weight of a line to a recorded property of a
claim (its category, verdict, attention, or a layer the reader turned on) when
its legend names what that channel shows; one channel shows one property at a
time. A nuance is made visible in proportion to what it changes in
understanding, a decision or the next step.

What serves reading, understanding or the next step stands in view. What is
important but serves checking (rights and their sources, provenance and
fixity, addresses of places and regions, journal and build records, facsimiles
beside a transcription, what review withheld) stands whole in a technical
section the reader opens on purpose (TOS-D-0082).

## Objects

Every object names its places as citations `{w, c, u:[first, last], q?}`: units
of one chapter in sequence, `q` the exact words of the German witness where a
reader needs them. The core holds no copy of the work's text; the stand shows the
witness at the cited place.

| Object | Minimal data | Invariants | Tree type |
| --- | --- | --- | --- |
| Voice segment | chapter, first and last unit, speaker, addressee, mode (`speech`, `song`, `narration`, `dream`, `quoted`), layer (`primary`, `embedded` with `via`) | every unit of a chapter lies in exactly one primary segment; embedded speech names the voice that carries it | attribution basis |
| Figure | id, names with forms and counts, existence (`work-world`), appearances with role (`speaks`, `acts`, `spoken-of`, `addressed`) | a name is a designation; the figure, the author and any historical bearer of the name are distinct referents | thought-image (open question 1) |
| Occurrence | place, form, speaker, use group, a reading line where one was written | the form is found at the place; the use group is a reading, revisable | occurrence |
| Motif | 2–8 occurrences or places, signification, grouping basis, scope, contrast, limits | the contrast is stated: a repeated scene may end otherwise | motif-proposal |
| Crosscutting concept | id, title, question | the question names a subject any author can address | crosscutting-concept, question |
| Conception | formula (place, speaker, mode), thesis, answer, dimensions, development (emergence, movement, transformation), function | the formula is the work's sentence in the voice that says it; the thesis is ours and says so | conception, thesis, aspect |
| Position | speaker, formula, the concept it stands against, the work's reply with places | attributed to its speaker; the work's reply is cited, never supplied | position, objection |
| Image | id, places, the conceptions it presents | an image presents; what it presents is a reading | thought-image, metaphor |
| Question | text, the work's answer with places, status | a question the work asks itself keeps its own words | question |
| Link | from, verb, to, relation?, sense, grounds, order, path, status, counter-reading?, question? | grounds show both ends; order 1 at one place, 2 through a neighbouring place or repetition, 3 through an intermediate object named in `path` | relation claim |
| Chain | title, steps `{from, verb, to, cite}`, status | a place at every step; a chain composes only through objects it names | path of claims |
| Assessment | target, maker, reviewer, verdict, reason, revised fields, counter-reading, attention | the reviewer reads the places, not the maker's reasoning | assessment |

A concept node is the work's conception of its subject; where the subject is an
image of the work — the lion, the child, the wheel, the ring, the gateway, the two
paths, the bite, the dance, the circle — the node is an image of thought, and the
conceptions it presents are joined to it by `image-presents-conception`.

## A core across works

Version 1, 2026-11-09. Instance: [`aesthetics/field.json`](aesthetics/field.json).

The core above measures the thought of one work. A field of thought — a
discipline such as aesthetics — is measured the other way round: one question
is put to many works, and each work answers in its own place and voice. The
principles of a node hold unchanged; what changes is which of them carries the
structure. In a work's core every concept has one conception, the work's. In a
field's core a crosscutting concept gathers the conceptions of many works, and
the question that joins them is the continuity criterion of principle 2.

| Object | Minimal data | Invariants | Tree type |
| --- | --- | --- | --- |
| Area | id, number, group, title, question | an area asks a question any author can address; an area without a question is a heading and is not kept | navigation-region, question |
| Concept | id, title, terms as the works write them, areas | a category of the field is typed as one; every other concept is a candidate until a reading of a place types it | philosophical-category, concept, later crosscutting-concept |
| Conception | the concepts it is of, work, authors, voice, locator, formula, thesis, distinction | the formula is the work's own words at a cited place of the original and runs over whole sentences; the thesis is ours and affirms what that sentence affirms; the voice is named where the author lets another speak | conception |
| Link | from, verb, to, relation?, grounds | the verb is the work's predicate; the grounds are conceptions the field holds, so both ends are shown by places of works | relation claim |
| Assessment | status, reading (reader, verdict, note), admission, the research records it grew from | the reader reads the place in the work, never the maker's reasoning; an admission rests only on a verdict that allows it | assessment |

**Growth.** A research register proposes: its readings are paraphrases with
locators, kept whole in the bonsai's review layer. A reader opens the place in
the work itself, cites the formula, writes the thesis and gives the verdict
(`confirmed`, `revise` with what changed, `rejected`, `undecided`). Only then
does the reading stand in the field as a conception; the register's paraphrase
stays in the layer as the record of where it came from. A link enters after the
conceptions it rests on. Links the register marks as its compiler's comparison
wait in the layer and are grown with the operator.

**One conception, several readings.** Registers made by separate passes often
read the same place. Their readings meet in one conception, which names all of
them under `grew_from`; where they place it differently, the reader's note says
which placing the text bears out.

**What the reader makes.** A conception or a link the reader draws from the
text with no register behind it has its maker and no reviewer yet. Its verdict
is `undecided` and the stand holds it back until another reader has read the
place. A link stands on the map only where at least one of the conceptions it
rests on stands there.

**A work outside the public corpus.** Its cited places stand in the bonsai's
`fragments.json`, in the original and in the translations whose rights allow
it, each witness with its edition, source and rights. A place is the formula
of a conception: whole sentences of the work, read on the printed page where a
transcription and the page differ.

## A core of a population

Version 1, 2026-11-20. Instance: [`population/population.json`](population/population.json).

The core of a work measures one work, the core of a field one question across
works. A population is measured as the people and the other bearers of
responsibility a corpus is written by: who they are, how firmly each is told
apart from the others, and which register rows say so. Its first circle is the
authors of the Tree's philosophical corpus; translators, editors, schools,
places and events grow on it as further rings.

| Object | Minimal data | Invariants | Tree type |
| --- | --- | --- | --- |
| Register row | batch, record ID, the row as its workbook holds it | kept whole in the review layer; never edited; a corrected register comes in as a new version of its workbook | — |
| Member | ID, kind, names (ru, en, original), the register's statuses, the reader's verdict, phases, gaps, the rows it grew from | every register row lies in exactly one member or is left out with a reason; an ID is never given twice | agent, organization |
| Kind | person, pseudonymous author, conventional or traditional authorial identity, voice a tradition attributes a text to, unnamed hand, collective | a kind other than person rests on the register's own words, quoted | agent, organization |
| Phase | a member's lifetime or years of activity | dated as a Tree `historicalDate` in the register's words, with the register's line; footing low | biographical-phase |
| Join | two rows, the evidence and the tier that joined them | automatic only on a shared authority identifier, a strong name with an agreeing year of birth or death, or a short name with both years; a reader's decision for everything else | — |
| Question | two members, the shared keys, the reason the join was not made | answered by two independent readers who read the rows, not the resolution's reasoning | assessment |

**Identity before meaning.** A member is a claim that several rows speak of one
bearer of responsibility; nothing about the member's thought is claimed. A wrong
join of two people is worse than two members for one person, so the automatic
joins are strict and everything else waits for a reader. A pseudonymous author
never joins the one whose name he writes under; rows one register keeps apart
stay apart.

**Stable identity.** A member's ID comes from the row it was founded on and the
ledger keeps it: a merge leaves the later ID as a redirect, a split keeps the ID
with its founding row. Saved personal graphs keep resolving through the
redirects.

**The register speaks, the reader decides.** The register's `verified`,
`provisional` and `disputed` stay its own statuses; the member's verdict is the
reader's and stays `undecided` until a reader has read the rows. Dates, names
and kinds are the register's words; a date the register leaves unchecked or
writes in a form the parser does not read stays a gap, listed on the member.

**Rings.** The skeleton holds identity and life. Works, places, events and
references grow ring by ring from the registers of their batches, each joining
the members by the row IDs the registers already use.

## A core of a thought

Version 1, 2026-12-26. Instance: [`knower/thought.json`](knower/thought.json) —
Nietzsche's *der Erkennende*, grown on the foundation
[`knower/oeuvre.json`](knower/oeuvre.json)
([TOS-D-0106](../docs/decisions/TOS-D-0106-knower-bonsai-and-the-oeuvre-foundation.md),
[TOS-D-0115](../docs/decisions/TOS-D-0115-core-of-a-thought.md)).

The core of a work measures one work, the core of a field one question across
many authors. A core of a thought follows one thought of one author through
everything the author wrote, in the order it was written: where it first
appears, in which voice, how a later place takes up, widens, narrows, inverts or
drops an earlier one, and where it goes silent. Its axis is time, and its unit
is the place, not the work: a book may hold places from years apart (a preface
added to a new edition, a fifth book added to a second one), so each place keeps
its own dating. The principles of a node hold unchanged; the registry's
`conception-expands`, `-narrows`, `-redefines`, `-inverts` and `-rejects`
carry the development between places.

The core grows on a foundation that comes first and is read before any thought
is drawn from it: the author's whole oeuvre as a reference edition divides it.

| Object | Minimal data | Invariants | Tree type |
| --- | --- | --- | --- |
| Edition | id, title, responsibility, locator pattern, rights posture, its contents as observed (URL, date, digest) | sigla and locators only; no text of the edition | — |
| Entry | siglum, the edition's category and label | every entry of the observed contents is placed exactly once, and nothing is placed that the contents lack | — |
| Work | siglum, category, branch, titles (de, ru, en), the Tree work it stands for, the stand's placement; what the Tree holds of it (witness) and its first publication | the category is the edition's; parts of one Tree work (*Zarathustra* I–IV) keep their own sigla; a work joined from books printed apart (*Menschliches* II) lists them as parts, and each answers for itself; whether an edition is the first is read from the Tree's claim of first publication, never decided by the stand; where that claim names the first print in words alone, the edition's own claim of its title-page year is matched to it, and the witness says so | work (graft map) |
| Stratum | the parts of a work a later edition printed first: the year of that print, label, witness, dating, addresses | the later edition's own claim names the parts and the earlier editions without them (TOS-D-0111); a unit has one first print and stands in one list | text unit locator |
| Notebook group | siglum, year and number, branch, dating | the dating is the edition's year label, approximate | historical-process |
| Branch | order, years, basis | derived from the edition's own divisions (for Nietzsche, the numbering runs of the notebook groups), never authored | navigation-region |
| Ring | state (`declared`, `gap`, `excluded`), note, the sigla of a declared ring | a gap says what is missing; an exclusion says why | — |
| Addresses | the units of one work or group in order, read from one observed page or from a Tree record (a structure map of a held witness), with its digest | units belong to their work or group; fragments keep the edition's order; for the Knower, a witness of the Tree is a first edition, of the work or of a stratum (TOS-D-0106) | text unit locator |

On the foundation stands the core:

| Object | Minimal data | Invariants | Tree type |
| --- | --- | --- | --- |
| Concept | id, title, terms of the original, the question it asks, what joins a conception to it | the first is the thought's own, the others are what it speaks of; the continuity is a mark in the place's own words | crosscutting concept |
| Circle | the concept it belongs to, its rule (which words of the seed count, how many a section needs, the last year of writing), its basis, its places, the texts read that have none | the core grows circle by circle; a place stands in one circle, the first whose rule takes it; every place has a conception or the reason it has none; where the thought goes silent is a result of the reading | — |
| Conception | place, voice, dating, the years it was written in, formula (whole sentences of the first edition), thesis, status, reading, admission | one per place; the thesis is one line; the order and the years come from the oeuvre | conception |
| Link | from the later place to the earlier, relation and verb, in what respect they are compared, what became different, status, reading, admission | leads only backwards in time; on the map only between two conceptions on the map | the registry's `conception-*` |

**Time.** A place has two dates. `dating` is its first print, a claim of the
Tree. `written` is the interval the records leave for its writing: the years of
the work's branch, cut off by the first print; the year the first print itself
names, where it names one; for a part added in a later edition, the branch
whose years hold that edition. The core is ordered by `written`. Two works
written in the same years keep the order of their first prints and then that of
the edition, which is an arrangement and no claim.

**Voice.** `author` is the author speaking in the first person or without a
mask. `figure` names whoever the author lets speak: Zarathustra, Life whose
speech Zarathustra reports, the Shadow. A figure's thesis is the figure's.

**Growth.** The foundation first, then the witnesses of the works (for the
Knower, the first editions the Tree holds and the Tree's claims of first
publication, which also date the works), then the addresses of units from those
witnesses' structure maps, then the seed of the thought: its places gathered by a lexical criterion the
operator sets or asks the stand to set, read one by one. The reading says whether
the word names the thought or only shares its form, whose voice speaks, and which
earlier work of the author the place quotes: a quotation returns an older place
and is not a new one. Only a place read in the original enters as a conception,
with the voice that says it and its dating. The maker's claims and the readers'
verdicts are kept apart in the review folder; the reader gets the places and the
claims, and no reasons. A `revise` verdict carries the corrected text, which
stands in the core, while the maker's version stays in its record.

## Subject, claim and representation

- **The place** is what the work says: the witness's text at a stable address.
- **The claim** is what the core says about it: a line with its status, maker and
  assessment.
- **The representation** is how the stand shows it: tabs, routes, lenses.

A formula is a place; a thesis, a sense, an answer and a reading line are claims;
a route is a representation. A claim never stands in for its place.

## Statuses

| Status | Values | Owner |
| --- | --- | --- |
| claimed | `text` — the work itself joins the two at the named place; `reconstruction` — the link holds through several places, named; `hypothesis` — offered for testing | the maker |
| verdict | `confirmed`, `reconstruction`, `revise` (with the corrected verb, sense or grounds), `rejected` (with what the places say instead), `undecided` | the independent reviewer |
| admission | `map` — shown as a link of the work; `held` — kept with its reason, shown on request; `rejected` — kept with its reason | the stand |
| attention | `high` — changes the understanding of a node or leads further through the work; `normal` | the reviewer |

An absent verdict is `undecided` and is shown as such. A `revise` verdict admits
the revised claim, and the maker's version stays in the record. Rejected and held
claims remain part of the core: a gold example keeps accepted, rejected,
ambiguous and counter-read cases together with their reasons.

## Admissible inference

| From | Allowed | Requires more | Never |
| --- | --- | --- | --- |
| the same word at two places | an occurrence pair; a motif proposal with a contrast | a link, with a reading of both places | one teaching (Zarathustra's return to men in the Vorrede and the eternal return) |
| two neighbouring places | a link of order 2 | a link of order 1 | influence or cause |
| a sentence in a figure's voice | a position of that figure | the work's endorsement, from the work's reply | the work's thesis (the dwarf's *die Zeit selber ist ein Kreis*, III.02) |
| embedded speech | a position of the inner speaker | its adoption by the carrier | the carrier's own thesis (the animals' *Ewig rollt das Rad des Seins*, III.13) |
| a later place changing an earlier thought | `conception-expands`, `-redefines`, `-narrows` with both places | the author's rejection of the earlier thought | a silent replacement of the earlier claim |
| a repeated scene | a motif with both outcomes | an identity of the figures | the outcomes merged (the shepherd's bite and laughter, III.02; Zarathustra's bite and exhaustion, III.13) |
| a chain | a path through named places | the composed claim of its ends | a composition through an unnamed intermediate |
| a verb of the work | the link's predicate | a registry relation, where its definition fits | a meta-relation by use alone |
| a negation | the work's negation in its words | — | a negation of ours standing for a thought |

## Operations

| Operation | Who | In | Out | Refusals |
| --- | --- | --- | --- | --- |
| **map voices** | maker | the aligned text, chapter by chapter | voice segments | a unit in no segment; a speaker named by guess instead of by the text's cue |
| **grow** | maker | voices, a seed list, the word index | node files | a claim with no place; a retelling instead of a citation; a citation that does not resolve |
| **verify** | independent reviewer, in batches per node | cards without the maker's reasoning | verdicts | a verdict without a reason at a place |
| **apply** | the stand | proposals and verdicts | core modules with admission | a `confirmed` shown for an undecided claim |
| **check** | `bonsai/lib/core.mjs` | the core | pass or the failing claims | listed under *Checks* |
| **show** | the stand | the core | tabs, routes, lenses | size, brightness or line weight that shows nothing recorded or that the legend does not name; apparatus standing in the reading's way instead of in a technical section |
| **export** | `bonsai/lib/export.mjs` | admitted claims | a candidate packet, `unreviewed` | a write into `ToS/` |

The maker and the reviewer are recorded with model, effort, brief and date. A
reviewer's competence is shown by reading: its verdicts cite places, and its
revisions pass the citation check.

## Checks

The check (`node bonsai/lib/cli.mjs check`) reads the core and fails when:

- a citation does not resolve in the witnesses, or its units are out of sequence;
- a `q` is not found in the cited German units;
- a link lacks a verb, grounds or a known status; an end or a step of its `path`
  names an object the core neither holds nor proposes;
- a chain step lacks a place or a verb;
- a registry relation is unknown or outside its domain and range;
- a German unit of a chapter lies in no primary voice segment or in more than
  one, or an embedded voice names no carrier;
- a concept or a figure has no formula, or its formula names no voice;
- a claim's admission disagrees with its verdict (`map` with `confirmed`,
  `reconstruction` or `revise`; `held` with `undecided`; `rejected` with
  `rejected`);
- a control vector fails.

## Control vectors

[`zarathustra/core/control.json`](zarathustra/core/control.json) holds cases the
core must keep: an input, the expected state and what is forbidden. Each case
names its places by chapter and exact words, so that it can be read without the
core. The check runs every case.

| Case | Expected | Forbidden |
| --- | --- | --- |
| *die Zeit selber ist ein Kreis* (III.02) | a position of the dwarf against the recurrence, with Zarathustra's rebuke *mache dir es nicht zu leicht* | a formula of the recurrence in Zarathustra's voice |
| *Ewig rollt das Rad des Seins* (III.13) | the animals' song, embedded, with Zarathustra's reply *Oh ihr Schalks-Narren und Drehorgeln* | Zarathustra's thesis |
| the shepherd's bite (III.02) and *biss ihm den Kopf ab* (III.13) | a motif with two outcomes | an identity of the shepherd and Zarathustra stated as text |
| *heiliges Nein* and *heiliges Ja-sagen* (I.02) | the lion's No wins freedom; the child's Yes begins creating | the child's Yes standing without the lion's No before it |
| *Alles ist leer, Alles ist gleich, Alles war!* (II.19) | a position of the soothsayer against affirmation | a thesis of the work |
| *Zarathustra will wieder Mensch werden* (I.01) and the recurrence | a comparison of two returns | one teaching |

## Acceptance

The core is accepted for the stand when:

1. **Routes.** A reader can walk, on admitted links only:
   - *who are Zarathustra's brothers* — disciples, *Brüder im Kriege* (I.11),
     children, the higher men — and on to the gift, gold and giving back (*wie
     kam Gold zum höchsten Werthe?*, I.23);
   - the network of blessing — overflow, address, reception, the capacity to be
     touched, the receiver's own way, the giver's fatigue (*Oh Unseligkeit aller
     Schenkenden*, II.09), the blessing of things (*segnendes Ja-sagen*, III.04),
     the sacrifice called a ruse (IV.01) — without collapsing it into exchange;
   - the shepherd and Zarathustra — one scene, two outcomes.
2. **Depth.** For each `high` link a reader can say why these places are joined,
   what distinction the link makes, and what the strongest counter-reading
   changes.
3. **Coverage.** Every node has a formula with its voice, a thesis, a question and
   the work's answer; every link has a verdict; every figure has its appearances
   in the voice map.
4. **Check.** The check passes and every control vector holds.

## Stages

| Stage | State on 2026-11-01 |
| --- | --- |
| voice map | 81 chapters, 775 segments; every German unit in one primary segment (maker: GPT-6.1 Sol Max) |
| figures | 33 (Sol Max) |
| concepts | 30 (Sol Max): 21 conceptions, 9 images of thought; 3100 occurrences of their words |
| links | 400: 227 confirmed, 47 reconstructions, 123 revised, 3 rejected; 218 with a counter-reading |
| chains | 97: 7 confirmed, 27 reconstructions, 63 revised |
| formulas | 63: 34 kept, 29 replaced by a stronger sentence of the work |
| proposed nodes | 28 (the earth, redemption, the spirit of gravity, the last man, …) |
| verification | independent (GPT-6.1 Terra xhigh), per node, without the maker's reasoning; complete |
| assembly | `review/zarathustra-graph/graph-words/assemble.py`; the English of revised wording from a separate pass |
| stand | node tabs read the core; routes walk admitted chains, with their cited steps and authored verbs |
| other works | Nietzsche's other works after *Zarathustra* |

## Open questions

1. **A figure of a work's world.** The registry has no type for a figure that
   exists within a work (`figure` anchors historical philosophers). The core
   types it as an image of thought and records its existence as `work-world`.
2. **Attribution within the work.** `thought-attributed-to` ranges over agents and
   organisations; a position in the dwarf's voice has no registry relation. The
   core keeps it as `voiced-by`, a proposal.
3. **Links between places.** One place repeats, varies, answers or echoes another;
   the registry has no relation for these, and the core keeps them as the work's
   verbs with both places.
4. **Families of verbs.** Each verb of the work belongs to one of the families of
   meta-relations of the subject model (identity and designation, attribution and
   role, event and change, similarity and contrast, grounds and conflict, …). The
   assignment is a separate pass.
5. **Occurrences in the Tree.** A motif proposal of the Tree needs Occurrence
   records; the core's occurrences are places of a form and become Occurrences
   through the Tree's own route.
6. **Use groups.** The maker's use group of an occurrence (teaching, image, song,
   question, narration) follows the voice mode; a reading of the use proper is a
   further pass.
