# Decision Records

Decision records explain a durable choice: a route, topology, owner boundary,
export posture, validation rule or rejected alternative that a future
contributor should not have to rediscover. Current behavior and meaning remain
with the source that the decision cites.

Use the owning guide for instructions, the review ledger for dated judgments,
and the changelog for release history. An ordinary documentation edit does not
need a new decision record.

[Version and legacy retirement conditions](../RETIREMENT.md) record the transition gates for TOS-D-0069.

## Find a decision

These hand-maintained views collect the decision metadata. Current behavior and meaning remain with each decision's source surfaces.

## Decisions By Number


| Decision ID | Date | Decision | Path | Surface classes | ToS layers | Tree classes | Guard families | Posture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TOS-D-0001 | 2026-06-04 | [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) | `docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md` | docs/decisions, docs/route-law, scripts/validation | docs, generated, scripts | none | source-first authority, generated index parity, owner boundary | accepted |
| TOS-D-0002 | 2026-06-06 | [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) | `docs/decisions/TOS-D-0002-tos-source-home-topology.md` | source-home, docs/route-law, scripts/validation | doctrine, source-witnesses, candidate-intake, canon, examples, generated, schemas, review-ledger, scripts | source, concept, principle, lineage, event, state, support, analogy, synthesis, relation | source-home symmetry, source-first authority, generated parity, compatibility boundary, owner boundary | accepted |
| TOS-D-0003 | 2026-06-07 | [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) | `docs/decisions/TOS-D-0003-philosophy-domain-tree.md` | source-home, domain-topology, scripts/validation, research-packet | philosophy, research-packets, source-witnesses, doctrine, canon, scripts | context, source, concept, principle, lineage, event, state, support, analogy, synthesis, relation | domain topology, source-first authority, canon promotion, naming discipline, owner boundary | accepted |
| TOS-D-0004 | 2026-06-07 | [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) | `docs/decisions/TOS-D-0004-operational-route-cards.md` | docs/route-law, source-home, scripts/validation, agent-instructions | docs, doctrine, source-witnesses, research-packets, philosophy, candidate-intake, canon, public-compatibility, derived-exports, contracts, scripts | source, concept, principle, lineage, event, state, support, analogy, synthesis, relation | instruction topology, owner boundary, source-first authority, validation route, metadata boundary | accepted |
| TOS-D-0005 | 2026-06-07 | [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) | `docs/decisions/TOS-D-0005-mechanics-operation-topology.md` | mechanics/topology, docs/route-law, scripts/validation, legacy/provenance | docs, mechanics, doctrine, source-witnesses, philosophy, canon, public-compatibility, derived-exports, contracts, review-ledger, scripts | source, concept, principle, lineage, event, state, support, analogy, synthesis, relation | mechanics symmetry, owner boundary, source-first authority, legacy containment, validation route | accepted |
| TOS-D-0006 | 2026-06-07 | [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) | `docs/decisions/TOS-D-0006-research-packet-authority-correction.md` | source-home, domain-topology, scripts/validation, research-packet, docs/route-law | docs, source-witnesses, research-packets, philosophy, canon, scripts | source, concept, relation | source-first authority, validator restraint, owner boundary, metadata boundary | accepted |
| TOS-D-0007 | 2026-06-07 | [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) | `docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md` | source-home, mechanics/topology, docs/route-law, scripts/validation, legacy/provenance | doctrine, zarathustra, source-witnesses, canon, public-compatibility, derived-exports, mechanics, scripts | source, concept, relation | owner boundary, source-first authority, mechanics placement, validator restraint, legacy containment | accepted |
| TOS-D-0008 | 2026-06-10 | [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) | `docs/decisions/TOS-D-0008-root-validation-route-unloading.md` | docs/route-law, scripts/validation, tests/topology | docs, scripts, tests, root | none | validator restraint, owner boundary, route-law, source-first authority | accepted |
| TOS-D-0009 | 2026-06-13 | [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) | `docs/decisions/TOS-D-0009-validation-lane-command-authority.md` | docs/validation, scripts/validation, tests/topology, mechanics/topology, ToS/source-home | docs, scripts, tests, mechanics, source-home, generated | source-home manifest, mechanics topology, validation lanes, test inventory | validator restraint, command authority, owner boundary, generated parity, route-card structure | accepted |
| TOS-D-0010 | 2026-06-17 | [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) | `docs/decisions/TOS-D-0010-test-topology-coverage.md` | docs/testing, tests/topology, docs/validation | docs, tests, validation | test inventory, validation lanes, mechanics contracts | test topology, command authority, owner boundary, validator restraint | accepted |
| TOS-D-0011 | 2026-06-17 | [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) | `docs/decisions/TOS-D-0011-script-topology-coverage.md` | docs/validation, scripts/topology, tests/topology | docs, scripts, validation, tests | script inventory, validation lanes, skill helper boundary | script topology, command authority, owner boundary, validator restraint | accepted |
| TOS-D-0012 | 2026-06-17 | [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) | `docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md` | mechanics/agon, scripts/topology, tests/topology, docs/validation | mechanics, scripts, tests, validation | mechanics part, script inventory, test inventory, validation lanes | mechanics symmetry, script topology, test topology, owner boundary, command authority | accepted |
| TOS-D-0013 | 2026-06-17 | [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) | `docs/decisions/TOS-D-0013-mechanics-local-test-homes.md` | mechanics/experience, mechanics/agon, scripts/topology, tests/topology, docs/validation | mechanics, scripts, tests, validation | mechanics package, mechanics part, command lane, test inventory, script inventory | mechanics symmetry, test topology, script topology, owner boundary, command authority | accepted |
| TOS-D-0014 | 2026-06-17 | [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) | `docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md` | mechanics/boundary-bridge, scripts/topology, docs/validation, ToS/derived-exports | mechanics, scripts, validation, derived-exports, public-compatibility | mechanics part, generated export, script inventory, validation lanes | mechanics symmetry, script topology, command authority, owner boundary, generated parity | accepted |
| TOS-D-0015 | 2026-06-17 | [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) | `docs/decisions/TOS-D-0015-questbook-package-local-validator.md` | mechanics/questbook, scripts/topology, tests/topology, docs/validation | mechanics, scripts, tests, validation | mechanics package, public obligation record, script inventory, test inventory, validation lanes | mechanics symmetry, script topology, test topology, command authority, owner boundary | accepted |
| TOS-D-0016 | 2026-06-18 | [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) | `docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md` | mechanics/boundary-bridge, scripts/topology, ToS/public-compatibility, docs/validation | mechanics, scripts, public-compatibility, canon, validation | mechanics part, public mirror, script inventory, validation lanes | mechanics symmetry, owner boundary, script topology, command authority, public compatibility | accepted |
| TOS-D-0017 | 2026-06-18 | [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) | `docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md` | mechanics/relation-weaving, scripts/topology, ToS/canon/relations, docs/validation | mechanics, scripts, canon, candidate-intake, validation | mechanics part, relation pack, script inventory, validation lanes | mechanics symmetry, owner boundary, script topology, command authority, canon promotion | accepted |
| TOS-D-0018 | 2026-06-20 | [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) | `docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md` | agents/mesh, root/topology, docs/route-law | agents, docs, root | agent lane, root topology | owner boundary, source-first authority, agent-lane placement, root convexity | accepted |
| TOS-D-0019 | 2026-07-21 | [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) | `docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md` | source-home, docs/route-law, doctrine, zarathustra, roadmap | root, doctrine, zarathustra, philosophy, source-witnesses, candidate-intake, canon, review-ledger | source, concept, context, synthesis, relation, witness, growth route | source-first authority, golden-kernel transfer, plurality, human-review sovereignty, lived-witness boundary, owner boundary | accepted |
| TOS-D-0020 | 2026-07-22 | [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) | `docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md` | source-home, source-witness, contracts, docs/route-law, storage-boundary | doctrine, source-witnesses, research-packets, contracts, candidate-intake, derived-exports | source, claim, relation | source-first authority, provenance, rights, storage boundary, projection boundary, manual review | accepted |
| TOS-D-0021 | 2026-07-22 | [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) | `docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md` | scripts/validation, contracts, source-witness, research-packet, docs/route-law | scripts, contracts, source-witnesses, research-packets | source, claim, relation | validator restraint, domain vocabulary, route-law, provenance preservation | accepted |
| TOS-D-0022 | 2026-08-01 | [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) | `docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md` | source-witness, contracts, derived-graph, scripts/validation, docs/rationale | source-witnesses, contracts, derived-exports, scripts, docs | source, claim, relation | expression identity, derivation lineage, non-equivalence, source return, validator restraint, manual review | accepted |
| TOS-D-0023 | 2026-08-12 | [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) | `docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md` | source-witness, contracts, research, docs/route-law, translation-method | source-witnesses, contracts, research-packets, docs, review-ledger | source, witness, context, claim, review, growth route | source-first authority, provenance, translation exposure, human-review sovereignty, competence boundary, comparator isolation | accepted |
| TOS-D-0024 | 2026-08-12 | [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) | `docs/decisions/TOS-D-0024-artifact-witness-spine.md` | source-witness, domain-topology, contracts, research, docs/route-law | source-witnesses, philosophy, research-packets, contracts, derived-exports, docs | source, witness, context, claim, relation, growth route | source-first authority, identity separation, provenance, rights, semantic boundary, projection boundary | accepted |
| TOS-D-0025 | 2026-08-12 | [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) | `docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md` | source-witness, domain-topology, contracts, research, docs/route-law | source-witnesses, philosophy, research-packets, contracts, derived-exports, docs | source, witness, composite, context, claim, relation, growth route | source-first authority, identity separation, provenance, rights, semantic boundary, projection boundary | accepted |
| TOS-D-0026 | 2026-08-23 | [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) | `docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md` | contracts, docs/route-law, generated, release | docs, derived-exports | none | source-first authority, identity separation, provenance, projection boundary, release integrity | accepted; KAG integration prescriptions superseded by TOS-D-0072 |
| TOS-D-0027 | 2026-08-23 | [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) | `docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md` | docs/route-law, release, provenance | docs, derived-exports | none | source-first authority, identity separation, provenance, release integrity, preservation boundary | accepted |
| TOS-D-0028 | 2026-08-24 | [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) | `docs/decisions/TOS-D-0028-mechanics-executable-route-map.md` | mechanics/topology, docs/route-law, scripts/validation, tests/topology, docs/validation | mechanics, docs, scripts, tests, validation | mechanics package, mechanics part, command lane, context boundary | mechanics symmetry, progressive disclosure, command authority, owner boundary, route-law, validator restraint | accepted; KAG integration prescriptions superseded by TOS-D-0072 |
| TOS-D-0029 | 2026-08-24 | [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) | `docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md` | agents/mesh, agents/skills, owner-ports, docs/route-law, validation | agents, docs, validation, ports | agent route, context boundary, generated read model, owner handoff | source authority, progressive disclosure, context budget, owner boundary, currentness, public safety | accepted; KAG integration prescriptions superseded by TOS-D-0072 |
| TOS-D-0030 | 2026-08-24 | [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) | `docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md` | release/compatibility, GitHub workflow, KAG consumer, validation | derived-export, docs, validation, owner-handoff | provider edge, executable action, source release, generated companion | exact identity, action provenance, release immutability, claim separation | superseded by TOS-D-0072 |
| TOS-D-0031 | 2026-08-24 | [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) | `docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md` | agents/route-cards, docs/validation, scripts/validation, tests/topology, context-evaluation | agents, docs, validation | agent route, context boundary, generated read model, owner handoff | tracked-card parity, inheritance, currentness, context budget, owner boundary, progressive disclosure, completion | accepted |
| TOS-D-0032 | 2026-08-24 | [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) | `docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md` | documentation/families, validation/currentness, generated/carrier, agent-routing | docs, agents, validation, derived exports | owner route, context boundary, generated read model, external handoff | family coverage, link closure, executable currentness, authority conflict, generated parity, public safety, context budget | accepted |
| TOS-D-0033 | 2026-08-27 | [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) | `docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md` | philosophy/topology, research-packet, scripts/validation, docs/route-law | philosophy, research-packets, scripts, docs | frontier, era, region, tradition, dossier | chronology boundary, provenance preservation, manual review, source-first authority | accepted |
| TOS-D-0034 | 2026-08-27 | [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) | `docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md` | scripts/validation, research-packet, provenance, docs/route-law | scripts, research-packets, docs | source | validator restraint, provenance preservation, active naming | accepted |
| TOS-D-0035 | 2026-08-29 | [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) | `docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md` | release/compatibility, GitHub workflow, KAG consumer, validation, docs/route-law | derived-export, docs, validation, owner-handoff | provider edge, executable action, source release, generated companion | exact identity, action provenance, release immutability, claim separation | superseded by TOS-D-0072 |
| TOS-D-0036 | 2026-08-29 | [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) | `docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md` | philosophy/topology, research-packet, provenance, scripts/validation, docs/route-law | philosophy, research-packets, scripts, docs | era, region, tradition, dossier | chronology boundary, identity quarantine, partial intake, provenance preservation, manual review, source-first authority | accepted |
| TOS-D-0037 | 2026-09-01 | [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) | `docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md` | derived-export, contract, scripts/validation, docs/route-law | derived-export, contract, validation, docs | graph projection, view lens, generated companion | source-returning projection, deterministic generation, repository portability, runtime boundary | accepted |
| TOS-D-0038 | 2026-09-01 | [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) | `docs/decisions/TOS-D-0038-standalone-access-product-boundary.md` | runtime/access, contracts/portability, docs/route-law | derived-exports, docs | none | source-first authority, runtime ownership, portability, artifact allowlist | accepted |
| TOS-D-0039 | 2026-08-29 | [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) | `docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md` | source-witness, contracts, scripts/validation, docs/route-law | source-witnesses, contracts, philosophy, docs | work, corpus, source | source-first authority, chronology boundary, rights boundary, generated parity, terminal receipt, per-channel timing, artifact representation, fixity | accepted |
| TOS-D-0040 | 2026-08-30 | [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) | `docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md` | source-witness, contracts, scripts/validation, docs/route-law | source-witnesses, contracts, philosophy, docs | corpus, source | source-first authority, rights boundary, artifact representation, fixity, terminal receipt, local payload boundary | accepted |
| TOS-D-0041 | 2026-08-31 | [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) | `docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md` | agents/route-cards, docs/validation, docs/public-entry, scripts/validation, tests/topology | agents, docs, validation, root, ports | agent route, context boundary, validation route, owner handoff, generated read model | progressive disclosure, command authority, owner boundary, context budget, public navigation, generated parity | accepted |
| TOS-D-0042 | 2026-09-03 | [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) | `docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md` | access/deployment, github/workflow, docs/operations | access, derived-exports, docs, ports | public edge, generated read model, deployment route, owner handoff | source-first authority, contract parity, credential boundary, runtime independence | accepted |
| TOS-D-0043 | 2026-09-04 | [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) | `docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md` | agent route, mechanics/topology, docs/route-law, scripts/validation, legacy/provenance | mechanics, docs, scripts, tests, agent-lane | support, event, state | owner boundary, source/history preservation, validator restraint | accepted retirement record; current active routes remain authoritative |
| TOS-D-0044 | 2026-09-04 | [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) | `docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md` | kag/provider, docs/route-law, scripts/validation, github/checks | derived exports, local KAG provider | none | source-first authority, currentness, generated parity | superseded by TOS-D-0072 |
| TOS-D-0045 | 2026-09-04 | [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) | `docs/decisions/TOS-D-0045-incremental-read-model-publication.md` | access/backend, access/deployment, docs/architecture | derived-exports, access | constructor backend, incremental projection, read model | source-first authority, lossless projection, snapshot consistency | accepted |
| TOS-D-0046 | 2026-09-04 | [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) | `docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md` | access/backend, docs/architecture | derived-exports, access | constructor backend, read model | source-first authority, snapshot consistency | accepted |
| TOS-D-0047 | 2026-09-05 | [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) | `docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md` | access/backend, access/deployment, docs/architecture | derived-exports, access | constructor backend, read model | source-first authority, snapshot consistency | accepted |
| TOS-D-0048 | 2026-09-05 | [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) | `docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md` | access/backend, access/deployment, docs/architecture | derived-exports, access | constructor backend, incremental projection, read model | source-first authority, lossless projection, snapshot consistency | accepted |
| TOS-D-0049 | 2026-09-05 | [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) | `docs/decisions/TOS-D-0049-content-verified-build-stages.md` | access/backend, access/deployment, docs/architecture | derived-exports, access | constructor backend, incremental projection, read model | source-first authority, snapshot consistency | accepted |
| TOS-D-0050 | 2026-09-05 | [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) | `docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md` | access/backend, docs/architecture | derived-exports, access | constructor backend, incremental projection, read model | source-first authority, snapshot consistency | accepted |
| TOS-D-0051 | 2026-09-05 | [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) | `docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md` | doctrine, contracts, mechanics/growth | doctrine, contracts, review-ledger | knowledge foundation, assessment, admission | source-first authority, exact-version review, scoped authority | accepted |
| TOS-D-0052 | 2026-09-07 | [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) | `docs/decisions/TOS-D-0052-historical-contract-input-bytes.md` | contracts, validation | doctrine, contracts, source-witnesses | knowledge foundation, provenance | exact-byte provenance, source-first authority | accepted |
| TOS-D-0053 | 2026-09-07 | [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) | `docs/decisions/TOS-D-0053-source-described-conceptions.md` | contracts, access/backend, docs/architecture | doctrine, contracts, source-witnesses | knowledge foundation, concept | source-first authority, identity preservation | accepted |
| TOS-D-0054 | 2026-09-07 | [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) | `docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md` | contracts, source-witness, access/backend, docs/architecture | doctrine, contracts, source-witnesses, derived-exports | composite, knowledge foundation | source-first authority, identity preservation, projection boundary | accepted |
| TOS-D-0055 | 2026-09-08 | [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) | `docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md` | contracts, source-witness, storage-boundary, docs/architecture | doctrine, contracts, source-witnesses, derived-exports | source, claim, relation, knowledge foundation | source-first authority, identity preservation, rights, storage boundary, projection boundary | accepted |
| TOS-D-0056 | 2026-09-08 | [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) | `docs/decisions/TOS-D-0056-claim-scoped-reference-values.md` | contracts, source-witness, docs/architecture | doctrine, contracts, source-witnesses, derived-exports | source, claim, relation, knowledge foundation | source-first authority, identity preservation, projection boundary | accepted |
| TOS-D-0057 | 2026-09-08 | [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) | `docs/decisions/TOS-D-0057-source-owned-claim-navigation.md` | doctrine/ontology, corpus/contract, access/backend, docs/architecture | doctrine, contracts, source-witnesses, derived-exports, access | claim graph, human forms, semantic interchange, navigation descriptor | source-first authority, human wording, claim reification, exact dependency binding, lossless projection | accepted |
| TOS-D-0058 | 2026-09-08 | [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) | `docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md` | source-witness, contracts, scripts/validation, docs/route-law | research-packets, source-witnesses, philosophy, contracts, mechanics | corpus, source | source-first authority, rights boundary, fixity, local payload boundary, source traceability | accepted |
| TOS-D-0059 | 2026-09-10 | [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) | `docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md` | derived-export, contract, access, scripts/validation, docs | derived-export, contract, validation, docs | corpus, graph projection, generated companion | source-returning projection, deterministic generation, repository portability, runtime boundary | accepted |
| TOS-D-0060 | 2026-09-04 | [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) | `docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md` | access/contract, access/backend, access/deployment, docs/architecture | access, derived-exports, philosophy, canon, source-witnesses | normalized knowledge graph, declarative lens, human display, agent interface | source-first authority, display provenance, bounded execution, contract parity | accepted |
| TOS-D-0061 | 2026-09-04 | [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) | `docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md` | doctrine/ontology, corpus/contract, access/backend, access/deployment, docs/architecture | doctrine, contracts, canon, source-witnesses, derived-exports, access | entity registry, relation registry, claim graph, semantic interchange, constructor backend | source-first authority, stable identity, lossless projection, claim reification, semantic validation | accepted |
| TOS-D-0062 | 2026-09-14 | [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) | `docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md` | access/runtime, docs/route-law, kag/provider, scripts/validation, github/checks | access, source witnesses, derived exports, local KAG provider | none | source-first authority, artifact integrity, compatibility, scoped validation | accepted; ToS-owned integration orchestration superseded by TOS-D-0072 |
| TOS-D-0063 | 2026-09-10 | [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) | `docs/decisions/TOS-D-0063-document-catalogue-attributions.md` | doctrine/ontology, corpus/contract, access/backend, mechanics/growth-cycle | doctrine, contracts, source-witnesses, access, mechanics | claim graph, human forms, semantic interchange | source-first authority, exact dependency binding, claim reification, temporal roles, scoped delegation | accepted |
| TOS-D-0064 | 2026-09-10 | [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) | `docs/decisions/TOS-D-0064-scoped-claim-display-fields.md` | doctrine/ontology, corpus/contract, mechanics/growth-cycle | doctrine, contracts, source-witnesses, mechanics | human forms, claim graph | source-first authority, scoped delegation, exact dependency binding, retained history | accepted |
| TOS-D-0065 | 2026-09-08 | [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) | `docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md` | kag/provider, validation, release/compatibility, GitHub workflow | derived-export, generated carrier, docs/route-law, owner-handoff | provider edge, bounded generated family, rollback carrier | exact identity, source currentness, bounded reads, fail-closed rollback | superseded by TOS-D-0072 |
| TOS-D-0066 | 2026-09-09 | [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) | `docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md` | kag/provider, validation, release/compatibility, GitHub workflow | derived-export, generated carrier, docs/route-law, owner-handoff | provider edge, bounded generated family, rollback carrier | exact identity, source currentness, bounded reads, fail-closed rollback | superseded by TOS-D-0072 |
| TOS-D-0067 | 2026-09-10 | [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) | `docs/decisions/TOS-D-0067-typed-time-claim-navigation.md` | doctrine/ontology, corpus/contract, access/backend, docs/architecture | doctrine, contracts, source-witnesses, derived-exports, access | claim graph, human forms, semantic interchange, navigation descriptor | source-first authority, human wording, claim reification, exact dependency binding, lossless projection | accepted |
| TOS-D-0068 | 2026-09-22 | [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) | `docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md` | doctrine/ontology, corpus/contract, mechanics/source-revision, scripts/validation | doctrine, contracts, source-witnesses, mechanics | knowledge foundation, semantic interchange, human forms, provenance | source-first authority, exact-byte provenance, scoped delegation, human wording | accepted within the operator-delegated foundation cleanup |
| TOS-D-0069 | 2026-09-23 | [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) | `docs/decisions/TOS-D-0069-rust-execution-foundation.md` | access/runtime, corpus/contract, mechanics, scripts/validation, docs/route-law | source-witnesses, contracts, derived-exports, mechanics, docs | corpus, graph projection, generated companion | source-first authority, exact-byte provenance, compatibility, bounded execution, recovery | accepted by explicit operator instruction |
| TOS-D-0070 | 2026-10-05 | [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) | `docs/decisions/TOS-D-0070-declared-source-validation-scope.md` | corpus/contract, scripts/validation, docs/route-law | contracts, source-witnesses, doctrine, docs | corpus | source-first authority, exact-byte provenance, bounded execution, compatibility | accepted |
| TOS-D-0071 | 2026-10-11 | [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) | `docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md` | access/runtime, corpus/contract, docs/route-law | source-witnesses, contracts, derived-exports, docs | corpus, graph projection, generated companion | source-first authority, exact-byte provenance, compatibility, recovery | accepted direction by explicit operator instruction; implementation in progress |
| TOS-D-0072 | 2026-10-17 | [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) | `docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md` | access/runtime, docs/route-law, kag/provider, scripts/validation | access, contracts, mechanics, derived exports, docs | none | source-first authority, artifact integrity, compatibility, scoped validation | accepted by explicit operator instruction |
| TOS-D-0073 | 2026-10-26 | [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) | `docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md` | github/checks, scripts/validation, docs/route-law | access, docs | none | artifact integrity, scoped validation, compatibility | accepted; implementation and platform evidence tracked by the landing PR |
| TOS-D-0104 | 2026-12-11 | [TOS-D-0104 — Programming Language Modules for Research](TOS-D-0104-programming-language-modules-for-research.md) | `docs/decisions/TOS-D-0104-programming-language-modules-for-research.md` | research | docs | none | source-first authority, owner boundary | accepted by explicit operator instruction |
| TOS-D-0105 | 2026-12-11 | [TOS-D-0105 — Julia and Replayable Studies](TOS-D-0105-julia-and-replayable-studies.md) | `docs/decisions/TOS-D-0105-julia-and-replayable-studies.md` | research | docs | none | source-first authority, owner boundary | accepted by explicit operator instruction |
| TOS-D-0107 | 2026-12-12 | [TOS-D-0107 — Public reading and source return](TOS-D-0107-public-reading-and-source-return.md) | `docs/decisions/TOS-D-0107-public-reading-and-source-return.md` | access | access | none | source-first authority, owner boundary | accepted by explicit operator instruction |
| TOS-D-0108 | 2026-12-23 | [TOS-D-0108 — Later batches of first-publication claims](TOS-D-0108-later-batches-of-first-publication-claims.md) | `docs/decisions/TOS-D-0108-later-batches-of-first-publication-claims.md` | scripts/validation | source witnesses | none | source-first authority | accepted by explicit operator instruction |
| TOS-D-0109 | 2026-12-24 | [TOS-D-0109 — Section maps of books kept page by page](TOS-D-0109-section-maps-of-books-kept-page-by-page.md) | `docs/decisions/TOS-D-0109-section-maps-of-books-kept-page-by-page.md` | contracts | source witnesses | none | source-first authority | accepted within the operator-requested section maps |
| TOS-D-0110 | 2026-12-24 | [TOS-D-0110 — One-link grant for an admitted Expression](TOS-D-0110-one-link-grant-for-an-admitted-expression.md) | `docs/decisions/TOS-D-0110-one-link-grant-for-an-admitted-expression.md` | mechanics | source witnesses | none | source-first authority | accepted by explicit operator instruction |
| TOS-D-0111 | 2026-12-25 | [TOS-D-0111 — Unit maps, and parts first printed in a later edition](TOS-D-0111-unit-maps-and-parts-printed-first-later.md) | `docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md` | contracts, scripts/validation | source witnesses | none | source-first authority | accepted for the rule on added parts and the map of titles, both requested by the operator |
| TOS-D-0112 | 2026-12-25 | [TOS-D-0112 — Volumes that first print several Works](TOS-D-0112-volumes-that-first-print-several-works.md) | `docs/decisions/TOS-D-0112-volumes-that-first-print-several-works.md` | contracts, scripts/validation | source witnesses | none | source-first authority | accepted for the first editions the operator asked to add |
| TOS-D-0113 | 2026-12-25 | [TOS-D-0113 — Corrections of first-publication claims](TOS-D-0113-corrections-of-first-publication-claims.md) | `docs/decisions/TOS-D-0113-corrections-of-first-publication-claims.md` | scripts/validation | source witnesses | none | source-first authority | accepted by explicit operator instruction |
| TOS-D-0114 | 2026-12-26 | [TOS-D-0114 — Works first printed in parts](TOS-D-0114-works-first-printed-in-parts.md) | `docs/decisions/TOS-D-0114-works-first-printed-in-parts.md` | contracts, scripts/validation | source witnesses | none | source-first authority | accepted by explicit operator instruction |
| TOS-D-0115 | 2026-12-26 | [TOS-D-0115 — The Core of a Thought](TOS-D-0115-core-of-a-thought.md) | `docs/decisions/TOS-D-0115-core-of-a-thought.md` | contracts, scripts/validation | derived projection | none | source-first authority, review separation | accepted by the operator's choice of the first circle and of exact phrases; extended on 2026-12-26 to several circles by the operator's choice of the second |


