#!/usr/bin/env python3
"""Combine a native public-corpus build with its exact prior reader state.

This helper keeps historical manifests and all referenced assets available for
snapshot-pinned citations. It does not assess rights or source accuracy; those
remain bound to the selected packets and their owners.
"""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

from snapshot_files import HEX, output_path, read_regular, require_digest, safe_relative, sha256


def inventory(root: Path) -> dict[str, Path]:
    files = {}
    for path in root.rglob("*"):
        if path.is_symlink():
            raise ValueError(f"symlink in snapshot: {path}")
        if path.is_file():
            files[path.relative_to(root).as_posix()] = path
    return files


def record_asset(claims: dict[str, tuple[str, int]], descriptor: dict, label: str) -> None:
    rel = safe_relative(descriptor.get("path"))
    expected = descriptor.get("sha256")
    size = descriptor.get("bytes")
    if not isinstance(size, int) or isinstance(size, bool) or size < 0:
        raise ValueError(f"invalid byte count for {label}")
    if not isinstance(expected, str) or len(expected) != 64 or any(c not in HEX for c in expected):
        raise ValueError(f"invalid asset SHA-256 for {label}")
    prior = claims.setdefault(rel.as_posix(), (expected, size))
    if prior != (expected, size):
        raise ValueError(f"conflicting asset descriptors for {rel}")


def collect_descriptors(value, claims: dict[str, tuple[str, int]]) -> None:
    if isinstance(value, dict):
        if all(key in value for key in ("path", "sha256", "bytes")):
            record_asset(claims, value, str(value.get("path")))
        for child in value.values():
            collect_descriptors(child, claims)
    elif isinstance(value, list):
        for child in value:
            collect_descriptors(child, claims)


def load_and_check_manifest(
    root: Path,
    rel: str,
    expected_sha: str | None,
    expected_bytes: int | None,
    claims: dict[str, tuple[str, int]],
) -> dict:
    raw = read_regular(root, rel)
    if expected_sha is not None:
        require_digest(raw, expected_sha, rel, expected_bytes)
    manifest = json.loads(raw)
    if (not isinstance(manifest.get("revision"), str) or len(manifest["revision"]) != 64
            or any(c not in HEX for c in manifest["revision"])):
        raise ValueError(f"invalid snapshot revision in {rel}")
    for entry in manifest.get("documents", []):
        descriptor = entry["manifest"]
        record_asset(claims, descriptor, f"document manifest {entry['id']}")
        document_raw = read_regular(root, descriptor["path"])
        require_digest(document_raw, descriptor["sha256"], descriptor["path"], descriptor["bytes"])
        document = json.loads(document_raw)
        if document.get("id") != entry["id"]:
            raise ValueError(f"document identity mismatch: {entry['id']}")
        entry["_document"] = document
        collect_descriptors(document, claims)
    return manifest


def verify_mapping_names(root: Path) -> None:
    mapping_dir = root / "mappings"
    if not mapping_dir.exists():
        return
    if mapping_dir.is_symlink() or not mapping_dir.is_dir():
        raise ValueError("mappings path must be a regular directory")
    for path in mapping_dir.glob("*.json"):
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"invalid mapping file: {path}")
        raw = path.read_bytes()
        if path.stem != sha256(raw):
            raise ValueError(f"content-addressed mapping digest mismatch: {path.name}")


def verify_assets(root: Path, claims: dict[str, tuple[str, int]]) -> None:
    for rel, (expected, size) in claims.items():
        raw = read_regular(root, rel)
        require_digest(raw, expected, rel, size)


