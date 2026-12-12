//! Candidate for the maintained software CI selector and required gate.
//! It selects checks; it cannot run them or accept a release.

use crate::executor::{self, Limits};
use serde::Serialize;
use serde_json::Value;
use std::io;
use std::path::Path;
use std::sync::atomic::{AtomicI32, Ordering};
use std::time::{Duration, Instant};

const MAX_PATH_BYTES: usize = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES: usize = 64 * 1024 * 1024;
const MODES: [&str; 4] = ["none", "browser", "reader", "full"];

fn invalid(message: impl Into<String>) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, message.into())
}

#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct Selection {
    pub schema_version: u8,
    pub software_mode: &'static str,
    pub worker: bool,
    pub rust: bool,
    pub julia: bool,
    pub changed_paths: Vec<String>,
    pub forced_full: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub validated_tree: Option<String>,
}

/// The ordered path rules are the maintained software selector, including
/// unknown/shared sources and empty selection requiring all checks.
pub fn select(paths: Vec<String>, force_full: bool) -> io::Result<Selection> {
    select_checked(paths, force_full, || Ok(()))
}

// PurePosixPath drops empty and '.' components; backslash is literal.
// Borrow components so a slash-heavy path cannot allocate another Vec.
fn path_components(path: &str) -> io::Result<(&str, usize)> {
    if path.is_empty() || path.starts_with('/') || path.contains('\n') || path.contains('\0') {
        return Err(invalid(format!("invalid Git path: {path:?}")));
    }
    let (mut name, mut count) = ("", 0usize);
    for part in path.split('/').filter(|p| !p.is_empty() && *p != ".") {
        if part == ".." {
            return Err(invalid(format!("invalid Git path: {path:?}")));
        }
        name = part;
        count += 1;
    }
    Ok((name, count))
}

fn retained_path_bytes(bytes: usize, capacity: usize) -> io::Result<usize> {
    capacity
        .checked_mul(std::mem::size_of::<String>())
        .and_then(|slots| slots.checked_add(bytes))
        .filter(|total| *total <= MAX_TOTAL_BYTES)
        .ok_or_else(|| invalid("software CI retained-path byte budget exceeded"))
}