## Decisions By Date


## 2026-06-04

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)

## 2026-06-06

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)

## 2026-06-07

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)

## 2026-06-10

- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)

## 2026-06-13

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)

## 2026-06-17

- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)

## 2026-06-18

- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## 2026-06-20

- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)

## 2026-07-21

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)

## 2026-07-22

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)

## 2026-08-01

- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)

## 2026-08-12

- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)

## 2026-08-23

- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)

## 2026-08-24

- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## 2026-08-27

- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)

## 2026-08-29

- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)

## 2026-08-30

- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)

## 2026-08-31

- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## 2026-09-01

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)

## 2026-09-03

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## 2026-09-04

- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)
- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)

## 2026-09-05

- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)
- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)

## 2026-09-07

- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)

## 2026-09-08

- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)

## 2026-09-09

- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## 2026-09-10

- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)

## 2026-09-14

- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)

## 2026-09-22

- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## 2026-09-23

- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)

## 2026-10-05

- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)

## 2026-10-11

- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## 2026-10-17

- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)

## 2026-10-26

- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)

## 2026-12-11

- [TOS-D-0104 — Programming Language Modules for Research](TOS-D-0104-programming-language-modules-for-research.md) (`docs/decisions/TOS-D-0104-programming-language-modules-for-research.md`)
- [TOS-D-0105 — Julia and Replayable Studies](TOS-D-0105-julia-and-replayable-studies.md) (`docs/decisions/TOS-D-0105-julia-and-replayable-studies.md`)

