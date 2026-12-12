# Releasing Tree of Sophia

Software, corpus admission, data snapshots and ecosystem integration have
separate release boundaries under
[TOS-D-0062](decisions/TOS-D-0062-independent-software-corpus-and-integration-releases.md).
A software change can land and ship without rebuilding the production corpus,
KAG indexes, stats projections or documentation currentness carriers.

## Software changes and merge

1. Use a clean branch/worktree from the current remote `main`. Preserve other sessions' dirty work and coordinate through the exact changed
owner surfaces.
2. Review the changed source contracts. Build the native CI selector and lane
   executors from this exact checkout and bind absolute paths:

   ```sh
   cargo +1.98.1 build --locked --no-default-features -p tos-ops-mechanics-plan \
     --bin tos-release-check --bin tos-validation-lanes --bin tos-software-ci
   executor_dir="$(pwd)/target/debug"
   export TOS_RELEASE_CHECK_EXECUTOR="$executor_dir/tos-release-check"
   export TOS_VALIDATION_LANES_EXECUTOR="$executor_dir/tos-validation-lanes"
   export TOS_SOFTWARE_CI_EXECUTOR="$executor_dir/tos-software-ci"
   ```

   If `CARGO_TARGET_DIR` is set, use its absolute `debug` directory instead.
   Run `tos-software-ci plan --repo-root /absolute/checkout --base BASE_REF`
   for source selection, or `tos-software-ci gate`
   with the exact `CI_NEEDS` job results. CI authenticates and invokes the
   same-run native executor directly. Review documentation and its local links.
   For the
   software suite, install locked browser dependencies with
   `npm ci --prefix access/web` and run `tos-release-check --repo-root "$PWD"`.
   The suite checks contracts, builds browser assets and runs program fixtures.
   Its exact commands and order live in
   [validation_lanes.json](validation/validation_lanes.json); the
   [Rust workspace guide](../rust/README.md) describes native/WASM prerequisites.

   Native immutable-file integration tests require an fs-verity-enabled
   temporary filesystem. CI provides a job-owned ext4 image with `-O verity`;
   local execution must select an equivalent filesystem. Retained-history
   fixtures also need the commit and selected blobs named in
   [retained-opening-source.txt](../tests/conformance/rust/retained-opening-source.txt).
   The native reader disables lazy fetching, so prepare those inputs first.

   The executors accept explicit command/lane timeouts, cleanup grace and
   output bounds. Command and aggregate lane deadlines are separate; choose
   changes from the workload and retain the manifest's per-step limits.
   A timeout is incomplete validation. `--phase checks` or `--phase tests` can
   select a phase when the preceding phase already passed on the same candidate.
   The ungrouped tests phase runs the complete ordered test suffix. CI may
   select `--phase tests --test-group access|query|command` from that same
   suffix. Group selection validates the entire partition before executing;
   missing/unknown tags or a missing cohort refuse. The original full route
   and per-command limits remain unchanged.
3. For browser changes, install the locked dependencies with
   `npm ci --prefix access/web`, then run the software check above and
   `tos-validation-lanes --repo-root "$PWD" --run software_browser`.
   Browser tests require Playwright and Chromium. They create their own small
   dataset. `access/web/dist` remains an ignored build output.
