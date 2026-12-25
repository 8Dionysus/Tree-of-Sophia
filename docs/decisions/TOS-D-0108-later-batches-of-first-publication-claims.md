# TOS-D-0108 Later batches of first-publication claims

## Index Metadata

- Decision ID: TOS-D-0108
- Original date: 2026-12-23
- Surface classes: scripts/validation
- ToS layers: source witnesses
- Tree classes: none
- Guard families: source-first authority
- Posture: accepted by explicit operator instruction

## Context

Every current Nietzsche Work must be the subject of one first-publication claim.
The full audit accepted such claims only from the batch of 2026-07-31: one file,
one event, seven Works, `model:codex` as maker. A Work found later could enter
only under the name and date of that batch. Five first editions were read on
2026-12-23 and had no honest way in.

## Decision

The claims enter in batches. The batch of 2026-07-31 keeps its files, its event
and its exact checks. A later batch lies in a directory named by its date and
answers for itself: its own event, one maker of its own, its own counts.

A later batch rests on title pages. Every stage names an Edition the Tree holds,
and the publication claims beside that Edition give its date. The
[chronology guide](../../ToS/source-witnesses/chronology/README.md#batches)
states the exact form.

The closure stays: every current Nietzsche Work has exactly one claim across all
batches. The standalone Work route still refuses this home.

The new Works brought two further rules on 2026-12-24.

A Work's `topology/<batch>/` reconciliation names its own maker, the same in its
event and in every claim. Before, the check accepted only `model:codex` there,
so another maker's links could enter only under a false name.

A first edition that never went on sale has the posture `author_lifetime_private`.
The contract knew private printing only as one stage of a mixed sequence. Its
earlier bytes stay in `ToS/contracts/history/`, because the July event cites them.

## Options Considered

Appending to the July file would change bytes that its event binds, and would
name Codex as the maker of claims it did not make. Dropping the closure for new
Works would admit undated Works beside dated ones. A declaration file beside
each batch, as in a topology reconciliation, would repeat what the directory
name and the journal already state.

## Rationale

A title page is a witness the Tree can hold, cite and check again. The year it
carries can differ from the year of sale, so a different release date needs a
claim of its own. That an edition is the first cannot be read from its title
page; the discovery receipt carries that statement, and it stays open to review.

## Consequences

- A Work whose first edition the Tree does not hold cannot join this home yet.
- A poem or an essay first printed in a journal needs the title page of the
  volume or issue that carries it.
- A later batch is unreviewed when it enters, as the July batch was.

## Boundaries

The check compares records. It does not read a scan, decide rights or accept a
claim as true.

## Validation

`cargo test --locked -p tos-validation --lib -- chronology` runs an invented
corpus with both kinds of batch through the bibliography rules and the closure of
the full audit. The full audit over the real corpus is the
`source_witness_foundation` lane, which the owner runs.
