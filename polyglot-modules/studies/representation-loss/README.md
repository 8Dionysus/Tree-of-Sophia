# Which questions survive a change of representation?

**Study `representation-loss/v1`** · [Input revision and parameters](v1.toml) ·
[Comparison cases](reference.toml) · [Julia](../../julia/README.md) ·
[Findings and source review](../../julia/research/NOTES.md)

Take two records that become identical under a summary. Can the original
question have different answers for them? In the prologue the question is
which way a relation was written. In the occurrence tables it is who speaks.
Each experiment can refute the adequacy of a summary by giving two records.

## Common measurement

For a finite population of identified rows, let `S` be a proposed key and
`F` the answer we want. The [Common Core Contract](../../../ToS/doctrine/COMMON_CORE_CONTRACT.md#specifications-maps-and-information-preservation)
gives the criterion `S(x) = S(y) implies F(x) = F(y)`. In database terms
this is a functional dependency. The [partition treatment in TANE, §2](https://www.cs.helsinki.fi/u/htoivone/pubs/tane_99.pdf#page=2)
also suggests testing progressively finer keys.

Group rows by exact field values, retaining case and the supplied Unicode
sequence. Within each group count unordered pairs of distinct records and
how many give different answers. A group of size *n* contributes *n(n−1)/2*
comparable pairs. Subtract the same count within each answer class to get
disagreements. Record one actual conflicting pair per conflicting key.

| Outcome | Evidence on this population |
| --- | --- |
| `loss` | At least one counterexample, even when there are also gaps |
| `unresolved` | No counterexample and either an empty population or a missing key or answer |
| `preserved` | Nonempty, complete population and no counterexample |

Report the population, complete rows, gaps, comparable pairs and disagreeing
pairs separately. Missing evidence stays outside the pair counts. An explicitly
undefined answer is itself an observation. A unique key can satisfy the
condition without ever bringing two rows together. A positive result applies
only to the supplied version and scope.

## Experiment 1 · Direction in the prologue

Read the [relation pack](../../../ToS/canon/relations/friedrich-nietzsche/thus-spoke-zarathustra/prologue-1/edges.csv)
and [predicate registry](../../../ToS/canon/registries/predicates.csv).
Identify a row by its pack revision and local `edge_id`. Keep both canonical
endpoint IDs. Use three populations.

1. `pack` includes all layers in the pack.
2. `family` keeps the predicates named by `graph.family`.
3. `paired` keeps the rows supporting reciprocal arcs in the stored family.
   This is an illustrative selection conditioned on the outcome.

Cross two independent choices on each population.

| Model | Retained rows | Orientation |
| --- | --- | --- |
| `raw` | All | As written |
| `motive` | All | Reverse only the predicate named by `graph.reverse` |
| `source_only` | Only the edge kind named by `graph.keep` | As written |
| `source_motive` | Same filter | Same reversal |

The reversal is a modelling hypothesis. The registry leaves both inverse
fields empty at this revision. The resulting graph is a structural view
across relation types. A reciprocal pair alone establishes no causal loop.

Use the projected ordered endpoints as `S` and the original ordered endpoints
as `F`. Repeat with the edge kind added to `S`. Group parallel arcs while
retaining every supporting edge ID. Count each unordered pair of distinct
endpoints connected in both directions once. Keep loops in the arc count.
Report exclusions separately so that changing coverage stays visible.

## Experiment 2 · Who speaks?

Use the [stand's occurrence tables](../../../bonsai/zarathustra/core/occurrences)
as proposals under the [Bonsai core](../../../bonsai/CORE.md). First examine
the focus concept. Then use all the tables named in the study, including the
focus. This second test measures transfer to a wider scope of the same work.

Identify an observation by concept, work, chapter and **both** cited unit IDs.
One passage can contribute to several concepts. Count observations, keeping
work and concept in every key. The spelling is the stand's `form` field,
which can be a phrase. No tokenization or lemmatization is implied.

| Output | Key after work and concept | Answer |
| --- | --- | --- |
| `forms` | form | speaker designation |
| `chapters` | form, chapter | speaker designation |
| `modes` | preceding key plus mode | speaker designation |
| `uses` | preceding key plus use | speaker designation |
| `addressed` | preceding key plus addressee | speaker designation |
| `known_before`, `known_after` | `uses`, then `addressed`, on the same rows with a recorded addressee | speaker designation |
| `speech_mode` | form, chapter | mode |
| `dialogue` | form, chapter | ordered speaker and addressee |

A blank addressee supplies no usable designation in this experiment.
It leaves other questions about the record answerable. A speaker designation
is a label in the stand. Establishing a historical or personal identity is
a separate question.

## Supplement · Two voices in the same passage

The [embedded voices supplement](embedded-voices-v1.toml) takes its own
population from the [stand's voice map](../../../bonsai/zarathustra/core/voices.json)
at the same source revision. Each row is a segment in the selected layer,
identified by `voice_descriptor.id`. Keep all segments even when they cover
exactly the same text. The answer is the segment's speaker designation.

Group by work, chapter and both unit IDs (`spans`). Require equality of the
whole span. Mere overlap does not suffice. Add the carrier (`via`) and
speech mode (`contexts`). Then repeat the addressee comparison above,
treating an absent field as missing. In particular, check how many pairs
remain comparable after refinement. The results are in `embedded`.

## Compare implementations

Read the declared files at the pinned source commit and verify SHA-256 on
the bytes before parsing. For cross-language comparison use the named
observations in [reference.toml](reference.toml). Compare underlying sets
of relation IDs independently of enumeration order. The two speech anchors
must retain their respective answers. For larger groups, different witness
pairs are admissible if each pair has the same key and different answers.
Investigate disagreement by returning to both rows and the exact input
revision. Counts alone cannot establish equivalence of projections.
