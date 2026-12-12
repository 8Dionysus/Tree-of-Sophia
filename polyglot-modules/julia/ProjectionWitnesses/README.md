# ProjectionWitnesses.jl

Can a summary answer a particular question? Find two observations with the
same summary and different answers, or check the whole finite collection.
The package also groups directed records and finds distinct reciprocal pairs.
It has no external dependencies.

## Example

Start Julia with `julia --project=.` in this directory. A library catalogue
groups copies by title and year. Can we recover which translator to credit?

```julia
using ProjectionWitnesses

copies = [(copy=11, title="Letters", year=1990, translator="Nia"),
          (copy=12, title="Letters", year=1990, translator="Ana"),
          (copy=13, title="Letters", year=1990, translator="Nia"),
          (copy=14, title="Essays",  year=2001, translator=missing)]

a = audit(copies; key=c -> (c.title, c.year),
          answer=c -> c.translator, id=c -> c.copy)
@assert a.status == :loss
@assert (a.comparable, a.disagreeing) == (3, 2)
@assert only(a.conflicts).right.id == 12
@assert only(a.gaps).id == 14
```

The first two copies already disprove recovery. Resolving copy 14 cannot
undo that counterexample. Using only copies 11 and 13 gives `:preserved`.
Adding copy 14 to that pair gives `:unresolved`.

Compare two cataloguing rules on exactly the rows that both can answer.
Adding the copy number separates all three pairs. Two of them have
different translators.

```julia
change = contrast(copies; before=c -> c.title, after=c -> (c.title, c.copy),
                  answer=c -> c.translator, id=c -> c.copy)
@assert change.complete == 3
@assert change.split.pairs == 3 && change.split.disagreeing == 2
@assert change.joined.pairs == 0
```

```julia
loans = [(number=1, from=:north, to=:west),
         (number=2, from=:west, to=:north),
         (number=3, from=:north, to=:west)]
g = reciprocal_pairs(loans; arc=l -> (l.from, l.to), id=l -> l.number)
@assert length(g.arcs) == 2
@assert only(g.pairs).forward.ids == [1, 3]
```

## Reading the answer

- Pass a finite iterator and pure functions. IDs must be unique. Use stable,
  hashable keys and values. Equality follows Julia's `isequal`. Normalize only
  when the question calls for that choice. For a repeatable first witness,
  supply a stable row order.
- Use `missing` for unavailable evidence, including in a tuple or named tuple.
  Use `nothing` for an observed undefined answer. Translate domain conventions
  such as blank fields in the calling code.
- `rows` counts the given population. `complete` counts rows with a known key
  and answer. `keys` counts groups of complete rows. `comparable` counts
  unordered pairs within those groups. `disagreeing` counts the pairs whose
  answers differ. `conflicts` gives one witness per conflicting group.
- `:preserved` is local to the supplied rows. With unique keys, zero comparable
  pairs means the data offered no test of repeated keys. Empty input or
  incomplete evidence without a counterexample returns `:unresolved`.
- `contrast` reports newly joined pairs, split pairs and pairs grouped by
  both keys. For each direction it gives one witness per affected key with
  different answers. If both keys group the same number of pairs, they may
  still group different records.
- For directed pairs, the first encountered arc gives the forward orientation.
  Loops remain in the arc list. Every contributing ID survives grouping.

Each function traverses the iterator once. For ordinary fixed-size keys,
expected time and storage are linear in the number of rows. The audit counts
pairs by adding previous group size minus previous same-answer frequency at
each step. It stores evidence for the first disagreement in each group.
The contrast compares the complete sample under each key and their joint
key. Subtracting the joint counts leaves precisely the pairs that changed.

Run `julia --startup-file=no --project=. test/runtests.jl` to compare this
count with a direct enumeration and exercise the graph cases.
