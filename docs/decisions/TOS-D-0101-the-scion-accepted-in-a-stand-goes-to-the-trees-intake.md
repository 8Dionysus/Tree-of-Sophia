# TOS-D-0101 The Scion: What a Stand Accepted Goes to the Tree's Intake

## Index Metadata

- Decision ID: TOS-D-0101
- Original date: 2026-12-10
- Surface classes: bonsai, ToS/candidate-intake
- ToS layers: personal work, candidate intake
- Tree classes: none
- Guard families: source-first authority, bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

TOS-D-0089 wrote a link the person accepted at the act desk into the stand's
bonsai, and TOS-D-0091 let it be accepted only with its canon form filled:
both places quoted word for word from the original, each witness's edition,
licence and revision, and the person's reason. There the link stopped. It
never reached the Tree: `ToS/` knew nothing of what the person had accepted,
and nothing could be reviewed or promoted. On 2026-12-10 Dionysus asked that
what is accepted in a stand reach the Tree as a candidate, through review
only, and that this be a mechanic of the project, not of one stand.

The Tree already names the relations such links make: its relation registry
has `text_place_repeats`, `text_place_varies`, `text_place_answers`,
`text_place_contrasts` and `text_place_echoes` between exact occurrences at
text units, each taking `tos_semantic_relation_claim_v1`, and the Zarathustra
core already marks its place relations as native candidates awaiting their
occurrence bindings.

## Decision

What the person accepted in any stand goes to the Tree's intake as an
unreviewed candidate, and to its canon only through the Tree's review.

- `bonsai/lib/scion.mjs` walks every bonsai and takes its accepted links
  (its `objects` module, or the `accepted` module of a stand without one). It
  knows no stand by name.
- It writes one intake pass, `ToS/candidate-intake/stand-scions/`: a
  `tos_semantic_relation_claim_v1` per link whose kind the registry names as
  `text_place_<kind>` (`review_status: unreviewed`, layer
  `semantic_interpretation`, both quotations as `supporting_quotes`, the
  proposal, the decision, the witness versions and the Tree's work,
  expression and edition as evidence); one candidate occurrence per place,
  shared by every stand that cites it, `to-mint`, with its locator, witness
  revision, Tree identities and the blocker to minting; the person's decision
  as a stand admission; and the links the registry has no relation for as
  residue that stays the stand's proposal. A manifest names each input by
  digest and the registry relations the pass was made with.
- The kinds the scion carries are read from the registry, not listed: when
  the Tree gains `text_place_develops` through its own review, such links
  travel without a change here.
- `node bonsai/lib/cli.mjs scion [--write|--check]` writes or checks the pass;
  the applier writes it again after every link it writes (`--no-scion`
  leaves it). This is the one route from a bonsai into `ToS/`, and it writes
  only candidates, only into that pass.
- The person's decision is not a Tree assessment: it binds no grant,
  competence or policy under the knowledge assessment law. Review is a dated,
  source-visible assessment in `ToS/review-ledger/`; minting the occurrences
  belongs to the source owner; promotion goes through the canon formation
  gate to `ToS/canon/relations/`.
- The stand's own words (titles, image words, fragments; TOS-D-0097) are its
  presentation, not meaning the Tree owns, and do not travel.

## Options Considered

- Write accepted links straight into `ToS/canon/relations/`: it would skip
  review and turn a stand's admission into canon, which the source home's law
  forbids.
- Make the person's decision a Tree assessment: the decision binds no exact
  record digest, policy, grant or competence evidence, so it would be an
  assessment in name only.
- One pass per stand: two stands accepting links at the same words would
  propose two occurrences for one place.
- Keep the pass out of Git and build it on demand: the links are accepted in
  the person's own checkout, and the reviewer needs the candidates where the
  review ledger and canon are.

## Rationale

The bonsai already holds everything a candidate needs, because the canon form
made the proposer quote and the bonsai cite. The scion only translates it into
the Tree's own claim shape and puts it where the Tree takes candidates in. So
the person's acceptance becomes visible to the Tree the moment it is made,
and the Tree's review, not the stand, decides what enters canon.

## Consequences

- An accepted link changes two places in the person's checkout: the stand's
  module and the scion pass. Both are committed together.
- Occurrences are candidates until the source owner mints them; a place of
  another work cannot be minted until its witness enters the corpus.
- Links of the kinds `develops`, `recalls` and `prepares` stay in the stands
  until the registry names them.