## 2026-12-12

- [TOS-D-0107 — Public reading and source return](TOS-D-0107-public-reading-and-source-return.md) (`docs/decisions/TOS-D-0107-public-reading-and-source-return.md`)

## 2026-12-23

- [TOS-D-0108 — Later batches of first-publication claims](TOS-D-0108-later-batches-of-first-publication-claims.md) (`docs/decisions/TOS-D-0108-later-batches-of-first-publication-claims.md`)

## 2026-12-24

- [TOS-D-0109 — Section maps of books kept page by page](TOS-D-0109-section-maps-of-books-kept-page-by-page.md) (`docs/decisions/TOS-D-0109-section-maps-of-books-kept-page-by-page.md`)
- [TOS-D-0110 — One-link grant for an admitted Expression](TOS-D-0110-one-link-grant-for-an-admitted-expression.md) (`docs/decisions/TOS-D-0110-one-link-grant-for-an-admitted-expression.md`)

## 2026-12-25

- [TOS-D-0111 — Unit maps, and parts first printed in a later edition](TOS-D-0111-unit-maps-and-parts-printed-first-later.md) (`docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md`)
- [TOS-D-0112 — Volumes that first print several Works](TOS-D-0112-volumes-that-first-print-several-works.md) (`docs/decisions/TOS-D-0112-volumes-that-first-print-several-works.md`)
- [TOS-D-0113 — Corrections of first-publication claims](TOS-D-0113-corrections-of-first-publication-claims.md) (`docs/decisions/TOS-D-0113-corrections-of-first-publication-claims.md`)

