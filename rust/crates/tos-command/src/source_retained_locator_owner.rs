//! Protected selection for one retained TextUnit locator revision.
//! Selection does not read source content or authorize a publication by itself.

use crate::source_command::{self as cmd, SourceCommandError as E, SourceCommandResult as R};
use crate::source_creation_store::CreationFilesystem;
use crate::source_public_text_owner::public_reference;
use std::collections::{BTreeMap, BTreeSet};
use std::os::unix::fs::MetadataExt;
use std::path::Path;
use std::sync::atomic::AtomicBool;
use std::time::Instant;
use tos_foundation::{Digest256, JsonValue, RelativePath, SourceRevision};
use tos_source_store::CorpusCutReader;
use tos_validation::source_cut::CutSchemaExecutor;

const SCHEMA: &str = "ToS/contracts/retained-text-locator-revision-owner.schema.json";
const PACKET_SCHEMA: &str = "ToS/contracts/source-text-unit-packet-v1.schema.json";
const EVENT_SCHEMA: &str = "ToS/contracts/provenance-event-v2.schema.json";
const RIGHTS_SCHEMA: &str = "ToS/contracts/rights-record.schema.json";
const ITEM_SCHEMA: &str = "ToS/contracts/source-item-manifest.schema.json";
const PLAN_SCHEMA: &str = "ToS/contracts/retained-text-locator-plan.schema.json";
const RECEIPT_SCHEMA: &str = "ToS/contracts/retained-text-locator-receipt.schema.json";
const AUTHORITY_SCHEMA: &str = "ToS/contracts/retained-text-locator-authority.schema.json";
const SCHEMAS: [&str; 8] = [
    SCHEMA,
    PACKET_SCHEMA,
    EVENT_SCHEMA,
    RIGHTS_SCHEMA,
    ITEM_SCHEMA,
    PLAN_SCHEMA,
    RECEIPT_SCHEMA,
    AUTHORITY_SCHEMA,
];

fn selection(config: &JsonValue) -> R<()> {
    if cmd::text(config, "schema_version")? != "tos_retained_text_locator_revision_owner_v1"
        || cmd::array(config, "allowed_operations")? != [cmd::string("text-unit.locators-revise")]
        || cmd::text(config, "principal_id")?.trim().is_empty()
        || cmd::text(config, "authority_ref")?.trim().is_empty()
        || cmd::text(config, "provenance_event_id")?.trim().is_empty()
    {
        return Err(E::Denied("retained locator revision delegation"));
    }
    let predecessor = cmd::field(config, "predecessor")?;
    let successor = cmd::field(config, "successor")?;
    let old = cmd::text(predecessor, "ref")?;
    let new = cmd::text(successor, "ref")?;
    public_reference(old, false)?;
    public_reference(new, false)?;
    let (old_home, old_name) = old
        .rsplit_once('/')
        .ok_or(E::Invalid("retained locator path"))?;
    let (new_home, new_name) = new
        .rsplit_once('/')
        .ok_or(E::Invalid("retained locator path"))?;
    if !old_home.starts_with("ToS/source-witnesses/works/")
        || old_home != new_home
        || old_name != "source-text-unit-packet.v1.json"
        || new_name != "source-text-unit-packet.v2.json"
        || cmd::text(predecessor, "packet_id")? == cmd::text(successor, "packet_id")?
    {
        return Err(E::Denied("retained locator exact adjacent successor"));
    }
    for digest in [
        cmd::text(predecessor, "sha256")?,
        cmd::text(config, "locator_plan_sha256")?,
    ] {
        Digest256::from_hex(digest).map_err(|_| E::Invalid("retained locator digest"))?;
    }
    let authority = cmd::field(config, "publication_authority")?;
    let authority_ref = cmd::text(authority, "ref")?;
    public_reference(authority_ref, true)?;
    if !authority_ref.starts_with("ToS/review-ledger/") || !authority_ref.ends_with(".json") {
        return Err(E::Denied("retained locator authority path"));
    }
    Digest256::from_hex(cmd::text(authority, "sha256")?)
        .map_err(|_| E::Invalid("retained locator authority digest"))?;
    let mut seen = BTreeSet::new();
    let rights = cmd::array(config, "rights_records")?;
    if rights.is_empty() {
        return Err(E::Denied("retained locator rights selection"));
    }
    for right in rights {
        let reference = cmd::text(right, "ref")?;
        public_reference(reference, false)?;
        if !reference.starts_with("ToS/source-witnesses/works/") || !seen.insert(reference) {
            return Err(E::Denied("retained locator rights selection"));
        }
        Digest256::from_hex(cmd::text(right, "sha256")?)
            .map_err(|_| E::Invalid("retained locator rights digest"))?;
    }
    Ok(())
}

fn verify_authority(config: &JsonValue, reference: &str, raw: &[u8]) -> R<()> {
    let binding = cmd::field(config, "publication_authority")?;
    if cmd::text(binding, "ref")? != reference
        || Digest256::of_bytes(raw).to_hex() != cmd::text(binding, "sha256")?
    {
        return Err(E::Conflict("retained locator authority binding changed"));
    }
    let authority = cmd::parse(raw)?;
    let now = crate::source_serialization::instant()?;
    let order = |a: &str, b: &str| {
        tos_validation::retirement_rules::observed_instant_order(a, b)
            .map_err(|_| E::Invalid("retained locator authority time"))
    };
    cmd::validate_expiry(cmd::text(&authority, "expires_at")?, &now)?;
    if cmd::text(&authority, "schema_version")? != "tos_retained_text_locator_authority_v1"
        || cmd::field(&authority, "authority_id")? != cmd::field(config, "authority_ref")?
        || cmd::field(&authority, "granted_to")? != cmd::field(config, "principal_id")?
        || !cmd::same(
            cmd::field(&authority, "predecessor")?,
            cmd::field(config, "predecessor")?,
        )?
        || !cmd::same(
            cmd::field(&authority, "successor")?,
            cmd::field(config, "successor")?,
        )?
        || !cmd::same(
            cmd::field(&authority, "rights_records")?,
            cmd::field(config, "rights_records")?,
        )?
        || cmd::field(&authority, "locator_plan_sha256")?
            != cmd::field(config, "locator_plan_sha256")?
        || cmd::field(&authority, "provenance_event_id")?
            != cmd::field(config, "provenance_event_id")?
        || cmd::array(&authority, "permissions")? != [cmd::string("text-unit.locators-revise")]
        || cmd::field(&authority, "external_publication_authorized")? != &JsonValue::Bool(true)
        || cmd::field(&authority, "human_review_performed")? != &JsonValue::Bool(false)
        || order(cmd::text(&authority, "issued_at")?, &now)? == std::cmp::Ordering::Greater
        || order(
            cmd::text(config, "expires_at")?,
            cmd::text(&authority, "expires_at")?,
        )? == std::cmp::Ordering::Greater
    {
        return Err(E::Denied(
            "retained locator authority does not cover exact revision",
        ));
    }
    Ok(())
}

fn locator_plan(raw: &[u8]) -> R<BTreeMap<String, Vec<String>>> {
    let parsed = cmd::parse(raw)?;
    cmd::exact_keys(&parsed, &["schema_version", "source_returns"])?;
    if cmd::text(&parsed, "schema_version")? != "tos_retained_text_locator_plan_v1" {
        return Err(E::Invalid("retained locator plan version"));
    }
    let value: serde_json::Value = serde_json::from_slice(&cmd::canonical(&parsed)?)
        .map_err(|_| E::Invalid("retained locator plan JSON"))?;
    value["source_returns"]
        .as_object()
        .ok_or(E::Invalid("retained locator plan returns"))?
        .iter()
        .map(|(anchor, locators)| {
            let values = locators
                .as_array()
                .ok_or(E::Invalid("retained locator plan array"))?;
            let values = values
                .iter()
                .map(|value| {
                    value
                        .as_str()
                        .map(str::to_owned)
                        .ok_or(E::Invalid("retained locator plan reference"))
                })
                .collect::<R<Vec<_>>>()?;
            Ok((anchor.to_owned(), values))
        })
        .collect()
}

/// Bind exact selected bytes; schema, currentness and rights interpretation
/// remain the caller's separately checked responsibilities.
#[allow(dead_code)]
fn selected_inputs(
    config: &JsonValue,
    predecessor_raw: &[u8],
    plan_raw: &[u8],
    rights: &BTreeMap<String, Vec<u8>>,
) -> R<JsonValue> {
    let selected = cmd::field(config, "predecessor")?;
    if Digest256::of_bytes(predecessor_raw).to_hex() != cmd::text(selected, "sha256")?
        || Digest256::of_bytes(plan_raw).to_hex() != cmd::text(config, "locator_plan_sha256")?
    {
        return Err(E::Conflict("retained locator selected bytes changed"));
    }
    let packet = cmd::parse(predecessor_raw)?;
    if cmd::text(&packet, "schema_version")? != "tos_source_text_unit_packet_v1"
        || cmd::text(&packet, "packet_id")? != cmd::text(selected, "packet_id")?
        || cmd::integer(&packet, "packet_version")? != 1
        || cmd::text(&packet, "content_posture")? != "source_bound"
    {
        return Err(E::Conflict("retained locator predecessor identity"));
    }
    let posture = cmd::field(&packet, "rights_and_visibility")?;
    let layer = cmd::field(&packet, "source_layer")?;
    if [
        "source_visibility",
        "packet_visibility",
        "effective_visibility",
    ]
    .iter()
    .any(|name| cmd::text(posture, name).ok() != Some("public"))
        || cmd::field(posture, "publication_authorized")? != &JsonValue::Bool(true)
        || cmd::field(posture, "private_source_used")? != &JsonValue::Bool(false)
        || cmd::text(layer, "visibility")? != "public"
        || cmd::field(layer, "publication_authorized")? != &JsonValue::Bool(true)
    {
        return Err(E::Denied("retained locator public posture"));
    }
    let packet_refs = cmd::array(posture, "rights_record_refs")?;
    let packet_rights = packet_refs
        .iter()
        .map(|value| {
            value
                .as_str()
                .ok_or(E::Invalid("retained locator rights reference"))
        })
        .collect::<R<BTreeSet<_>>>()?;
    let records = cmd::array(config, "rights_records")?;
    let selected_rights = records
        .iter()
        .map(|record| cmd::text(record, "ref"))
        .collect::<R<BTreeSet<_>>>()?;
    if packet_rights.len() != packet_refs.len()
        || selected_rights.len() != records.len()
        || packet_rights != selected_rights
        || records.len() != rights.len()
    {
        return Err(E::Conflict("retained locator rights closure"));
    }
    for record in records {
        let reference = cmd::text(record, "ref")?;
        let bytes = rights
            .get(reference)
            .ok_or(E::Conflict("retained locator rights absent"))?;
        if !packet_rights.contains(reference)
            || Digest256::of_bytes(bytes).to_hex() != cmd::text(record, "sha256")?
        {
            return Err(E::Conflict("retained locator rights changed"));
        }
    }
    Ok(packet)
}

