using CSV, JSON, SHA, TOML

const STUDY = joinpath(@__DIR__, "../../studies/representation-loss/v1.toml")
const ROOT = normpath(joinpath(@__DIR__, "../../.."))

digest(bytes) = bytes2hex(sha256(bytes))

# Parse the very bytes that passed fixity. The working copy and historical
# Git blobs are explicit alternatives, never silent fallbacks for each other.
function inputs(; root=ROOT, snapshot=false)
    spec = read(STUDY)
    plan = TOML.parse(String(copy(spec)))
    revision = plan["source_commit"]
    function load(path, expected)
        bytes = if snapshot
            read(`git -C $root cat-file blob $revision:$path`)
        else
            isfile(joinpath(root, path)) || error("missing $path (try --snapshot)")
            read(joinpath(root, path))
        end
        digest(bytes) == expected || error("input changed: $path (expected $expected, try --snapshot)")
        bytes
    end
    function table(name)
        file = plan[name]
        CSV.File(load(file["path"], file["sha256"]); types=String, strict=true, ntasks=1)
    end
    graph = plan["graph"]
    family = graph["family"]
    flip = graph["reverse"]
    flip in family || error("reversal outside the predicate family")
    registry = [(predicate=r.predicate_id, inverse=r.inverse_predicate_id, status=r.status)
                for r in table("predicates") if r.predicate_id in family]
    issetequal([r.predicate for r in registry], family) && length(registry) == length(family) ||
        error("expected a single registry entry for each family predicate")
    edges = [(id=r.edge_id, from=r.from_id, to=r.to_id, predicate=r.predicate_id,
              kind=r.edge_kind, layer=r.layer, segments=split(r.anchor_segment_ids, '|'))
             for r in table("edges")]
    voices = plan["voices"]
    tables = voices["sha256"]
    occurrences = mapreduce(vcat, sort!(collect(keys(tables)))) do name
        path = voices["directory"] * "/" * name
        data = JSON.parse(String(load(path, tables[name])))
        data.concept * ".json" == name || error("concept mismatch in $path")
        map(data.occurrences) do o
            c = o.cite
            c.w == voices["work"] && length(c.u) == 2 || error("unexpected citation in $path")
            ref = (concept=data.concept, work=c.w, chapter=c.c, first=c.u[1], last=c.u[2])
            (; id=ref, form=o.form, speaker=o.speaker, mode=o.mode, use=o.use,
               addressee=isempty(o.addressee) ? missing : o.addressee)
        end
    end
    extra = read(joinpath(dirname(STUDY), "embedded-voices-v1.toml"))
    profile = TOML.parse(String(copy(extra)))
    profile["basis"] == plan["id"] || error("unexpected basis for embedded voices")
    segments = JSON.parse(String(load(profile["path"], profile["sha256"])))
    embedded = [(id=s.voice_descriptor.id, span=(s.voice_descriptor.cite.w, ch, s.u...),
                 speaker=s.speaker, via=s.via, mode=s.mode, addressee=get(s, "addressee", missing))
                for ch in sort!(collect(keys(segments))) for s in segments[ch]
                if s.layer == profile["layer"]]
    all(r -> length(r.span) == 4 && first(r.span) == voices["work"], embedded) ||
        error("unexpected embedded voice citation")
    (; study=plan["id"], revision, spec_sha256=digest(spec), graph, edges, registry,
       focus=voices["focus"], occurrences, embedded,
       supplement=(study=profile["id"], study_sha256=digest(extra)))
end
