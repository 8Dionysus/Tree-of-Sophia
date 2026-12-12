using Test
using ProjectionWitnesses

@testset "finite observations" begin
    # Independent pairwise oracle. Include explicitly undefined answers,
    # unknown answers and several observations of the same answer.
    answers = (false, true, nothing, missing)
    for combination in Iterators.product(ntuple(_ -> answers, 4)...)
        values = Union{Bool,Nothing,Missing}[combination...]
        rows = eachindex(values)
        result = audit(rows; key=(_ -> 1), answer=i -> values[i], id=identity)
        known = [i for i in rows if !ismissing(values[i])]
        pairs = [(i, j) for i in known for j in known if i < j]
        losses = filter(p -> !isequal(values[p[1]], values[p[2]]), pairs)
        @test result.comparable == length(pairs)
        @test result.disagreeing == length(losses)
        @test result.status == (!isempty(losses) ? :loss :
                                length(known) < 4 ? :unresolved : :preserved)
        if !isempty(losses)
            witness = only(result.conflicts)
            @test (witness.left.id, witness.right.id) in losses
        end
    end
    query = rows -> audit(rows; key=isodd, answer=identity, id=identity)
    @test query(Int[]).status == :unresolved
    @test query(1:2).status == :preserved
    @test length(query(1:6).conflicts) == 2
    @test_throws ArgumentError query([1, 1])
    gap = audit(1:2; key=i -> (i, missing), answer=i -> (value=i,), id=identity)
    @test gap.complete == 0 && gap.status == :unresolved
end

@testset "equal totals can hide a change of witnesses" begin
    # The first two disagreeing answers in the new class already shared
    # a key before. The third row is needed to witness the new disagreement.
    old = [:a, :a, :b, :b, :b, :a]
    new = [:x, :x, :x, :y, :y, missing]
    values = [0, 1, 0, 1, 0, 1]
    change = contrast(eachindex(values); before=i -> old[i], after=i -> new[i],
                      answer=i -> values[i], id=identity)
    @test change.gaps == [6]
    @test change.joined.pairs == change.split.pairs == 2
    @test change.joined.disagreeing == change.split.disagreeing == 1
    w = only(change.joined.conflicts)
    @test Set((w.left.id, w.right.id)) == Set((2, 3))
    w = only(change.split.conflicts)
    @test Set((w.left.id, w.right.id)) == Set((3, 4))
end

@testset "distinct reciprocal arcs retain parallel records" begin
    edges = [(:b, :a), (:a, :a), (:a, :b), (:b, :a), (:a, :b), (:a, :c)]
    graph = reciprocal_pairs(eachindex(edges); arc=i -> edges[i], id=identity)
    @test length(graph.arcs) == 4
    pair = only(graph.pairs)
    @test pair.forward.ids == [1, 4] && pair.backward.ids == [3, 5]
    @test_throws ArgumentError reciprocal_pairs([1]; arc=i -> (i, missing), id=identity)
end