fn select_checked(
    mut paths: Vec<String>,
    force_full: bool,
    mut check: impl FnMut() -> io::Result<()>,
) -> io::Result<Selection> {
    check()?;
    // Bound the complete NUL-framed input before deduplication. Cardinality is
    // not a proxy for work: small migrations may contain many short paths.
    paths
        .iter()
        .try_fold(0usize, |n, p| n.checked_add(p.len())?.checked_add(1))
        .filter(|n| *n <= MAX_PATH_BYTES)
        .ok_or_else(|| invalid("software CI changed-path budget exceeded"))?;
    // The caller owns any allocations made before entering this API. Bound
    // the actual retained String capacities as well as the Vec's slots.
    let string_bytes = paths
        .iter()
        .try_fold(0usize, |n, p| n.checked_add(p.capacity()))
        .ok_or_else(|| invalid("software CI retained-path byte overflow"))?;
    retained_path_bytes(string_bytes, paths.capacity())?;
    paths.sort_unstable();
    paths.dedup();
    check()?;
    let (mut mode, mut worker, mut rust, mut julia) = (0usize, false, false, false);
    for path in &paths {
        check()?;
        let (name, components) = path_components(path)?;
        let suffix = name
            .rsplit_once('.')
            .filter(|(stem, tail)| stem.chars().any(|c| c != '.') && !tail.is_empty())
            .map(|(_, tail)| tail);
        // Source/Questbook text, including fixtures and deleted inputs, keeps
        // the complete Rust consumer lane. The separate browser and Worker
        // programs do not consume these bytes.
        if suffix == Some("md")
            && (path.starts_with("ToS/")
                || path == "QUESTBOOK.md"
                || path.starts_with("quests/")
                || path == "mechanics/questbook/README.md"
                // Retain deleted-input selection until all supported branch
                // bases include the Questbook integration-guide migration.
                || path
                    == "mechanics/questbook/parts/obligation-boundary/docs/QUESTBOOK_TOS_INTEGRATION.md")
        {
            rust = true;
            continue;
        }
        let fixture = path
            .split('/')
            .any(|part| matches!(part, "fixture" | "fixtures" | "testdata"));
        // Research replays a pinned historical cohort. Editing today's Tree
        // does not change that input. Keep unknown module paths conservative.
        let julia_input = path.starts_with("polyglot-modules/julia/")
            || path.starts_with("polyglot-modules/studies/representation-loss/");
        if suffix == Some("md") && !fixture {
            let owner_docs = components == 1
                || julia_input
                || (components == 2 && path.starts_with("polyglot-modules/"))
                || [
                    "docs/",
                    "access/",
                    ".agents/",
                    ".github/",
                    "mechanics/",
                    "kag/",
                    "memo/",
                    "stats/",
                    "evals/",
                    "manifests/",
                    "scripts/",
                    "bonsai/",
                ]
                .iter()
                .any(|prefix| path.starts_with(prefix))
                || (path.starts_with("rust/")
                    && !path.contains("/src/")
                    && !path.contains("/tests/"))
                || (path.starts_with("tests/")
                    && matches!(name, "AGENTS.md" | "README.md" | "VALIDATION.md"));
            if owner_docs {
                continue;
            }
        }
        if julia_input {
            julia = true;
            continue;
        }
        if path.starts_with("polyglot-modules/")
            || matches!(
                path.as_str(),
                ".github/workflows/repo-validation.yml"
                    | "rust/crates/tos-ops-mechanics-plan/src/software_ci.rs"
                    | "rust/crates/tos-ops-mechanics-plan/src/software_ci_main.rs"
            )
        {
            julia = true;
        }
        if path.starts_with("rust/crates/tos-reader/src/") && suffix == Some("rs") {
            // This leaf binary depends only on storage/foundation crates and has
            // no browser or access-service consumer. The Rust job retains its
            // native tests and isolated install; shared inputs still select both.
            rust = true;
        } else if matches!(
            path.as_str(),
            "Cargo.toml" | "Cargo.lock" | "rust-toolchain.toml"
        ) || path.starts_with("rust/")
            || path.starts_with("tests/conformance/rust/")
        {
            rust = true;
            mode = mode.max(1);
        } else if path.starts_with("access/deploy/cloudflare-worker/") {
            worker = true;
        } else if path.starts_with("access/web/")
            || path.starts_with("access/e2e/")
            || path.starts_with("bonsai/")
        {
            // A stand's bonsai is read only by the browser build and its tests,
            // which also check the bonsai's export against the Tree's contracts.
            mode = mode.max(1);
        } else if path.starts_with("access/tests/fixtures/") {
            // Native conformance and crate tests consume these retained fixtures.
            mode = mode.max(2);
            rust = true;
        } else {
            (mode, worker, rust) = (3, true, true);
        }
    }
    let forced_full = force_full || paths.is_empty();
    if forced_full {
        (mode, worker, rust, julia) = (3, true, true, true);
    }
    Ok(Selection {
        schema_version: 4,
        software_mode: MODES[mode],
        worker,
        rust,
        julia,
        changed_paths: paths,
        forced_full,
        validated_tree: None,
    })
}

/// The workflow supplies a tree only after verifying a completed merged-PR run.
/// Check that tree against this actual checkout; keep full runs.
pub fn reuse_validated_tree(
    root: &Path,
    selection: &mut Selection,
    tree: &str,
    cancel: &AtomicI32,
) -> io::Result<()> {
    if tree.len() != 40
        || !tree
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
    {
        return Err(invalid(
            "validated tree must be a lowercase SHA-1 object ID",
        ));
    }
    if selection.forced_full {
        return Ok(());
    }
    let mut budget = Budget {
        deadline: Instant::now() + Duration::from_secs(10),
        bytes: 0,
        cancel,
    };
    let (code, actual) = budget.git(root, &["rev-parse", "--verify", "HEAD^{tree}"], 64)?;
    if code == 0 && std::str::from_utf8(&actual).is_ok_and(|actual| actual.trim() == tree) {
        selection.software_mode = "none";
        selection.worker = false;
        selection.rust = false;
        selection.julia = false;
        selection.validated_tree = Some(tree.to_owned());
    }
    Ok(())
}