def stable_citations(previous: dict, fresh: dict) -> list[dict]:
    previous_docs = {entry["id"]: entry for entry in previous["documents"]}
    fresh_docs = {entry["id"]: entry for entry in fresh["documents"]}
    if not set(previous_docs).issubset(fresh_docs):
        raise ValueError("fresh snapshot removes a previously published work")
    changed = []
    for work_id, old_entry in previous_docs.items():
        old_doc = old_entry["_document"]
        new_doc = fresh_docs[work_id]["_document"]
        old_versions = {item["id"]: item for item in old_doc["versions"]}
        new_versions = {item["id"]: item for item in new_doc["versions"]}
        if not set(old_versions).issubset(new_versions):
            raise ValueError(f"fresh snapshot removes a previously published version: {work_id}")
        for version_id, old_version in old_versions.items():
            new_version = new_versions[version_id]
            old_units = [(item["id"], item["ordinal"]) for item in old_version["units"]]
            new_units = [(item["id"], item["ordinal"]) for item in new_version["units"]]
            if old_units != new_units:
                raise ValueError(f"citation unit IDs or ordinals changed: {work_id}/{version_id}")
            if old_version["revision"] != new_version["revision"]:
                changed.append({
                    "workId": work_id,
                    "versionId": version_id,
                    "oldRevision": old_version["revision"],
                    "newRevision": new_version["revision"],
                    "unitCount": len(old_units),
                })
    return changed