4. For Worker code, first prepare the matching rules from this exact checkout:

   ```sh
   rustup toolchain install 1.98.1 --profile minimal --target wasm32-unknown-unknown
   cargo +1.98.1 build --locked --release -p tos-web-rules --features wasm --target wasm32-unknown-unknown
   rules_target_dir="${CARGO_TARGET_DIR:-target}"
   bindgen_dir="$(mktemp -d)"
   curl --fail --location --silent --show-error \
     'https://github.com/wasm-bindgen/wasm-bindgen/releases/download/0.2.128/wasm-bindgen-0.2.128-x86_64-unknown-linux-musl.tar.gz' \
     --output "$bindgen_dir/wasm-bindgen.tar.gz"
   printf '%s  %s\n' 'b51f0208fdff83515a787bd8ab9ac5865ed84dabb66d0c709957bb59793c645f' "$bindgen_dir/wasm-bindgen.tar.gz" | sha256sum --check --status
   tar -xzf "$bindgen_dir/wasm-bindgen.tar.gz" -C "$bindgen_dir"
   "$bindgen_dir/wasm-bindgen-0.2.128-x86_64-unknown-linux-musl/wasm-bindgen" \
     --target web --out-name tos_web_rules --out-dir access/deploy/cloudflare-worker/generated \
     "$rules_target_dir/wasm32-unknown-unknown/release/tos_web_rules.wasm"
   rm -rf "$bindgen_dir"
   ```

   This verified Linux x86_64 recipe produces the matching JavaScript, WASM and
   two declaration files required by the browser and shared-contract Node preloader.
   Then run `npm ci --prefix access/deploy/cloudflare-worker`, `npm run typecheck
   --prefix access/deploy/cloudflare-worker` and `npm test --prefix
   access/deploy/cloudflare-worker`. These checks run against local fixtures;
   the Worker CI job prepares its own rules independently of the software job.
5. For software publication, build and verify the native installable candidate
   from a clean reviewed commit. Prepare the locked `tos-access` binary with the pinned toolchain and
   its Cargo-derived `tos_native_access_build_v2` receipt from the same JSON
   artifact stream: the ten-field receipt carries the executable's observed
   dev `opt_level` (`0` or `1`) and exact SHA/size. Legacy nine-field v1
   receipts remain readable. Native command receipts continue to require O0.
   Prepare the genuine frontend through locked Vite and the matching verified
   `wasm-bindgen`/`tos-web-rules` product, then use that explicit dist handoff:

   ```sh
   /path/to/tos-access software build --root /absolute/clean-source --source-ref HEAD_SHA \
     --output /absolute/tos-software.zip \
     --native-access-binary /path/to/tos-access --native-access-receipt /absolute/native-build.json \
     --max-total-bytes EXPANDED_CAP --max-archive-bytes ZIP_CAP --max-members MEMBER_CAP --max-metadata-bytes METADATA_CAP
   /path/to/tos-access software verify --archive /absolute/tos-software.zip \
     --max-total-bytes EXPANDED_CAP --max-archive-bytes ZIP_CAP --max-members MEMBER_CAP --max-metadata-bytes METADATA_CAP
   /path/to/tos-access software install --archive /absolute/tos-software.zip --prefix /absolute/fresh-prefix \
     --max-total-bytes EXPANDED_CAP --max-archive-bytes ZIP_CAP --max-members MEMBER_CAP --max-metadata-bytes METADATA_CAP
   /absolute/fresh-prefix/bin/tos --version
   ```

   Replace `HEAD_SHA` with the exact clean commit and caps with explicitly
   admitted finite package budgets. The native receipt binds source commit/tree,
   lock, target, toolchain, profile/Access opt level and actual image
   size/hash; dirty source is refused. Archive validation and fresh-prefix install check the exact native,
   and JSON closure without a Python runtime or corpus. Preserve the
   previous prefix and its matching verifier for rollback. This new verifier
   intentionally refuses older mixed Python/native archives.
   CI prepares Access, the [native commands](../rust/crates/tos-foundation/src/native_software_roles.rs),
   receipts, E2E fixture and browser assets once with the declared feature sets. `software` and
   `software_package` verify and bind that exact-source stage manifest.
   Full fixture cohorts cover Access (including default release actions), Query
   and Command/source (including process-cold Work37), with private Cargo targets
   and fs-verity volumes. The package job installs npm and Playwright dependencies
   using the signed HTTPS Ubuntu archive and derives limits from the actual
   executable sizes and bounded inputs.

   The package job builds and compares the archive and sidecar twice before
   verify/install. DEFLATE level 3 may differ from older builders; repeated bytes,
   member digests, custody and budgets must match. Shared reader browser cases
   run through Vite. The gate
   requires `software_prepare`, `software` and `software_package`, verifies the
   provisional archive and sidecar digests, and uploads the qualified artifact
   under the source SHA. The candidate uses the native prefix without a Python
   wheel; historical Python oracles remain optional comparison tools.

   [Publish Bonsai](../.github/workflows/publish-bonsai.yml) handles the
   public site after a successful push validation on the current main commit.
   It checks the source and layer digests, builds the site, deploys the
   public research Worker and verifies the published commit. The publication
   job also runs `npm --prefix access/web run discovery:live` against the
   deployed build. It checks the discovery index and sitemap digests, samples
   HTML and citations across the stands and verifies an unrestricted EPUB
   when available. The check uses the public site without a login. The site serves
   the Tree and all four stands on the apex domain and `www`. A manual
   software qualification run does not trigger that deployment. The workflow
   uses R2 to prepare the assets. The deployed
   [Worker](../access/deploy/cloudflare-worker/wrangler.public-research.jsonc)
   serves the built files without a runtime R2 or D1 binding. For a local
   preview from `access/deploy/cloudflare-worker`, run
   `npm run build:public-research` and `npm run deploy:public-research:plan`.
   Retain the Worker version ID for rollback with
   `wrangler rollback VERSION_ID --name tree-of-sophia-public-research`.
   Check the older version's routes and dependencies before restoring it.
   Legacy D1 export and cloud retirement remain separate operator actions.

   Native prepare fixture calls in CI use a 45-second allowance and a 55-second
   child wait, matching the measured joined maintenance fixture; the native
   product default remains 20 seconds. This allowance is not a production SLO.