/// Failure/cancellation/missing and unexpected skipping are never accepted.
pub fn gate(needs: &Value) -> io::Result<()> {
    let plan = needs.get("plan");
    if plan.and_then(|p| p.get("result")).and_then(Value::as_str) != Some("success") {
        return Err(invalid(
            "check selection or AGENTS.md size validation did not succeed",
        ));
    }
    let outputs = plan.and_then(|p| p.get("outputs"));
    let mode = outputs
        .and_then(|o| o.get("software_mode"))
        .and_then(Value::as_str);
    let worker = outputs
        .and_then(|o| o.get("worker"))
        .and_then(Value::as_str);
    let rust = outputs.and_then(|o| o.get("rust")).and_then(Value::as_str);
    let julia = outputs.and_then(|o| o.get("julia")).and_then(Value::as_str);
    if !mode.is_some_and(|m| MODES.contains(&m))
        || !matches!(worker, Some("true" | "false"))
        || !matches!(rust, Some("true" | "false"))
        || !matches!(julia, Some("true" | "false"))
    {
        return Err(invalid("missing or invalid check selection"));
    }
    for (job, required) in [
        ("software_prepare", mode != Some("none")),
        ("software", mode != Some("none")),
        ("software_package", mode != Some("none")),
        ("worker", worker == Some("true")),
        ("rust", rust == Some("true")),
        ("postgres", rust == Some("true")),
        ("julia", julia == Some("true")),
    ] {
        let expected = if required { "success" } else { "skipped" };
        if needs
            .get(job)
            .and_then(|j| j.get("result"))
            .and_then(Value::as_str)
            != Some(expected)
        {
            return Err(invalid(format!("{job}: expected {expected}")));
        }
    }
    Ok(())
}

struct Budget<'a> {
    deadline: Instant,
    bytes: usize,
    cancel: &'a AtomicI32,
}
impl Budget<'_> {
    fn charge(&mut self, bytes: usize) -> io::Result<()> {
        if self.cancel.load(Ordering::Relaxed) != 0 {
            return Err(invalid("software CI cancelled"));
        }
        self.bytes = self
            .bytes
            .checked_add(bytes)
            .ok_or_else(|| invalid("CI byte overflow"))?;
        if self.bytes > MAX_TOTAL_BYTES {
            return Err(invalid("software CI aggregate input budget exceeded"));
        }
        if Instant::now() >= self.deadline {
            return Err(invalid("software CI whole wall deadline"));
        }
        Ok(())
    }
    fn git(&mut self, root: &Path, parts: &[&str], cap: usize) -> io::Result<(i32, Vec<u8>)> {
        self.charge(0)?;
        let wall = self.deadline.saturating_duration_since(Instant::now());
        let argv = std::iter::once("git")
            .chain(parts.iter().copied())
            .map(str::to_owned)
            .collect();
        let (code, stdout, stderr) = executor::capture_ci_git(
            root,
            argv,
            Limits {
                command_wall: wall.min(Duration::from_secs(30)),
                lane_wall: wall,
                cleanup_grace: Duration::from_secs(1),
                output_bytes: cap.min(MAX_TOTAL_BYTES - self.bytes),
            },
            self.cancel,
        )?;
        self.charge(stdout.len() + stderr.len())?;
        Ok((code, stdout))
    }
}

