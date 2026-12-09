# TOS-D-0090 Canon Forms of Proposals

## Index Metadata

- Decision ID: TOS-D-0090
- Original date: 2026-12-09
- Surface classes: bonsai, access, access/web
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: source-first authority, bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

TOS-D-0089 let a link the person accepts at the act desk be written into the
bonsai of their own checkout. Anything could be accepted: a relation proposal
needed only a kind, two places and a sentence. Nothing showed the person which
edition a place was read in, under which licence, whether the agent had read
the place at all, or where the Tree keeps the record of that source. On
2026-12-09 Dionysus asked that proposals be shaped as forms that cite their
sources transparently, compactly and exhaustively; that every field which
characterizes a source be present, in tiers of importance shown compactly and
opened as needed; and that the canon begin with the canon: every field a form
needs must already stand in the bonsai, or be made by one command.

## Decision

A proposal that has a canon form can be accepted only when its form is filled.

- The forms are declared in `access/contracts/canon-forms.v1.json`. Each field
  is written by one hand: the proposer, the bonsai, or the person's review.
  The first form is `link` (category `relation`, `change.link`); a relation
  proposal without an exact pair of places cannot be accepted into a stand.
- The proposer writes only what the bonsai cannot know: the kind, both
  places, a quotation of 8–400 characters copied word for word from the
  original at each place (`change.link.quotes`), the reason (20–2000
  characters), the grounds, and an agent's model.
- The bonsai completes each end (`bonsai/lib/canon-forms.mjs`): the work and
  its author, the human locator, the original's witness with its licence and
  text revision, the readings that cite the place, the original's text at the
  place, and, from `ToS/source-witnesses/`, the Tree's identities of the work,
  expression, edition and item, the printed publication, the rights record and
  the records of provenance (`bonsai/lib/witness-custody.mjs`). Each quotation
  is checked against the text.
- The bonsai's applier answers every open proposal with a form note: its card,
  or the fields that are missing and whose hand they need. The act desk shows
  each end as a source card in three tiers — the quotation with author, work
  and locator always; the edition (publication, language, licence, scan) on
  one opening; the provenance (exact place, Tree identities, revision, rights,
  records) on the next — and keeps «Принять» closed until the form is filled.
  The applier checks the whole form again before it writes.
- A written link keeps its form: both quotations, each end's locator, witness
  version and revision, who proposed it and when, and the person's decision
  with its reason.
- `node bonsai/lib/cli.mjs canon-ready <stand>` lists, for every place the
  stand cites, the fields the bonsai cannot complete and how to fill each;
  `node bonsai/lib/cli.mjs locators <stand> --write` gathers the human
  locators of the units the stand's readings cite from the public corpus into
  the stand's `locators.json`.

Categories without a form keep the change packet of TOS-D-0089.

## Options Considered

- Let the proposer write the whole citation: long, repeated proposals, and the
  edition, licence and revision would be the agent's claim instead of the
  bonsai's record.
- Check the form only at the applier: the person would accept and learn only
  afterwards that nothing was written.
- Keep the full corpus's locators in the bonsai: about 380 KB for places no
  link can join, since a link's end lies in a unit one of the stand's readings
  cites.

## Rationale

The proposer states what only a reader of the text can state, and proves the
reading with the quotation; the bonsai states what its records hold. So the
form is short to fill and exhaustive to read, and the person decides with the
source in front of them. One checker serves the desk and the applier, so what
the person sees is what is written.

## Consequences

- Proposals of the link-finder must carry `change.link.quotes`; earlier
  relation proposals without them stay open and cannot be accepted until they
  are replaced.
- Checking a corpus quotation needs the corpus in the checkout
  (`node bonsai/lib/layers.mjs fetch access/public-corpus`); without it the
  form is not filled.
- Further forms (a translation, a transcription, a dating) are added to the
  contract and the checker without changing the desk or the applier.
