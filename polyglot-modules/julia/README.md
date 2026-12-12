# Julia research programme

What information do we need to keep in order to ask the next question of a
text? Our first experiments compare a relation pack with a stand's attribution
of speech. Both offer cases where an appealing simplification removes the
distinction we need.

## Run and verify

Run these commands from this directory with [Julia 1.13.5](https://julialang.org/downloads/manual-downloads/).
The first command works offline, including in a copy of the package alone.
The research environment has its own [lockfile](research/Manifest.toml).

```sh
export JULIA_LOAD_PATH='@:@stdlib'
julia --startup-file=no --project=ProjectionWitnesses ProjectionWitnesses/test/runtests.jl
julia --startup-file=no --project=research -e 'using Pkg; Pkg.instantiate(; julia_version_strict=true)'
julia --startup-file=no --project=research research/run.jl
julia --startup-file=no --project=research research/check.jl
```

The default run checks the bytes in the current checkout. To repeat the
original experiment after the Tree changes, append `--snapshot` to either
research command. This reads the committed blobs directly, preserving local
edits. A shallow clone may first need the pinned commit.

```sh
revision="$(julia --startup-file=no -e 'using TOML; print(TOML.parsefile("../studies/representation-loss/v1.toml")["source_commit"])')"
git fetch --no-tags --depth=1 origin "$revision"
julia --startup-file=no --project=research research/run.jl --snapshot --json > "$HOME/representation-loss.json"
```

The JSON report includes provenance, projected arcs with their supporting
records, counterexamples and gaps. To inspect one result, look at
`voices.selected.chapters.conflicts`. The two IDs point to the voices that
share the word *Wiederkunft* in III.13. The [study](../studies/representation-loss/README.md)
defines the comparisons. [Research notes](research/NOTES.md) explain the
findings and the questions they opened. In the [embedded voice supplement](../studies/representation-loss/embedded-voices-v1.toml),
`embedded.contexts.conflicts` retains both sides of the dialogue in I.02.

## Programme

- **From the Tree to Julia.** Investigate which observations survive a
  projection. [ProjectionWitnesses](ProjectionWitnesses/README.md) accepts
  functions describing the question, the projection and record identity.
  The [reader](research/inputs.jl) handles the Tree's CSV and the stand's JSON.
- **From Julia to the Tree.** Julia distinguishes a missing observation
  from an explicit value. That prompted a second experiment holding the
  sample fixed while adding the addressee. How much apparent improvement
  comes from excluding the hard cases?
- **From a discovery to a method.** Julia's Unicode tools prompted a
  comparison of two ways to group words for search. Counting conflicting
  groups hid some of the changes. The resulting `contrast` function follows
  the actual pairs that join or split under a change of key.
- **Open exploration.** Can a search keep the grammatical distinction
  between *That* and *that* when it ignores case? How precisely must we
  locate the words of two voices quoted within one unit? Keep the place,
  carrier and proposed speaker distinct.

Develop library methods with ordinary Julia values. Keep data-specific
dependencies in `research/`. Record the motivating question, method, negative
results and follow-up in the [journal](research/NOTES.md). A new algorithm
can compete against the same study without changing another implementation.