def retained_descriptor(root: Path, revision: str) -> dict:
    rel = f"revisions/{revision}.json"
    raw = read_regular(root, rel)
    return {
        "schema": "tos_public_corpus_retained_manifest_v1",
        "revision": revision,
        "path": rel,
        "sha256": sha256(raw),
        "bytes": len(raw),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--previous-snapshot", required=True, type=Path)
    parser.add_argument("--expected-previous-manifest-sha256", required=True)
    parser.add_argument("--expected-previous-retained-sha256", required=True)
    parser.add_argument("--fresh-build", required=True, type=Path, help="unmodified tos-access public-corpus-build output")
    parser.add_argument("--output", required=True, type=Path, help="fresh merged snapshot directory outside both inputs")
    parser.add_argument("--report", required=True, type=Path, help="external JSON merge receipt")
    args = parser.parse_args()

    previous = args.previous_snapshot.resolve(strict=True)
    fresh = args.fresh_build.resolve(strict=True)
    if not previous.is_dir() or not fresh.is_dir() or previous == fresh:
        raise ValueError("previous and fresh snapshots must be separate directories")
    if previous.is_relative_to(fresh) or fresh.is_relative_to(previous):
        raise ValueError("previous and fresh snapshot directories must not contain one another")
    output = output_path(args.output, (previous, fresh), "output")
    report_path = output_path(args.report, (previous, fresh, output), "report")

    previous_manifest_raw = read_regular(previous, "manifest.json")
    require_digest(previous_manifest_raw, args.expected_previous_manifest_sha256, "previous snapshot manifest")
    previous_retained_raw = read_regular(previous, "retained.json")
    require_digest(previous_retained_raw, args.expected_previous_retained_sha256, "previous retained.json")
    previous_claims: dict[str, tuple[str, int]] = {}
    previous_retained = json.loads(previous_retained_raw)
    if not isinstance(previous_retained.get("manifests"), list):
        raise ValueError("previous retained.json has an invalid shape")
    previous_manifest = load_and_check_manifest(previous, "manifest.json", args.expected_previous_manifest_sha256, len(previous_manifest_raw), previous_claims)
    seen_revisions = {previous_manifest["revision"]}
    retained_files = []
    for descriptor in previous_retained["manifests"]:
        revision = descriptor.get("revision")
        if revision in seen_revisions or descriptor.get("schema") != "tos_public_corpus_retained_manifest_v1":
            raise ValueError(f"invalid or duplicate retained revision: {revision}")
        if descriptor.get("path") != f"revisions/{revision}.json":
            raise ValueError(f"invalid retained manifest path: {revision}")
        seen_revisions.add(revision)
        retained_manifest = load_and_check_manifest(previous, descriptor["path"], descriptor["sha256"], descriptor["bytes"], previous_claims)
        if retained_manifest["revision"] != revision:
            raise ValueError(f"retained manifest identity mismatch: {revision}")
        retained_files.append(descriptor)

    fresh_files = inventory(fresh)
    if "retained.json" in fresh_files or any(path.startswith("revisions/") for path in fresh_files):
        raise ValueError("fresh build already contains retained-snapshot state")
    fresh_claims: dict[str, tuple[str, int]] = {}
    fresh_manifest = load_and_check_manifest(fresh, "manifest.json", None, None, fresh_claims)
    if fresh_manifest["revision"] in seen_revisions:
        raise ValueError("fresh build revision already exists in prior snapshot history")
    verify_assets(previous, previous_claims)
    verify_assets(fresh, fresh_claims)
    verify_mapping_names(previous)
    verify_mapping_names(fresh)
    changed = stable_citations(previous_manifest, fresh_manifest)

    shutil.copytree(fresh, output)
    output_files = inventory(output)
    copied, reused, preserved = [], [], []
    for rel, source in inventory(previous).items():
        if rel in ("manifest.json", "retained.json"):
            continue
        if rel in output_files:
            if source.read_bytes() != output_files[rel].read_bytes():
                raise ValueError(f"content-addressed path collision: {rel}")
            reused.append(rel)
        else:
            destination = output / safe_relative(rel)
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, destination)
            copied.append(rel)
        preserved.append(rel)

    current_revision = previous_manifest["revision"]
    prior_current_path = output / "revisions" / f"{current_revision}.json"
    prior_current_path.parent.mkdir(parents=True, exist_ok=True)
    prior_current_path.write_bytes(previous_manifest_raw)
    retained_files.append(retained_descriptor(output, current_revision))
    (output / "retained.json").write_text(
        json.dumps({"manifests": retained_files}, ensure_ascii=False, indent=2) + "\n"
    )

    # Verify the merged current and every retained manifest's entire asset graph.
    merged_claims: dict[str, tuple[str, int]] = {}
    load_and_check_manifest(output, "manifest.json", None, None, merged_claims)
    merged_retained = json.loads(read_regular(output, "retained.json"))["manifests"]
    for descriptor in merged_retained:
        rel = descriptor["path"]
        retained_manifest = load_and_check_manifest(output, rel, descriptor["sha256"], descriptor["bytes"], merged_claims)
        if retained_manifest["revision"] != descriptor["revision"]:
            raise ValueError(f"merged retained revision mismatch: {descriptor['revision']}")
    verify_assets(output, merged_claims)
    verify_mapping_names(output)
    output_files = inventory(output)
    for rel in preserved:
        if output_files[rel].read_bytes() != (previous / rel).read_bytes():
            raise ValueError(f"previous asset was not preserved exactly: {rel}")

    report = {
        "schema": "tos_public_snapshot_merge_v1",
        "previousRevision": current_revision,
        "newRevision": fresh_manifest["revision"],
        "previousManifestSha256": sha256(previous_manifest_raw),
        "previousRetainedSha256": sha256(previous_retained_raw),
        "previousRetainedSnapshots": len(previous_retained["manifests"]),
        "retainedSnapshotsAfterMerge": len(merged_retained),
        "previousAssetsPreservedExact": len(preserved),
        "previousAssetsCopied": len(copied),
        "previousAssetsReusedByteIdentical": len(reused),
        "referencedAssetsAcrossAllSnapshots": len(merged_claims),
        "worksInNewSnapshot": len(fresh_manifest["documents"]),
        "changedSourceRevisions": changed,
        "citationUnitIDsAndOrdinalsPreserved": True,
        "rightsAssessment": "not performed by this merge; native build binds each selected packet to its rights record",
        "outputFiles": len(output_files),
        "outputBytes": sum(path.stat().st_size for path in output_files.values()),
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(report, ensure_ascii=False))


if __name__ == "__main__":
    main()