/// The caller schema-checks these selected records and fences their current
/// source cut. This establishes retained metadata closure, not legal review.
#[allow(dead_code)]
fn retained_metadata(
    config: &JsonValue,
    packet: &JsonValue,
    manifest: &JsonValue,
    rights: &BTreeMap<String, Vec<u8>>,
    layer_raw: &[u8],
) -> R<()> {
    let home = cmd::text(cmd::field(config, "predecessor")?, "ref")?
        .rsplit_once('/')
        .ok_or(E::Invalid("retained locator Item home"))?
        .0;
    let scope = cmd::field(packet, "source_scope")?;
    let layer = cmd::field(packet, "source_layer")?;
    let item_id = cmd::text(scope, "item_ref")?;
    let file_id = cmd::text(scope, "file_ref")?;
    let file_sha = cmd::text(scope, "file_sha256")?;
    let layer_sha = cmd::text(layer, "text_layer_sha256")?;
    let layer_id = format!("tos.file.sha256.{layer_sha}");
    if cmd::text(manifest, "schema_version")? != "tos_source_item_manifest_v1"
        || cmd::text(manifest, "item_id")? != item_id
        || cmd::field(manifest, "embodiment_ref")? != cmd::field(scope, "edition_ref")?
        || file_id != format!("tos.file.sha256.{file_sha}")
        || Digest256::of_bytes(layer_raw).to_hex() != layer_sha
    {
        return Err(E::Conflict("retained locator Item or layer binding"));
    }
    let mut original_count = 0usize;
    let mut layer_count = 0usize;
    for file in cmd::array(manifest, "payload_files")? {
        let id = cmd::text(file, "file_id")?;
        if id == file_id {
            if cmd::text(file, "sha256")? != file_sha {
                return Err(E::Conflict("retained locator original File fixity"));
            }
            original_count += 1;
        }
        if id == layer_id {
            let relative = cmd::text(file, "relative_path")?;
            RelativePath::parse(relative).map_err(|_| E::Denied("retained locator layer path"))?;
            if cmd::text(file, "sha256")? != layer_sha
                || cmd::text(layer, "text_layer_ref")? != format!("{home}/{relative}")
            {
                return Err(E::Conflict("retained locator layer fixity or path"));
            }
            layer_count += 1;
        }
    }
    if original_count != 1 || layer_count != 1 {
        return Err(E::Conflict("retained locator Item File closure"));
    }
    let manifest_right = cmd::text(manifest, "rights_ref")?;
    if !rights.contains_key(manifest_right) {
        return Err(E::Conflict("retained locator Item rights absent"));
    }
    let mut covered = BTreeSet::new();
    for (reference, raw) in rights {
        let record = cmd::parse(raw)?;
        let status = cmd::text(&record, "assessment_status")?;
        let review = cmd::text(&record, "review_status")?;
        if !matches!(
            status,
            "licensed" | "permission_granted" | "public_domain_reviewed"
        ) || !matches!(review, "unreviewed" | "human_reviewed")
            || cmd::text(&record, "visibility")? != "public_payload"
            || !matches!(
                cmd::text(&record, "redistribution_posture")?,
                "authorized" | "authorized_with_conditions"
            )
            || !matches!(
                cmd::text(&record, "derivative_posture")?,
                "allowed" | "allowed_with_conditions"
            )
            || cmd::array(&record, "source_refs")?.is_empty()
        {
            return Err(E::Denied("retained locator rights posture"));
        }
        if let Some(license) = record.object_get("license_uri").and_then(JsonValue::as_str) {
            if !cmd::array(&record, "source_refs")?
                .iter()
                .any(|source| source.as_str() == Some(license))
            {
                return Err(E::Denied("retained locator license evidence"));
            }
        }
        let refs = cmd::array(&record, "scope_refs")?
            .iter()
            .map(|v| {
                v.as_str()
                    .ok_or(E::Invalid("retained locator rights scope"))
            })
            .collect::<R<BTreeSet<_>>>()?;
        if reference == manifest_right && (!refs.contains(item_id) || !refs.contains(file_id)) {
            return Err(E::Denied("retained locator Item rights scope"));
        }
        let mut applicable = false;
        for id in [item_id, file_id, layer_id.as_str()] {
            if refs.contains(id) {
                covered.insert(id.to_owned());
                applicable = true;
            }
        }
        if !applicable {
            return Err(E::Denied("retained locator unrelated rights"));
        }
    }
    if [item_id, file_id, layer_id.as_str()]
        .iter()
        .any(|id| !covered.contains(*id))
    {
        return Err(E::Denied("retained locator rights scope incomplete"));
    }
    Ok(())
}

fn checked_text_packet(
    packet_ref: &str,
    packet_raw: &[u8],
    layer_ref: &str,
    layer_raw: &[u8],
) -> R<()> {
    use tos_validation::text_rules::{self as rules, TextRuleContext, TextRuleState};
    let digest = Digest256::of_bytes(packet_raw);
    let generation = digest.to_prefixed();
    let context = TextRuleContext {
        packet_path: packet_ref.to_owned(),
        frozen_text_locator: layer_ref.to_owned(),
        schema_checked: true,
        requested_profiles: vec![rules::TEXT_UNIT_PROFILE.to_owned()],
        interval_generation: generation.clone(),
        reverse_generation: generation,
    };
    let report = rules::inspect_source_text_unit_v1(packet_raw, layer_raw, &context);
    if report.packet_digest.as_deref() != Some(digest.to_hex().as_str())
        || report.rule_id != rules::TEXT_UNIT_RULE_ID
    {
        return Err(E::Conflict("locator TextUnit rule binding"));
    }
    match report.state {
        TextRuleState::Checked
            if report.issues.is_empty() && report.unsupported_profiles.is_empty() =>
        {
            Ok(())
        }
        TextRuleState::BudgetExceeded | TextRuleState::Unsupported => {
            Err(E::Unsupported("locator TextUnit rule coverage"))
        }
        _ => Err(E::Conflict("locator TextUnit rule issues")),
    }
}

