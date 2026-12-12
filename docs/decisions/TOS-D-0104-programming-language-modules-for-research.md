# TOS-D-0104 Programming Language Modules for Research

## Index Metadata

- Decision ID: TOS-D-0104
- Original date: 2026-12-11
- Surface classes: research
- ToS layers: docs
- Tree classes: none
- Guard families: source-first authority, owner boundary
- Posture: accepted by explicit operator instruction

## Context

Asking whether Odin could help with graph computation led to exploring Julia
and a different question. When we change the mathematical representation of
a passage, which relations survive? A record of the eventual language choice
alone would lose the question that made the investigation worthwhile.

## Decision

Grow independent programming language modules inside Tree of Sophia. Each
module has its own research programme, experiments, library and history of
discoveries. The Tree's research needs take priority. A question from ToS
can guide the study of a language. Exploring that language's libraries can
in turn reveal a question we had yet to ask about the Tree. A method may
later find uses elsewhere.

Each module follows its language's native conventions and can run on its own.
This decision supersedes the Rust requirement in
[TOS-D-0069](TOS-D-0069-rust-execution-foundation.md) only for independent
research modules. The maintained ToS foundation and its operational tools
remain under that decision. ToS must still build, validate, run and export
without installing any research module.

## Options Considered

- Select a language for each immediate implementation task.
- Develop a continuing research programme in each selected language within
  ToS. This keeps the methods and the questions they generate available
  across tasks.

## Rationale

In [segments 6 and 7 of Zarathustra's prologue](../../ToS/canon/source/friedrich-nietzsche/thus-spoke-zarathustra/prologue-1/node.json),
Zarathustra wants to give and says he must descend. The
[relation table](../../ToS/canon/relations/friedrich-nietzsche/thus-spoke-zarathustra/prologue-1/edges.csv)
records both `m060` (giving leads to descent) and `m063` (descent is
motivated by giving). Following the stored arrows gives a cycle. Following
both relations from motive to action gives one direction. That second
reading is a modelling choice. The [predicate registry](../../ToS/canon/registries/predicates.csv)
leaves the inverse of each of these two predicates unspecified.

A researcher can now ask which other cycles depend on how the arrows are
read. Keeping both representations and their assumptions lets a later
investigation challenge the method without changing the source relations.

## Consequences

Keep experiments, negative results and open questions with the module.
When a finding changes a lasting choice, link the module's research to a
[ToS decision record](README.md#write-or-supersede) and link back to the
evidence from that record. One decision can serve several modules.

Choosing the first language, adopting an algorithm in the maintained product
and accepting a philosophical interpretation remain separate decisions.
Revisit the boundary with the Rust foundation if an ordinary ToS operation
would come to depend on a module.

[TOS-D-0105](TOS-D-0105-julia-and-replayable-studies.md) records the first
language choice and how another implementation can revisit a study.

## Source Surfaces

- [Research purpose](../../CHARTER.md#purpose)
- [Coupled growth](../../DESIGN.md#coupled-growth)
- [Mathematical preparation](../../ROADMAP.md#horizons)
- [Source and review responsibilities](../../BOUNDARIES.md#layer-boundaries)

## Validation

Check the example against both relation records and their shared source
segments 6 and 7. For the first module, reproduce one investigation from
its stated inputs and check that the ordinary ToS build and validation
still work without its toolchain.
