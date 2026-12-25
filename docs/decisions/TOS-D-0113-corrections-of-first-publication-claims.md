# TOS-D-0113 Corrections of first-publication claims

## Index Metadata

- Decision ID: TOS-D-0113
- Original date: 2026-12-25
- Surface classes: scripts/validation
- ToS layers: source witnesses
- Tree classes: none
- Guard families: source-first authority
- Posture: accepted by explicit operator instruction

## Context

The claim of 2026-07-31 about *Der Antichrist* calls the edition of 1895
posthumous. Nietzsche died in 1900. The claim lies in a batch whose event binds
the exact bytes of the file, so changing the line would break the record of what
was claimed in July.

The claim contract has a field for this, `supersedes_claim_ref`. No claim about a
first publication could use it: the audit asked for exactly one such claim for
each Work, and a second one was an error.

## Decision

**A correction is a new claim in a later batch.** It has its own ID, names the
corrected claim in `supersedes_claim_ref` and says what was wrong in
`qualifiers.correction_reason`. It rests on a title page and a discovery receipt,
like every claim of a later batch.

**The corrected claim stays as recorded,** with its batch, its event and its
review status. A correction is no review.

**The Work keeps naming the claim that opened its chronology.** The corrections
of one Work form one chain from that claim. The claim that stands is the last one,
which no other claim corrects.

The audit refuses a correction of an absent claim, of a claim about another Work
or of a claim in the same or a later batch. It refuses two corrections of one
claim and corrections that form a circle.

The [chronology guide](../../ToS/source-witnesses/chronology/README.md#corrections)
states the exact form.

## Options Considered

Revising the claim in place, with a new version under the old ID, would change
the file that the July event binds.

Letting the Work name the corrected claim's successor would change the record of
the Work for each correction. That needs an owner grant and adds to the retained
history of the Work, though nothing about the Work itself changed.

A list of errata beside the claims would be a second place to look, without the
evidence and the maker that a claim carries.

## Rationale

What is wrong is a statement, so the answer is another statement that a reader
can weigh against it. Both keep their maker and evidence. The cost of a correction
is one small batch, however many places cite the Work.

## Consequences

- A reader who starts from the Work must follow the chain to its end. The
  catalogue and the graph carry `supersedes_claim_ref` in the claim's own
  fields; neither hides or marks the corrected claim.
- This supersedes one sentence of TOS-D-0108: a Work has exactly one claim that
  opens its chronology, and any number of corrections in a chain.
- TOS-D-0112 expected a revision of the claim about *Der Antichrist*. A new claim
  corrects it instead.

## Boundaries

The rule covers `first_publication_chronology`. Publication claims beside an
Edition, such as `first_publication_of_parts`, are named by their Edition one by
one and have no route for corrections yet.

## Validation

`cargo test --locked -p tos-validation --lib` runs the audit over an invented
corpus with a chain of two corrections and with each fault.
