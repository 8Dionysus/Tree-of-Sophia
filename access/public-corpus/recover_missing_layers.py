#!/usr/bin/env python3
"""Stage missing public text layers from an exact prior reader snapshot.

The helper never edits the checkout or published snapshot. It reconstructs a
missing selected text-layer file only when the published work/version/revision
matches the packet digest and every published unit verifies against one
contiguous packet content anchor. All other native-builder inputs are copied
with their declared digest into a fresh external staging directory.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from snapshot_files import HEX, output_path, read_regular, require_digest, safe_relative, sha256


def load_published_documents(snapshot: Path) -> tuple[dict, dict]:
    manifest_raw = read_regular(snapshot, "manifest.json")
    manifest = json.loads(manifest_raw)
    documents = {}
    for entry in manifest["documents"]:
        descriptor = entry["manifest"]
        raw = read_regular(snapshot, descriptor["path"])
        if len(raw) != descriptor["bytes"] or sha256(raw) != descriptor["sha256"]:
            raise ValueError(f"published document manifest digest mismatch: {entry['id']}")
        document = json.loads(raw)
        if document.get("id") != entry["id"] or entry["id"] in documents:
            raise ValueError(f"published work identity mismatch: {entry['id']}")
        documents[entry["id"]] = document
    return manifest, documents


def reconstruct_text_layer(
    snapshot: Path,
    manifest_revision: str,
    document: dict,
    version: dict,
    packet: dict,
    text_layer_ref: str,
    expected_sha: str,
) -> tuple[bytes, dict]:
    """Recover bytes only from an exact published revision and bound anchors."""
    live_version = next((item for item in document["versions"] if item["id"] == version["id"]), None)
    if live_version is None or live_version.get("revision") != expected_sha:
        raise ValueError(f"published revision does not match packet: {version['id']}")

    segmentation_ref = version.get("segmentationRef")
    segmentation = next(
        (item for item in packet["segmentations"] if item["segmentation_id"] == segmentation_ref),
        None,
    )
    order = segmentation.get("ordered_unit_refs") if segmentation else None
    if not isinstance(order, list) or not order or len(set(order)) != len(order):
        raise ValueError(f"invalid packet unit order: {version['id']}")

    live_units = {item["id"]: item for item in live_version["units"]}
    packet_units = {item["unit_id"]: item for item in packet["units"]}
    anchors = {item["anchor_ref"]: item for item in packet["anchors"]}
    if len(live_units) != len(live_version["units"]) or len(packet_units) != len(packet["units"]):
        raise ValueError(f"duplicate published or packet unit ID: {version['id']}")
    if len(anchors) != len(packet["anchors"]):
        raise ValueError(f"duplicate packet anchor ID: {version['id']}")
    if set(order) != set(live_units) or set(order) != set(packet_units):
        raise ValueError(f"packet units do not exactly cover the published version: {version['id']}")

    pages: dict[str, dict] = {}
    parts: list[str] = []
    cursor = 0
    for ordinal, unit_id in enumerate(order, 1):
        meta = live_units[unit_id]
        if meta.get("ordinal") != ordinal:
            raise ValueError(f"published ordinal mismatch: {version['id']} unit {ordinal}")
        page_index = meta.get("page")
        if not isinstance(page_index, int) or isinstance(page_index, bool) or not 0 <= page_index < len(live_version["pages"]):
            raise ValueError(f"published page index invalid: {version['id']} unit {ordinal}")
        page_descriptor = live_version["pages"][page_index]
        page_ref = page_descriptor["path"]
        if page_ref not in pages:
            page_raw = read_regular(snapshot, page_ref)
            if len(page_raw) != page_descriptor["bytes"] or sha256(page_raw) != page_descriptor["sha256"]:
                raise ValueError(f"published page digest mismatch: {version['id']} page {page_index}")
            page = json.loads(page_raw)
            identity = (page.get("documentId"), page.get("versionId"), page.get("revision"))
            expected_identity = (document["id"], version["id"], expected_sha)
            if identity != expected_identity:
                raise ValueError(f"published page identity mismatch: {version['id']} page {page_index}")
            page_units = {item["id"]: item for item in page["units"]}
            if len(page_units) != len(page["units"]):
                raise ValueError(f"duplicate page unit ID: {version['id']} page {page_index}")
            pages[page_ref] = page_units

        published_unit = pages[page_ref].get(unit_id)
        if not published_unit or published_unit.get("ordinal") != ordinal:
            raise ValueError(f"published unit mismatch: {version['id']} unit {ordinal}")
        text = published_unit.get("text")
        if not isinstance(text, str):
            raise ValueError(f"published unit text is not a string: {version['id']} unit {ordinal}")

        packet_unit = packet_units[unit_id]
        anchor_refs = packet_unit.get("ordered_anchor_refs")
        if not isinstance(anchor_refs, list) or len(anchor_refs) != 1:
            raise ValueError(f"unit is not bound to one exact source anchor: {version['id']} unit {ordinal}")
        anchor = anchors.get(anchor_refs[0])
        if not anchor or anchor.get("anchor_role") != "content" or anchor.get("text_layer_ref") != text_layer_ref:
            raise ValueError(f"source anchor identity mismatch: {version['id']} unit {ordinal}")
        selector = anchor.get("selector", {})
        start, end = selector.get("start"), selector.get("end")
        if any(not isinstance(value, int) or isinstance(value, bool) for value in (start, end)):
            raise ValueError(f"source anchor range is invalid: {version['id']} unit {ordinal}")
        if start != cursor or end < start or end - start != len(text):
            raise ValueError(f"source anchors have a gap, overlap or length mismatch: {version['id']} unit {ordinal}")
        require_digest(text.encode("utf-8"), anchor.get("exact_sha256"), f"{version['id']} unit {ordinal}")
        cursor = end
        parts.append(text)

    raw = "".join(parts).encode("utf-8")
    require_digest(raw, expected_sha, f"reconstructed source {version['id']}")
    report = {
        "workId": document["id"],
        "versionId": version["id"],
        "path": text_layer_ref,
        "bytes": len(raw),
        "sha256": expected_sha,
        "unitCount": len(order),
        "pageCount": len(pages),
        "sourceSnapshotRevision": manifest_revision,
        "verification": "published page SHA; exact work/version/revision; ordered unit IDs; one content anchor per unit; contiguous code-point ranges; unit and aggregate SHA",
    }
    return raw, report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-root", required=True, type=Path, help="ToS checkout root")
    parser.add_argument("--published-snapshot", required=True, type=Path, help="verified prior public-corpus snapshot directory")
    parser.add_argument("--expected-manifest-sha256", required=True, help="SHA-256 of the prior snapshot's manifest.json")
    parser.add_argument("--stage-root", required=True, type=Path, help="fresh scratch directory for isolated native-builder inputs")
    parser.add_argument("--report", required=True, type=Path, help="external JSON recovery receipt")
    parser.add_argument("--selection", default="access/public-corpus/selection.v1.json", help="selection path relative to source root")
    args = parser.parse_args()

    source = args.source_root.resolve(strict=True)
    snapshot = args.published_snapshot.resolve(strict=True)
    if source == snapshot or not source.is_dir() or not snapshot.is_dir():
        raise ValueError("source root and published snapshot must be separate directories")
    stage = output_path(args.stage_root, (source, snapshot), "stage root")
    report_path = output_path(args.report, (source, snapshot, stage), "report")

    selection_ref = safe_relative(args.selection).as_posix()
    selection_raw = read_regular(source, selection_ref)
    selection_sha = sha256(selection_raw)
    selection = json.loads(selection_raw)
    snapshot_manifest, published_documents = load_published_documents(snapshot)
    snapshot_manifest_raw = read_regular(snapshot, "manifest.json")
    snapshot_manifest_sha = sha256(snapshot_manifest_raw)
    require_digest(snapshot_manifest_raw, args.expected_manifest_sha256, "published snapshot manifest")

    refs: dict[str, str] = {selection_ref: selection_sha}
    packets = []
    layer_claims: dict[str, str] = {}
    for work in selection["documents"]:
        published_document = published_documents.get(work["id"])
        for field, hash_field in (("mappingsRef", "mappingsSha256"), ("journeysRef", "journeysSha256")):
            if field in work:
                refs[work[field]] = work.get(hash_field, "")
        for version in work["versions"]:
            packet_ref, rights_ref = version["packetRef"], version["rightsRef"]
            packet_raw = read_regular(source, packet_ref)
            rights_raw = read_regular(source, rights_ref)
            require_digest(packet_raw, version["packetSha256"], packet_ref)
            require_digest(rights_raw, version["rightsSha256"], rights_ref)
            packet = json.loads(packet_raw)
            rights = json.loads(rights_raw)
            packet_visibility = packet["rights_and_visibility"]
            if (
                packet["source_layer"].get("visibility") != "public"
                or packet["source_layer"].get("publication_authorized") is not True
                or packet_visibility.get("effective_visibility") != "public"
                or packet_visibility.get("publication_authorized") is not True
                or packet_visibility.get("private_source_used") is not False
                or rights.get("visibility") != "public_payload"
                or rights.get("redistribution_posture") not in ("authorized", "authorized_with_conditions")
            ):
                raise ValueError(f"selected input is not explicitly public and redistribution-authorized: {version['id']}")
            if rights_ref not in packet_visibility.get("rights_record_refs", []):
                raise ValueError(f"rights record is not bound by the source packet: {rights_ref}")
            text_ref = packet["source_layer"].get("text_layer_ref")
            text_sha = packet["source_layer"].get("text_layer_sha256")
            safe_relative(text_ref)
            if not isinstance(text_sha, str) or len(text_sha) != 64 or any(c not in HEX for c in text_sha):
                raise ValueError(f"invalid text-layer SHA-256: {version['id']}")
            prior_claim = layer_claims.setdefault(text_ref, text_sha)
            if prior_claim != text_sha:
                raise ValueError(f"conflicting selected text-layer digests: {text_ref}")
            refs[packet_ref] = version["packetSha256"]
            refs[rights_ref] = version["rightsSha256"]
            refs[text_ref] = text_sha
            if version.get("analysisRef"):
                refs[version["analysisRef"]] = version.get("analysisSha256", "")
            packets.append((work, version, packet, published_document, text_ref, text_sha))

    for profile in selection["profiles"].values():
        if profile.get("journeysRef"):
            refs[profile["journeysRef"]] = profile.get("journeysSha256", "")

    recovered = []
    recovered_bytes: dict[str, bytes] = {}
    for work, version, packet, document, text_ref, text_sha in packets:
        text_path = source / safe_relative(text_ref)
        if text_path.exists() or text_path.is_symlink():
            raw = read_regular(source, safe_relative(text_ref))
            require_digest(raw, text_sha, text_ref)
            continue
        if not document:
            raise ValueError(f"no prior text layer for {version['id']}")
        raw, evidence = reconstruct_text_layer(
            snapshot, snapshot_manifest["revision"], document, version, packet, text_ref, text_sha
        )
        if text_ref in recovered_bytes and recovered_bytes[text_ref] != raw:
            raise ValueError(f"conflicting recovered bytes: {text_ref}")
        recovered_bytes[text_ref] = raw
        recovered.append(evidence)

    # Materialize a closed, byte-verified input tree; no checkout files are edited.
    stage.mkdir(parents=True)
    staged = []
    for ref, expected in refs.items():
        relative = safe_relative(ref)
        destination = stage / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        source_path = source / relative
        if source_path.exists() or source_path.is_symlink():
            raw = read_regular(source, relative)
            origin = "verified_checkout_copy"
        else:
            raw = recovered_bytes.get(ref)
            if raw is None:
                raise ValueError(f"required native-builder input is absent and has no permitted recovery: {ref}")
            origin = "recovered_from_exact_public_snapshot"
        require_digest(raw, expected, ref)
        destination.write_bytes(raw)
        staged.append({"path": ref, "bytes": len(raw), "sha256": sha256(raw), "from": origin})

    report = {
        "schema": "tos_public_snapshot_source_recovery_v1",
        "publishedSnapshotRevision": snapshot_manifest["revision"],
        "publishedSnapshotManifestSha256": snapshot_manifest_sha,
        "selectionSha256": selection_sha,
        "selectedWorks": len(selection["documents"]),
        "selectedVersions": sum(len(work["versions"]) for work in selection["documents"]),
        "recoveredLayers": len(recovered),
        "recoveredBytes": sum(item["bytes"] for item in recovered),
        "stagedInputs": len(staged),
        "stagedBytes": sum(item["bytes"] for item in staged),
        "recovered": recovered,
        "staged": staged,
        "privacy": "raw reconstructed text exists only in the caller-selected external scratch stage",
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({key: report[key] for key in (
        "publishedSnapshotRevision", "selectedWorks", "selectedVersions", "recoveredLayers",
        "recoveredBytes", "stagedInputs", "stagedBytes",
    )}, ensure_ascii=False))


if __name__ == "__main__":
    main()