## 2026-12-26

- [TOS-D-0114 — Works first printed in parts](TOS-D-0114-works-first-printed-in-parts.md) (`docs/decisions/TOS-D-0114-works-first-printed-in-parts.md`)
- [TOS-D-0115 — The Core of a Thought](TOS-D-0115-core-of-a-thought.md) (`docs/decisions/TOS-D-0115-core-of-a-thought.md`)

## Decisions By Surface Class


## access

- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)
- [TOS-D-0107 — Public reading and source return](TOS-D-0107-public-reading-and-source-return.md) (`docs/decisions/TOS-D-0107-public-reading-and-source-return.md`)

## access/backend

- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)

## access/contract

- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)

## access/deployment

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)
- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)

## access/runtime

- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)

## agent route

- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## agent-instructions

- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)

## agent-routing

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## agents/mesh

- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)

## agents/route-cards

- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## agents/skills

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)

## context-evaluation

- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)

## contract

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## contracts

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)
- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0109 — Section maps of books kept page by page](TOS-D-0109-section-maps-of-books-kept-page-by-page.md) (`docs/decisions/TOS-D-0109-section-maps-of-books-kept-page-by-page.md`)
- [TOS-D-0111 — Unit maps, and parts first printed in a later edition](TOS-D-0111-unit-maps-and-parts-printed-first-later.md) (`docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md`)
- [TOS-D-0112 — Volumes that first print several Works](TOS-D-0112-volumes-that-first-print-several-works.md) (`docs/decisions/TOS-D-0112-volumes-that-first-print-several-works.md`)
- [TOS-D-0114 — Works first printed in parts](TOS-D-0114-works-first-printed-in-parts.md) (`docs/decisions/TOS-D-0114-works-first-printed-in-parts.md`)
- [TOS-D-0115 — The Core of a Thought](TOS-D-0115-core-of-a-thought.md) (`docs/decisions/TOS-D-0115-core-of-a-thought.md`)

## contracts/portability

- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)

## corpus/contract

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## derived-export

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## derived-graph

- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)

## docs

- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## docs/architecture

- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)

## docs/decisions

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)

## docs/operations

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## docs/public-entry

- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## docs/rationale

- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)

## docs/route-law

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)
- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)
- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)

## docs/testing

- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)

## docs/validation

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## doctrine

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)

## doctrine/ontology

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## documentation/families

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## domain-topology

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)

## generated

- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)

## generated/carrier

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## GitHub workflow

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## github/checks

- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)

## github/workflow

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## KAG consumer

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)

## kag/provider

- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)

## legacy/provenance

- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## mechanics

- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0110 — One-link grant for an admitted Expression](TOS-D-0110-one-link-grant-for-an-admitted-expression.md) (`docs/decisions/TOS-D-0110-one-link-grant-for-an-admitted-expression.md`)

## mechanics/agon

- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)

## mechanics/boundary-bridge

- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)

## mechanics/experience

- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)

## mechanics/growth

- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)

## mechanics/growth-cycle

- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)

## mechanics/questbook

- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)

## mechanics/relation-weaving

- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## mechanics/source-revision

- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## mechanics/topology

- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## owner-ports

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)

## philosophy/topology

- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## provenance

- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## release

- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)

## release/compatibility

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## research

- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0104 — Programming Language Modules for Research](TOS-D-0104-programming-language-modules-for-research.md) (`docs/decisions/TOS-D-0104-programming-language-modules-for-research.md`)
- [TOS-D-0105 — Julia and Replayable Studies](TOS-D-0105-julia-and-replayable-studies.md) (`docs/decisions/TOS-D-0105-julia-and-replayable-studies.md`)

## research-packet

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## roadmap

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)

## root/topology

- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)

## runtime/access

- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)

## scripts/topology

- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## scripts/validation

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)
- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)
- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)
- [TOS-D-0108 — Later batches of first-publication claims](TOS-D-0108-later-batches-of-first-publication-claims.md) (`docs/decisions/TOS-D-0108-later-batches-of-first-publication-claims.md`)
- [TOS-D-0111 — Unit maps, and parts first printed in a later edition](TOS-D-0111-unit-maps-and-parts-printed-first-later.md) (`docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md`)
- [TOS-D-0112 — Volumes that first print several Works](TOS-D-0112-volumes-that-first-print-several-works.md) (`docs/decisions/TOS-D-0112-volumes-that-first-print-several-works.md`)
- [TOS-D-0113 — Corrections of first-publication claims](TOS-D-0113-corrections-of-first-publication-claims.md) (`docs/decisions/TOS-D-0113-corrections-of-first-publication-claims.md`)
- [TOS-D-0114 — Works first printed in parts](TOS-D-0114-works-first-printed-in-parts.md) (`docs/decisions/TOS-D-0114-works-first-printed-in-parts.md`)
- [TOS-D-0115 — The Core of a Thought](TOS-D-0115-core-of-a-thought.md) (`docs/decisions/TOS-D-0115-core-of-a-thought.md`)

