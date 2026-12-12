using ProjectionWitnesses
using Unicode
include("inputs.jl")

rowid(row) = row.id
stored(edge) = (edge.from, edge.to)

function graph_models(edges, profile)
    reversed(e) = e.predicate == profile["reverse"]
    motive(e) = reversed(e) ? reverse(stored(e)) : stored(e)
    kept = filter(e -> e.kind == profile["keep"], edges)
    function view(rows, arc)
        graph = reciprocal_pairs(rows; arc, id=rowid)
        direction = audit(rows; key=arc, answer=stored, id=rowid)
        with_kind = audit(rows; key=e -> (arc(e), e.kind), answer=stored, id=rowid)
        (; graph, direction, with_kind)
    end
    (; population=length(edges), excluded=[e.id for e in edges if e.kind != profile["keep"]],
       reversed=[e.id for e in edges if reversed(e)],
       raw=view(edges, stored), motive=view(edges, motive),
       source_only=view(kept, stored), source_motive=view(kept, motive))
end

function graphs(data)
    family = filter(e -> e.predicate in data.graph["family"], data.edges)
    selected = graph_models(family, data.graph)
    # The two examples in the prologue arise from a query over the whole
    # predicate family. Do not assume a list of edge IDs or a cycle count.
    ids = Set(id for p in selected.raw.graph.pairs for arc in p for id in arc.ids)
    paired = filter(e -> e.id in ids, family)
    (; registry=data.registry, records=data.edges, pack=graph_models(data.edges, data.graph),
       family=selected, paired=graph_models(paired, data.graph))
end

who(rows, key) = audit(rows; key, answer=r -> r.speaker, id=rowid)

function listeners(rows, key)
    # Hold the population fixed to distinguish selection from refinement.
    addressed(r) = (key(r)..., r.addressee)
    known = filter(r -> !ismissing(r.addressee), rows)
    (; addressed=who(rows, addressed), known_before=who(known, key),
       known_after=who(known, addressed))
end

function voices(rows)
    # A concept table is an observation context. The same passage may be
    # indexed under more than one concept. Preserve both ends of a span.
    form(r) = (r.id.concept, r.id.work, r.form)
    place(r) = (form(r)..., r.id.chapter)
    mode(r) = (place(r)..., r.mode)
    use(r) = (mode(r)..., r.use)
    (; forms=who(rows, form), chapters=who(rows, place), modes=who(rows, mode),
       uses=who(rows, use), listeners(rows, use)...,
       speech_mode=audit(rows; key=place, answer=r -> r.mode, id=rowid),
       dialogue=audit(rows; key=place, answer=r -> (r.speaker, r.addressee), id=rowid))
end

function embedded_voices(rows)
    # Keep every voice sharing a span. Choosing just one by array position
    # would discard exactly the alternatives under investigation.
    context(r) = (r.span..., r.via, r.mode)
    (; spans=who(rows, r -> r.span), contexts=who(rows, context), listeners(rows, context)...)
end

# A Julia experiment on the same inputs. Keep the shared study's exact
# comparisons intact and change only the search key, never the witness.
function spelling(rows)
    key(f) = r -> (r.id.concept, r.id.work, f(r.form), r.id.chapter)
    compare(f) = contrast(rows; before=key(identity), after=key(f),
                          answer=r -> r.speaker, id=rowid)
    (; nfc=compare(s -> Unicode.normalize(s, :NFC)),
       casefold=compare(s -> Unicode.normalize(s; casefold=true)))
end

function study(; snapshot=false, root=ROOT)
    # The hashes below describe this checkout's lockfile and local package.
    library = "../ProjectionWitnesses/src/ProjectionWitnesses.jl"
    samefile(Base.active_project(), joinpath(@__DIR__, "Project.toml")) &&
        samefile(pathof(ProjectionWitnesses), joinpath(@__DIR__, library)) ||
        error("run with --project=research and the local ProjectionWitnesses package")
    data = inputs(; snapshot, root)
    focus = filter(r -> r.id.concept == data.focus, data.occurrences)
    isempty(focus) && error("focus concept absent")
    implementation = ["../ProjectionWitnesses/Project.toml", library,
                      "Project.toml", "Manifest.toml", "inputs.jl", "representation_loss.jl", "run.jl"]
    code = [(path=p, sha256=digest(read(joinpath(@__DIR__, p)))) for p in implementation]
    provenance = (; study=data.study, source_commit=data.revision, study_sha256=data.spec_sha256,
                    supplement=data.supplement,
                    julia=string(VERSION), library=string(pkgversion(ProjectionWitnesses)), code)
    (; provenance, graph=graphs(data),
       voices=(; focus=data.focus, selected=voices(focus), all=voices(data.occurrences)),
       embedded=embedded_voices(data.embedded), exploration=spelling(data.occurrences))
end
