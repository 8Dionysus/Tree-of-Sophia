# TOS-D-0110 One-link grant for an admitted Expression

## Index Metadata

- Decision ID: TOS-D-0110
- Original date: 2026-12-24
- Surface classes: mechanics
- ToS layers: source witnesses
- Tree classes: none
- Guard families: source-first authority
- Posture: accepted by explicit operator instruction

## Context

A Work names its Expressions in `expression_claim_refs`. A batch can admit an
Expression into the home of a Work that already has a revision history. Such a
Work changes only through a native command, and none of them could add the
reference: `work.expression.create` refuses an occupied Expression home, and the
descriptive correction leaves relation lists alone.

On 2026-12-24 the first edition of *Zur Genealogie der Moral* stood in that
gap. So did 133 of the 166 Expressions the Tree then held: each names its Work,
and the Work does not name it.

## Decision

One narrow owner grant, `tos_local_work_expression_link_owner_v1`, adds exactly
one reference to one Work. It uses the descriptive correction's own operation,
`record.revise`, with its archive, journal, replay and recovery.

The grant names the Work, the Expression, the Claim and both files. The command
writes only when two records already state the link: the Expression names the
Work, and one Claim in a topology batch of that Work names them both.
The new list is the old one in its order with that Claim at the end.

The [operation guide](../../mechanics/growth-cycle/README.md#op-doc-native-work-expression-growth-naming-an-admitted-expression)
states the exact form.

## Options Considered

Widening the descriptive grant to relation lists would let a wording correction
change topology. A new compound command would repeat the archive, journal and
recovery that already exist. Letting `work.expression.create` accept an occupied
home would blur its promise that the child is new. Editing the record by hand
would break the retained history of the Work.

## Rationale

The link is already stated twice before the command runs. The command judges
nothing: it brings the third record into agreement and keeps the earlier version.
One reference for each command keeps every step of the history readable alone.

## Consequences

- An older gap needs its Claim in a topology batch first, then one grant.
- Readers of a retained Work history accept a revision of `expression_claim_refs`
  alone, and only as one appended reference.
- PostgreSQL routes refuse the grant until someone needs it there.
- Each write adds an archive and a transaction to the retained history. They
  live on a tagged commit above the bound one, because the checkout holds no raw
  history and a rebase would change a commit that a binding names.

## Boundaries

The command does not accept the Expression, its date, its text or its rights. A
Claim in a native `source-claims.jsonl` belongs to the compound command that
wrote it.

## Validation

`source_work_link_tests.rs` runs the real command over an invented Work: the
right link, each refusal, an exact repeat and a recovery after an interruption.
