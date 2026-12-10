# Tree of Sophia Access

`access/` is ToS's standalone, source-read-only delivery product: native CLI,
HTTP and MCP, the browser application, WebMCP and the offline Android app. Rust owns runtime query and
transport behavior. Access reads explicitly selected published data and returns
`source_ref` routes.

## Choose a route

| Need | Route |
| --- | --- |
| Install or select native software | [Native fresh-prefix installation](#native-fresh-prefix-installation) and [release guidance](../docs/RELEASING.md) |
| Run local CLI, HTTP or MCP | [Native runtime](#native-runtime) and the [Rust access guide](../rust/crates/tos-access/README.md) |
| Select an offline prepared knowledge reader | [Explicit prepared local reader](#explicit-prepared-local-reader) |
| Understand read packets and compatibility | [Contracts](contracts/README.md) and the [native semantics guide](shared/NATIVE_SEMANTICS.md) |
| Use the browser and WebMCP | [Web client](web/README.md) |
| Read and research on Android, offline | [Android app](android/README.md) |
| Work with agents from your own machine: the stands, your act journal, MCP | [The person's bridge](#the-persons-bridge) |
| Build or operate the public Cloudflare route | [Worker deployment guide](deploy/cloudflare-worker/README.md) |
| Operate private source navigation or restore captures | [source-owner operations](#source-owner-operations) and [ToS source witnesses](../ToS/source-witnesses/README.md) |
| Validate this product | Root [validation routes](../VALIDATION.md); the `standalone_access` lane owns command order |

## Native runtime

Install and select software separately from data. For an installed command:

```sh
tos --help
tos --root /absolute/selected-data doctor
tos --root /absolute/selected-data verify --profile standalone
tos --root /absolute/selected-data serve 127.0.0.1:8765
tos --root /absolute/selected-data mcp
```

HTTP binds to loopback by default. MCP uses stdio unless a loopback-only
Streamable HTTP transport is selected explicitly. `--root` or `TOS_DATA_ROOT`
selects data; neither changes the installed software or API schemas. No command searches a parent directory or neighboring checkout for
another dataset. `--release-root` selects an already admitted managed release;
it does not install software or build data.

`doctor` and `verify` inspect the selected source-backed profile. Compilation
and serving use separate commands.

## The person's bridge

`tos bridge` ([TOS-D-0083](../docs/decisions/TOS-D-0083-the-bridge-as-a-mode-of-tos.md))
serves a built public-research site from a loopback address and keeps the
person's act journal in a directory the person names:

```sh
npm run build:public-research --prefix access/web
tos bridge 127.0.0.1:8742 --site access/deploy/cloudflare-worker/dist-public-research --store ~/tos-acts
```

The published build carries the stands' layers (word layers and media copies);
a site without them still opens, and the bridge says what is missing.

Open `http://127.0.0.1:8742/zarathustra/`. A page the bridge serves keeps its
act journal there instead of in the browser. Agents reach the same journal over
MCP at `http://127.0.0.1:8742/mcp` (Streamable HTTP with JSON answers) or over
stdio with `tos bridge mcp --connect 127.0.0.1:8742`, under the tier the person
chose; the board «Agents» shows the army, its squads and the pause that stops
every agent act. Every record is checked and folded by the browser's own rules
(`tos-web-rules`). The bridge writes nothing into ToS sources or a stand; its
posture is `local_only`. Its pages may use the orientation sensor and the
microphone, which the published site keeps closed. The deployment profile's `bridge` fields bound its
connections, event streams, request bodies, store windows and the review queue
by which it paces agents' tickets and proposals.

With `--bonsai <checkout>/bonsai` the bridge also reads the links the person
accepted from the stands' objects in that checkout, and the Antiquity page
draws each one as soon as the bonsai's applier writes it
([TOS-D-0089](../docs/decisions/TOS-D-0089-accepted-links-written-into-the-local-bonsai.md)).
One command starts the whole local loop — site, bridge and applier:

```sh
access/web/tools/local-loop.sh            # http://127.0.0.1:8742/antiquity/
access/web/tools/local-loop.sh --live     # http://127.0.0.1:8743/antiquity/ — the live interface
```

With `--live` the stands come from the dev server: an agent's change of the
site's source shows on the open page at once, each change is a local commit
(`access/web/tools/interface-edits/cli.mjs commit "<words>"`), and the panel
«Интерфейс» takes one step back, goes back to a point or returns a step back.
The canon's paths never enter those commits
([TOS-D-0090](../docs/decisions/TOS-D-0090-the-live-interface-with-a-way-back.md)).

Without a terminal: `access/app/install.sh` puts «Древо Софии» into the
applications menu. Its window raises this loop by itself and stops it when it
closes, and offers a practice ground — a copy of the checkout with its own
journal — with a guided path through proposing, reading provenance, deciding,
the written link and the interface's way back ([access/app](app/README.md)).

### The agent kit

[`agent-kit/`](agent-kit/README.md) ([TOS-D-0094](../docs/decisions/TOS-D-0094-one-kit-for-every-local-agent.md))
gives a command-line agent (Claude Code, Codex) everything above in one MCP
server, `tos`: it opens a stand in the agent's own window, mirrors every WebMCP
tool the page registers and the bridge's `tos.act.*`, records the window and
reads the contracts. `access/agent-kit/install.sh` registers it with both agents
and links the playbooks as skills; inside this checkout `.mcp.json` names it.

Prepared-reader flags belong to the explicit prepared route below and are
refused by source-backed diagnostics. The installed product is the native
software archive and its `bin/tos` entrypoint; there is no maintained Python
wheel or CLI.

### Native fresh-prefix installation

The native software archive installs without Python. Begin with an archive and
installer admitted through the release route. The built-in deployment profile
provides finite archive limits:

```sh
/path/to/admitted/tos-access software install \
  --archive /absolute/software.zip --prefix /absolute/fresh-user-prefix
/absolute/fresh-user-prefix/bin/tos --help
/absolute/fresh-user-prefix/bin/tos --version
```

The [deployment profile guide](profiles/README.md) describes profile selection.
Adjust `archive_install.max_total_bytes`, `max_archive_bytes`, `max_members`, and
`max_metadata_bytes` for a different archive when needed. `TOS_DEPLOYMENT_PROFILE`
provides the profile path for repeated commands. The flags `--max-total-bytes`,
`--max-archive-bytes`, `--max-members`, and `--max-metadata-bytes` override
individual profile values.

The installer refuses an existing prefix and never starts the installed
program. A failed extraction may leave an incomplete candidate; do not select
it on `PATH`. Switching versions is an explicit choice of entrypoint, so a
retained prior prefix remains available for rollback. Installation does not
modify data releases, shell configuration, services, or publication state.
Managed data is selected separately with `--release-root`.

### Native software and managed releases

Use `tos-access software build`, `software verify`, `software extract`, and
`software install` for the code-only archive. The archive contains the native
entrypoint and runtime contracts, not browser assets or corpus data. Build inputs,
budgets, archive verification and official release steps are in
[`docs/RELEASING.md`](../docs/RELEASING.md).

Managed release preparation, status, promotion, rollback and revocation use
the native `native-release-*` commands and the
[`native-managed-release.v1.md`](contracts/native-managed-release.v1.md)
contract. A release binds an exact native software archive to one data
snapshot. Readers recheck the selected pair; rollback cannot revive a revoked
component. Data snapshot production and admission remain with their explicit
source/data owners.

## Read products and compatibility

Access exposes bounded projection search, knowledge catalog/search/inspection,
stored and compiled lenses, neighborhood exploration, source navigation,
and selected local reading operations. Their transport-neutral operations are
listed in [`query-operations.v1.json`](contracts/query-operations.v1.json),
[`knowledge-api.v1.json`](contracts/knowledge-api.v1.json), and the schemas
linked from the [contract index](contracts/README.md).

Selection is explicit. Source-backed readers use `--root` or an admitted
`--release-root`; an offline prepared knowledge reader requires both a prepared
SQLite path and an owner-selected binding. A reader never creates a missing
product, infers a binding from database contents, or falls back to a different
dataset after a selected product fails.

Knowledge search uses the compressed profile of an explicitly selected prepared
publication. The native consumer does not translate offsets into cursors or
silently select another dataset. See the [compressed-search contract](COMPRESSED_SEARCH_V3.md) for the cursor and work limits.

Source navigation provides `tos.source.descend` and `tos.dossier.inspect` on
the native source-navigation product. A dossier can include the connected bibliographic chain, observed
links, scoped rights records, gaps and source references. Check the rights record
before using a downloadable URL. A prepared
reader without its declared navigation and rights companions is unavailable
for dossiers rather than permission to consult another index.

The native adapters expose:

- `tos.source.descend` (`GET /api/source/navigation/{node_id}`) walks from a
  selected navigation node toward bibliographic objects and links.
- `tos.dossier.inspect` (`GET /api/source/dossiers/{object_id}`) returns a
  bounded dossier with connected records, observed links, scoped rights,
  source refs and gaps.

### Local reading

Zarathustra concept and word-analysis tools use the selected native installation
and local source root:

```sh
tos --root /absolute/source-root concept-search --query 'судьбы' --language ru --limit 20
tos --root /absolute/source-root word-analysis --query 'судьбы' --language ru --rank 1
tos --root /absolute/source-root word-analysis --validate-candidate /absolute/candidate.json
```

Candidate validation is read-only. The native `tos_zarathustra_prepare_word_analysis`
tool returns a candidate-only task; a selected provider refusal is not replaced
by a Python implementation. Reading/search capability availability describes
the selected local data, not source admission or publication.

The [Rust access guide](../rust/crates/tos-access/README.md) owns the installed runtime and validation route.

`tos.source-text.search` requires an explicitly selected durable PostgreSQL
consumer. It is served by the native API with the selected private source policy.

### Backend-defined knowledge construction

Knowledge packets preserve stable ToS IDs, source-native identity, provenance,
source references, authority posture, and the recorded wording available in
the selected projection. Deterministic display synthesis is labeled as
synthesis; it is not authored ToS meaning. Missing translations are not
invented, and identifier fallbacks do not become source titles.

For the exact normalized packet shape, vocabulary, and language fallback rules,
use [`knowledge-graph.v1.schema.json`](contracts/knowledge-graph.v1.schema.json),
the [contract index](contracts/README.md), and the ToS-owned semantic registry
under [`ToS/doctrine/semantic-interchange/`](../ToS/doctrine/semantic-interchange/).
The browser's full-material context reader verifies the declared digest and
field coverage before presentation. See the
[human-form delivery contract](contracts/human-form-delivery.md) for the
separate rendering boundary.

### Resumable neighborhood exploration

Exploration is a bounded query over the selected snapshot. By default its
checkpoint is process-local. A caller may explicitly select a separate private
checkpoint store for restart survival. Replays recheck the selected
binding and execution configuration. Incompatible or corrupt checkpoint state
fails closed without automatic reset or migration.

For the local prepared reader, provide the checkpoint path with
`--exploration-checkpoints /absolute/private/continuations.sqlite`; the parent
directory must already exist. Native limits, storage bounds, and transport
fences are maintained by the Rust access owner and summarized in its
[runtime guide](../rust/crates/tos-access/README.md). Measure real-corpus
performance on the selected deployment.

## Explicit prepared local reader

Use this route only when an owner has already prepared and selected a local
knowledge publication with its binding. A minimal catalog query is:

```sh
tos --root /absolute/runtime-data \
  --prepared-read-model /absolute/selected.sqlite \
  --prepared-binding /absolute/owner-selected-binding.json \
  knowledge catalog
```

The same paired selectors apply to CLI, HTTP and MCP. For compressed search,
use the explicit `knowledge search QUERY --mode compressed` operation; see
[`COMPRESSED_SEARCH_V3.md`](COMPRESSED_SEARCH_V3.md#local-adapters) for its
cursor, capability and bounded-work rules. A prepared selection cannot be
combined with a managed release. It does not acquire managed-release custody
or source-rights authority.

The selector pins an immutable publication and checks its binding at each
disclosure boundary. Health reports only the selected header, binding and
required indices; it does not scan every source row. `doctor` and `verify`
remain source-backed diagnostics and do not claim prepared-reader health.
Native and managed consumers retain their distinct release and request guards.

## Source-owner operations

### Selected PostgreSQL source navigation

This is a separate, private source-owner product. Use the protected
`tos_local_source_navigation_owner_v1` selection and keep
`TOS_SOURCE_PG_URL` in the private process environment. The owner selection
binds the selected CMD domain, source proof, consumer/profile, finite model and
event limits, and policy receipt.
The current PostgreSQL anchor is `tos_knowledge_managed_navigation_v2`; it
retains authenticated Navigation Original carriers and source proof, while
PostgreSQL owns the published graph. It does not contain offline compressed
search tables, so that search mode is unavailable on this anchor. Changing
producer profile requires an explicit derived rebuild; source versions, rights
and command history remain with their existing owners.

On a new installation or schema upgrade, initialize the derived tables first
with the same native `source-projection` entry and a protected
`tos_source_projection_selection_v1` selection for that database:

```sh
/absolute/prefix/bin/tos-native-owner-command source-projection \
  --selection /absolute/protected/source-navigation-owner.json \
  < /absolute/requests/init-navigation.json \
  > /absolute/receipts/navigation-init.json
```

The init request is `{"operation":"init"}`. One-time model preparation is a
separate local-owner operation. Its protected
`tos_local_source_navigation_model_prepare_owner_v1` fixes the selected model,
producer, policy template and finite resource bounds. Invoke it through the
native source-command entry:

```sh
/absolute/prefix/bin/tos-native-owner-command source-commands \
  --invocation /absolute/protected/navigation-model-prepare-invocation.json \
  < /absolute/requests/prepare-initial.json \
  > /absolute/receipts/navigation-model-prepare.json
```

The request is
`{"schema_version":"tos_local_source_navigation_model_prepare_request_v1","operation":"prepare-initial"}`.
The protected invocation selects the installed native images, finite export and
model budgets, private stage and delegated process limits; reserve model, stage
and temporary storage through the host owner. The parent retains its PostgreSQL
connection, while only the selected compiler child enters the private stage.
Do not target another owner's live database or reuse a failed partial output.
Only after preparation, bootstrap the complete selected current model before
advancing events:

```sh
/absolute/prefix/bin/tos-native-owner-command source-projection \
  --selection /absolute/protected/source-navigation-owner.json \
  < /absolute/requests/bootstrap-navigation.json \
  > /absolute/receipts/navigation-bootstrap.json
```

The bootstrap request is `{"operation":"bootstrap-navigation"}` with
optional `max_batches` from 1 to 256 (default 256). Repeat the same request
until both `completed` and `cleanup_complete` are true. It publishes a private
derived projection only; then advance bounded events with
`{"operation":"advance-navigation","max_events":1}`. Unsupported events
remain pending. Retain the returned receipts and their selected source/revision
bindings. If a response is lost after publication, repeating the exact
bootstrap request is safe.

Policy install and revoke use their own protected invocation and owner
configuration. They are separate local CLI operations; HTTP, MCP and
`private-text-read` do not expose policy mutation. Revoke withdraws only this
navigation policy; it does not change CMD rights. Do not treat a model, policy
template or bootstrap receipt as a grant.

The reader verifies the selected publication and resolves each disclosed
node/edge against the current source-owner metadata and rights. Changed
dependencies or a publication that is behind the requested sequence produce
`publication_pending`; the client may retry after source processing advances.
Use `source descend NODE_ID --at-least-commit-seq SEQUENCE` (HTTP query field
`at_least_commit_seq`, or the matching MCP argument) with the receipt's
canonical unsigned 64-bit decimal string. Neither the check nor retry forces processing or
grants rights. Complete model preparation, source review, rights and reader
selection remain separate owner routes.

### Restoring a selected source capture

`tos capture-restore` restores an existing `tos_corpus_capture_v1` or `v2`
capture into a new directory. Obtain the expected commit, tree and manifest
digest from the retained owner record, not from the archive being restored:

```sh
tos capture-restore --capture /absolute/capture --output /absolute/new-root \
  --source-commit EXPECTED_COMMIT --source-tree EXPECTED_TREE \
  --manifest-sha256 EXPECTED_MANIFEST_SHA256 \
  --max-archive-bytes COMPRESSED_CAP --max-decoded-bytes TAR_STREAM_CAP \
  --max-source-bytes FILE_BYTES_CAP --max-metadata-bytes INDEX_CAP \
  --max-members MEMBER_CAP --max-seconds WHOLE_DEADLINE
```

Every cap is a positive integer. The decoded cap includes tar headers,
extensions and padding. Keep capture and destination under exclusive owner
control and reserve disk allocation separately. Restore verifies archive and
member digests, Git blob identities, paths and modes. It refuses an existing
output directory; failure may leave partial output for caller-owned cleanup.
Production, verification and corpus import follow the
[source-witness owner route](../ToS/source-witnesses/README.md).

## Browser application and WebMCP

The public research site presents the Zarathustra and Antiquity stands and a
browser-local research workspace. Workspace
hypotheses and proposals remain local, visibly unreviewed, and outside ToS
source, review ledger, candidate intake and canon. Export is the handoff.
Feature-specific behavior and development commands are in the
[web guide](web/README.md).

In supported browsers, WebMCP exposes page view/search/selection actions and
the currently available research tools to an agent on the same page. The site
does not embed a model or require an API key. It remains usable when
`document.modelContext` is absent; WebMCP support is experimental. The optional
native `tos mcp` server is an off-page route, not a prerequisite for browser use.

## Cloudflare delivery

The repository's public deployment route is the
[Cloudflare Worker package](deploy/cloudflare-worker/README.md). The public research Worker serves the static stands and their assets; the
retired atlas API and D1 are not part of that route. The publication boundary
lives with that route. The older
[Cloudflare Tunnel profile](deploy/cloudflare-tunnel/README.md) is for local
preview or recovery, not the intended availability architecture.

## Development

Use the root [`standalone_access` validation route](../VALIDATION.md) after a
specific contract or adapter changes; the repository lane manifest owns exact
command order. Browser assets can be built locally with:

```sh
npm ci --prefix access/web
npm run build --prefix access/web
```

Those commands build frontend assets. Rust build profiles and the native
validation entrypoint are
documented in the [Rust access guide](../rust/crates/tos-access/README.md).
