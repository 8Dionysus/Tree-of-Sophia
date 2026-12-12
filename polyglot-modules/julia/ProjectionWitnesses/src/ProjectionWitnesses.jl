module ProjectionWitnesses

export audit, contrast, reciprocal_pairs

# A gap anywhere in a tuple makes the observation incomplete. `nothing`
# is available for an observed, explicitly undefined answer.
incomplete(x) = ismissing(x)
incomplete(x::Union{Tuple, NamedTuple}) = any(incomplete, x)

function identify!(seen, id)
    incomplete(id) && throw(ArgumentError("missing row identity"))
    id in seen && throw(ArgumentError("duplicate row identity: $id"))
    push!(seen, id)
    id
end

mutable struct Group
    first::NamedTuple
    count::Int
    frequencies::Union{Nothing,Dict{Any,Int}}
end

"""
    audit(rows; key, answer, id)

Can the value of `answer` be recovered from `key` on these finite observations?
Each function takes one row. Supply unique IDs and stable, hashable values.
Values compare by `isequal`. A `missing` key or answer (also within a tuple or
named tuple) marks a gap. Use `nothing` for known non-applicability.

Return one conflicting pair per lossy key in discovery order, exact counts
of comparable and disagreeing unordered pairs, and all gap IDs. Counts use
only complete rows. A conflict proves `:loss` even with gaps. Otherwise gaps
or empty input give `:unresolved`. `:preserved` refers only to these rows.
"""
function audit(rows; key, answer, id)
    seen = Set()
    groups = Dict{Any,Group}()
    conflicts = NamedTuple[]
    gaps = NamedTuple[]
    comparable = disagreeing = Int128(0)
    for row in rows
        ref = identify!(seen, id(row))
        k, value = key(row), answer(row)
        key_missing, answer_missing = incomplete(k), incomplete(value)
        if key_missing || answer_missing
            push!(gaps, (; id=ref, key_missing, answer_missing))
            continue
        end
        observation = (id=ref, answer=value)
        group = get!(groups, k) do
            Group(observation, 0, nothing)
        end
        # Every earlier row in the group forms one new pair.
        comparable += group.count
        # A group with a single answer needs just the count.
        if isnothing(group.frequencies) && !isequal(group.first.answer, value)
            push!(conflicts, (key=k, left=group.first, right=observation))
            group.frequencies = Dict{Any,Int}(group.first.answer => group.count)
        end
        if !isnothing(group.frequencies)
            same = get(group.frequencies, value, 0)
            disagreeing += group.count - same
            group.frequencies[value] = same + 1
        end
        group.count += 1
    end
    status = if !isempty(conflicts)
        :loss
    elseif isempty(seen) || !isempty(gaps)
        :unresolved
    else
        :preserved
    end
    (; status, rows=length(seen), complete=length(seen) - length(gaps),
       keys=length(groups), comparable, disagreeing, conflicts, gaps)
end

# The joint key groups exactly the pairs shared by both projections.
# Subtract those pairs, then find a witness for each remaining disagreement
# class. The first two different answers suffice as anchors. If their other
# keys coincide, a row with a different other key must disagree with at
# least one anchor. This avoids searching all pairs within a group.
function difference(sample, key, other, joint)
    side = audit(eachindex(sample); key=i -> key(sample[i]),
                 answer=i -> sample[i].answer, id=identity)
    pending = Dict{Any,Tuple{Int,Int}}()
    for w in side.conflicts
        pending[w.key] = (w.left.id, w.right.id)
    end
    conflicts = NamedTuple[]
    for row in sample
        isempty(pending) && break
        k = key(row)
        haskey(pending, k) || continue
        for index in pending[k]
            anchor = sample[index]
            if !isequal(other(anchor), other(row)) && !isequal(anchor.answer, row.answer)
                push!(conflicts, (key=k, left=anchor, right=row))
                delete!(pending, k)
                break
            end
        end
    end
    (; pairs=side.comparable - joint.comparable,
       disagreeing=side.disagreeing - joint.disagreeing, conflicts)
end

"""
    contrast(rows; before, after, answer, id)

Compare two keys on the same complete rows. A joined pair shares only the
after key, a split pair shares only the before key, a shared pair satisfies
both. For joined and split pairs, give one witness per affected key whose
answers differ. Counts exclude every row with a gap on either side or in
the answer. Inspect `complete` and `gaps` before interpreting a zero.
"""
function contrast(rows; before, after, answer, id)
    seen = Set()
    # Keep the original values without specializing on every combination
    # of their types when the rows are heterogeneous.
    sample = @NamedTuple{id, before, after, answer}[]
    gaps = []
    for row in rows
        ref = identify!(seen, id(row))
        obs = (id=ref, before=before(row), after=after(row), answer=answer(row))
        if incomplete(obs.before) || incomplete(obs.after) || incomplete(obs.answer)
            push!(gaps, ref)
        else
            push!(sample, obs)
        end
    end
    joint = audit(sample; key=r -> (r.before, r.after), answer=r -> r.answer, id=r -> r.id)
    old(r) = r.before
    new(r) = r.after
    (; rows=length(seen), complete=length(sample), gaps,
       shared=(pairs=joint.comparable, disagreeing=joint.disagreeing),
       joined=difference(sample, new, old, joint), split=difference(sample, old, new, joint))
end

"""
    reciprocal_pairs(rows; arc, id)

Group directed records by the ordered pair `arc(row) == (from, to)`. Retain
all contributing IDs in input order. Report each pair of distinct vertices
connected in both directions once. Loops remain in `arcs` only. Missing
endpoints and duplicate row identities are errors.
"""
function reciprocal_pairs(rows; arc, id)
    seen = Set()
    index = Dict()
    arcs = NamedTuple[]
    pairs = NamedTuple[]
    for row in rows
        ref = identify!(seen, id(row))
        edge = arc(row)
        edge isa Tuple{Any, Any} && !incomplete(edge) ||
            throw(ArgumentError("expected two known endpoints for $ref"))
        if haskey(index, edge)
            push!(index[edge].ids, ref)
            continue
        end
        from, to = edge
        item = (; from, to, ids=Any[ref])
        opposite = get(index, (to, from), nothing)
        if !isnothing(opposite)
            push!(pairs, (forward=opposite, backward=item))
        end
        index[edge] = item
        push!(arcs, item)
    end
    (; rows=length(seen), arcs, pairs)
end

end