fn decode_paths(
    bytes: &[u8],
    input_capacity: usize,
    mut check: impl FnMut() -> io::Result<()>,
) -> io::Result<Vec<String>> {
    check()?;
    if bytes.len() > MAX_PATH_BYTES || input_capacity < bytes.len() {
        return Err(invalid("software CI changed-path budget exceeded"));
    }
    if !bytes.is_empty() && bytes.last() != Some(&0) {
        return Err(invalid("Git changed paths lack the final NUL delimiter"));
    }
    let text = std::str::from_utf8(bytes).map_err(|e| invalid(e.to_string()))?;
    // Preflight every borrowed record before creating the output Vec or any
    // String buffer. Keep the live Git capture in the simultaneous cost model.
    // Allocator bookkeeping/RSS are not claimed to equal these capacities.
    let (mut count, mut string_bytes) = (0usize, 0usize);
    for path in text.split_terminator('\0') {
        check()?;
        path_components(path)?;
        count = count
            .checked_add(1)
            .ok_or_else(|| invalid("CI path layout overflow"))?;
        string_bytes = string_bytes
            .checked_add(path.len())
            .ok_or_else(|| invalid("CI path layout overflow"))?;
    }
    retained_path_bytes(string_bytes, count)?
        .checked_add(input_capacity)
        .filter(|total| *total <= MAX_TOTAL_BYTES)
        .ok_or_else(|| invalid("software CI live-path byte budget exceeded"))?;
    check()?;
    let mut paths = Vec::new();
    paths
        .try_reserve_exact(count)
        .map_err(|error| invalid(format!("CI path reservation failed: {error}")))?;
    // try_reserve_exact may report more capacity than requested. Recheck it
    // before allocating the per-path String buffers; never grow by push.
    retained_path_bytes(string_bytes, paths.capacity())?
        .checked_add(input_capacity)
        .filter(|total| *total <= MAX_TOTAL_BYTES)
        .ok_or_else(|| invalid("software CI live-path byte budget exceeded"))?;
    let mut actual_string_bytes = 0usize;
    for path in text.split_terminator('\0') {
        check()?;
        let mut owned = String::new();
        owned
            .try_reserve_exact(path.len())
            .map_err(|error| invalid(format!("CI path string reservation failed: {error}")))?;
        actual_string_bytes = actual_string_bytes
            .checked_add(owned.capacity())
            .ok_or_else(|| invalid("CI path layout overflow"))?;
        retained_path_bytes(actual_string_bytes, paths.capacity())?
            .checked_add(input_capacity)
            .filter(|total| *total <= MAX_TOTAL_BYTES)
            .ok_or_else(|| invalid("software CI live-path byte budget exceeded"))?;
        owned.push_str(path);
        paths.push(owned);
    }
    Ok(paths)
}

