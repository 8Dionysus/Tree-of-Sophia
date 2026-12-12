include("representation_loss.jl")

function report(result)
    p = result.provenance
    println(p.study, "   ToS ", p.source_commit, "   Julia ", p.julia)
    println("\nPrologue   rows / distinct arcs / reciprocal pairs / direction conflicts")
    println("scope       stored            reverse motive    source only       both")
    for name in (:pack, :family, :paired)
        scope = result.graph[name]
        values = map((:raw, :motive, :source_only, :source_motive)) do model
            v = scope[model]
            g = v.graph
            join((g.rows, length(g.arcs), length(g.pairs), v.direction.disagreeing), "/")
        end
        println(rpad(string(name), 12), join(rpad.(values[1:3], 18)), values[4])
    end
    for pair in result.graph.pack.raw.graph.pairs
        println("  ", join(pair.forward.ids, ", "), " ↔ ", join(pair.backward.ids, ", "))
    end
    println("\nBonsai   target is speaker except speech_mode and dialogue")
    for (label, sample) in ((result.voices.focus, result.voices.selected),
                            ("all concepts", result.voices.all),
                            ("embedded voice segments", result.embedded))
        println("\n", label, "   complete / rows, conflicting keys, disagreeing / comparable pairs")
        for (name, a) in pairs(sample)
            println(rpad(string(name), 15), rpad(string(a.status), 13),
                    rpad("$(a.complete)/$(a.rows)", 13), rpad(length(a.conflicts), 8),
                    "$(a.disagreeing)/$(a.comparable)")
        end
    end
    for witness in result.voices.selected.chapters.conflicts
        println("\n", witness.key)
        for record in (witness.left, witness.right)
            loc = record.id
            println("  ", record.answer, "   ", loc.first, loc.first == loc.last ? "" : " … $(loc.last)")
        end
    end
    println("\nSame span, carrier and mode")
    for w in result.embedded.contexts.conflicts
        println("  ", w.key[2], "   ", w.left.answer, " / ", w.right.answer, "   ", w.key[3])
    end
    println("\nJulia exploration   joined pairs / different speakers / affected keys / split pairs")
    for (name, change) in pairs(result.exploration)
        println(rpad(string(name), 15), change.joined.pairs, " / ",
                change.joined.disagreeing, " / ", length(change.joined.conflicts),
                " / ", change.split.pairs)
    end
end

all(arg -> arg in ("--json", "--snapshot"), ARGS) ||
    error("usage: run.jl [--json] [--snapshot]")
result = study(snapshot="--snapshot" in ARGS)
if "--json" in ARGS
    println(JSON.json(result))
else
    report(result)
end