/// Check initial-publication identity ownership in the supplied immutable cut.
/// Replay and pending recovery must use their own exact retained-state checks.
/// This is not proof
/// that the cut completely covers the live owner; publication must separately
/// fence and recheck complete current source membership.
#[allow(dead_code)]
pub(crate) fn check_cut_identities(
    cut: &CorpusCutReader,
    selected: &RetainedLocatorSelection,
    bound: &BoundRetainedLocatorInputs,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> R<()> {
    use crate::source_text_identity::{
        MAX_BYTES as ID_MAX_BYTES, MAX_FILE as ID_MAX_FILE, MAX_FILES as ID_MAX_FILES,
        MAX_RECORDS as ID_MAX_RECORDS, is_candidate, text_identity_ids_for_member,
    };
    if cut.current().revision() != bound.source_revision
        || bound.source_revision != selected.source_revision
    {
        return Err(E::Conflict("locator identity cut revision changed"));
    }
    let old_ref = cmd::text(cmd::field(&selected.config, "predecessor")?, "ref")?;
    let new_ref = cmd::text(cmd::field(&selected.config, "successor")?, "ref")?;
    let new_id = cmd::text(cmd::field(&selected.config, "successor")?, "packet_id")?;
    let event_id = cmd::text(&selected.config, "provenance_event_id")?;
    let old_ids =
        text_identity_ids_for_member("source-text-unit-packet.v1.json", &bound.predecessor_raw)?;
    let new_ids =
        text_identity_ids_for_member("source-text-unit-packet.v2.json", &bound.successor_raw)?;
    if old_ids.contains(new_id)
        || old_ids.contains(event_id)
        || new_ids.contains(event_id)
        || !new_ids.contains(new_id)
    {
        return Err(E::Conflict("locator new identity already occupied"));
    }
    let mut requested = new_ids;
    requested.extend(old_ids.iter().cloned());
    requested.insert(event_id.to_owned());
    let mut remaining = ID_MAX_BYTES;
    let mut count = 0usize;
    let mut records = 0usize;
    let mut predecessor_seen = false;
    for member in cut.current().members() {
        let path = member.path.as_str();
        if !path.starts_with("ToS/source-witnesses/") {
            continue;
        }
        let name = path
            .rsplit('/')
            .next()
            .ok_or(E::Invalid("locator identity member"))?;
        if path == new_ref {
            return Err(E::Conflict("locator successor already exists"));
        }
        if !is_candidate(name) {
            continue;
        }
        count += 1;
        if count > ID_MAX_FILES {
            return Err(E::Unsupported("locator identity member budget"));
        }
        let raw =
            read_selected_capped(cut, path, &mut remaining, ID_MAX_FILE, deadline, cancelled)?;
        let current_records = if name.ends_with(".jsonl") {
            raw.split(|byte| *byte == b'\n')
                .filter(|line| !line.iter().all(u8::is_ascii_whitespace))
                .count()
        } else {
            1
        };
        records = records
            .checked_add(current_records)
            .filter(|n| *n <= ID_MAX_RECORDS)
            .ok_or(E::Unsupported("locator identity record budget"))?;
        let owned = text_identity_ids_for_member(name, &raw)?;
        if path == old_ref {
            if raw != bound.predecessor_raw || owned != old_ids || predecessor_seen {
                return Err(E::Conflict("locator predecessor identity changed"));
            }
            predecessor_seen = true;
        } else if !owned.is_disjoint(&requested) {
            return Err(E::Conflict("locator identity occupied outside predecessor"));
        }
    }
    if !predecessor_seen {
        return Err(E::Conflict("locator predecessor absent from identity cut"));
    }
    Ok(())
}

/// This validates only the protected selector and exact schema cut. The caller
/// must still prove source, plan, rights and identities and guard publication.
#[allow(dead_code)]
pub(crate) struct RetainedLocatorSelection {
    pub(crate) filesystem: CreationFilesystem,
    pub(crate) config: JsonValue,
    pub(crate) raw: Vec<u8>,
    schemas: BTreeMap<String, Digest256>,
    source_revision: SourceRevision,
}

/// Exact immutable cut inputs for later identity and transaction checks. The
/// layer digest describes these supplied bytes; its live custody and final
/// publication recheck remain with the caller.
#[allow(dead_code)]
pub(crate) struct BoundRetainedLocatorInputs {
    pub(crate) source_revision: SourceRevision,
    pub(crate) packet: JsonValue,
    pub(crate) successor: JsonValue,
    pub(crate) successor_raw: Vec<u8>,
    pub(crate) predecessor_raw: Vec<u8>,
    pub(crate) plan_raw: Vec<u8>,
    pub(crate) manifest_ref: String,
    pub(crate) manifest_raw: Vec<u8>,
    pub(crate) authority_ref: String,
    pub(crate) authority_raw: Vec<u8>,
    pub(crate) rights: BTreeMap<String, Vec<u8>>,
    pub(crate) layer_sha256: Digest256,
}

fn read_selected(
    cut: &CorpusCutReader,
    reference: &str,
    remaining: &mut usize,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> R<Vec<u8>> {
    read_selected_capped(
        cut,
        reference,
        remaining,
        cmd::SELECTED_SOURCE_MAX_MEMBER_BYTES,
        deadline,
        cancelled,
    )
}

fn read_selected_capped(
    cut: &CorpusCutReader,
    reference: &str,
    remaining: &mut usize,
    max_member: usize,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> R<Vec<u8>> {
    let path = RelativePath::parse(reference).map_err(|_| E::Invalid("locator source path"))?;
    let cap = (*remaining).min(max_member);
    if cap == 0 {
        return Err(E::Unsupported("locator selected input budget"));
    }
    let bytes = cut
        .read_member(
            cut.current().revision(),
            &path,
            cap as u64,
            deadline,
            cancelled,
        )
        .map_err(|_| E::Conflict("locator selected source member"))?
        .raw;
    *remaining = remaining
        .checked_sub(bytes.len())
        .ok_or(E::Unsupported("locator selected input budget"))?;
    Ok(bytes)
}

#[allow(dead_code)]
impl RetainedLocatorSelection {
    pub(crate) fn select(
        path: &Path,
        cut: &CorpusCutReader,
        worker: &mut dyn CutSchemaExecutor,
        deadline: Instant,
        cancelled: &AtomicBool,
    ) -> R<Self> {
        let path = crate::source_text_owner::normalized_absolute(
            path.to_str()
                .ok_or(E::Invalid("locator grant path UTF-8"))?,
        )?;
        let (filesystem, raw) =
            CreationFilesystem::select_protected_native_owner(&path, deadline, cancelled)?;
        let source_revision = cut.current().revision();
        if worker.selected_source_revision() != Some(source_revision) {
            return Err(E::Conflict("locator schema worker source revision"));
        }
        let mut schemas = BTreeMap::new();
        for reference in SCHEMAS {
            let relative =
                RelativePath::parse(reference).map_err(|_| E::Invalid("locator schema path"))?;
            let schema = cut
                .read_member(
                    cut.current().revision(),
                    &relative,
                    1_048_576,
                    deadline,
                    cancelled,
                )
                .map_err(|_| E::Conflict("locator selected schema"))?
                .raw;
            if worker.selected_contract_digest(reference) != Some(Digest256::of_bytes(&schema))
                || cmd::text(&cmd::parse(&schema)?, "$id")?
                    != format!("https://tree-of-sophia.local/{reference}")
            {
                return Err(E::Conflict("locator selected schema differs from worker"));
            }
            schemas.insert(reference.to_owned(), Digest256::of_bytes(&schema));
        }
        match worker.check_reusing_scalar(
            path.to_str()
                .ok_or(E::Invalid("locator grant path UTF-8"))?,
            &raw,
            SCHEMA,
            deadline,
            cancelled,
        ) {
            Ok(true) => (),
            Ok(false) => return Err(E::Invalid("locator grant schema")),
            Err(reason) => {
                return Err(E::SchemaExecution {
                    path: path.to_string_lossy().into_owned(),
                    root: SCHEMA.to_owned(),
                    reason,
                });
            }
        }
        let config = cmd::parse(&raw)?;
        selection(&config)?;
        Ok(Self {
            filesystem,
            config,
            raw,
            schemas,
            source_revision,
        })
    }

    pub(crate) fn verify_current(&self, deadline: Instant, cancelled: &AtomicBool) -> R<()> {
        self.filesystem
            .verify_selected_configuration(deadline, cancelled)?;
        if self
            .filesystem
            .protected_root_file()
            .metadata()
            .map_err(|_| E::Conflict("retained locator root metadata"))?
            .mode()
            & 0o7777
            != 0o700
        {
            return Err(E::Denied("retained locator root protection changed"));
        }
        cmd::validate_expiry(
            cmd::text(&self.config, "expires_at")?,
            &crate::source_serialization::instant()?,
        )
    }

    pub(crate) fn verify_capture_inputs(
        &self,
        bound: &BoundRetainedLocatorInputs,
        layer_raw: &[u8],
        deadline: Instant,
        cancelled: &AtomicBool,
    ) -> R<()> {
        self.verify_current(deadline, cancelled)?;
        if bound.source_revision != self.source_revision {
            return Err(E::Conflict("locator capture revision changed"));
        }
        let packet = selected_inputs(
            &self.config,
            &bound.predecessor_raw,
            &bound.plan_raw,
            &bound.rights,
        )?;
        if !cmd::same(&packet, &bound.packet)? {
            return Err(E::Conflict("locator capture predecessor changed"));
        }
        let old = cmd::text(cmd::field(&self.config, "predecessor")?, "ref")?;
        let home = old
            .rsplit_once('/')
            .ok_or(E::Invalid("locator capture Item home"))?
            .0;
        if bound.manifest_ref != format!("{home}/item.manifest.json") {
            return Err(E::Conflict("locator capture manifest path changed"));
        }
        verify_authority(&self.config, &bound.authority_ref, &bound.authority_raw)?;
        let manifest = cmd::parse(&bound.manifest_raw)?;
        retained_metadata(&self.config, &packet, &manifest, &bound.rights, layer_raw)?;
        let returns = locator_plan(&bound.plan_raw)?;
        let (expected, expected_raw) = crate::source_text_unit_proposal::build_locator_successor(
            &packet,
            cmd::text(cmd::field(&self.config, "successor")?, "packet_id")?,
            &returns,
        )?;
        if !cmd::same(&expected, &bound.successor)? || expected_raw != bound.successor_raw {
            return Err(E::Conflict(
                "locator capture plan does not produce successor",
            ));
        }
        crate::source_text_unit_proposal::verify_locator_successor(&packet, &bound.successor)?;
        let mut canonical = cmd::canonical(&bound.successor)?;
        canonical.push(b'\n');
        if canonical != bound.successor_raw || Digest256::of_bytes(layer_raw) != bound.layer_sha256
        {
            return Err(E::Conflict("locator capture successor or layer changed"));
        }
        self.verify_current(deadline, cancelled)
    }

    /// Recheck full physical membership and bytes; callers must hold the
    /// publication fence and repeat this at the appropriate transaction phase.
    pub(crate) fn verify_complete_source(
        &self,
        cut: &CorpusCutReader,
        deadline: Instant,
        cancelled: &AtomicBool,
    ) -> R<()> {
        self.verify_current(deadline, cancelled)?;
        if cut.current().revision() != self.source_revision {
            return Err(E::Conflict("retained locator source revision changed"));
        }
        crate::source_creation_store::verify_retained_locator_current_cut(
            self.filesystem.protected_root_file(),
            self.filesystem.protected_uid(),
            cut,
            deadline,
            cancelled,
        )?;
        self.verify_current(deadline, cancelled)
    }

    pub(crate) fn bind_inputs(
        &self,
        cut: &CorpusCutReader,
        plan_raw: &[u8],
        layer_raw: &[u8],
        worker: &mut dyn CutSchemaExecutor,
        deadline: Instant,
        cancelled: &AtomicBool,
    ) -> R<BoundRetainedLocatorInputs> {
        self.verify_current(deadline, cancelled)?;
        if cut.current().revision() != self.source_revision
            || worker.selected_source_revision() != Some(self.source_revision)
            || self.schemas.len() != SCHEMAS.len()
            || self.schemas.iter().any(|(reference, digest)| {
                worker.selected_contract_digest(reference) != Some(*digest)
            })
        {
            return Err(E::Conflict("locator selected schema worker changed"));
        }
        let old = cmd::text(cmd::field(&self.config, "predecessor")?, "ref")?;
        let home = old
            .rsplit_once('/')
            .ok_or(E::Invalid("locator Item home"))?
            .0;
        let manifest_ref = format!("{home}/item.manifest.json");
        let selected_rights = cmd::array(&self.config, "rights_records")?;
        if selected_rights
            .len()
            .checked_add(3)
            .is_none_or(|n| n > cmd::SELECTED_SOURCE_MAX_FILES)
        {
            return Err(E::Unsupported("locator selected input count"));
        }
        if plan_raw.len() > cmd::SELECTED_SOURCE_MAX_MEMBER_BYTES
            || layer_raw.len() > crate::source_text_unit_proposal::MAX_TEXT
        {
            return Err(E::Unsupported("locator plan or layer byte budget"));
        }
        let mut remaining = cmd::SELECTED_SOURCE_MAX_BYTES
            .checked_sub(plan_raw.len())
            .and_then(|n| n.checked_sub(layer_raw.len()))
            .ok_or(E::Unsupported("locator selected input budget"))?;
        let predecessor_raw = read_selected(cut, old, &mut remaining, deadline, cancelled)?;
        let manifest_raw = read_selected(cut, &manifest_ref, &mut remaining, deadline, cancelled)?;
        let authority_ref =
            cmd::text(cmd::field(&self.config, "publication_authority")?, "ref")?.to_owned();
        let authority_raw =
            read_selected(cut, &authority_ref, &mut remaining, deadline, cancelled)?;
        crate::source_text_layer_entry::checked_schema(
            worker,
            &authority_ref,
            &authority_raw,
            AUTHORITY_SCHEMA,
            deadline,
            cancelled,
        )?;
        verify_authority(&self.config, &authority_ref, &authority_raw)?;
        let mut rights = BTreeMap::new();
        for record in selected_rights {
            let reference = cmd::text(record, "ref")?;
            let raw = read_selected(cut, reference, &mut remaining, deadline, cancelled)?;
            if rights.insert(reference.to_owned(), raw).is_some() {
                return Err(E::Conflict("locator duplicate selected rights"));
            }
        }
        let packet = selected_inputs(&self.config, &predecessor_raw, plan_raw, &rights)?;
        crate::source_text_layer_entry::checked_schema(
            worker,
            old,
            &predecessor_raw,
            PACKET_SCHEMA,
            deadline,
            cancelled,
        )?;
        crate::source_text_layer_entry::checked_schema(
            worker,
            &manifest_ref,
            &manifest_raw,
            ITEM_SCHEMA,
            deadline,
            cancelled,
        )?;
        for (reference, raw) in &rights {
            crate::source_text_layer_entry::checked_schema(
                worker,
                reference,
                raw,
                RIGHTS_SCHEMA,
                deadline,
                cancelled,
            )?;
        }
        let manifest = cmd::parse(&manifest_raw)?;
        retained_metadata(&self.config, &packet, &manifest, &rights, layer_raw)?;
        crate::source_text_layer_entry::checked_schema(
            worker,
            "retained-locator-plan.json",
            plan_raw,
            PLAN_SCHEMA,
            deadline,
            cancelled,
        )?;
        let returns = locator_plan(plan_raw)?;
        let successor_config = cmd::field(&self.config, "successor")?;
        let (successor, successor_raw) = crate::source_text_unit_proposal::build_locator_successor(
            &packet,
            cmd::text(successor_config, "packet_id")?,
            &returns,
        )?;
        crate::source_text_unit_proposal::verify_locator_successor(&packet, &successor)?;
        crate::source_text_layer_entry::checked_schema(
            worker,
            cmd::text(successor_config, "ref")?,
            &successor_raw,
            PACKET_SCHEMA,
            deadline,
            cancelled,
        )?;
        let layer_ref = cmd::text(cmd::field(&packet, "source_layer")?, "text_layer_ref")?;
        checked_text_packet(old, &predecessor_raw, layer_ref, layer_raw)?;
        checked_text_packet(
            cmd::text(successor_config, "ref")?,
            &successor_raw,
            layer_ref,
            layer_raw,
        )?;
        self.verify_current(deadline, cancelled)?;
        Ok(BoundRetainedLocatorInputs {
            source_revision: self.source_revision,
            packet,
            successor,
            successor_raw,
            predecessor_raw,
            plan_raw: plan_raw.to_vec(),
            manifest_ref,
            manifest_raw,
            authority_ref,
            authority_raw,
            rights,
            layer_sha256: Digest256::of_bytes(layer_raw),
        })
    }
}

fn selected_locator_request(
    selected: &RetainedLocatorSelection,
    raw: &[u8],
) -> R<(JsonValue, Vec<u8>)> {
    let request = cmd::parse(raw)?;
    cmd::exact_keys(
        &request,
        &[
            "schema_version",
            "operation",
            "command_id",
            "expected_source_revision",
            "expected_configuration_sha256",
            "expected_predecessor_sha256",
            "expected_plan_sha256",
        ],
    )?;
    let command_id = cmd::text(&request, "command_id")?;
    let predecessor = cmd::field(&selected.config, "predecessor")?;
    if cmd::text(&request, "schema_version")? != "tos_retained_text_locator_command_v1"
        || cmd::text(&request, "operation")? != "text-unit.locators-revise"
        || command_id.is_empty()
        || command_id.len() > 256
        || cmd::text(&request, "expected_source_revision")? != selected.source_revision.0.to_hex()
        || cmd::text(&request, "expected_configuration_sha256")?
            != Digest256::of_bytes(&selected.raw).to_hex()
        || cmd::text(&request, "expected_predecessor_sha256")? != cmd::text(predecessor, "sha256")?
        || cmd::text(&request, "expected_plan_sha256")?
            != cmd::text(&selected.config, "locator_plan_sha256")?
    {
        return Err(E::Conflict("locator package exact request"));
    }
    let mut bytes = cmd::canonical(&request)?;
    bytes.push(b'\n');
    Ok((request, bytes))
}

/// Complete prepared bytes only. A caller must still hold the publication
/// fence, recheck current dependencies and use retained bytes for replay.
#[allow(dead_code)]
pub(crate) struct PreparedRetainedLocatorPackage {
    pub(crate) source_revision: SourceRevision,
    pub(crate) files: BTreeMap<String, Vec<u8>>,
    pub(crate) request_sha256: Digest256,
}

#[allow(dead_code)]
pub(crate) fn prepare_retained_locator_package(
    selected: &RetainedLocatorSelection,
    bound: &BoundRetainedLocatorInputs,
    request_raw: &[u8],
    layer_raw: &[u8],
    software: &tos_source_store::SoftwareCaptureReader,
    components: &tos_source_store::SoftwareComponentSelectionV1,
    worker: &mut dyn CutSchemaExecutor,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> R<PreparedRetainedLocatorPackage> {
    selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
    if worker.selected_source_revision() != Some(selected.source_revision)
        || selected.schemas.len() != SCHEMAS.len()
        || selected
            .schemas
            .iter()
            .any(|(reference, digest)| worker.selected_contract_digest(reference) != Some(*digest))
    {
        return Err(E::Conflict(
            "locator package selected schema worker changed",
        ));
    }
    let (request, request_bytes) = selected_locator_request(selected, request_raw)?;
    let command_id = cmd::text(&request, "command_id")?;
    let predecessor = cmd::field(&selected.config, "predecessor")?;
    let request_digest = Digest256::of_bytes(&request_bytes);
    let capture = crate::source_serialization::capture_retained_locator(
        selected, bound, layer_raw, software, components, deadline, cancelled,
    )?;
    crate::source_text_layer_entry::checked_schema(
        worker,
        &capture.event_ref,
        &capture.event_raw,
        EVENT_SCHEMA,
        deadline,
        cancelled,
    )?;
    let successor = cmd::field(&selected.config, "successor")?;
    let successor_ref = cmd::text(successor, "ref")?;
    let home = successor_ref
        .rsplit_once('/')
        .ok_or(E::Invalid("locator package Item home"))?
        .0;
    let request_ref = format!("{home}/source-text-unit-packet.v2.request.json");
    let binding = |reference: &str, bytes: &[u8]| serde_json::json!({"ref":reference,"sha256":Digest256::of_bytes(bytes).to_hex()});
    let receipt = serde_json::json!({
        "schema_version":"tos_retained_text_locator_receipt_v1",
        "command_id":command_id,
        "recorded_at":crate::source_serialization::instant()?,
        "source_revision":selected.source_revision.0.to_hex(),
        "owner_configuration_sha256":Digest256::of_bytes(&selected.raw).to_hex(),
        "predecessor":{"ref":cmd::text(predecessor,"ref")?,"sha256":Digest256::of_bytes(&bound.predecessor_raw).to_hex(),"packet_id":cmd::text(predecessor,"packet_id")?},
        "successor":{"ref":successor_ref,"sha256":Digest256::of_bytes(&bound.successor_raw).to_hex(),"packet_id":cmd::text(successor,"packet_id")?},
        "request":binding(&request_ref,&request_bytes),
        "plan":binding(&capture.plan_ref,&bound.plan_raw),
        "provenance":binding(&capture.event_ref,&capture.event_raw),
        "environment":binding(&capture.environment_ref,&capture.environment_raw),
        "publication_authority":binding(&bound.authority_ref,&bound.authority_raw),
        "grants_admission":false
    });
    let receipt_json =
        serde_json::to_vec(&receipt).map_err(|_| E::Invalid("locator receipt JSON"))?;
    let mut receipt_raw = cmd::canonical(&cmd::parse(&receipt_json)?)?;
    receipt_raw.push(b'\n');
    crate::source_text_layer_entry::checked_schema(
        worker,
        &capture.receipt_ref,
        &receipt_raw,
        RECEIPT_SCHEMA,
        deadline,
        cancelled,
    )?;
    let candidates = [
        (successor_ref.to_owned(), bound.successor_raw.clone()),
        (request_ref, request_bytes),
        (capture.plan_ref, bound.plan_raw.clone()),
        (capture.event_ref, capture.event_raw),
        (capture.environment_ref, capture.environment_raw),
        (capture.receipt_ref, receipt_raw),
    ];
    let mut files = BTreeMap::new();
    let mut total = 0usize;
    for (path, raw) in candidates {
        total = total
            .checked_add(raw.len())
            .filter(|n| *n <= cmd::SELECTED_SOURCE_MAX_BYTES)
            .ok_or(E::Unsupported("locator package byte budget"))?;
        if files.insert(path, raw).is_some() {
            return Err(E::Conflict("locator package duplicate path"));
        }
    }
    selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
    Ok(PreparedRetainedLocatorPackage {
        source_revision: selected.source_revision,
        files,
        request_sha256: request_digest,
    })
}

/// Recheck retained exact package bytes without rerunning the observed capture
/// or replacing its timestamps. Journal authority and live source fencing
/// belong to the caller; this verifies only the selected package closure.
#[allow(dead_code)]
pub(crate) fn verify_retained_locator_package(
    selected: &RetainedLocatorSelection,
    bound: &BoundRetainedLocatorInputs,
    request_raw: &[u8],
    layer_raw: &[u8],
    files: &BTreeMap<String, Vec<u8>>,
    software: &tos_source_store::SoftwareCaptureReader,
    components: &tos_source_store::SoftwareComponentSelectionV1,
    worker: &mut dyn CutSchemaExecutor,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> R<Digest256> {
    selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
    if worker.selected_source_revision() != Some(selected.source_revision)
        || selected.schemas.len() != SCHEMAS.len()
        || selected
            .schemas
            .iter()
            .any(|(reference, digest)| worker.selected_contract_digest(reference) != Some(*digest))
    {
        return Err(E::Conflict("locator retained schema worker changed"));
    }
    let (request, request_bytes) = selected_locator_request(selected, request_raw)?;
    let old = cmd::field(&selected.config, "predecessor")?;
    let successor = cmd::field(&selected.config, "successor")?;
    let old_ref = cmd::text(old, "ref")?;
    let successor_ref = cmd::text(successor, "ref")?;
    let home = successor_ref
        .rsplit_once('/')
        .ok_or(E::Invalid("locator retained Item home"))?
        .0;
    let request_ref = format!("{home}/source-text-unit-packet.v2.request.json");
    let plan_ref = format!("{home}/source-text-unit-packet.v2.locator-plan.json");
    let event_ref = format!("{home}/source-text-unit-packet.v2.provenance.jsonl");
    let environment_ref = format!("{home}/source-text-unit-packet.v2.environment.json");
    let receipt_ref = format!("{home}/source-text-unit-packet.v2.receipt.json");
    let names = [
        successor_ref,
        &request_ref,
        &plan_ref,
        &event_ref,
        &environment_ref,
        &receipt_ref,
    ];
    if files.len() != names.len() || names.iter().any(|name| !files.contains_key(*name)) {
        return Err(E::Conflict("locator retained package members differ"));
    }
    let get = |name: &str| {
        files
            .get(name)
            .map(Vec::as_slice)
            .ok_or(E::Conflict("locator retained member absent"))
    };
    if get(successor_ref)? != bound.successor_raw
        || get(&request_ref)? != request_bytes
        || get(&plan_ref)? != bound.plan_raw
    {
        return Err(E::Conflict("locator retained selected bytes differ"));
    }
    let receipt_raw = get(&receipt_ref)?;
    let event_raw = get(&event_ref)?;
    crate::source_text_layer_entry::checked_schema(
        worker,
        &receipt_ref,
        receipt_raw,
        RECEIPT_SCHEMA,
        deadline,
        cancelled,
    )?;
    crate::source_text_layer_entry::checked_schema(
        worker,
        &event_ref,
        event_raw,
        EVENT_SCHEMA,
        deadline,
        cancelled,
    )?;
    let receipt: serde_json::Value = serde_json::from_slice(receipt_raw)
        .map_err(|_| E::Invalid("locator retained receipt JSON"))?;
    let event: serde_json::Value =
        serde_json::from_slice(event_raw).map_err(|_| E::Invalid("locator retained event JSON"))?;
    let canonical_line = |raw: &[u8]| -> R<bool> {
        let mut canonical = cmd::canonical(&cmd::parse(raw)?)?;
        canonical.push(b'\n');
        Ok(canonical == raw)
    };
    if !canonical_line(receipt_raw)?
        || !canonical_line(event_raw)?
        || !canonical_line(get(&environment_ref)?)?
    {
        return Err(E::Conflict("locator retained canonical bytes differ"));
    }
    let environment: serde_json::Value = serde_json::from_slice(get(&environment_ref)?)
        .map_err(|_| E::Invalid("locator retained environment JSON"))?;
    let mut event_environment = event["method"]["environment"].clone();
    event_environment
        .as_object_mut()
        .ok_or(E::Invalid("locator retained event environment"))?
        .remove("environment_profile_binding");
    if event_environment != environment {
        return Err(E::Conflict(
            "locator retained environment observation differs",
        ));
    }
    let bind = |reference: &str, raw: &[u8]| serde_json::json!({"ref":reference,"sha256":Digest256::of_bytes(raw).to_hex()});
    if receipt["command_id"] != cmd::text(&request, "command_id")?
        || receipt["source_revision"] != selected.source_revision.0.to_hex()
        || receipt["owner_configuration_sha256"] != Digest256::of_bytes(&selected.raw).to_hex()
        || receipt["predecessor"]
            != serde_json::json!({"ref":old_ref,"sha256":Digest256::of_bytes(&bound.predecessor_raw).to_hex(),"packet_id":cmd::text(old,"packet_id")?})
        || receipt["successor"]
            != serde_json::json!({"ref":successor_ref,"sha256":Digest256::of_bytes(&bound.successor_raw).to_hex(),"packet_id":cmd::text(successor,"packet_id")?})
        || receipt["request"] != bind(&request_ref, &request_bytes)
        || receipt["plan"] != bind(&plan_ref, &bound.plan_raw)
        || receipt["provenance"] != bind(&event_ref, event_raw)
        || receipt["environment"] != bind(&environment_ref, get(&environment_ref)?)
        || receipt["publication_authority"] != bind(&bound.authority_ref, &bound.authority_raw)
    {
        return Err(E::Conflict("locator retained receipt binding differs"));
    }
    if !tos_validation::provenance_rules::semantic_issues(&event, 256, deadline)
        .map_err(|_| E::Unsupported("locator retained provenance semantic coverage"))?
        .is_empty()
        || event["event_id"] != cmd::text(&selected.config, "provenance_event_id")?
        || event["activity"]["event_type"] != "correction"
        || event["method"]["procedure"]["name"] != "retained-text-unit-locator-revision"
        || event["rights_and_visibility"]["publication_authorized"] != true
        || event["rights_and_visibility"]["publication_authority_bindings"]
            != serde_json::json!([bind(&bound.authority_ref, &bound.authority_raw)])
        || event["record_binding"]["manifest_ref"] != receipt_ref
        || event["method"]["configuration_binding"] != bind(&plan_ref, &bound.plan_raw)
        || event["method"]["environment"]["environment_profile_binding"]
            != bind(&environment_ref, get(&environment_ref)?)
    {
        return Err(E::Conflict("locator retained provenance binding differs"));
    }
    let layer_ref = cmd::text(cmd::field(&bound.packet, "source_layer")?, "text_layer_ref")?;
    let mut expected = BTreeMap::new();
    let mut add_input = |reference: &str, raw: &[u8]| -> R<()> {
        if expected
            .insert(
                reference.to_owned(),
                (Digest256::of_bytes(raw).to_hex(), raw.len() as u64),
            )
            .is_some()
        {
            return Err(E::Conflict("locator retained duplicate input"));
        }
        Ok(())
    };
    add_input(old_ref, &bound.predecessor_raw)?;
    add_input(&bound.manifest_ref, &bound.manifest_raw)?;
    add_input(&plan_ref, &bound.plan_raw)?;
    add_input(layer_ref, layer_raw)?;
    add_input(&bound.authority_ref, &bound.authority_raw)?;
    for (reference, raw) in &bound.rights {
        add_input(reference, raw)?;
    }
    let rights = bound
        .rights
        .iter()
        .map(|(reference, raw)| bind(reference, raw))
        .collect::<Vec<_>>();
    if event["rights_and_visibility"]["rights_record_bindings"] != serde_json::json!(rights) {
        return Err(E::Conflict("locator retained rights bindings differ"));
    }
    let inputs = event["entities"]["inputs"]
        .as_array()
        .ok_or(E::Invalid("locator retained input entities"))?;
    if inputs.len() != expected.len()
        || inputs.iter().any(|row| {
            row["entity_ref"]
                .as_str()
                .and_then(|reference| expected.get(reference))
                .is_none_or(|(digest, size)| {
                    row["sha256"].as_str() != Some(digest.as_str())
                        || row["size_bytes"].as_u64() != Some(*size)
                })
        })
    {
        return Err(E::Conflict("locator retained input entities differ"));
    }
    let outputs = event["entities"]["outputs"]
        .as_array()
        .ok_or(E::Invalid("locator retained output entities"))?;
    let byproducts = event["entities"]["byproducts"]
        .as_array()
        .ok_or(E::Invalid("locator retained byproducts"))?;
    if outputs.len() != 1
        || outputs[0]["entity_ref"] != successor_ref
        || outputs[0]["sha256"] != Digest256::of_bytes(&bound.successor_raw).to_hex()
        || outputs[0]["size_bytes"].as_u64() != Some(bound.successor_raw.len() as u64)
        || byproducts.len() != 1
        || byproducts[0]["entity_ref"] != environment_ref
        || byproducts[0]["sha256"] != Digest256::of_bytes(get(&environment_ref)?).to_hex()
        || byproducts[0]["size_bytes"].as_u64() != Some(get(&environment_ref)?.len() as u64)
    {
        return Err(E::Conflict("locator retained output entities differ"));
    }
    let paths = components
        .members()
        .map(|member| member.path.as_str())
        .collect::<BTreeSet<_>>();
    if crate::source_serialization::RETAINED_LOCATOR_COMPONENTS
        .iter()
        .any(|path| !paths.contains(path))
    {
        return Err(E::Denied("locator retained software component absent"));
    }
    let selected_software = crate::source_serialization::selected_components(
        software, components, deadline, cancelled,
    )?;
    let observed = event["method"]["software_components"]
        .as_array()
        .ok_or(E::Invalid("locator retained software observations"))?;
    if observed.len() != selected_software.len() + 1
        || observed[..selected_software.len()] != selected_software
        || observed.last().is_none_or(|runtime| {
            runtime["name"] != "executing native process"
                || runtime["role"] != "serialization-runner"
                || runtime["artifact_ref"] != "runtime:tos-native-executable"
                || runtime["verification_status"] != "verified"
                || runtime["artifact_sha256"]
                    != event["method"]["environment"]["runtime_artifact_sha256"]
        })
    {
        return Err(E::Conflict("locator retained software observations differ"));
    }
    selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
    Ok(Digest256::of_bytes(&request_bytes))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    fn test_cut(files: &BTreeMap<String, Vec<u8>>, root: &Path) -> CorpusCutReader {
        use std::time::Duration;
        use tos_foundation::{
            CanonicalProfile, JsonLimits, JsonMode, canonical_bytes_v1, parse_json,
        };
        use tos_source_store::{CorpusReader, CutReadLimits, ReadLimits};

        std::fs::create_dir_all(root.join("objects")).unwrap();
        std::fs::create_dir_all(root.join("revisions")).unwrap();
        let files = files
            .iter()
            .map(|(path, raw)| {
                let sha = Digest256::of_bytes(raw).to_hex();
                std::fs::write(root.join("objects").join(&sha), raw).unwrap();
                json!({"path":path,"sha256":sha,"size_bytes":raw.len(),"mode":420})
            })
            .collect::<Vec<_>>();
        let mut manifest = json!({"schema_version":"tos_corpus_snapshot_v1","base_revision":null,
            "files":files,"identities":{},"dependencies":{},"retirements":[],
            "validator_sha256":"a".repeat(64)});
        let canonical = |value: &Value| {
            let bytes = serde_json::to_vec(value).unwrap();
            let parsed =
                parse_json(&bytes, JsonMode::PublishedStrict, JsonLimits::default()).unwrap();
            canonical_bytes_v1(
                parsed.root(),
                CanonicalProfile::CorpusSnapshotV1,
                JsonLimits::default(),
            )
            .unwrap()
        };
        let revision = SourceRevision(Digest256::of_bytes(&canonical(&manifest)));
        manifest["revision"] = json!(revision.0.to_hex());
        let home = root.join("revisions").join(revision.0.to_hex());
        std::fs::create_dir(&home).unwrap();
        std::fs::write(home.join("snapshot.json"), canonical(&manifest)).unwrap();
        let reader = CorpusReader::open_existing(
            root,
            ReadLimits {
                max_manifest_bytes: 4_194_304,
                max_manifest_entries: 2048,
                max_selected_object_bytes: cmd::SELECTED_SOURCE_MAX_MEMBER_BYTES as u64,
                json: JsonLimits::default(),
            },
        )
        .unwrap();
        reader
            .open_source_cut(
                revision,
                CutReadLimits {
                    max_revisions: 4,
                    max_members: 2048,
                    max_total_bytes: cmd::SELECTED_SOURCE_MAX_BYTES as u64,
                    max_member_bytes: cmd::SELECTED_SOURCE_MAX_MEMBER_BYTES as u64,
                },
                Instant::now() + Duration::from_secs(30),
                &AtomicBool::new(false),
            )
            .unwrap()
    }

    fn config() -> Value {
        let home = "ToS/source-witnesses/works/example/editions/example/items/example";
        json!({
            "schema_version":"tos_retained_text_locator_revision_owner_v1",
            "uid":1000,
            "principal_id":"agent.example",
            "authority_ref":"owner.example",
            "publication_authority":{"ref":"ToS/review-ledger/locator-test-authority.json","sha256":"5".repeat(64)},
            "expires_at":"2099-01-01T00:00:00Z",
            "source_root":"/owner/source",
            "allowed_operations":["text-unit.locators-revise"],
            "predecessor":{
                "ref":format!("{home}/source-text-unit-packet.v1.json"),
                "sha256":"0".repeat(64),
                "packet_id":format!("tos.source-text-unit-packet.sid-{}", "1".repeat(32))
            },
            "successor":{
                "ref":format!("{home}/source-text-unit-packet.v2.json"),
                "packet_id":format!("tos.source-text-unit-packet.sid-{}", "2".repeat(32))
            },
            "locator_plan_sha256":"3".repeat(64),
            "rights_records":[{"ref":format!("{home}/rights.json"),"sha256":"4".repeat(64)}],
            "provenance_event_id":"tos.event.example"
        })
    }

    fn selected(value: &Value) -> R<()> {
        selection(&cmd::parse(&serde_json::to_vec(value).unwrap()).unwrap())
    }

    #[test]
    fn locator_grant_selects_one_adjacent_successor_and_exact_rights() {
        let schema = include_bytes!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../../ToS/contracts/retained-text-locator-revision-owner.schema.json"
        ));
        let packet_schema = include_bytes!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../../ToS/contracts/source-text-unit-packet-v1.schema.json"
        ));
        let event_schema = include_bytes!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../../ToS/contracts/provenance-event-v2.schema.json"
        ));
        let probe = tos_validation::SchemaBackendProbe::new(
            [
                tos_validation::SchemaResource {
                    uri: format!("https://tree-of-sophia.local/{SCHEMA}"),
                    raw: schema.to_vec(),
                },
                tos_validation::SchemaResource {
                    uri: format!("https://tree-of-sophia.local/{PACKET_SCHEMA}"),
                    raw: packet_schema.to_vec(),
                },
                tos_validation::SchemaResource {
                    uri: format!("https://tree-of-sophia.local/{EVENT_SCHEMA}"),
                    raw: event_schema.to_vec(),
                },
            ],
            tos_validation::FormatProfile::AssertedSourceCandidateV1,
        )
        .unwrap();
        let original = config();
        assert!(
            probe
                .is_valid_raw(
                    &format!("https://tree-of-sophia.local/{SCHEMA}"),
                    &serde_json::to_vec(&original).unwrap()
                )
                .unwrap()
        );
        let mut bad_event = original.clone();
        bad_event["provenance_event_id"] = json!("not-an-event-id");
        assert!(
            !probe
                .is_valid_raw(
                    &format!("https://tree-of-sophia.local/{SCHEMA}"),
                    &serde_json::to_vec(&bad_event).unwrap()
                )
                .unwrap()
        );
        selected(&original).unwrap();
        for (pointer, replacement) in [
            ("/allowed_operations", json!(["native-text.create"])),
            (
                "/successor/ref",
                json!("ToS/source-witnesses/works/other/source-text-unit-packet.v2.json"),
            ),
            (
                "/successor/packet_id",
                original["predecessor"]["packet_id"].clone(),
            ),
            ("/predecessor/sha256", json!("bad")),
            ("/rights_records", json!([])),
            (
                "/rights_records/0/ref",
                json!("ToS/source-witnesses/works/example/../rights.json"),
            ),
        ] {
            let mut changed = original.clone();
            *changed.pointer_mut(pointer).unwrap() = replacement;
            assert!(selected(&changed).is_err(), "{pointer}");
        }
        let mut duplicate = original.clone();
        duplicate["rights_records"]
            .as_array_mut()
            .unwrap()
            .push(original["rights_records"][0].clone());
        assert!(selected(&duplicate).is_err());
    }

    #[test]
    fn locator_inputs_bind_exact_packet_plan_and_rights_bytes() {
        let mut grant = config();
        let right_ref = grant["rights_records"][0]["ref"]
            .as_str()
            .unwrap()
            .to_owned();
        let right_raw = b"selected rights bytes".to_vec();
        let rights = BTreeMap::from([(right_ref.clone(), right_raw.clone())]);
        let plan = b"selected locator plan";
        let packet = json!({
            "schema_version":"tos_source_text_unit_packet_v1",
            "packet_id":grant["predecessor"]["packet_id"],
            "packet_version":1,
            "content_posture":"source_bound",
            "rights_and_visibility":{
                "source_visibility":"public","packet_visibility":"public",
                "effective_visibility":"public","publication_authorized":true,
                "private_source_used":false,"rights_record_refs":[right_ref]
            },
            "source_layer":{"visibility":"public","publication_authorized":true}
        });
        let packet_raw = serde_json::to_vec(&packet).unwrap();
        grant["predecessor"]["sha256"] = json!(Digest256::of_bytes(&packet_raw).to_hex());
        grant["locator_plan_sha256"] = json!(Digest256::of_bytes(plan).to_hex());
        grant["rights_records"][0]["sha256"] = json!(Digest256::of_bytes(&right_raw).to_hex());
        let grant = cmd::parse(&serde_json::to_vec(&grant).unwrap()).unwrap();
        selected_inputs(&grant, &packet_raw, plan, &rights).unwrap();
        assert!(selected_inputs(&grant, b"changed packet", plan, &rights).is_err());
        assert!(selected_inputs(&grant, &packet_raw, b"changed plan", &rights).is_err());
        let mut changed = rights.clone();
        changed.values_mut().next().unwrap().push(b'!');
        assert!(selected_inputs(&grant, &packet_raw, plan, &changed).is_err());
        assert!(selected_inputs(&grant, &packet_raw, plan, &BTreeMap::new()).is_err());
    }

    #[test]
    fn locator_metadata_requires_item_layer_and_affirmative_rights_scope() {
        let grant = config();
        let old = grant["predecessor"]["ref"].as_str().unwrap();
        let home = old.rsplit_once('/').unwrap().0;
        let right_ref = grant["rights_records"][0]["ref"].as_str().unwrap();
        let layer = b"source layer";
        let layer_sha = Digest256::of_bytes(layer).to_hex();
        let layer_id = format!("tos.file.sha256.{layer_sha}");
        let original_sha = "1".repeat(64);
        let original_id = format!("tos.file.sha256.{original_sha}");
        let item_id = "tos.item.example";
        let packet = json!({
            "source_scope":{"item_ref":item_id,"edition_ref":"tos.edition.example",
                "file_ref":original_id,"file_sha256":original_sha},
            "source_layer":{"text_layer_sha256":layer_sha,
                "text_layer_ref":format!("{home}/payload/layer.txt")}
        });
        let manifest = json!({"schema_version":"tos_source_item_manifest_v1",
        "item_id":item_id,"embodiment_ref":"tos.edition.example","rights_ref":right_ref,
        "payload_files":[
            {"file_id":original_id,"sha256":original_sha,"relative_path":"payload/original.txt"},
            {"file_id":layer_id,"sha256":layer_sha,"relative_path":"payload/layer.txt"}
        ]});
        let right = json!({"assessment_status":"public_domain_reviewed","review_status":"unreviewed",
            "visibility":"public_payload","redistribution_posture":"authorized_with_conditions",
            "derivative_posture":"allowed_with_conditions","license_uri":"https://example.test/license",
            "source_refs":["https://example.test/license"],
            "scope_refs":[item_id,original_id,layer_id]});
        let as_value = |v: &Value| cmd::parse(&serde_json::to_vec(v).unwrap()).unwrap();
        let mut rights =
            BTreeMap::from([(right_ref.to_owned(), serde_json::to_vec(&right).unwrap())]);
        let grant = as_value(&grant);
        let packet = as_value(&packet);
        let manifest = as_value(&manifest);
        retained_metadata(&grant, &packet, &manifest, &rights, layer).unwrap();
        assert!(retained_metadata(&grant, &packet, &manifest, &rights, b"other layer").is_err());
        let mut missing_license = right.clone();
        missing_license["source_refs"] = json!(["https://example.test/other"]);
        rights.insert(
            right_ref.to_owned(),
            serde_json::to_vec(&missing_license).unwrap(),
        );
        assert!(retained_metadata(&grant, &packet, &manifest, &rights, layer).is_err());
        let mut denied = right;
        denied["assessment_status"] = json!("permission_denied");
        rights.insert(right_ref.to_owned(), serde_json::to_vec(&denied).unwrap());
        assert!(retained_metadata(&grant, &packet, &manifest, &rights, layer).is_err());
    }

    #[test]
    fn locator_grant_rechecks_private_root_mode() {
        use std::os::unix::fs::PermissionsExt;
        use std::time::Duration;

        let tmp = tempfile::tempdir().unwrap();
        let root = tmp.path().join("source");
        std::fs::create_dir(&root).unwrap();
        std::fs::set_permissions(&root, std::fs::Permissions::from_mode(0o700)).unwrap();
        let mut grant = config();
        grant["uid"] = json!(rustix::process::geteuid().as_raw());
        grant["source_root"] = json!(root.to_str().unwrap());
        let raw = serde_json::to_vec(&grant).unwrap();
        let path = tmp.path().join("owner.json");
        std::fs::write(&path, &raw).unwrap();
        std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600)).unwrap();
        let deadline = Instant::now() + Duration::from_secs(30);
        let cancelled = AtomicBool::new(false);
        let (filesystem, selected_raw) =
            CreationFilesystem::select_protected_native_owner(&path, deadline, &cancelled).unwrap();
        let selected = RetainedLocatorSelection {
            filesystem,
            config: cmd::parse(&selected_raw).unwrap(),
            raw: selected_raw,
            schemas: BTreeMap::new(),
            source_revision: SourceRevision(Digest256::of_bytes(b"test revision")),
        };
        selected.verify_current(deadline, &cancelled).unwrap();
        std::fs::set_permissions(&root, std::fs::Permissions::from_mode(0o755)).unwrap();
        assert!(selected.verify_current(deadline, &cancelled).is_err());
    }

    #[test]
    fn locator_selection_reads_only_its_bound_source_cut() {
        use std::os::unix::fs::PermissionsExt;
        use std::time::Duration;
        use tos_validation::{
            FormatProfile, in_process::InputMode, source_cut::InProcessCutSchemaExecutor,
        };

        let repo = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../..")
            .canonicalize()
            .unwrap();
        let home = "ToS/source-witnesses/works/plotinus/enneads/expressions/retained-enneads-en-guthrie1918-gutenberg/editions/retained-reading/items/retained-antiquity-20261027";
        let old_ref = format!("{home}/source-text-unit-packet.v1.json");
        let right_ref = format!("{home}/rights.json");
        let manifest_ref = format!("{home}/item.manifest.json");
        let original: Value =
            serde_json::from_slice(&std::fs::read(repo.join(&old_ref)).unwrap()).unwrap();
        let mut packet: Value = serde_json::from_slice(&std::fs::read(repo.join(
            "tests/fixtures/native-text-binding/source-text-unit-v1-abc/variant-a-source-layout-observation.json"
        )).unwrap()).unwrap();
        packet["source_scope"] = original["source_scope"].clone();
        packet["rights_and_visibility"] = original["rights_and_visibility"].clone();
        packet["content_posture"] = json!("source_bound");
        fn replace_maker(value: &mut Value) {
            match value {
                Value::Object(fields) => {
                    for (key, value) in fields {
                        if key == "maker_kind" && *value == json!("synthetic_fixture") {
                            *value = json!("software");
                        } else {
                            replace_maker(value);
                        }
                    }
                }
                Value::Array(items) => {
                    for item in items {
                        replace_maker(item);
                    }
                }
                _ => (),
            }
        }
        replace_maker(&mut packet);
        let mut manifest: Value =
            serde_json::from_slice(&std::fs::read(repo.join(&manifest_ref)).unwrap()).unwrap();
        let mut right: Value =
            serde_json::from_slice(&std::fs::read(repo.join(&right_ref)).unwrap()).unwrap();
        let old_layer = original["source_layer"]["text_layer_sha256"]
            .as_str()
            .unwrap()
            .to_owned();
        let old_layer_id = format!("tos.file.sha256.{old_layer}");
        let layer = std::fs::read(repo.join("ToS/research-packets/foundation-laboratory-2026-07/source-text-unit-v1-abc/public-synthetic-source.x-tos-unit.txt")).unwrap();
        let layer_sha = Digest256::of_bytes(&layer).to_hex();
        let layer_ref = format!("{home}/payload/reading-layer.txt");
        packet["source_layer"]["text_layer_ref"] = json!(layer_ref);
        let layer_id = format!("tos.file.sha256.{layer_sha}");
        packet["source_layer"]["text_layer_sha256"] = json!(layer_sha);
        for anchor in packet["anchors"].as_array_mut().unwrap() {
            anchor["text_layer_sha256"] = json!(layer_sha);
            anchor["text_layer_ref"] = json!(layer_ref);
        }
        for file in manifest["payload_files"].as_array_mut().unwrap() {
            if file["file_id"] == old_layer_id {
                file["file_id"] = json!(layer_id);
                file["sha256"] = json!(layer_sha);
                file["byte_size"] = json!(layer.len());
            }
        }
        for scope in right["scope_refs"].as_array_mut().unwrap() {
            if scope == &json!(old_layer_id) {
                *scope = json!(layer_id);
            }
        }
        let packet_raw = serde_json::to_vec(&packet).unwrap();
        let manifest_raw = serde_json::to_vec(&manifest).unwrap();
        let right_raw = serde_json::to_vec(&right).unwrap();
        let returns: serde_json::Map<String, Value> = packet["anchors"]
            .as_array()
            .unwrap()
            .iter()
            .map(|anchor| {
                (
                    anchor["anchor_ref"].as_str().unwrap().to_owned(),
                    json!(["https://example.test/text#section"]),
                )
            })
            .collect();
        let plan = serde_json::to_vec(
            &json!({"schema_version":"tos_retained_text_locator_plan_v1","source_returns":returns}),
        )
        .unwrap();
        let tmp = tempfile::tempdir().unwrap();
        let source_root = tmp.path().join("source");
        std::fs::create_dir(&source_root).unwrap();
        std::fs::set_permissions(&source_root, std::fs::Permissions::from_mode(0o700)).unwrap();
        let mut grant = config();
        grant["uid"] = json!(rustix::process::geteuid().as_raw());
        grant["source_root"] = json!(source_root.to_str().unwrap());
        grant["predecessor"] = json!({"ref":old_ref,"sha256":Digest256::of_bytes(&packet_raw).to_hex(),"packet_id":packet["packet_id"]});
        grant["successor"]["ref"] = json!(format!("{home}/source-text-unit-packet.v2.json"));
        grant["locator_plan_sha256"] = json!(Digest256::of_bytes(&plan).to_hex());
        grant["rights_records"] =
            json!([{"ref":right_ref,"sha256":Digest256::of_bytes(&right_raw).to_hex()}]);
        let authority_ref = "ToS/review-ledger/locator-test-authority.json";
        let authority = json!({
            "schema_version":"tos_retained_text_locator_authority_v1",
            "authority_id":grant["authority_ref"], "granted_to":grant["principal_id"],
            "operator_scope":{"operator_ref":"test:operator","delegated_by":"test:delegator","holder_task_ref":"test:holder","goal_sha256":"6".repeat(64)},
            "issued_at":"2026-01-01T00:00:00Z","expires_at":"2099-01-01T00:00:00Z",
            "predecessor":grant["predecessor"],"successor":grant["successor"],
            "locator_plan_sha256":grant["locator_plan_sha256"],"rights_records":grant["rights_records"],
            "provenance_event_id":grant["provenance_event_id"],
            "permissions":["text-unit.locators-revise"],"external_publication_authorized":true,
            "human_review_performed":false,"scope_statement":"Synthetic test scope."
        });
        let authority_raw = serde_json::to_vec(&authority).unwrap();
        grant["publication_authority"] =
            json!({"ref":authority_ref,"sha256":Digest256::of_bytes(&authority_raw).to_hex()});
        // Rebinding altered bytes must not turn an out-of-scope delegation into authority.
        for (field, value) in [
            ("granted_to", json!("agent.other")),
            ("locator_plan_sha256", json!("0".repeat(64))),
            ("external_publication_authorized", json!(false)),
            ("expires_at", json!("2026-01-02T00:00:00Z")),
        ] {
            let mut altered = authority.clone();
            altered[field] = value;
            let raw = serde_json::to_vec(&altered).unwrap();
            let mut altered_grant = grant.clone();
            altered_grant["publication_authority"]["sha256"] =
                json!(Digest256::of_bytes(&raw).to_hex());
            let parsed = cmd::parse(&serde_json::to_vec(&altered_grant).unwrap()).unwrap();
            assert!(
                verify_authority(&parsed, authority_ref, &raw).is_err(),
                "scope field {field}"
            );
        }
        let grant_path = tmp.path().join("owner.json");
        std::fs::write(&grant_path, serde_json::to_vec(&grant).unwrap()).unwrap();
        std::fs::set_permissions(&grant_path, std::fs::Permissions::from_mode(0o600)).unwrap();
        let mut files = BTreeMap::new();
        for name in SCHEMAS {
            files.insert(name.to_owned(), std::fs::read(repo.join(name)).unwrap());
        }
        files.insert(authority_ref.to_owned(), authority_raw);
        files.insert(old_ref.clone(), packet_raw);
        files.insert(manifest_ref, manifest_raw);
        files.insert(right_ref, right_raw);
        let cut = test_cut(&files, &tmp.path().join("store"));
        for (path, raw) in &files {
            let destination = source_root.join(path);
            std::fs::create_dir_all(destination.parent().unwrap()).unwrap();
            std::fs::write(&destination, raw).unwrap();
            std::fs::set_permissions(destination, std::fs::Permissions::from_mode(0o644)).unwrap();
        }
        let deadline = Instant::now() + Duration::from_secs(240);
        let cancelled = AtomicBool::new(false);
        let mut worker = InProcessCutSchemaExecutor::from_cut(
            &cut,
            FormatProfile::AssertedSourceCandidateV1,
            InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .unwrap();
        let selected =
            RetainedLocatorSelection::select(&grant_path, &cut, &mut worker, deadline, &cancelled)
                .unwrap();
        let bound = selected
            .bind_inputs(&cut, &plan, &layer, &mut worker, deadline, &cancelled)
            .unwrap();
        selected
            .verify_complete_source(&cut, deadline, &cancelled)
            .unwrap();
        let changed = source_root.join(&old_ref);
        std::fs::write(&changed, b"changed").unwrap();
        assert!(
            selected
                .verify_complete_source(&cut, deadline, &cancelled)
                .is_err()
        );
        std::fs::write(&changed, &bound.predecessor_raw).unwrap();
        selected
            .verify_complete_source(&cut, deadline, &cancelled)
            .unwrap();
        assert_eq!(bound.source_revision, cut.current().revision());
        assert_eq!(bound.layer_sha256, Digest256::of_bytes(&layer));
        assert_eq!(cmd::integer(&bound.successor, "packet_version").unwrap(), 2);
        check_cut_identities(&cut, &selected, &bound, deadline, &cancelled).unwrap();
        let component_files = crate::source_serialization::RETAINED_LOCATOR_COMPONENTS
            .iter()
            .map(|path| (path.to_string(), std::fs::read(repo.join(path)).unwrap()))
            .collect::<BTreeMap<_, _>>();
        let (software, components) =
            crate::source_creation_store::native_owner_test_support::software(
                &repo,
                &component_files,
                tmp.path(),
                deadline,
                &cancelled,
            );
        let partial = software
            .select_components(&[RelativePath::parse(
                crate::source_serialization::RETAINED_LOCATOR_COMPONENTS[0],
            )
            .unwrap()])
            .unwrap();
        assert!(
            crate::source_serialization::capture_retained_locator(
                &selected, &bound, &layer, &software, &partial, deadline, &cancelled,
            )
            .is_err()
        );
        let capture = crate::source_serialization::capture_retained_locator(
            &selected,
            &bound,
            &layer,
            &software,
            &components,
            deadline,
            &cancelled,
        )
        .unwrap();
        crate::source_text_layer_entry::checked_schema(
            &mut worker,
            &capture.event_ref,
            &capture.event_raw,
            EVENT_SCHEMA,
            deadline,
            &cancelled,
        )
        .unwrap();
        let event: Value = serde_json::from_slice(&capture.event_raw).unwrap();
        assert!(
            tos_validation::provenance_rules::semantic_issues(&event, 256, deadline)
                .unwrap()
                .is_empty()
        );
        assert_eq!(
            event["entities"]["outputs"][0]["sha256"],
            Digest256::of_bytes(&bound.successor_raw).to_hex()
        );
        assert_eq!(
            event["rights_and_visibility"]["publication_authorized"],
            true
        );
        assert_eq!(
            event["method"]["configuration_binding"]["ref"],
            capture.plan_ref
        );
        assert_eq!(event["record_binding"]["manifest_ref"], capture.receipt_ref);
        assert_eq!(
            event["method"]["environment"]["environment_profile_binding"]["ref"],
            capture.environment_ref
        );
        assert_eq!(
            event["method"]["environment"]["environment_profile_binding"]["sha256"],
            Digest256::of_bytes(&capture.environment_raw).to_hex()
        );
        let mut altered_layer = layer.clone();
        altered_layer[0] ^= 1;
        assert!(
            crate::source_serialization::capture_retained_locator(
                &selected,
                &bound,
                &altered_layer,
                &software,
                &components,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        let request = serde_json::to_vec(&json!({
            "schema_version":"tos_retained_text_locator_command_v1",
            "operation":"text-unit.locators-revise",
            "command_id":"test:locator-revision",
            "expected_source_revision":selected.source_revision.0.to_hex(),
            "expected_configuration_sha256":Digest256::of_bytes(&selected.raw).to_hex(),
            "expected_predecessor_sha256":Digest256::of_bytes(&bound.predecessor_raw).to_hex(),
            "expected_plan_sha256":Digest256::of_bytes(&bound.plan_raw).to_hex()
        }))
        .unwrap();
        let package = prepare_retained_locator_package(
            &selected,
            &bound,
            &request,
            &layer,
            &software,
            &components,
            &mut worker,
            deadline,
            &cancelled,
        )
        .unwrap();
        assert_eq!(package.source_revision, cut.current().revision());
        assert_eq!(package.files.len(), 6);
        let transport =
            crate::source_creation_store::retained_locator_plan(&selected, &package).unwrap();
        assert_eq!(
            transport.transaction_id,
            package.request_sha256.to_prefixed()
        );
        assert_eq!(transport.files.len(), 6);
        assert!(
            transport
                .files
                .iter()
                .all(|file| file.before.is_none() && file.after.is_some())
        );
        let receipt_ref = format!("{home}/source-text-unit-packet.v2.receipt.json");
        let receipt: Value = serde_json::from_slice(&package.files[&receipt_ref]).unwrap();
        for name in ["successor", "request", "plan", "provenance", "environment"] {
            let reference = receipt[name]["ref"].as_str().unwrap();
            assert_eq!(
                receipt[name]["sha256"],
                Digest256::of_bytes(&package.files[reference]).to_hex()
            );
        }
        assert_eq!(
            receipt["request"]["sha256"],
            package.request_sha256.to_hex()
        );
        let verified = verify_retained_locator_package(
            &selected,
            &bound,
            &request,
            &layer,
            &package.files,
            &software,
            &components,
            &mut worker,
            deadline,
            &cancelled,
        )
        .unwrap();
        assert_eq!(verified, package.request_sha256);
        let mut missing = package.files.clone();
        missing.remove(&receipt_ref);
        assert!(
            verify_retained_locator_package(
                &selected,
                &bound,
                &request,
                &layer,
                &missing,
                &software,
                &components,
                &mut worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        let mut changed = package.files.clone();
        let event_ref = receipt["provenance"]["ref"].as_str().unwrap();
        let mut changed_event: Value = serde_json::from_slice(&changed[event_ref]).unwrap();
        changed_event["rights_and_visibility"]["rights_record_bindings"][0]["sha256"] =
            json!("0".repeat(64));
        let mut changed_event_raw =
            cmd::canonical(&cmd::parse(&serde_json::to_vec(&changed_event).unwrap()).unwrap())
                .unwrap();
        changed_event_raw.push(b'\n');
        changed.insert(event_ref.to_owned(), changed_event_raw.clone());
        let mut changed_receipt = receipt.clone();
        changed_receipt["provenance"]["sha256"] =
            json!(Digest256::of_bytes(&changed_event_raw).to_hex());
        let mut changed_receipt_raw =
            cmd::canonical(&cmd::parse(&serde_json::to_vec(&changed_receipt).unwrap()).unwrap())
                .unwrap();
        changed_receipt_raw.push(b'\n');
        changed.insert(receipt_ref.clone(), changed_receipt_raw);
        assert!(
            verify_retained_locator_package(
                &selected,
                &bound,
                &request,
                &layer,
                &changed,
                &software,
                &components,
                &mut worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );

        let mut changed_environment_files = package.files.clone();
        let env_ref = receipt["environment"]["ref"].as_str().unwrap();
        let mut env: Value = serde_json::from_slice(&changed_environment_files[env_ref]).unwrap();
        env["backend"] = json!("different backend");
        let mut env_raw =
            cmd::canonical(&cmd::parse(&serde_json::to_vec(&env).unwrap()).unwrap()).unwrap();
        env_raw.push(b'\n');
        changed_environment_files.insert(env_ref.to_owned(), env_raw.clone());
        let mut environment_event: Value =
            serde_json::from_slice(&package.files[event_ref]).unwrap();
        environment_event["method"]["environment"]["environment_profile_binding"]["sha256"] =
            json!(Digest256::of_bytes(&env_raw).to_hex());
        let mut environment_event_raw =
            cmd::canonical(&cmd::parse(&serde_json::to_vec(&environment_event).unwrap()).unwrap())
                .unwrap();
        environment_event_raw.push(b'\n');
        changed_environment_files.insert(event_ref.to_owned(), environment_event_raw.clone());
        let mut environment_receipt = receipt.clone();
        environment_receipt["environment"]["sha256"] =
            json!(Digest256::of_bytes(&env_raw).to_hex());
        environment_receipt["provenance"]["sha256"] =
            json!(Digest256::of_bytes(&environment_event_raw).to_hex());
        let mut environment_receipt_raw = cmd::canonical(
            &cmd::parse(&serde_json::to_vec(&environment_receipt).unwrap()).unwrap(),
        )
        .unwrap();
        environment_receipt_raw.push(b'\n');
        changed_environment_files.insert(receipt_ref.clone(), environment_receipt_raw);
        assert!(
            verify_retained_locator_package(
                &selected,
                &bound,
                &request,
                &layer,
                &changed_environment_files,
                &software,
                &components,
                &mut worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        let mut changed_request: Value = serde_json::from_slice(&request).unwrap();
        changed_request["expected_plan_sha256"] = json!("0".repeat(64));
        assert!(
            prepare_retained_locator_package(
                &selected,
                &bound,
                &serde_json::to_vec(&changed_request).unwrap(),
                &layer,
                &software,
                &components,
                &mut worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        let mut collision_files = files.clone();
        collision_files.insert(
            format!("{home}/duplicate/source-text-unit-packet.v1.json"),
            bound.predecessor_raw.clone(),
        );
        let collision = test_cut(&collision_files, &tmp.path().join("collision-store"));
        // A different revision is rejected before ownership can be assumed.
        assert!(check_cut_identities(&collision, &selected, &bound, deadline, &cancelled).is_err());
        let mut collision_worker = InProcessCutSchemaExecutor::from_cut(
            &collision,
            FormatProfile::AssertedSourceCandidateV1,
            InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .unwrap();
        let collision_selected = RetainedLocatorSelection::select(
            &grant_path,
            &collision,
            &mut collision_worker,
            deadline,
            &cancelled,
        )
        .unwrap();
        let collision_bound = collision_selected
            .bind_inputs(
                &collision,
                &plan,
                &layer,
                &mut collision_worker,
                deadline,
                &cancelled,
            )
            .unwrap();
        assert!(
            check_cut_identities(
                &collision,
                &collision_selected,
                &collision_bound,
                deadline,
                &cancelled
            )
            .is_err()
        );
        let mut incomplete: Value = serde_json::from_slice(&plan).unwrap();
        let first = packet["anchors"][0]["anchor_ref"].as_str().unwrap();
        incomplete["source_returns"]
            .as_object_mut()
            .unwrap()
            .remove(first);
        let incomplete = serde_json::to_vec(&incomplete).unwrap();
        grant["locator_plan_sha256"] = json!(Digest256::of_bytes(&incomplete).to_hex());
        let incomplete_path = tmp.path().join("incomplete-owner.json");
        std::fs::write(&incomplete_path, serde_json::to_vec(&grant).unwrap()).unwrap();
        std::fs::set_permissions(&incomplete_path, std::fs::Permissions::from_mode(0o600)).unwrap();
        let incomplete_owner = RetainedLocatorSelection::select(
            &incomplete_path,
            &cut,
            &mut worker,
            deadline,
            &cancelled,
        )
        .unwrap();
        assert!(
            incomplete_owner
                .bind_inputs(&cut, &incomplete, &layer, &mut worker, deadline, &cancelled)
                .is_err()
        );
        files.insert("ToS/other.json".to_owned(), b"{}".to_vec());
        let other = test_cut(&files, &tmp.path().join("other-store"));
        assert!(
            selected
                .bind_inputs(&other, &plan, &layer, &mut worker, deadline, &cancelled)
                .is_err()
        );
        let live_layer = source_root.join(&layer_ref);
        std::fs::create_dir_all(live_layer.parent().unwrap()).unwrap();
        std::fs::write(&live_layer, &layer).unwrap();
        for component in components.members() {
            let raw = software
                .read_selected_component(
                    &components,
                    &component.path,
                    8_388_608,
                    deadline,
                    &cancelled,
                )
                .unwrap();
            let destination = source_root.join(component.path.as_str());
            std::fs::create_dir_all(destination.parent().unwrap()).unwrap();
            std::fs::write(destination, raw).unwrap();
        }
        let mut changed_live_layer = layer.clone();
        changed_live_layer[0] ^= 1;
        std::fs::write(&live_layer, changed_live_layer).unwrap();
        assert!(
            crate::source_creation_store::publish_fresh_retained_locator(
                &selected,
                &bound,
                &package,
                &request,
                &layer,
                &cut,
                &software,
                &components,
                &mut worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        std::fs::write(&live_layer, &layer).unwrap();
        let first_component = components.members().next().unwrap();
        let component_path = source_root.join(first_component.path.as_str());
        let original_component = std::fs::read(&component_path).unwrap();
        std::fs::write(&component_path, b"changed implementation").unwrap();
        assert!(
            crate::source_creation_store::publish_fresh_retained_locator(
                &selected,
                &bound,
                &package,
                &request,
                &layer,
                &cut,
                &software,
                &components,
                &mut worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        std::fs::write(&component_path, original_component).unwrap();
        let mut final_worker = InProcessCutSchemaExecutor::from_cut(
            &cut,
            FormatProfile::AssertedSourceCandidateV1,
            InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .unwrap();
        crate::source_creation_store::interrupt_pending_once_for_test();
        assert!(
            crate::source_creation_store::publish_fresh_retained_locator(
                &selected,
                &bound,
                &package,
                &request,
                &layer,
                &cut,
                &software,
                &components,
                &mut final_worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        let mut recovery_worker = InProcessCutSchemaExecutor::from_cut(
            &cut,
            FormatProfile::AssertedSourceCandidateV1,
            InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .unwrap();
        let result = crate::source_creation_store::recover_retained_locator(
            &selected,
            &bound,
            &request,
            &layer,
            &cut,
            &software,
            &components,
            &mut recovery_worker,
            false,
            deadline,
            &cancelled,
        )
        .unwrap();
        assert!(result.committed);
        assert_eq!(
            std::fs::read(source_root.join(&old_ref)).unwrap(),
            bound.predecessor_raw
        );
        for (reference, raw) in &package.files {
            assert_eq!(std::fs::read(source_root.join(reference)).unwrap(), *raw);
        }
        let mut replay_worker = InProcessCutSchemaExecutor::from_cut(
            &cut,
            FormatProfile::AssertedSourceCandidateV1,
            InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .unwrap();
        let replayed = crate::source_creation_store::replay_retained_locator(
            &selected,
            &bound,
            &request,
            &layer,
            &cut,
            &software,
            &components,
            &mut replay_worker,
            deadline,
            &cancelled,
        )
        .unwrap();
        assert!(replayed.committed);
        assert_eq!(replayed.transaction_id, result.transaction_id);
        // Exercise the actual owner CLI adapter with the original request and
        // retained journal, including its protected plan and physical layer.
        let plan_path = tmp.path().join("selected-plan.json");
        std::fs::write(&plan_path, &plan).unwrap();
        std::fs::set_permissions(&plan_path, std::fs::Permissions::from_mode(0o600)).unwrap();
        let revision = cut.current().revision().0.to_hex();
        let mut invocation = json!({
            "assessment_schema_worker":null, "locator_action":"replay",
            "original_source_revision":revision,"source_revision":revision,
            "owner_config":grant_path, "owner_context":plan_path
        });
        let response = crate::source_native_cli::retained_locator::run(
            &invocation,
            &request,
            &cut,
            &software,
            &components,
            deadline,
            &cancelled,
        )
        .unwrap();
        assert_eq!(response["result"]["transaction_id"], result.transaction_id);
        assert_eq!(response["result"]["committed"], true);
        let capture_path = tmp.path().join("software-capture");
        let capture_raw = std::fs::read(capture_path.join("capture.json")).unwrap();
        let capture_manifest: Value = serde_json::from_slice(&capture_raw).unwrap();
        let executable = std::env::current_exe().unwrap();
        let executable_digest =
            crate::source_serialization::observe_executable(deadline, &cancelled)
                .unwrap()
                .current_digest(deadline, &cancelled)
                .unwrap()
                .to_prefixed();
        let full_invocation = json!({
            "schema_version":"tos_local_native_source_invocation_v1",
            "owner_config":grant_path, "owner_context":plan_path,
            "native_executable":executable, "native_executable_sha256":executable_digest,
            "corpus_store":tmp.path().join("store"), "source_revision":format!("sha256:{revision}"),
            "original_source_revision":format!("sha256:{revision}"),
            "software_capture":capture_path,"software_restored_root":tmp.path().join("software-restored"),
            "software_selection":{
                "source_git_commit":capture_manifest["source_git_commit"],
                "source_git_tree":capture_manifest["source_git_tree"],
                "capture_manifest_sha256":Digest256::of_bytes(&capture_raw).to_prefixed()
            },
            "software_components":crate::source_serialization::RETAINED_LOCATOR_COMPONENTS,
            "schema_worker":null,"assessment_schema_worker":null,"locator_action":"replay",
            "budgets":{"max_revisions":4,"max_members":16384,"max_total_bytes":268435456,
                "max_member_bytes":16777216,"max_schema_receipts":128,"max_schema_receipt_bytes":1048576,
                "worker_cpu_seconds":60,"worker_address_space_bytes":1073741824}
        });
        let invocation_path = tmp.path().join("native-invocation.json");
        std::fs::write(
            &invocation_path,
            serde_json::to_vec(&full_invocation).unwrap(),
        )
        .unwrap();
        std::fs::set_permissions(&invocation_path, std::fs::Permissions::from_mode(0o600)).unwrap();
        let full_response =
            crate::source_native_cli::run_local_owner(&invocation_path, request.as_slice())
                .unwrap();
        assert_eq!(
            full_response["result"]["transaction_id"],
            result.transaction_id
        );
        assert!(crate::source_native_cli::run(&invocation_path, request.as_slice()).is_err());
        invocation["locator_action"] = json!("unrecognized");
        assert!(
            crate::source_native_cli::retained_locator::run(
                &invocation,
                &request,
                &cut,
                &software,
                &components,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        let published_event = source_root.join(event_ref);
        let original_event = std::fs::read(&published_event).unwrap();
        std::fs::write(&published_event, b"tampered event").unwrap();
        let mut changed_replay_worker = InProcessCutSchemaExecutor::from_cut(
            &cut,
            FormatProfile::AssertedSourceCandidateV1,
            InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .unwrap();
        assert!(
            crate::source_creation_store::replay_retained_locator(
                &selected,
                &bound,
                &request,
                &layer,
                &cut,
                &software,
                &components,
                &mut changed_replay_worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        std::fs::write(&published_event, original_event).unwrap();

        let rollback_root = tmp.path().join("rollback-source");
        std::fs::create_dir(&rollback_root).unwrap();
        std::fs::set_permissions(&rollback_root, std::fs::Permissions::from_mode(0o700)).unwrap();
        for (path, raw) in &files {
            if path == "ToS/other.json" {
                continue;
            }
            let destination = rollback_root.join(path);
            std::fs::create_dir_all(destination.parent().unwrap()).unwrap();
            std::fs::write(&destination, raw).unwrap();
            std::fs::set_permissions(destination, std::fs::Permissions::from_mode(0o644)).unwrap();
        }
        let rollback_layer = rollback_root.join(&layer_ref);
        std::fs::create_dir_all(rollback_layer.parent().unwrap()).unwrap();
        std::fs::write(&rollback_layer, &layer).unwrap();
        for component in components.members() {
            let raw = software
                .read_selected_component(
                    &components,
                    &component.path,
                    8_388_608,
                    deadline,
                    &cancelled,
                )
                .unwrap();
            let destination = rollback_root.join(component.path.as_str());
            std::fs::create_dir_all(destination.parent().unwrap()).unwrap();
            std::fs::write(destination, raw).unwrap();
        }
        let mut rollback_grant = grant.clone();
        rollback_grant["source_root"] = json!(rollback_root.to_str().unwrap());
        rollback_grant["locator_plan_sha256"] = json!(Digest256::of_bytes(&plan).to_hex());
        let rollback_grant_raw = serde_json::to_vec(&rollback_grant).unwrap();
        let rollback_grant_path = tmp.path().join("rollback-owner.json");
        std::fs::write(&rollback_grant_path, &rollback_grant_raw).unwrap();
        std::fs::set_permissions(&rollback_grant_path, std::fs::Permissions::from_mode(0o600))
            .unwrap();
        let mut rollback_worker = InProcessCutSchemaExecutor::from_cut(
            &cut,
            FormatProfile::AssertedSourceCandidateV1,
            InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .unwrap();
        let rollback_selected = RetainedLocatorSelection::select(
            &rollback_grant_path,
            &cut,
            &mut rollback_worker,
            deadline,
            &cancelled,
        )
        .unwrap();
        let rollback_bound = rollback_selected
            .bind_inputs(
                &cut,
                &plan,
                &layer,
                &mut rollback_worker,
                deadline,
                &cancelled,
            )
            .unwrap();
        let mut rollback_request: Value = serde_json::from_slice(&request).unwrap();
        rollback_request["command_id"] = json!("test:locator-rollback");
        rollback_request["expected_configuration_sha256"] =
            json!(Digest256::of_bytes(&rollback_grant_raw).to_hex());
        let rollback_request = serde_json::to_vec(&rollback_request).unwrap();
        let rollback_package = prepare_retained_locator_package(
            &rollback_selected,
            &rollback_bound,
            &rollback_request,
            &layer,
            &software,
            &components,
            &mut rollback_worker,
            deadline,
            &cancelled,
        )
        .unwrap();
        crate::source_creation_store::interrupt_pending_once_for_test();
        assert!(
            crate::source_creation_store::publish_fresh_retained_locator(
                &rollback_selected,
                &rollback_bound,
                &rollback_package,
                &rollback_request,
                &layer,
                &cut,
                &software,
                &components,
                &mut rollback_worker,
                deadline,
                &cancelled,
            )
            .is_err()
        );
        let mut rollback_recovery_worker = InProcessCutSchemaExecutor::from_cut(
            &cut,
            FormatProfile::AssertedSourceCandidateV1,
            InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .unwrap();
        let rolled_back = crate::source_creation_store::recover_retained_locator(
            &rollback_selected,
            &rollback_bound,
            &rollback_request,
            &layer,
            &cut,
            &software,
            &components,
            &mut rollback_recovery_worker,
            true,
            deadline,
            &cancelled,
        )
        .unwrap();
        assert!(!rolled_back.committed);
        assert_eq!(
            std::fs::read(rollback_root.join(&old_ref)).unwrap(),
            rollback_bound.predecessor_raw
        );
        for reference in rollback_package.files.keys() {
            assert!(!rollback_root.join(reference).exists());
        }
    }
}