/// Actual Git path selection.
/// No rename detection: deletion and addition both influence the final mode.
pub fn plan(
    root: &Path,
    base: &str,
    force_full: bool,
    cancel: &AtomicI32,
) -> io::Result<Selection> {
    if base.is_empty() || base.starts_with('-') || base.len() > 4096 || base.contains('\0') {
        return Err(invalid("invalid base ref"));
    }
    let mut budget = Budget {
        deadline: Instant::now() + Duration::from_secs(120),
        bytes: 0,
        cancel,
    };
    let (code, bytes) = budget.git(
        root,
        &["diff", "--name-only", "--no-renames", "-z", base, "HEAD"],
        MAX_PATH_BYTES,
    )?;
    if code != 0 {
        return Err(invalid(format!(
            "Git changed-path selection failed with exit code {code}"
        )));
    }
    let paths = decode_paths(&bytes, bytes.capacity(), || budget.charge(0))?;
    select_checked(paths, force_full, || budget.charge(0))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn research_uses_its_own_job_and_preserves_mixed_consumers() {
        let choose = |paths: &[&str]| {
            let s = select(paths.iter().map(|p| (*p).to_owned()).collect(), false).unwrap();
            (s.software_mode, s.worker, s.rust, s.julia)
        };
        let code = "polyglot-modules/julia/ProjectionWitnesses/src/ProjectionWitnesses.jl";
        let study = "polyglot-modules/studies/representation-loss/v1.toml";
        assert_eq!(choose(&[code]), ("none", false, false, true));
        assert_eq!(
            choose(&[study, "bonsai/a.json"]),
            ("browser", false, false, true)
        );
        assert_eq!(
            choose(&["polyglot-modules/julia/README.md"]),
            ("none", false, false, false)
        );
        assert_eq!(
            choose(&["polyglot-modules/other/task"]),
            ("full", true, true, true)
        );
        assert_eq!(
            choose(&["ToS/canon/edges.csv"]),
            ("full", true, true, false)
        );
    }

    #[test]
    fn path_cardinality_is_bounded_by_bytes_and_all_paths_select_checks() {
        for count in [4095, 4096, 4097, 10_000] {
            let mut paths = (0..count)
                .map(|n| format!("access/web/fixture-{n:05}.ts"))
                .collect::<Vec<_>>();
            let browser = select(paths.clone(), false).unwrap();
            assert_eq!(browser.changed_paths.len(), count);
            assert_eq!(
                (browser.software_mode, browser.worker, browser.rust),
                ("browser", false, false)
            );
            paths.push("zz-shared-contract.json".into());
            let all = select(paths, false).unwrap();
            assert_eq!(all.changed_paths.len(), count + 1);
            assert_eq!(
                (all.software_mode, all.worker, all.rust),
                ("full", true, true)
            );
            let mut invalid = all.changed_paths;
            invalid.push("zz/../escape".into());
            assert!(select(invalid, true).is_err());
        }
    }

    #[test]
    fn duplicate_paths_cannot_hide_work_or_bypass_input_budgets() {
        let mut paths = vec!["access/web/main.ts".to_owned(); 5000];
        paths.push("access/deploy/cloudflare-worker/src/public-research-entry.ts".into());
        let result = select(paths, false).unwrap();
        assert_eq!(result.changed_paths.len(), 2);
        assert_eq!(
            (result.software_mode, result.worker, result.rust),
            ("browser", true, false)
        );
        let duplicate = "x".repeat(MAX_PATH_BYTES / 8);
        assert!(select(vec![duplicate; 8], true).is_err());
        assert!(retained_path_bytes(0, usize::MAX).is_err());
        assert!(retained_path_bytes(MAX_TOTAL_BYTES, 1).is_err());
        let exact = "x".repeat(MAX_PATH_BYTES - 1);
        assert!(select(vec![exact], true).is_ok());
        assert!(select(vec!["x".repeat(MAX_PATH_BYTES)], true).is_err());
        assert!(
            decode_paths(&vec![b'x'; MAX_PATH_BYTES + 1], MAX_PATH_BYTES + 1, || Ok(
                ()
            ))
            .is_err()
        );
    }

    #[test]
    fn path_decode_and_full_selection_keep_refusal_and_cancellation() {
        assert!(decode_paths(b"unterminated", b"unterminated".len(), || Ok(())).is_err());
        assert!(decode_paths(b"one\0\0", b"one\0\0".len(), || Ok(())).is_err());
        assert!(decode_paths(b"one\0\xff\0", b"one\0\xff\0".len(), || Ok(())).is_err());
        let paths = decode_paths(b"one\0one\0", b"one\0one\0".len(), || Ok(())).unwrap();
        assert_eq!(select(paths, true).unwrap().changed_paths, vec!["one"]);
        for path in ["", "a\0b", "/absolute", "a/../b", "a\nb"] {
            assert!(select(vec![path.into()], true).is_err());
        }
        assert!(decode_paths(b"one\0", b"one\0".len(), || Err(invalid("cancelled"))).is_err());
        let mut checks = 0;
        assert!(
            select_checked(vec!["access/web/main.ts".into()], true, || {
                checks += 1;
                if checks >= 3 {
                    Err(invalid("cancelled during selection"))
                } else {
                    Ok(())
                }
            })
            .is_err()
        );
        let cancel = AtomicI32::new(1);
        let mut budget = Budget {
            deadline: Instant::now() + Duration::from_secs(1),
            bytes: 0,
            cancel: &cancel,
        };
        assert!(budget.charge(0).is_err());
        cancel.store(0, Ordering::Relaxed);
        budget.deadline = Instant::now();
        assert!(budget.charge(0).is_err());
        budget.deadline = Instant::now() + Duration::from_secs(1);
        budget.bytes = MAX_TOTAL_BYTES;
        assert!(budget.charge(1).is_err());
    }

    #[test]
    fn repository_wide_changes_keep_late_surfaces_and_byte_bounds() {
        // Preserve the cleanup owner's mixed-surface regression, while replacing
        // its arbitrary16384 ceiling with the same byte-based admission law.
        let mut paths = (0..4_401)
            .map(|index| format!("docs/history/{index}.md"))
            .collect::<Vec<_>>();
        paths.extend([
            "rust/crates/tos-reader/src/main.rs".into(),
            "access/deploy/cloudflare-worker/src/public-research-entry.ts".into(),
            "access/web/src/main.ts".into(),
        ]);
        let result = select(paths.clone(), false).unwrap();
        paths.sort_unstable();
        assert_eq!(result.changed_paths, paths);
        assert_eq!(
            (result.software_mode, result.worker, result.rust),
            ("browser", true, true)
        );
        let more_than_old_limit = (0..16_385)
            .map(|index| format!("docs/history/{index}.md"))
            .collect();
        let docs = select(more_than_old_limit, false).unwrap();
        assert_eq!(docs.changed_paths.len(), 16_385);
        assert_eq!(
            (docs.software_mode, docs.worker, docs.rust),
            ("none", false, false)
        );
    }

    #[test]
    fn decode_preflights_live_storage_before_reserving_path_buffers() {
        assert!(decode_paths(b"a\0", MAX_TOTAL_BYTES, || Ok(())).is_err());
        assert!(decode_paths(b"a\0", 1, || Ok(())).is_err());
        let raw = "a\0".repeat(20_000);
        let mut checks = 0;
        assert!(
            decode_paths(raw.as_bytes(), raw.len(), || {
                checks += 1;
                if checks == 10_000 {
                    Err(invalid("cancel during preflight"))
                } else {
                    Ok(())
                }
            })
            .is_err()
        );
        let decoded = decode_paths(raw.as_bytes(), raw.len(), || Ok(())).unwrap();
        assert_eq!(decoded.len(), 20_000);
        let retained_strings = decoded.iter().map(String::capacity).sum();
        assert!(
            retained_path_bytes(retained_strings, decoded.capacity()).unwrap() + raw.len()
                <= MAX_TOTAL_BYTES
        );
        assert_eq!(select(decoded, false).unwrap().changed_paths, vec!["a"]);
        let mut oversized = String::new();
        oversized.try_reserve_exact(MAX_TOTAL_BYTES).unwrap();
        oversized.push('a');
        assert!(select(vec![oversized], false).is_err());
    }

    #[test]
    fn documentation_selection_keeps_source_consumers() {
        for (paths, mode, rust) in [
            (vec!["AGENTS.md", "mechanics/README.md"], "none", false),
            (vec!["ToS/AGENTS.md"], "none", true),
            (vec!["ToS/doctrine/README.md", "QUESTBOOK.md"], "none", true),
            (vec!["mechanics/questbook/README.md"], "none", true),
            (
                vec!["AGENTS.md", "new-unclassified/input.xyz"],
                "full",
                true,
            ),
            (vec!["unknown/README.md"], "full", true),
            (
                vec!["rust/crates/tos-access/tests/fixtures/README.md"],
                "browser",
                true,
            ),
        ] {
            let result = select(paths.into_iter().map(str::to_owned).collect(), false).unwrap();
            assert_eq!((result.software_mode, result.rust), (mode, rust));
            assert_eq!(result.worker, mode == "full");
        }
    }

    #[test]
    fn omission_requires_a_known_surface_and_gate_requires_every_job() {
        // Reject option-shaped refs before any Git reader or filesystem call.
        assert!(
            plan(
                Path::new("/"),
                "--output=foreign",
                false,
                &AtomicI32::new(0)
            )
            .is_err()
        );
        for (paths, mode, worker, rust) in [
            (vec!["README.md", "docs/RELEASING.md"], "none", false, false),
            (vec!["access/web/src/Graph.tsx"], "browser", false, false),
            (vec!["access/e2e/test_webmcp.mjs"], "browser", false, false),
            (
                vec!["bonsai/antiquity/chronology.json", "bonsai/lib/time.mjs"],
                "browser",
                false,
                false,
            ),
            (
                vec!["access/tests/fixtures/knowledge-contract/temporal-jenseits-date.json"],
                "reader",
                false,
                true,
            ),
            (
                vec!["rust/crates/tos-access/src/software_archive.rs"],
                "browser",
                false,
                true,
            ),
            (
                vec!["access/deploy/cloudflare-worker/src/public-research-entry.ts"],
                "none",
                true,
                false,
            ),
            (
                vec!["rust/crates/tos-foundation/src/lib.rs"],
                "browser",
                false,
                true,
            ),
            (
                vec!["rust/crates/tos-reader/src/main.rs"],
                "none",
                false,
                true,
            ),
            (
                vec![
                    "rust/crates/tos-reader/src/main.rs",
                    "access/web/src/main.ts",
                ],
                "browser",
                false,
                true,
            ),
            (
                vec!["rust/crates/tos-reader/Cargo.toml"],
                "browser",
                false,
                true,
            ),
            (
                vec!["Cargo.toml", "Cargo.lock", "rust-toolchain.toml"],
                "browser",
                false,
                true,
            ),
            (
                vec![
                    "access/web/package-lock.json",
                    "access/deploy/cloudflare-worker/package.json",
                ],
                "browser",
                true,
                false,
            ),
        ] {
            let result = select(paths.into_iter().map(str::to_owned).collect(), false).unwrap();
            assert_eq!(
                (result.software_mode, result.worker, result.rust),
                (mode, worker, rust)
            );
        }
        for path in [
            "access/contracts/query-store.v1.json",
            "access/profiles/reader.json",
            "requirements-dev.txt",
            "pytest.ini",
            ".github/workflows/repo-validation.yml",
            "scripts/software_ci.py",
            "tests/test_software_ci.py",
            "new-unclassified/input.xyz",
            "...md",
        ] {
            let result = select(vec![path.into()], false).unwrap();
            assert_eq!(
                (result.software_mode, result.worker, result.rust),
                ("full", true, true),
                "{path}"
            );
        }
        assert!(select(Vec::new(), false).unwrap().forced_full);
        assert_eq!(
            select(vec!["README.md".into()], true)
                .unwrap()
                .software_mode,
            "full"
        );
        for path in ["/absolute", "a/../b", "a\nb"] {
            assert!(select(vec![path.into()], false).is_err());
        }
        for (mode, worker, rust, julia) in [
            ("none", false, false, false),
            ("none", false, false, true),
            ("none", false, true, false),
            ("browser", false, false, false),
            ("reader", true, false, false),
            ("full", true, true, true),
            ("none", true, false, false),
        ] {
            let needs = serde_json::json!({"plan":{"result":"success","outputs":{"software_mode":mode,"worker":worker.to_string(),"rust":rust.to_string(),"julia":julia.to_string()}},
                "software_prepare":{"result":if mode=="none" {"skipped"} else {"success"}},
                "software":{"result":if mode=="none" {"skipped"} else {"success"}},
                "software_package":{"result":if mode=="none" {"skipped"} else {"success"}},
                "worker":{"result":if worker {"success"} else {"skipped"}},
                "rust":{"result":if rust {"success"} else {"skipped"}},
                "postgres":{"result":if rust {"success"} else {"skipped"}},
                "julia":{"result":if julia {"success"} else {"skipped"}}});
            gate(&needs).unwrap();
            for job in [
                "plan",
                "software_prepare",
                "software",
                "software_package",
                "worker",
                "rust",
                "postgres",
                "julia",
            ] {
                for failure in [Some("failure"), Some("cancelled"), None] {
                    let mut bad = needs.clone();
                    if let Some(failure) = failure {
                        bad[job]["result"] = failure.into();
                    } else {
                        bad.as_object_mut().unwrap().remove(job);
                    }
                    assert!(gate(&bad).is_err());
                }
            }
        }
    }
}