6. Complete the ordinary checkpoint review for the exact repo, commit and
   session; open a PR. Required **Repo Validation** selects checks from the
   exact changed paths using the table below. Failed, cancelled or unexpectedly
   skipped selected work cannot pass; an unselected job must be skipped.
7. Merge only after review and required CI succeed. Verify the resulting remote
   `main` commit and its checks; synchronize clean dependent worktrees without
   resetting another session's dirty checkout. Record the merge commit and
   the software candidate identity separately.

### Android APK

[Android APK](../.github/workflows/android-apk.yml) builds the full public site
snapshot and Android app from an exact commit. It runs on demand and is requested
by [Publish Bonsai](../.github/workflows/publish-bonsai.yml) after the live commit
marker is verified. A same-repository pull request that changes the Android
build surface also runs the packaging check. These APKs are separate from the
native software archive qualified by Repo Validation.

Every build uploads an unsigned APK, the snapshot receipt and its SHA-256.
The release job accepts only a verified production publication on `main`.
Its `android-release` environment is restricted to that branch and holds
`TOS_ANDROID_RELEASE_KEYSTORE` (base64 PKCS#12) and
`TOS_ANDROID_RELEASE_PASSWORD`. The published certificate is checked against
the original Android signing identity before the signed APK leaves the job.

The release job verifies the uploaded APK and its checksum on the draft before
publishing the `android-v*` release. Re-run failed jobs on the Android APK run
to resume a draft upload from the same build.
The in-app updater reads stable Android release tags and verifies the SHA-256
digest that GitHub exposes for each APK asset.
The [Android guide](../access/android/README.md) owns installation and manual
build commands.

### PR, main and release qualification

PRs run their normal selected checks. A main push may reuse source CI only
after verifying the merged PR, one unambiguous successful workflow/required gate
at its latest attempt,
the gate's actual pinned checkout commit and its PR parents, and equality of
that tested tree with the landed tree. The native selector checks the tree
again. Selected documentation-owner checks still run.
Missing, ambiguous or inaccessible evidence uses normal main selection.
Read-only API failure cannot accept an unverified prior result.

This source result does not qualify a package for the landed SHA. Run the
complete `Repo Validation` workflow with `workflow_dispatch` on the exact main
SHA before selecting its software candidate for release. Explicit full runs
ignore reuse evidence and retain all build, receipt, determinism, install,
browser, Worker, Rust and PostgreSQL checks. Publication and deployment are
separate actions. [D0073](decisions/TOS-D-0073-verified-pr-source-ci-and-exact-sha-releases.md)
records the tested-tree and package-provenance boundary.

### Checks selected for a change

Review changed Markdown for conflict markers and resolving relative links.
The selector chooses the union of the checks below, including deletes and both
sides of renames. Empty changes, unknown paths and selection-policy changes use
the full suite; a missing or failed selector fails the required gate.

| Changed paths | Selected checks |
| --- | --- |
| Human Markdown at root or a known guide home in the [selector](../rust/crates/tos-ops-mechanics-plan/src/software_ci.rs); Rust guides outside `src/` and `tests/`; test README/validation guides | Manual document review; fixture directories retain their consumer route |
| `AGENTS.md` in those homes | The plan job checks the 800-word limit |
| Julia code or environment under `polyglot-modules/julia/`, or inputs to `polyglot-modules/studies/representation-loss/` | Isolated Julia package and historical research replay |
| `ToS/` Markdown, `QUESTBOOK.md`, `quests/` Markdown or `mechanics/questbook/README.md` | Complete Rust consumer lane and installs |
| `access/web/` or `access/e2e/` code/configuration, or a stand's data under `bonsai/` | Source-bound software preparation, fixture tests, browser build/unit/types/behavior (including each bonsai's check against the Tree's contracts), and isolated package install |
| `access/tests/fixtures/` | Source-bound software preparation, package/browser checks, reader/API fixture tests, and Rust workspace consumers |
| `access/deploy/cloudflare-worker/` code/configuration | Worker type and behavior tests, including cross-adapter fixtures |
| Rust source under `rust/crates/tos-reader/src/` | Rust workspace and isolated exact reader install; the independent browser/package job is omitted |
| `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`, `rust/` or `tests/conformance/rust/` | Software contracts, browser assets and native package install, plus pinned Rust workspace formatting, native tests, FND/VAL WASM target checks, isolated exact reader install |
| Shared contracts/profiles, packaging, dependencies, executable scripts, workflow, structured source surfaces or any other path | Full software release suite, Worker tests and Rust workspace |

The [Julia job](../polyglot-modules/julia/README.md#run-and-verify) also runs
for its workflow, the native selector and its CLI, unknown module paths and
forced full runs. It verifies the Julia download, copies the package outside
the checkout and replays the study from its pinned Git commit using its own
locked environment. Changes to present-day corpus bytes keep their ordinary
checks. A new research population requires a new study selection.

Selector schema 4 adds the `julia` flag. Research-only edits select no
software package. Mixed edits take the union. Verified source-tree reuse
skips the research job along with the other reused jobs. The required gate
checks the job's reported outcome. The installed software, native validation
sequences and data exports remain independent of Julia.

The software selection runs one exact-source producer followed by two required
consumer aggregates. `software_prepare` produces the native products and receipts, E2E
fixture and browser assets once. `software` runs the selected native fixture
cohorts; full mode selects the `access`, `query` and `command` matrix children
with fail-fast disabled. `software_test_group` annotates every test-suffix step
in the canonical manifest; each child retains its commands, feature contexts,
within-group order and limits. Reader/browser modes retain one `single` child:
reader runs the unchanged `software_reader` route; browser-only verifies its
stage without adding native fixture tests. None mode selects no software jobs.
The `software` result aggregates all selected children, without matrix outputs.
Independent runners repeat some Cargo dependency compilation; preparation
plus the slowest fixture/package child determines elapsed time, while summed
job time accounts for that repeated work.
`software_package` stays static, builds and installs the candidate and runs browser
behavior against that installed package. The required gate requires all three
results when software is selected and requires them to be skipped otherwise.
The package consumer reports the provisional archive and sidecar digests; only
the required gate publishes the qualified artifact after it checks those
digests and every selected job result.

The Rust selection runs three named matrix checks under the required `rust`
aggregate: `conformance`, `workspace` and `cold-install`. Each runner performs
the common pinned-toolchain, retained-history, wasm-bindgen and fs-verity
preparation, then the native lane executor selects the common preparation
prefix and only that group's ordered suffix from the single `rust_workspace`
route. The common prefix retains formatting, both WASM target checks and the
exact schema-worker, owner CLI and Access builds. Cargo JSON-selected
conformance test images are prepared only by `conformance`; the workspace
consumer that explicitly excludes `tos-conformance` instead receives its
current-lane Access path/digest after the successful exact build and a fresh
byte check. Conformance/Growth keeps its full test-image provenance. The exact
default release-actions fixture is the first `cold-install` step, retaining its
separate genuine feature context. The group filter preserves each selected
step's command, order and budget; the original full-lane commands and relative
order are unchanged. An explicit locked `cargo fetch` prepares
the dependency cache immediately before the mechanics install; the native
install verifier retains `--offline` and its existing checks.
Matrix fail-fast is disabled so all three checks report their outcome.
The independent PostgreSQL durable-command laboratory remains a separate
required job; its pinned PostgreSQL 16 service, fs-verity volume, exact schema
worker and two fresh restore databases are unchanged. The required gate still
consumes one `rust` aggregate result, which succeeds only when all matrix
children succeed, as well as the PostgreSQL result.

Every run first prepares the three native CI executors with the pinned Rust
compiler and `--no-default-features`. This selection retains command custody,
source identity and required-job checks without compiling mechanics, storage
or schema-validation families. The plan job records their source commit/tree, lock digest, toolchain
and binary sizes/digests; software preparation and both software consumers,
Rust, and the required gate reuse that same run's artifact and verify its
identity before placing the native executors on PATH.
The package builder reuses these three products as its corresponding command
roles. Producer receipt generation rechecks their source-bound manifest and copied bytes;
the other native roles still require their completed Cargo artifact streams.
Missing products or a failed plan fail closed. Documentation-only changes skip
the software package and browser/Worker jobs, but still need this native selector
prerequisite. Cargo cache reuse is an optimization, not evidence of identity.
Optional plan and Worker caches hold public Cargo registry data, compiled
libraries, compiler fingerprints and build-script outputs. Finished command/test
images and incremental compiler state are excluded. Keys separate the observed OS
image/architecture, pinned compiler, lock and Cargo/toolchain manifests, feature
cohorts, reduced debug profile and source tree. Identical trees share a key across
commit metadata changes; compatible earlier trees can restore through the same
compiler/dependency/cohort prefix. Cache retention never replaces source-bound
product generation or candidate preservation.
Every Cargo command, product receipt, artifact hash and selected check still
runs after a cache hit or miss. Software tests use a separate target directory
from production images so test features cannot replace packaged executables.
Cache availability does not select checks or qualify a software candidate.

The full Software Access child may use sccache 0.18.0 after upstream size and
SHA-256 verification. Its local cache is capped at 512 MiB and archived by the
pinned GitHub cache action; keys bind platform, compiler, arguments, inputs and
source tree. The server starts after restore and stops before archiving. PRs
restore the default-branch cache without publishing; main and manual full runs
may save snapshots. A main push that reuses source CI needs a manual full run
to seed the cache. Tool or cache failure falls back to rustc. Test targets and
results are never restored. Cargo commands,
feature contexts, linking, tests, budgets and stage verification still run;
the Access target disables incremental compilation while retaining its debug
and overflow settings and native process custody. Other fixture children,
production preparation and offline cold-install use their own routes.

Report cold and warm timings separately. Review filesystem input tracking when
adding an Access proc macro. The metadata-only merged-PR cleanup removes that
PR's `tos-cargo-lib-*` and `tos-access-sccache-*` caches; source-validation
artifacts, default-branch caches and release candidates retain their own routes.
The archive avoids the direct backend's
[per-object request bursts](https://github.com/mozilla/sccache/issues/2821).

A combined change takes all needed checks. Human Markdown is identified before
its surrounding implementation directory. Other Markdown under a `fixture`, `fixtures`
or `testdata` component keeps its enclosing consumer checks. Unknown homes keep
the full selection. `ToS/` source Markdown retains the complete Rust consumer
lane because owner cards and research packets are exact source-test inputs;
the independent browser and Worker implementations do not consume those bytes.
`QUESTBOOK.md` and its integration guide also retain the Rust consumer lane.
Source assessment/admission still belongs to
its owner, not to a green software gate. This selector does not publish data.

The plan job checks each tracked AGENTS.md against the 800-word limit. All selected jobs must succeed for the required gate. Each Rust matrix runner uses a normal checkout and its own temporary Cargo target. The software producer and its fixture/package consumers share
their source checkout scope and use the pinned Ubuntu 26.04 image that matched
the measured software baseline. Rust host-program fixtures use the qualified
Ubuntu 24.04 runner explicitly; changing its distribution is a separate
validation step. The installed reader checks exact old/current bytes from a tiny
synthetic store.
The Worker job checks shared `tos-web-rules` WASM contracts with the matching
`wasm-bindgen` CLI verified against its pinned release digest.
Browser/Worker bundle installation, public access and larger runtime profiles
remain subject to later gates.

Software producer/consumer jobs and Rust runners share one resource-profile
script and diagnostics route. Software profiles identify the job; Rust profiles
identify the matrix group. The profile records `os.availableParallelism()`, the
process CPU affinity, the cgroup CPU quota, host available memory and cgroup
memory limit/headroom. Cargo uses four build jobs only when the runner confirms
at least four CPUs and 12 GiB of available memory across the visible cgroup v2 hierarchy; otherwise
it uses at most two, lowering to one when fewer than two effective CPUs or
less than 6 GiB of measured memory are available. The native Growth pool uses
that same selected count, exported as `TOS_GROWTH_JOBS` and recorded beside
`cargo_build_jobs` in the resource profile. Its one-to-four worker bound preserves
the per-class process, assertion counts, deadlines and descendant custody; all
workers join before later Cargo commands can rebuild their products. Increasing
concurrency trades simultaneous resource use for elapsed time; it does not
remove compilation targets or test scenarios. An absent quota at the
verified hierarchy root is recorded as unbounded. If the mount hides ancestors
or the cgroup capacity is otherwise unknown, four jobs are not enabled. Resource
JSON and Cargo timing reports are uploaded under unique run and attempt names,
using the software job or Rust matrix group for separation, including when a
software check or Rust lane fails. The cgroup `cpu.stat` snapshots bracket the
measured validation work but can include work charged to the runner cgroup
outside it. `memory.peak` is recorded before and after
without resetting the job cgroup, so its high-watermark may include setup that
ran earlier in that job and is not a lane-only maximum. These artifacts explain
cost and limits; validation, product identity and release use their own evidence.

PR and `main` checks use the same rules. `workflow_dispatch` explicitly runs the
full release suite, as does the local `tos-release-check --repo-root "$PWD"` command
plus the browser and Worker routes above. A documentation-only green check is
not an installable release artifact: run the full release route when publishing
software, even when the last change was documentation.

When software is selected, `software_package` uploads a provisional archive and
sidecar. After the required gate accepts all selected work and verifies both
reported digests, it uploads `tree-of-sophia-software.zip` and its digest
manifest as the qualified artifact.
It contains program code, API contracts and static schemas;
`data_included` is false. Production activation, tags and public releases require their intended scope
and authorization. Standalone ToS software follows this repository's release
route independently of AbyssOS helpers.

## Local native owner-command delivery

Source mutations retain an owner-scoped invocation route. The existing software
archive can deliver their executables together with access, the schema worker and
the three compiler-free ops entries using the optional fixed command cohort
documented in access/README.md. Access-only archives remain supported. Archive
installation grants no write authority and installs no invocation/config files.
For separately prepared local products, the existing Cargo installation route
also remains available from an exact reviewed checkout:

```sh
owner_prefix=/absolute/fresh-owner-prefix
cargo +1.98.1 install --debug --locked --offline --path rust/crates/tos-command \
  --bin tos-native-owner-command --root "$owner_prefix"
cargo +1.98.1 install --debug --locked --offline --path rust/crates/tos-validation \
  --bin tos-schema-worker --root "$owner_prefix"
sha256sum "$owner_prefix/bin/tos-native-owner-command" "$owner_prefix/bin/tos-schema-worker"
```

Preparation needs its own admitted storage/process budget. Keep the exact source,
lock, toolchain and both resulting product identities with the owner receipt;
an executable found on PATH is not an authorization or a matching worker proof.
The complete historical `foundation` audit is available from the installed
`tos-research foundation` entry. The full software cohort builds that executable
separately with `--no-default-features --features research-tools`, preserving the ordinary reader's
feature set. A standalone owner build can instead select `--features research`.
Ordinary selected-source validation
does not compile the laboratory and gold-set implementations; requesting a full
audit from that build returns an explicit refusal before source capture.
The owner supplies a protected, user-owned `0600` invocation file and protected
owner config, with absolute `native_executable` and `schema_worker.absolute_path`
from this prefix and their exact SHA digests. The existing invocation also binds
owned corpus store/source revision, software capture/restored root and selection,
software components and finite budgets. Claim/Item profiles retain explicit
`original_source_revision`; Alignment retains `owner_context`. These existing
profiles remain supported. The prepared common dispatcher profile
`tos_local_native_source_invocation_v1` binds both `original_source_revision` and
`owner_context` (null only for an unused field), plus `assessment_schema_worker`
(null unless the selected signing operation requires that worker). Required
worker bindings retain exact executable custody; request content cannot select
a worker, owner config or invocation path. Family-specific profiles and
authorized operations belong to the command owner.

The portable installed Rust client consumes the selected owner request on
stdin without requiring this checkout or a Python runtime:

```sh
/absolute/prefix/bin/tos-native-owner-command source-commands \
  --invocation /absolute/protected-native-invocation.json < /absolute/request.json
```

Discover the packaged implementation grammar without source or owner access:

```sh
/absolute/prefix/bin/tos-native-owner-command source-commands --discover
/absolute/prefix/bin/tos-native-owner-command source-commands --discover --handler native-work-expression
```

CLI discovery and HTTP `GET /commands/catalog` use the same packaged descriptor.
Discovery grants no authority; the HTTP route retains its existing authentication.

The optional Owner software role delivers this entry and the packaged
`access/contracts/source-commands.v1.json` input/issuer contract. The local
account that owns the selected source supplies its protected policy files;
request transport does not manufacture their principal, authority, allowed
operations or expiry. Existing native family `describe`, `prepare` and mutation
requests use their unchanged typed grammar and independent current-use checks.
A Host Rust private-stage issuer is a separate explicit resource boundary when
needed by the selected receiver, not a source-field authority.

The installed executable also accepts `--invocation ABSOLUTE_FILE` directly.
Both routes must retain the same selected owner/source/rights/recovery and worker
custody checks. Installing products does not construct an invocation, authorize a
mutation, select a production corpus or switch a running cohort. The normal
mutation dispatcher uses the protected native invocation and fails closed when
it is missing. Source preparation is distinct from composition, installed
default availability and the final cohort switch.

## Registry source-contract changes

Semantic definition edits start in `ToS/doctrine/semantic-interchange/definitions/`.
Assemble and replace the complete flat compatibility registry pair, then run
`tos-definition-tree check-compatibility ToS/doctrine/semantic-interchange/definitions ToS/doctrine/semantic-interchange`.
The software workflow enforces this deterministic generated-pair check; it does
not accept new semantic meaning. Historical raw bytes remain in the pinned
migration baseline; parsed equality does not imply historical byte equality.

An authored semantic-registry change uses the independent
`semantic_registry_transition` source lane. Select the full pre-change commit
and run `tos-ops-mechanics-plan --repo-root ABS --semantic-registry-transition
--baseline-commit FULL_COMMIT_OID --json`, or supply
`TOS_SEMANTIC_REGISTRY_BASELINE_COMMIT` to the named validation lane. Retain
that baseline and the comparison result with the source review. The owning
[registry contract](../ToS/doctrine/semantic-interchange/README.md) specifies
version advances, retained schema routes and semantic review.

A first introduction additionally requires explicit
`--allow-initial-introduction` and complete baseline ancestry establishing
the absence of earlier registries, contracts and the declared-profile reader.
The validator verifies those conditions. Software CI and this source-contract
check retain separate results and scopes.

## Data and corpus operations

Select data explicitly through `TOS_DATA_ROOT` or `--root`; the reader does not
search the current working directory or sibling repositories. Existing
`TOS_DATA_ROOT` selects a dataset; `TOS_RELEASE_ROOT` selects a managed release
pair. The former `TOS_ROOT` and `AOA_TOS_ROOT` aliases have been removed.
Code-owned API schemas come from the software. The public research site is built
and published separately; UI changes do not require rebuilding a compatible query store.

Corpus identity, provenance, fixity, rights, review and admission remain with
`ToS/` owners. Changing a source record requires its affected owner validation;
passing software CI does not admit that record or publish it. Full dataset
coverage tests are marked `data_release` and require a separately selected
`TOS_DATA_ROOT`. They do not run as software tests.

The source-to-reader operation is explicit:

1. Prepare a `tos_corpus_batch_v1` manifest naming the exact base revision,
   validator identity, source bytes/modes and any explicit retirements.
2. Run `tos-native-owner-command corpus-admit` with explicit `--store`,
   `--batch`, `--input-root`, `--grammar-root` and protected `--invocation`
   paths. Historical capture and payload custody use their explicit options
   when selected. A rejected batch leaves the accepted pointer unchanged.
   General record/claim batches currently run a conservative full source audit;
   only the verified retirement transition has a scoped fast path.
3. Produce a managed native Original candidate with
   `tos-native-owner-command corpus-build < REQUEST_JSON` and the
   `tos_native_corpus_build_request_v1` schema. The request names the exact
   immutable corpus store and revision, a separately selected, digest-bound
   software capture and restored root, its Git commit/tree and component
   selection, and the exact schema-worker path and digest. `mode: build`
   composes the six fixed source runtime products and invokes the native data
   writer; it writes fresh `data_directory` and private release-candidate
   directories under the selected persistent store and does not move a release
   pointer.
4. For parity, send the same source, software and worker selection in `mode:
   check` with an absolute `comparison_root`. This recomposes and compares the
   exact six products without a persistent write. Submit a successful build's
   private pair to the ManagedRelease owner for full pair compatibility and
   selection. A producer candidate is not an installed or published release.

Bulk source revisions and their historical evidence use permanent local
storage and permitted private Cloudflare R2 backups with verified restore.
Curated authored sources remain Git-backed; generated catalogs and projections
are not Git companions. Preserve exact old commits/locators before retiring
tracking. Payload custody remains permanent local plus its permitted private
R2 copy; local-only records gain no upload or public rights. No history rewrite
or deletion of unique corpus evidence is part of release.

## Integration and historical audits

ToS builds and verifies source-return and stats exports from its own selected
source/data revision, without consumer source code, Python environments or
services. See `kag/README.md` and `stats/README.md`. Consumers import those
artifacts and own indexing, composition, trust and admission on their side.
Consumer release identities and currentness do not gate a ToS software release.
TOS-D-0072 supersedes the former provider-pin/action-fetch requirements, including
TOS-D-0066; historical decision commands are not current release prerequisites.

The former full repository aggregate is retired. Select the affected source,
data or external integration operation directly; individual owner procedures
remain available through `tos-validation-lanes`. No combined audit of
corpus, KAG, statistics and documentation currentness owns release permission.

Historical v0.5.0 provider release identities remain in `CHANGELOG.md`:
`aoa-stats@v0.2.0` (`88ff38b1b38eef939f2c5b4541cbe8363a05fc8d`) and
`aoa-kag@v0.5.0` (`f46f146cc79a26fa81ad0f400b9c5774df293e57`). The later KAG
source pin `14ee1e33e43749d23c557b3ef526eca7edb36196` is not a retagged release
or a current software CI dependency. AbyssOS consumer admission remains with
its own owner when that integration is explicitly selected.

Public site deployment and cloud retirement remain separately operated. Local preparation,
fixture tests and a validated software artifact do not authorize activation.
