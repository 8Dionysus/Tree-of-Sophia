using Test
include("representation_loss.jl")

ARGS in (String[], ["--snapshot"]) || error("usage: check.jl [--snapshot]")
result = study(snapshot=!isempty(ARGS))
reference = TOML.parsefile(joinpath(dirname(STUDY), "reference.toml"))

@testset "direction, orientation and coverage" begin
    expected = reference["graph"]
    graph = result.graph
    pack = graph.pack
    @test pack.population == expected["rows"]
    @test graph.family.population == expected["family_rows"]
    @test pack.source_only.graph.rows == expected["source_rows"]
    @test all(r -> ismissing(r.inverse), graph.registry)
    pairids(view) = Set(sort([only(p.forward.ids), only(p.backward.ids)]) for p in view.graph.pairs)
    @test pairids(pack.raw) == Set(expected["raw_pairs"])
    @test pairids(pack.motive) == pairids(pack.source_only) == Set(expected["surviving_pairs"])
    @test Set(sort([w.left.id, w.right.id]) for w in pack.motive.direction.conflicts) ==
          Set(expected["direction_conflicts"])
    @test pack.motive.direction.status == :loss
    @test pack.motive.with_kind.status == :preserved
    a, b = graph.paired.motive.graph, graph.paired.source_only.graph
    @test isempty(a.pairs) && isempty(b.pairs) && a.rows > b.rows
    @test Set((e.from, e.to) for e in a.arcs) == Set((e.to, e.from) for e in b.arcs)
end

@testset "same form, different voice" begin
    expected = reference["focus"]
    sample = result.voices.selected
    @test sample.chapters.rows == expected["rows"]
    pair = only(sample.chapters.conflicts)
    @test pair.key[3:4] == (expected["form"], expected["chapter"])
    @test Dict(o.answer => o.id.first for o in (pair.left, pair.right)) ==
          Dict(s => expected[s] for s in ("zarathustra", "animals"))
    @test sample.speech_mode.status == :preserved
    @test sample.addressed.status == :unresolved
    @test only(sample.addressed.gaps).id.first == expected["blank_addressee"]
    @test sample.dialogue.status == :loss
    @test sample.known_before.status == :loss && sample.known_after.status == :preserved
end

@testset "transfer to the fixed concept cohort" begin
    expected = reference["transfer"]
    sample = result.voices.all
    @test sample.chapters.rows == expected["rows"]
    @test length(sample.chapters.conflicts) == expected["chapters_conflicting_keys"]
    @test sample.chapters.disagreeing == expected["chapters_disagreeing_pairs"]
    @test sample.chapters.comparable == expected["chapters_comparable_pairs"]
    @test sample.known_before.rows == sample.known_after.rows == expected["known_rows"]
    @test length(sample.known_before.conflicts) == expected["before_keys_in_conflict"]
    @test length(sample.known_after.conflicts) == expected["after_keys_in_conflict"]
    @test sample.known_before.disagreeing == expected["before_disagreeing_pairs"]
    @test sample.known_after.disagreeing == expected["after_disagreeing_pairs"]
    @test sample.speech_mode.status == :loss
end

@testset "two quoted speakers in the same unit" begin
    expected = reference["embedded"]
    sample = result.embedded
    @test sample.spans.rows == expected["rows"]
    @test sample.spans.comparable == expected["span_pairs"]
    @test sample.spans.disagreeing == sample.contexts.disagreeing == expected["span_disagreements"]
    pair = only(w for w in sample.contexts.conflicts if w.key[3] == expected["unit"])
    @test pair.key[4:end] == (expected["unit"], "zarathustra", "quoted")
    @test Dict(o.answer => o.id for o in (pair.left, pair.right)) ==
          Dict(s => expected[s] for s in ("lion", "dragon"))
    @test sample.addressed.status == :unresolved
    @test sample.known_before.rows == sample.known_after.rows == expected["known_rows"]
    @test sample.known_before.comparable == sample.known_before.disagreeing == expected["known_before_pairs"]
    @test sample.known_after.comparable == expected["known_after_pairs"]
end

@testset "exploratory changes of search key" begin
    nfc, folded = result.exploration
    @test nfc.joined.pairs == nfc.split.pairs == 0
    @test folded.split.pairs == 0
    @test (folded.joined.pairs, folded.joined.disagreeing, length(folded.joined.conflicts)) ==
          (206, 44, 13)
    @test folded.shared.disagreeing == result.voices.all.chapters.disagreeing
    @test all(w -> w.left.before != w.right.before && w.left.after == w.right.after &&
                   w.left.answer != w.right.answer, folded.joined.conflicts)
end
