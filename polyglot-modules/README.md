# Programming language research

Which distinctions survive when we give a passage a different mathematical
form? The [first study](studies/representation-loss/README.md) asks this of
both a graph and a reading of *Thus Spoke Zarathustra*. The
[Julia programme](julia/README.md) contains the experiments,
[observations](julia/research/NOTES.md) and a
[standalone library](julia/ProjectionWitnesses/README.md).

## How a question grows

Start in either direction. A question from the Tree can lead to a method in
one language. A small experiment with a language feature, a paper or an
existing package can also reveal a question we have yet to ask of the Tree.
Keep that exploration with the programme, including useful failures. It can
begin before there is a well-defined measurement.

When an observation is worth repeating, separate what another researcher
needs to reproduce from how this implementation obtained it.

| What must survive | Where to keep it |
| --- | --- |
| Question, alternatives, scope, exact inputs, comparison rule and concrete counterexamples | A versioned study in `studies/<question>/`, readable independently of any language |
| Language-specific programme, experiments, locked environment, findings, failed conjectures and new questions | The implementing `<language>/` directory, using its native tools |
| A reusable method | A package within that programme with its own tests and examples using ordinary data |
| Source, assessment and admission | The existing [Tree owners](../BOUNDARIES.md) or the [stand](../bonsai/AGENTS.md) that made the proposal |
| Why a lasting choice changed | A [decision](../docs/decisions/README.md#write-or-supersede) linking back to the evidence |

A study can have several implementations. A programme can pursue several
studies. Link each implementation from its study and each finding to the
exact study revision. If two implementations disagree, first compare input
bytes, included records, equality rules, missing values and the concrete
witnesses. Preserve a disagreement with its assumptions until it is explained.

## Repeating and extending work

1. Reproduce the old observation using the source revision and the programme
   revision that made it. Keep large run outputs outside Git. Record the code,
   environment and input identities alongside the result.
2. For a changed population, interpretation or observable, give the comparison
   a new version. Keep the earlier question and result addressable. Record
   which change explains a different answer, or why that is still unknown.
3. Follow a finding back to the responsible source. A proposed reading goes
   through its own review. A product dependency calls for a separate decision
   under the [Rust foundation](../docs/decisions/TOS-D-0069-rust-execution-foundation.md).

For a new language, bring a real experiment and a way to repeat it. Show that
the library runs outside the checkout and that ordinary ToS operation still
works without the language. Add its consumers to the [CI selector](../docs/RELEASING.md#checks-selected-for-a-change).
Only shared questions need shared formats. Each toolkit can develop in its
own idiom and may find uses beyond ToS.

[Why language programmes exist](../docs/decisions/TOS-D-0104-programming-language-modules-for-research.md) ·
[Why Julia came first](../docs/decisions/TOS-D-0105-julia-and-replayable-studies.md)