## source-home

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)

## source-witness

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)

## storage-boundary

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)

## tests/topology

- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## ToS/canon/relations

- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## ToS/derived-exports

- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)

## ToS/public-compatibility

- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)

## ToS/source-home

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)

## translation-method

- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)

## validation

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## validation/currentness

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## zarathustra

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)


## Decisions By ToS Layer


## access

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)
- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)
- [TOS-D-0107 — Public reading and source return](TOS-D-0107-public-reading-and-source-return.md) (`docs/decisions/TOS-D-0107-public-reading-and-source-return.md`)

## agent-lane

- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## agents

- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## candidate-intake

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)

## canon

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)

## contract

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## contracts

- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)
- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)

## derived exports

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)
- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)

## derived-export

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## derived-exports

- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)
- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)
- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)
- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## docs

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)
- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)
- [TOS-D-0104 — Programming Language Modules for Research](TOS-D-0104-programming-language-modules-for-research.md) (`docs/decisions/TOS-D-0104-programming-language-modules-for-research.md`)
- [TOS-D-0105 — Julia and Replayable Studies](TOS-D-0105-julia-and-replayable-studies.md) (`docs/decisions/TOS-D-0105-julia-and-replayable-studies.md`)

## docs/route-law

- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## doctrine

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)
- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)

## examples

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)

## generated

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)
- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)

## generated carrier

- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## local KAG provider

- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)

## mechanics

- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)

## owner-handoff

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## philosophy

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)

## ports

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)
- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## public-compatibility

- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)

## research-packets

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)

## review-ledger

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)

## root

- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## schemas

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)

## scripts

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)
- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## source witnesses

- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0108 — Later batches of first-publication claims](TOS-D-0108-later-batches-of-first-publication-claims.md) (`docs/decisions/TOS-D-0108-later-batches-of-first-publication-claims.md`)
- [TOS-D-0109 — Section maps of books kept page by page](TOS-D-0109-section-maps-of-books-kept-page-by-page.md) (`docs/decisions/TOS-D-0109-section-maps-of-books-kept-page-by-page.md`)
- [TOS-D-0110 — One-link grant for an admitted Expression](TOS-D-0110-one-link-grant-for-an-admitted-expression.md) (`docs/decisions/TOS-D-0110-one-link-grant-for-an-admitted-expression.md`)
- [TOS-D-0111 — Unit maps, and parts first printed in a later edition](TOS-D-0111-unit-maps-and-parts-printed-first-later.md) (`docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md`)
- [TOS-D-0112 — Volumes that first print several Works](TOS-D-0112-volumes-that-first-print-several-works.md) (`docs/decisions/TOS-D-0112-volumes-that-first-print-several-works.md`)
- [TOS-D-0113 — Corrections of first-publication claims](TOS-D-0113-corrections-of-first-publication-claims.md) (`docs/decisions/TOS-D-0113-corrections-of-first-publication-claims.md`)
- [TOS-D-0114 — Works first printed in parts](TOS-D-0114-works-first-printed-in-parts.md) (`docs/decisions/TOS-D-0114-works-first-printed-in-parts.md`)

## source-home

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)

## source-witnesses

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## tests

- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## validation

- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## zarathustra

- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)


## Decisions By Tree Class


## admission

- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)

## agent interface

- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)

## agent lane

- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)

## agent route

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## analogy

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)

## assessment

- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)

## bounded generated family

- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## claim

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)

## claim graph

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)

## command lane

- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)

## composite

- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)

## concept

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)

## constructor backend

- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)

## context

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)

## context boundary

- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## corpus

- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## declarative lens

- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)

## deployment route

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## dossier

- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## entity registry

- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)

## era

- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## event

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## executable action

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)

## external handoff

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## frontier

- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)

## generated companion

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## generated export

- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)

## generated read model

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)
- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## graph projection

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## growth route

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)

## human display

- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)

## human forms

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## incremental projection

- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)

## knowledge foundation

- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)
- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## lineage

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)

## mechanics contracts

- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)

## mechanics package

- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)

## mechanics part

- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)

## mechanics topology

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)

## navigation descriptor

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)

## none

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)
- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)
- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)
- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)
- [TOS-D-0104 — Programming Language Modules for Research](TOS-D-0104-programming-language-modules-for-research.md) (`docs/decisions/TOS-D-0104-programming-language-modules-for-research.md`)
- [TOS-D-0105 — Julia and Replayable Studies](TOS-D-0105-julia-and-replayable-studies.md) (`docs/decisions/TOS-D-0105-julia-and-replayable-studies.md`)
- [TOS-D-0107 — Public reading and source return](TOS-D-0107-public-reading-and-source-return.md) (`docs/decisions/TOS-D-0107-public-reading-and-source-return.md`)
- [TOS-D-0108 — Later batches of first-publication claims](TOS-D-0108-later-batches-of-first-publication-claims.md) (`docs/decisions/TOS-D-0108-later-batches-of-first-publication-claims.md`)
- [TOS-D-0109 — Section maps of books kept page by page](TOS-D-0109-section-maps-of-books-kept-page-by-page.md) (`docs/decisions/TOS-D-0109-section-maps-of-books-kept-page-by-page.md`)
- [TOS-D-0110 — One-link grant for an admitted Expression](TOS-D-0110-one-link-grant-for-an-admitted-expression.md) (`docs/decisions/TOS-D-0110-one-link-grant-for-an-admitted-expression.md`)
- [TOS-D-0111 — Unit maps, and parts first printed in a later edition](TOS-D-0111-unit-maps-and-parts-printed-first-later.md) (`docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md`)
- [TOS-D-0112 — Volumes that first print several Works](TOS-D-0112-volumes-that-first-print-several-works.md) (`docs/decisions/TOS-D-0112-volumes-that-first-print-several-works.md`)
- [TOS-D-0113 — Corrections of first-publication claims](TOS-D-0113-corrections-of-first-publication-claims.md) (`docs/decisions/TOS-D-0113-corrections-of-first-publication-claims.md`)
- [TOS-D-0114 — Works first printed in parts](TOS-D-0114-works-first-printed-in-parts.md) (`docs/decisions/TOS-D-0114-works-first-printed-in-parts.md`)
- [TOS-D-0115 — The Core of a Thought](TOS-D-0115-core-of-a-thought.md) (`docs/decisions/TOS-D-0115-core-of-a-thought.md`)

## normalized knowledge graph

- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)

## owner handoff

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)
- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## owner route

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## principle

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)

## provenance

- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## provider edge

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## public edge

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## public mirror

- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)

## public obligation record

- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)

## read model

- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)

## region

- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## relation

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)

## relation pack

- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## relation registry

- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)

## review

- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)

## rollback carrier

- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## root topology

- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)

## script inventory

- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## semantic interchange

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## skill helper boundary

- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)

## source

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)

## source release

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)

## source-home manifest

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)

## state

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## support

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## synthesis

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)

## test inventory

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)

## tradition

- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## validation lanes

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## validation route

- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## view lens

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)

## witness

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)

## work

- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)


## Decisions By Validation Or Guard Family


## action provenance

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)

## active naming

- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)

## agent-lane placement

- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)

## artifact allowlist

- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)

## artifact integrity

- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)

## artifact representation

- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)

## authority conflict

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## bounded execution

- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)

## bounded reads

- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## canon promotion

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## chronology boundary

- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)

## claim reification

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)

## claim separation

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)

## command authority

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## comparator isolation

- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)

## compatibility

- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)

## compatibility boundary

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)

## competence boundary

- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)

## completion

- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)

## context budget

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## contract parity

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)

## credential boundary

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## currentness

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)

## derivation lineage

- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)

## deterministic generation

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## display provenance

- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)

## domain topology

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)

## domain vocabulary

- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)

## exact dependency binding

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)

## exact identity

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)
- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## exact-byte provenance

- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## exact-version review

- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)

## executable currentness

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## expression identity

- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)

## fail-closed rollback

- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## family coverage

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## fixity

- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)

## generated index parity

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)

## generated parity

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)
- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)

## golden-kernel transfer

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)

## human wording

- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## human-review sovereignty

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)

## identity preservation

- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)

## identity quarantine

- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## identity separation

- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)

## inheritance

- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)

## instruction topology

- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)

## legacy containment

- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)

## link closure

- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## lived-witness boundary

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)

## local payload boundary

- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)

## lossless projection

- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)

## manual review

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## mechanics placement

- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)

## mechanics symmetry

- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)

## metadata boundary

- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)

## naming discipline

- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)

## non-equivalence

- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)

## owner boundary

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)
- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)
- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)
- [TOS-D-0104 — Programming Language Modules for Research](TOS-D-0104-programming-language-modules-for-research.md) (`docs/decisions/TOS-D-0104-programming-language-modules-for-research.md`)
- [TOS-D-0105 — Julia and Replayable Studies](TOS-D-0105-julia-and-replayable-studies.md) (`docs/decisions/TOS-D-0105-julia-and-replayable-studies.md`)
- [TOS-D-0107 — Public reading and source return](TOS-D-0107-public-reading-and-source-return.md) (`docs/decisions/TOS-D-0107-public-reading-and-source-return.md`)

