# Julia research journal

## 2026-12-11 · Which questions survive?

[Study and method](../../studies/representation-loss/README.md) ·
[Pinned ToS 0.7.0 inputs](../../studies/representation-loss/v1.toml) ·
[Run the experiment](../README.md#run-and-verify)

### Two zeros with opposite arrows

The question behind [TOS-D-0104](../../../docs/decisions/TOS-D-0104-programming-language-modules-for-research.md)
began with the desire to give and the need to descend. In the
[prologue](../../../ToS/canon/source/friedrich-nietzsche/thus-spoke-zarathustra/prologue-1/node.json),
segments 6–7 support two [records](../../../ToS/canon/relations/friedrich-nietzsche/thus-spoke-zarathustra/prologue-1/edges.csv)
with opposite arrows. The same pattern occurs in segments 5–6.

| Stored pair | What the records connect | Effect of reversing `motivated_by` |
| --- | --- | --- |
| m045 ↔ m048 | excess wisdom and hands for giving | two records project to one arc |
| m060 ↔ m063 | giving and descent | two records project to one arc |
| m089 ↔ m092 | the cup and the flow of golden water, segment 10 | both directions remain |

On the four rows of the first two pairs, reversing the motive edges and
keeping only `source_edge` both yield two distinct arcs and zero reciprocal
pairs. Their directions are opposite. Reorientation keeps four records.
Filtering keeps two. Retaining the edge kind alongside projected endpoints
recovers the written direction on this sample.

The complete pack has 125 records and three reciprocal pairs. The motive
model has 123 distinct arcs. The source-only model has 92. Both keep the
third pair, which relates participation to origin. This is why the original
two-predicate question and the whole pack have separate results.

### A word can preserve the mode of speech and lose the speaker

Among the 21 [recurrence observations](../../../bonsai/zarathustra/core/occurrences/recurrence.json),
chapter and form bring together 22 pairs. All agree on speech mode.
One pair differs on speaker. In [III.13](../../../bonsai/zarathustra/witnesses/III.13.json),
Zarathustra speaks of the return of the smallest. His animals call him
the teacher of eternal return. Both use *Wiederkunft*. The
[voice map](../../../bonsai/zarathustra/core/voices.json) assigns the two
passages to different primary speakers. The [comparison cases](../../studies/representation-loss/reference.toml)
give both unit IDs.

Adding mode and use leaves the conflict intact. Adding the addressee appears
to resolve it. Julia's [missing value](https://docs.julialang.org/en/v1/manual/missing/)
made us ask which records the new question could still cover. III.05 has a
blank addressee. Recovery holds for the 20 complete rows. The result on all
21 remains unresolved under this treatment of a blank.

### Transfer to the 30 concept tables

On 3,100 concept observations, the first positive finding fails. Chapter and
form within a concept now give 75 groups with differing speech modes.
Speaker attribution shows a different pattern.

| Speaker key within a concept | Rows | Keys with different speakers | Disagreeing / comparable pairs |
| --- | ---: | ---: | ---: |
| Form and chapter | 3,100 | 107 | 418 / 3,335 |
| Add mode | 3,100 | 54 | 213 / 3,096 |
| Also add use | 3,100 | 44 | 136 / 2,610 |
| Same key, restrict to recorded addressees | 1,743 | 38 | 119 / 1,833 |
| Add addressee on that same population | 1,743 | 6 | 11 / 1,425 |

Restricting coverage alone removes 17 disagreeing pairs. The extra field
separates another 108 on the fixed population. Even there, a designation
of the listener cannot always identify the speaker. In [I.01](../../../bonsai/zarathustra/witnesses/I.01.json)
the saint addresses Zarathustra, then Zarathustra speaks to his own heart.
Both [attention records](../../../bonsai/zarathustra/core/occurrences/attention.json)
use *hören* and name Zarathustra as addressee.

### A finding for the stand's reviewer

The [identity record](../../../bonsai/zarathustra/core/occurrences/identity.json)
at `tos.text-unit.sid-cceae4cac3187ce58e27cce12c9bb980` labels the speaker
`conscientious`. Both prose glosses name the wanderer. In the
[German witness, IV.18](../../../bonsai/zarathustra/witnesses/IV.18.json),
the answer begins at the unit ending `3fd0b895` with an explicit attribution
to *der Gewissenhafte*. Voice segment
`tos.bonsai.voice-segment.12f767ce52b0a4720a4e9fe3` agrees with the structured
field. Review the two glosses at the stand. The computed conflicts use the
structured field throughout. This observation changes no attribution.

### A question from Julia · What does case folding join?

The [Unicode library](https://docs.julialang.org/en/v1/stdlib/Unicode/#Unicode.normalize)
lets us change the search key while keeping each recorded form. The
[`contrast` method](../ProjectionWitnesses/README.md) counts pairs grouped by
both keys, newly grouped pairs and separated pairs. It retains witnesses
where a change affects the answer.

NFC changes no grouping here. Unicode case folding joins 206 additional
pairs. In 44 of them the speaker differs, across 13 affected groups.
The net increase in conflicting groups is only eight. A new disagreement can
enter a group that already had one.

One example makes the cost concrete. The [agency table](../../../bonsai/zarathustra/core/occurrences/agency.json)
in [III.05](../../../bonsai/zarathustra/witnesses/III.05.json) records
*that* at `tos.text-unit.sid-08d9da180c3cf112310f359361b86e3b` in the
narrator's account and *That* at
`tos.text-unit.sid-adadd18eac4f6988488803448fbdfff0` in Zarathustra's
speech. My reading of the German context is a verb in the first passage
and a noun in the second. The algorithm identifies a pair for inspection.
The grammatical reading depends on the passages.

**Next question.** Can a search broaden its matches while preserving the
distinction between those grammatical roles in the evidence it returns?
Compare a search key with the original form, voice and passage still attached
against a summary that retains only the search key. Keep proposed grammatical
readings open to revision.
