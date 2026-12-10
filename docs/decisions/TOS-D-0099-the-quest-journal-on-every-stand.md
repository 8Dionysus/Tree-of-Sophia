# TOS-D-0099 The Quest Journal on Every Stand

## Index Metadata

- Decision ID: TOS-D-0099
- Original date: 2026-12-10
- Surface classes: bonsai, access, access/web, rust/tos-access
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: source-first authority, bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

The journal of proposals with its canon forms and «Принять» (TOS-D-0089,
TOS-D-0091, TOS-D-0097) — which Dionysus calls the quest journal — brought an
accepted change all the way into the data on one stand only. The applier ran
for one named stand (`local-loop.sh --stand antiquity`), read places through
the Antiquity collection's readings, completed a link's ends from its
collection and alignment, wrote titles and fragments only into
`collection.json`, and the map drew accepted links on Antiquity alone. On
2026-12-10 Dionysus said that the mechanics must not depend on a particular
bonsai: they are the project's own mechanics, and every stand, present and
future, takes them.

## Decision

What a proposal may join, name or reframe is read from the kinds of module a
bonsai has, never from the stand's name.

- **The map of a stand.** `access/contracts/stand-anchors.v1.json` declares,
  per kind of module, the *anchors* (entries with an ID that cite exact places
  of texts: a collection's readings, a field's conceptions, a core's concepts,
  figures and proposed nodes), the *titled entries* (whose title — or the field
  a shape names, such as a person's name in a population — the title form may
  change), and where a stand keeps accepted links (`objects`, else a new
  `accepted` module, `tos.bonsai.accepted.v1`). A stand may add shapes of its
  own in `bonsai.json` under `journal`. `bonsai/lib/stand-profile.mjs` reads
  the map; it is pure, so the desk reads the same map on the device.
- **The stand of a proposal** is found by `standOfProposal`: the stand the form
  names (`change.<form>.stand`), else the stand its addresses name
  (`<stand>:…`, `place:<stand>:…`), else the one stand whose data holds what it
  changes. A proposal addressed to a stand this checkout does not follow is
  left to it.
- **One applier for the whole journal.** `node bonsai/lib/cli.mjs
  apply-accepted --bridge <url> [--follow]` without a stand follows every
  bonsai of the checkout; `local-loop.sh` runs it so (`--only <stand>` narrows
  it). A link is added at the end of the stand's list of links, the rest of the
  file left byte for byte; an edit is written into the module that owns the
  entry, in the layout read from the file itself (`layoutOf`), and a module in
  no known layout is never rewritten.
- **The forms complete each end from whatever the stand has**: the
  collection, the places of other works, the field's library, or the
  witnesses module that shows the stand's own book (its chapter, edition,
  licence and the sha256 of the source, and the original's text read from the
  chapter — so Zarathustra's links are filled without the corpus). A written
  link names the two entries it joins (`anchors`), and a place keeps its
  chapter (`c`).
- **Every map draws what was accepted**: the page finds the link's ends among
  its own nodes by the entries it names, or by the places they cite; the build
  carries the accepted links of every stand; the bridge reads a stand's
  `objects.json` and `accepted.json`.

On the stands today: Antiquity takes links, titles, fragments and image words;
Zarathustra links and image words; Aesthetics links (into its new
`accepted.json`), titles of areas and concepts, fragments of conceptions and
image words; Population the names of the people of the corpus in every
language. A stand built tomorrow from these modules takes them with no code.

## Options Considered

- A stand adapter in code per stand. Rejected: it is the dependence on a
  particular bonsai the operator ruled out; a fifth stand would need code.
- One shared file of accepted links for all stands. Rejected: a stand's data
  stays in its bonsai, where its own check and its export read it, and where
  the scion (TOS-D-0101) finds it.
- Rewriting a links module in the applier's layout. Rejected: Zarathustra's
  `objects.json` is kept in a mixed layout; appending one line keeps every
  accepted link a one-line diff.

## Rationale

A mechanic of the project is defined by the shapes of the Tree's data, not by
the places it was first tried. Declaring anchors by kind of module turns the
quest journal into something any stand inherits by being built of the same
parts, and the rule of the canon is unchanged: the data changes only through
«Принять» with a filled form.

## Consequences

- `bonsai/aesthetics/accepted.json` is a new module; `bonsai check` checks
  that each of its links joins two places on two entries of the stand.
- `bonsai/zarathustra/witnesses.json` names the book's author, which the form
  shows on each end.
- A new kind of module that should take proposals adds its shapes to the
  contract (or to its stand's `journal`), not code to the applier.