## partial intake

- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## per-channel timing

- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)

## plurality

- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)

## portability

- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)

## preservation boundary

- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)

## progressive disclosure

- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)
- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## projection boundary

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)

## provenance

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)

## provenance preservation

- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)

## public compatibility

- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)

## public navigation

- [TOS-D-0041 - TOS-D-0041 Prompt-light agent routes and on-demand validation](TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md) (`docs/decisions/TOS-D-0041-prompt-light-agent-routes-and-on-demand-validation.md`)

## public safety

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)
- [TOS-D-0032 - TOS-D-0032 cross-corpus documentation map and minimal projection](TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md) (`docs/decisions/TOS-D-0032-cross-corpus-documentation-map-and-minimal-projection.md`)

## recovery

- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)

## release immutability

- [TOS-D-0030 - Explicit separate KAG action ABI and provider identity](TOS-D-0030-exact-kag-action-provider-alignment.md) (`docs/decisions/TOS-D-0030-exact-kag-action-provider-alignment.md`)
- [TOS-D-0035 - Current KAG provider and action pin supersedes the historical route](TOS-D-0035-current-kag-provider-action-pin.md) (`docs/decisions/TOS-D-0035-current-kag-provider-action-pin.md`)

## release integrity

- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)

## repository portability

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## retained history

- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)

## rights

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)

## rights boundary

- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)

## root convexity

- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)

## route-card structure

- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)

## route-law

- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)

## runtime boundary

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## runtime independence

- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)

## runtime ownership

- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)

## scoped authority

- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)

## scoped delegation

- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)

## scoped validation

- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0073 - TOS-D-0073 Verified PR Source CI and Exact-SHA Releases](TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md) (`docs/decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md`)

## script topology

- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0014 - Derived KAG Seam Local Scripts](TOS-D-0014-derived-kag-seam-local-scripts.md) (`docs/decisions/TOS-D-0014-derived-kag-seam-local-scripts.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)
- [TOS-D-0016 - Public Mirror Sync Bridge Part](TOS-D-0016-public-mirror-sync-bridge-part.md) (`docs/decisions/TOS-D-0016-public-mirror-sync-bridge-part.md`)
- [TOS-D-0017 - Relation Pack Graph Promotion Validator](TOS-D-0017-relation-pack-graph-promotion-validator.md) (`docs/decisions/TOS-D-0017-relation-pack-graph-promotion-validator.md`)

## semantic boundary

- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)

## semantic validation

- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)

## snapshot consistency

- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)

## source authority

- [TOS-D-0029 - Model-facing skill and owner-port route architecture](TOS-D-0029-agent-tool-owner-port-documentation-architecture.md) (`docs/decisions/TOS-D-0029-agent-tool-owner-port-documentation-architecture.md`)

## source currentness

- [TOS-D-0065 - TOS-D-0065 Bounded Segmented KAG Provider Pin](TOS-D-0065-bounded-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0065-bounded-segmented-kag-provider-pin.md`)
- [TOS-D-0066 - TOS-D-0066 Landed Segmented KAG Provider Pin](TOS-D-0066-landed-segmented-kag-provider-pin.md) (`docs/decisions/TOS-D-0066-landed-segmented-kag-provider-pin.md`)

## source return

- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)

## source traceability

- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)

## source-first authority

- [TOS-D-0001 - Source-First Decision Rationale Lane](TOS-D-0001-source-first-decision-rationale-lane.md) (`docs/decisions/TOS-D-0001-source-first-decision-rationale-lane.md`)
- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)
- [TOS-D-0003 - Philosophy Domain Tree](TOS-D-0003-philosophy-domain-tree.md) (`docs/decisions/TOS-D-0003-philosophy-domain-tree.md`)
- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)
- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0018 - Codex Spark Agent Lane Home](TOS-D-0018-codex-spark-agent-lane-home.md) (`docs/decisions/TOS-D-0018-codex-spark-agent-lane-home.md`)
- [TOS-D-0019 - Zarathustra Golden Growth Kernel](TOS-D-0019-zarathustra-golden-growth-kernel.md) (`docs/decisions/TOS-D-0019-zarathustra-golden-growth-kernel.md`)
- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)
- [TOS-D-0024 - Artifact Witness Spine](TOS-D-0024-artifact-witness-spine.md) (`docs/decisions/TOS-D-0024-artifact-witness-spine.md`)
- [TOS-D-0025 - Scholarly Composite Witness Spine](TOS-D-0025-scholarly-composite-witness-spine.md) (`docs/decisions/TOS-D-0025-scholarly-composite-witness-spine.md`)
- [TOS-D-0026 - Exact-Current Federated Provider Identities](TOS-D-0026-exact-current-federated-provider-identities.md) (`docs/decisions/TOS-D-0026-exact-current-federated-provider-identities.md`)
- [TOS-D-0027 - Same-Day Campaign Release Consolidation](TOS-D-0027-same-day-campaign-release-consolidation.md) (`docs/decisions/TOS-D-0027-same-day-campaign-release-consolidation.md`)
- [TOS-D-0033 - Non-Era Philosophy Frontier Route](TOS-D-0033-non-era-philosophy-frontier-route.md) (`docs/decisions/TOS-D-0033-non-era-philosophy-frontier-route.md`)
- [TOS-D-0036 - Partial Table II Medieval-Worlds Route](TOS-D-0036-partial-table-ii-medieval-worlds-route.md) (`docs/decisions/TOS-D-0036-partial-table-ii-medieval-worlds-route.md`)
- [TOS-D-0038 - Standalone Access Is A ToS Product Boundary](TOS-D-0038-standalone-access-product-boundary.md) (`docs/decisions/TOS-D-0038-standalone-access-product-boundary.md`)
- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)
- [TOS-D-0042 - TOS-D-0042 Repository-driven Cloudflare edge](TOS-D-0042-repository-driven-cloudflare-edge.md) (`docs/decisions/TOS-D-0042-repository-driven-cloudflare-edge.md`)
- [TOS-D-0044 - TOS-D-0044 End the Temporary KAG Freeze](TOS-D-0044-end-temporary-kag-freeze.md) (`docs/decisions/TOS-D-0044-end-temporary-kag-freeze.md`)
- [TOS-D-0045 - Incremental read-model publication](TOS-D-0045-incremental-read-model-publication.md) (`docs/decisions/TOS-D-0045-incremental-read-model-publication.md`)
- [TOS-D-0046 - Resumable neighborhood checkpoints](TOS-D-0046-resumable-neighborhood-checkpoints.md) (`docs/decisions/TOS-D-0046-resumable-neighborhood-checkpoints.md`)
- [TOS-D-0047 - Shared D1 exploration checkpoints](TOS-D-0047-shared-d1-exploration-checkpoints.md) (`docs/decisions/TOS-D-0047-shared-d1-exploration-checkpoints.md`)
- [TOS-D-0048 - Incremental normalization dependencies](TOS-D-0048-incremental-normalization-dependencies.md) (`docs/decisions/TOS-D-0048-incremental-normalization-dependencies.md`)
- [TOS-D-0049 - Content-verified build stages](TOS-D-0049-content-verified-build-stages.md) (`docs/decisions/TOS-D-0049-content-verified-build-stages.md`)
- [TOS-D-0050 - Incremental checks with disposable bounded cache](TOS-D-0050-incremental-checks-bounded-cache.md) (`docs/decisions/TOS-D-0050-incremental-checks-bounded-cache.md`)
- [TOS-D-0051 - Competent agent assessment and scoped admission](TOS-D-0051-competent-agent-assessment-and-scoped-admission.md) (`docs/decisions/TOS-D-0051-competent-agent-assessment-and-scoped-admission.md`)
- [TOS-D-0052 - Preserve historical schema inputs without replacing current contracts](TOS-D-0052-historical-contract-input-bytes.md) (`docs/decisions/TOS-D-0052-historical-contract-input-bytes.md`)
- [TOS-D-0053 - Source-described conceptions without retyping existing Concept nodes](TOS-D-0053-source-described-conceptions.md) (`docs/decisions/TOS-D-0053-source-described-conceptions.md`)
- [TOS-D-0054 - Compatible scholarly composite record shapes](TOS-D-0054-compatible-scholarly-composite-record-shapes.md) (`docs/decisions/TOS-D-0054-compatible-scholarly-composite-record-shapes.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)
- [TOS-D-0056 - Claim-scoped reference values](TOS-D-0056-claim-scoped-reference-values.md) (`docs/decisions/TOS-D-0056-claim-scoped-reference-values.md`)
- [TOS-D-0057 - Source-owned Claim navigation without manufactured assertion wording](TOS-D-0057-source-owned-claim-navigation.md) (`docs/decisions/TOS-D-0057-source-owned-claim-navigation.md`)
- [TOS-D-0058 - Traceable research registry imports and local source planting](TOS-D-0058-research-registry-import-and-local-source-planting.md) (`docs/decisions/TOS-D-0058-research-registry-import-and-local-source-planting.md`)
- [TOS-D-0060 - Backend-defined knowledge lenses](TOS-D-0060-backend-defined-knowledge-lenses.md) (`docs/decisions/TOS-D-0060-backend-defined-knowledge-lenses.md`)
- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)
- [TOS-D-0062 - TOS-D-0062 Independent Software, Corpus and Integration Releases](TOS-D-0062-independent-software-corpus-and-integration-releases.md) (`docs/decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md`)
- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)
- [TOS-D-0064 - Explicit Claim display fields retain source and permission boundaries](TOS-D-0064-scoped-claim-display-fields.md) (`docs/decisions/TOS-D-0064-scoped-claim-display-fields.md`)
- [TOS-D-0067 - Typed historical-time source wording in Claim navigation](TOS-D-0067-typed-time-claim-navigation.md) (`docs/decisions/TOS-D-0067-typed-time-claim-navigation.md`)
- [TOS-D-0068 - Subject-first foundation wording with exact historical continuity](TOS-D-0068-subject-first-foundation-wording-and-retained-history.md) (`docs/decisions/TOS-D-0068-subject-first-foundation-wording-and-retained-history.md`)
- [TOS-D-0069 - TOS-D-0069 Rust execution foundation for corpus growth](TOS-D-0069-rust-execution-foundation.md) (`docs/decisions/TOS-D-0069-rust-execution-foundation.md`)
- [TOS-D-0070 - TOS-D-0070 Declared source validation scope](TOS-D-0070-declared-source-validation-scope.md) (`docs/decisions/TOS-D-0070-declared-source-validation-scope.md`)
- [TOS-D-0071 - TOS-D-0071 Transactional source updates and independent projections](TOS-D-0071-transactional-source-and-independent-projections.md) (`docs/decisions/TOS-D-0071-transactional-source-and-independent-projections.md`)
- [TOS-D-0072 - TOS-D-0072 Repository-independent execution and exports](TOS-D-0072-repository-independent-execution-and-exports.md) (`docs/decisions/TOS-D-0072-repository-independent-execution-and-exports.md`)
- [TOS-D-0104 — Programming Language Modules for Research](TOS-D-0104-programming-language-modules-for-research.md) (`docs/decisions/TOS-D-0104-programming-language-modules-for-research.md`)
- [TOS-D-0105 — Julia and Replayable Studies](TOS-D-0105-julia-and-replayable-studies.md) (`docs/decisions/TOS-D-0105-julia-and-replayable-studies.md`)
- [TOS-D-0107 — Public reading and source return](TOS-D-0107-public-reading-and-source-return.md) (`docs/decisions/TOS-D-0107-public-reading-and-source-return.md`)
- [TOS-D-0108 — Later batches of first-publication claims](TOS-D-0108-later-batches-of-first-publication-claims.md) (`docs/decisions/TOS-D-0108-later-batches-of-first-publication-claims.md`)
- [TOS-D-0109 — Section maps of books kept page by page](TOS-D-0109-section-maps-of-books-kept-page-by-page.md) (`docs/decisions/TOS-D-0109-section-maps-of-books-kept-page-by-page.md`)
- [TOS-D-0110 — One-link grant for an admitted Expression](TOS-D-0110-one-link-grant-for-an-admitted-expression.md) (`docs/decisions/TOS-D-0110-one-link-grant-for-an-admitted-expression.md`)
- [TOS-D-0111 — Unit maps, and parts first printed in a later edition](TOS-D-0111-unit-maps-and-parts-printed-first-later.md) (`docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md`)
- [TOS-D-0112 — Volumes that first print several Works](TOS-D-0112-volumes-that-first-print-several-works.md) (`docs/decisions/TOS-D-0112-volumes-that-first-print-several-works.md`)
- [TOS-D-0113 — Corrections of first-publication claims](TOS-D-0113-corrections-of-first-publication-claims.md) (`docs/decisions/TOS-D-0113-corrections-of-first-publication-claims.md`)
- [TOS-D-0114 — Works first printed in parts](TOS-D-0114-works-first-printed-in-parts.md) (`docs/decisions/TOS-D-0114-works-first-printed-in-parts.md`)
- [TOS-D-0115 — The Core of a Thought](TOS-D-0115-core-of-a-thought.md) (`docs/decisions/TOS-D-0115-core-of-a-thought.md`)

## source-home symmetry

- [TOS-D-0002 - ToS Source-Home Topology](TOS-D-0002-tos-source-home-topology.md) (`docs/decisions/TOS-D-0002-tos-source-home-topology.md`)

## source-returning projection

- [TOS-D-0037 - Deduplicated Philosophy Graph View Membership](TOS-D-0037-deduplicated-philosophy-graph-view-membership.md) (`docs/decisions/TOS-D-0037-deduplicated-philosophy-graph-view-membership.md`)
- [TOS-D-0059 - Partitioned projections and explicit query compilation](TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md) (`docs/decisions/TOS-D-0059-partitioned-projections-and-explicit-query-compilation.md`)

## source/history preservation

- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)

## stable identity

- [TOS-D-0061 - Stable semantic interchange registry](TOS-D-0061-stable-semantic-interchange-registry.md) (`docs/decisions/TOS-D-0061-stable-semantic-interchange-registry.md`)

## storage boundary

- [TOS-D-0020 - Corpus Evidence Spine And Witness Storage](TOS-D-0020-corpus-evidence-spine-and-witness-storage.md) (`docs/decisions/TOS-D-0020-corpus-evidence-spine-and-witness-storage.md`)
- [TOS-D-0055 - Explicit confidential source contexts](TOS-D-0055-explicit-confidential-source-contexts.md) (`docs/decisions/TOS-D-0055-explicit-confidential-source-contexts.md`)

## temporal roles

- [TOS-D-0063 - Document catalogue dates and locations are separate attributed Claims](TOS-D-0063-document-catalogue-attributions.md) (`docs/decisions/TOS-D-0063-document-catalogue-attributions.md`)

## terminal receipt

- [TOS-D-0039 - Reviewed Open-Work Candidate Loop](TOS-D-0039-reviewed-open-work-candidate-loop.md) (`docs/decisions/TOS-D-0039-reviewed-open-work-candidate-loop.md`)
- [TOS-D-0040 - File-Backed Scholarly Composite Representations](TOS-D-0040-file-backed-scholarly-composite-representations.md) (`docs/decisions/TOS-D-0040-file-backed-scholarly-composite-representations.md`)

## test topology

- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0012 - Agon Threshold Registry Part-Local Route](TOS-D-0012-agon-threshold-registry-part-local-route.md) (`docs/decisions/TOS-D-0012-agon-threshold-registry-part-local-route.md`)
- [TOS-D-0013 - Mechanics Local Test Homes](TOS-D-0013-mechanics-local-test-homes.md) (`docs/decisions/TOS-D-0013-mechanics-local-test-homes.md`)
- [TOS-D-0015 - Questbook Package Local Validator](TOS-D-0015-questbook-package-local-validator.md) (`docs/decisions/TOS-D-0015-questbook-package-local-validator.md`)

## tracked-card parity

- [TOS-D-0031 - TOS-D-0031 AGENTS route topology and progressive disclosure](TOS-D-0031-agents-route-topology-and-progressive-disclosure.md) (`docs/decisions/TOS-D-0031-agents-route-topology-and-progressive-disclosure.md`)

## translation exposure

- [TOS-D-0023 - Participant-Scoped Translation Exposure](TOS-D-0023-participant-scoped-translation-exposure.md) (`docs/decisions/TOS-D-0023-participant-scoped-translation-exposure.md`)

## validation route

- [TOS-D-0004 - Operational Route Cards](TOS-D-0004-operational-route-cards.md) (`docs/decisions/TOS-D-0004-operational-route-cards.md`)
- [TOS-D-0005 - Mechanics Operation Topology](TOS-D-0005-mechanics-operation-topology.md) (`docs/decisions/TOS-D-0005-mechanics-operation-topology.md`)

## validator restraint

- [TOS-D-0006 - Research Packet Authority Correction](TOS-D-0006-research-packet-authority-correction.md) (`docs/decisions/TOS-D-0006-research-packet-authority-correction.md`)
- [TOS-D-0007 - Doctrine Mechanics And Zarathustra Route Correction](TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md) (`docs/decisions/TOS-D-0007-doctrine-mechanics-and-zarathustra-route-correction.md`)
- [TOS-D-0008 - Root Validation Route Unloading](TOS-D-0008-root-validation-route-unloading.md) (`docs/decisions/TOS-D-0008-root-validation-route-unloading.md`)
- [TOS-D-0009 - Validation Lane Command Authority](TOS-D-0009-validation-lane-command-authority.md) (`docs/decisions/TOS-D-0009-validation-lane-command-authority.md`)
- [TOS-D-0010 - Test Topology Coverage](TOS-D-0010-test-topology-coverage.md) (`docs/decisions/TOS-D-0010-test-topology-coverage.md`)
- [TOS-D-0011 - Script Topology Coverage](TOS-D-0011-script-topology-coverage.md) (`docs/decisions/TOS-D-0011-script-topology-coverage.md`)
- [TOS-D-0021 - Domain Vocabulary And Active Route Naming](TOS-D-0021-domain-vocabulary-and-active-route-naming.md) (`docs/decisions/TOS-D-0021-domain-vocabulary-and-active-route-naming.md`)
- [TOS-D-0022 - Expression Derivation Is Not Equivalence](TOS-D-0022-expression-derivation-is-not-equivalence.md) (`docs/decisions/TOS-D-0022-expression-derivation-is-not-equivalence.md`)
- [TOS-D-0028 - Mechanics Executable Route Map](TOS-D-0028-mechanics-executable-route-map.md) (`docs/decisions/TOS-D-0028-mechanics-executable-route-map.md`)
- [TOS-D-0034 - Exact External Artifact Identity Is Provenance](TOS-D-0034-exact-external-artifact-identity-is-provenance.md) (`docs/decisions/TOS-D-0034-exact-external-artifact-identity-is-provenance.md`)
- [TOS-D-0043 - TOS-D-0043 Spark And Legacy Scaffolding Retirement](TOS-D-0043-spark-and-legacy-scaffolding-retirement.md) (`docs/decisions/TOS-D-0043-spark-and-legacy-scaffolding-retirement.md`)


## Write or supersede

Start from [TEMPLATE.md](TEMPLATE.md) and the [local card](AGENTS.md). Use a stable `TOS-D-####` ID and filename. Keep the title short and record context, alternatives, rationale, consequences, source surfaces and validation. Preserve existing IDs and update this index by hand. When a choice changes, name its scope and retain historical rationale.

- [TOS-D-0074 — Measured Mechanisms and Plain Governance](TOS-D-0074-measured-mechanisms-and-plain-governance.md), 2026-11-02, accepted by explicit operator instruction.
- [TOS-D-0075 — JCS Canonical Bytes](TOS-D-0075-jcs-canonical-bytes.md), 2026-11-02, accepted by explicit operator instruction.
- [TOS-D-0076 — Generated Stand Layers in R2](TOS-D-0076-generated-stand-layers-in-r2.md), 2026-11-07, accepted by explicit operator instruction.
- [TOS-D-0077 — Public Corpus Snapshot in R2](TOS-D-0077-public-corpus-snapshot-in-r2.md), 2026-11-07, accepted by explicit operator instruction.
- [TOS-D-0078 — Media Bridges and Image-Service Representations](TOS-D-0078-media-bridges-and-image-service-representations.md), 2026-11-07, accepted by explicit operator instruction.
- [TOS-D-0079 — Media on Stand Cards](TOS-D-0079-media-on-stand-cards.md), 2026-11-07, accepted by explicit operator instruction.
- [TOS-D-0080 — The Aesthetics Bonsai and the Core of a Field](TOS-D-0080-aesthetics-bonsai-and-the-core-of-a-field.md), 2026-11-09, accepted by explicit operator instruction.
- [TOS-D-0081 — Media Captions in the Reader's Language](TOS-D-0081-media-captions-in-the-readers-language.md), 2026-11-11, accepted by explicit operator instruction.
- [TOS-D-0082 — Useful in View, Technical Behind a Door](TOS-D-0082-useful-in-view-technical-behind-a-door.md), 2026-11-20, accepted by explicit operator instruction.
- [TOS-D-0083 — The Bridge as a Mode of `tos`](TOS-D-0083-the-bridge-as-a-mode-of-tos.md), 2026-11-20, accepted by explicit operator instruction.
- [TOS-D-0084 — Edition Pages as Witness Data](TOS-D-0084-edition-pages-as-witness-data.md), 2026-11-20, accepted by explicit operator instruction.
- [TOS-D-0085 — The Population Bonsai and the Core of a Population](TOS-D-0085-population-bonsai-and-the-core-of-a-population.md), 2026-11-20, accepted by explicit operator instruction.
- [TOS-D-0086 — Research Registers: Memory, Research Layer and Claims](TOS-D-0086-research-registers-memory-layer-and-claims.md), 2026-11-20, accepted by explicit operator instruction.
- [TOS-D-0087 — The Population in the Research Space](TOS-D-0087-the-population-in-the-research-space.md), 2026-11-20, accepted by explicit operator instruction.
- [TOS-D-0088 — Forward-Only Canonical Profile](TOS-D-0088-forward-only-canonical-profile.md), 2026-11-02, accepted by explicit operator instruction; implementation pending.
- [TOS-D-0089 — Accepted Links Written into the Local Bonsai](TOS-D-0089-accepted-links-written-into-the-local-bonsai.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0090 — The Live Interface with a Way Back](TOS-D-0090-the-live-interface-with-a-way-back.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0091 — Canon Forms of Proposals](TOS-D-0091-canon-forms-of-proposals.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0092 — The Agent Sees and Moves in the Space as a Reader Does](TOS-D-0092-the-agent-sees-and-moves-in-the-space.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0093 — One Keymap for the Person and Agents](TOS-D-0093-one-keymap-for-the-person-and-agents.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0094 — One Kit for Every Local Agent](TOS-D-0094-one-kit-for-every-local-agent.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0095 — The Sound Language](TOS-D-0095-the-sound-language.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0096 — The Operator Mode Gives a Recording a Clean Frame](TOS-D-0096-the-operator-mode-gives-a-recording-a-clean-frame.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0097 — Canon Forms of the Stand's Words](TOS-D-0097-canon-forms-of-the-stands-words.md), 2026-12-09, accepted by explicit operator instruction.
- [TOS-D-0098 — The Tree's Shell on Every Page](TOS-D-0098-the-trees-shell-on-every-page.md), 2026-12-10, accepted by explicit operator instruction.
- [TOS-D-0099 — The Quest Journal on Every Stand](TOS-D-0099-the-quest-journal-on-every-stand.md), 2026-12-10, accepted by explicit operator instruction.
- [TOS-D-0100 — The Site's Address Is the World of the Tree](TOS-D-0100-the-sites-address-is-the-world-of-the-tree.md), 2026-12-10, accepted by explicit operator instruction.
- [TOS-D-0101 — The Scion: What a Stand Accepted Goes to the Tree's Intake](TOS-D-0101-the-scion-accepted-in-a-stand-goes-to-the-trees-intake.md), 2026-12-10, accepted by explicit operator instruction.
- [TOS-D-0102 — The Tree Answers What a Person Does](TOS-D-0102-the-tree-answers-what-a-person-does.md), 2026-12-10, accepted by explicit operator instruction.
- [TOS-D-0103 — The Application Follows Main by Itself](TOS-D-0103-the-application-follows-main-by-itself.md), 2026-12-10, accepted by explicit operator instruction.
- [TOS-D-0104 — Programming Language Modules for Research](TOS-D-0104-programming-language-modules-for-research.md), 2026-12-11, accepted by explicit operator instruction.
- [TOS-D-0105 — Julia and Replayable Studies](TOS-D-0105-julia-and-replayable-studies.md), 2026-12-11, accepted by explicit operator instruction.
- [TOS-D-0106 — The Knower Bonsai and the Foundation of an Oeuvre](TOS-D-0106-knower-bonsai-and-the-oeuvre-foundation.md), 2026-12-07, accepted by explicit operator instruction for the planting; the first-edition route for unit addresses accepted by the operator's choice on 2026-12-08.
- [TOS-D-0107 — Public reading and source return](TOS-D-0107-public-reading-and-source-return.md), 2026-12-12, accepted by explicit operator instruction.
- [TOS-D-0108 — Later batches of first-publication claims](TOS-D-0108-later-batches-of-first-publication-claims.md), 2026-12-23, accepted by explicit operator instruction.
- [TOS-D-0109 — Section maps of books kept page by page](TOS-D-0109-section-maps-of-books-kept-page-by-page.md), 2026-12-24, accepted within the operator-requested section maps.
- [TOS-D-0110 — One-link grant for an admitted Expression](TOS-D-0110-one-link-grant-for-an-admitted-expression.md), 2026-12-24, accepted by explicit operator instruction.
- [TOS-D-0111 — Unit maps, and parts first printed in a later edition](TOS-D-0111-unit-maps-and-parts-printed-first-later.md), 2026-12-25, accepted for the rule on added parts and the map of titles, both requested by the operator.
- [TOS-D-0112 — Volumes that first print several Works](TOS-D-0112-volumes-that-first-print-several-works.md), 2026-12-25, accepted for the first editions the operator asked to add.
- [TOS-D-0113 — Corrections of first-publication claims](TOS-D-0113-corrections-of-first-publication-claims.md), 2026-12-25, accepted by explicit operator instruction.
- [TOS-D-0114 — Works first printed in parts](TOS-D-0114-works-first-printed-in-parts.md), 2026-12-26, accepted by explicit operator instruction.
- [TOS-D-0115 — The Core of a Thought](TOS-D-0115-core-of-a-thought.md), 2026-12-26, accepted by the operator's choice of the first circle and of exact phrases; extended on 2026-12-26 to several circles by the operator's choice of the second.
