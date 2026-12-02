//! Explicit local invocation of fixed native source owner families. The selected
//! cut, software capture and schema engine identify the selected inputs.

use crate::source_command::{self as cmd, SourceCommandError, SourceCommandResult};
use crate::source_serialization::observe_executable;
use crate::source_text_alignment_entry::{
    NativeAlignmentRecovery, describe_owner_alignment_selected,
    execute_owner_alignment_from_captures, inspect_owner_alignment_recovery_selected,
    inspect_owner_alignment_selected, prepare_owner_alignment_from_captures,
    selected_owner_cli_profile,
};
use crate::source_text_owner::{normalized_absolute, read_absolute};
use serde_json::{Value, json};
use std::io::Read;
use std::path::Path;
use std::sync::Arc;
use std::sync::atomic::AtomicBool;
use std::time::{Duration, Instant};
use tos_foundation::{Digest256, JsonLimits, RelativePath, SourceRevision};
use tos_source_store::{
    CorpusReader, CutReadLimits, ReadLimits, SoftwareCaptureReader, SoftwareCaptureSelectionV1,
};
use tos_validation::FormatProfile;
use tos_validation::source_cut::{CutSchemaExecutor, InProcessCutSchemaExecutor};

#[path = "source_native_agent_publication_cli.rs"]
mod agent_publication;
#[path = "source_native_claim_cli.rs"]
mod claim;
#[path = "source_native_collection_cli.rs"]
mod collection;
#[path = "source_native_creation_cli.rs"]
mod creation;
#[path = "source_native_edition_cli.rs"]
mod edition;
#[path = "source_native_forms_cli.rs"]
mod forms;
#[path = "source_native_legacy_claim_cli.rs"]
mod legacy_claim;
pub(crate) use legacy_claim::engine::HistoricalSchemas;
#[path = "source_native_metadata_publication_cli.rs"]
mod metadata_publication;
#[path = "source_native_object_link_cli.rs"]
mod object_link;
#[path = "source_native_pg_artifact_creation_cli.rs"]
mod pg_artifact_creation;
#[path = "source_pg_bootstrap_cli.rs"]
mod pg_bootstrap;
#[path = "source_pg_bootstrap_streamed_cli.rs"]
mod pg_bootstrap_streamed;
#[path = "source_native_pg_claim_cli.rs"]
mod pg_claims;
#[path = "source_native_pg_creation_cli.rs"]
mod pg_creation;
#[path = "source_native_pg_forms_historical_cli.rs"]
pub(crate) mod pg_forms_historical;
#[path = "source_native_pg_growth_cli.rs"]
mod pg_growth;
#[path = "source_native_pg_item_adoption_cli.rs"]
mod pg_item_adoption;
pub(crate) use pg_growth::context_with_pg_exact_reads;
pub(crate) use pg_growth::{
    PgGrowthCurrentInput, PgGrowthFamily, expected_growth_revision_indexes,
};

/// Bounded mixed-inventory adapter for the current captured Historical Claim
/// owner. The engine remains under the maintained historical Claim CLI owner.
pub(crate) fn pg_current_historical_claim_owner_contribution(
    ctx: &crate::source_command::CommandContext,
    file: &crate::source_command::SourceFile,
    source_profiles: tos_foundation::JsonValue,
    worker: &mut impl crate::source_creation::CreationSchemaExecutor,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> SourceCommandResult<tos_foundation::JsonValue> {
    legacy_claim::engine::pg_current_owner_inventory_contribution(
        ctx,
        file,
        source_profiles,
        worker,
        deadline,
        cancelled,
    )
}

pub(crate) fn pg_historical_claim_required_contract_paths() -> Vec<String> {
    legacy_claim::engine::pg_required_contract_paths()
}
#[path = "source_native_pg_navigation_policy_cli.rs"]
mod pg_navigation_policy;
#[path = "source_native_pg_private_alignment_cli.rs"]
mod pg_private_alignment;
#[path = "source_native_pg_private_assessment_cli.rs"]
pub(crate) mod pg_private_assessment;
#[path = "source_native_pg_private_owner_cli.rs"]
mod pg_private_owner;
#[path = "source_native_pg_private_text_cli.rs"]
mod pg_private_text;
#[path = "source_native_pg_public_text_cli.rs"]
mod pg_public_text;
#[path = "source_native_pg_revision_cli.rs"]
mod pg_revision;
#[path = "source_native_pg_rights_revoke_cli.rs"]
mod pg_rights_revoke;
#[path = "source_native_pg_selected_revision.rs"]
pub(crate) mod pg_selected_revision;
#[path = "source_native_prepared_transport.rs"]
mod prepared_transport;
#[path = "source_native_private_assessment_cli.rs"]
pub(crate) mod private_assessment;
#[path = "source_native_private_cli.rs"]
pub(crate) mod private_owner;
#[path = "source_native_public_text_cli.rs"]
mod public_text;
#[path = "source_native_responsibility_cli.rs"]
mod responsibility;
#[path = "source_native_retained_locator_cli.rs"]
pub(crate) mod retained_locator;
#[path = "source_native_revisions_cli.rs"]
pub(crate) mod revisions;
#[path = "source_navigation_model_artifact.rs"]
mod source_navigation_model_artifact;
#[path = "source_navigation_model_cleanup.rs"]
mod source_navigation_model_cleanup;
#[path = "source_navigation_model_compile.rs"]
mod source_navigation_model_compile;
#[path = "source_navigation_model_prepare_cli.rs"]
mod source_navigation_model_prepare;
#[path = "source_navigation_model_process.rs"]
mod source_navigation_model_process;
#[path = "source_native_text_cli.rs"]
mod text_owner;
#[path = "source_native_work_cli.rs"]
mod work;

#[path = "source_native_corpus_cli.rs"]
mod corpus_consumer;

const MAX_INVOCATION: usize = 1_048_576;
const MAX_REQUEST: usize = 1_048_576;

fn text<'a>(value: &'a Value, key: &str) -> SourceCommandResult<&'a str> {
    value
        .get(key)
        .and_then(Value::as_str)
        .ok_or(SourceCommandError::Invalid("native invocation field"))
}

fn number(value: &Value, key: &str) -> SourceCommandResult<u64> {
    value
        .get(key)
        .and_then(Value::as_u64)
        .filter(|n| *n > 0)
        .ok_or(SourceCommandError::Invalid("native invocation budget"))
}

fn capped(value: &Value, key: &str, maximum: u64) -> SourceCommandResult<u64> {
    let selected = number(value, key)?;
    if selected > maximum {
        return Err(SourceCommandError::Invalid(
            "native invocation budget exceeds selected profile",
        ));
    }
    Ok(selected)
}

fn digest(value: &str) -> SourceCommandResult<Digest256> {
    Digest256::from_prefixed(value)
        .map_err(|_| SourceCommandError::Invalid("native invocation digest"))
}

fn absolute(value: &str) -> SourceCommandResult<std::path::PathBuf> {
    normalized_absolute(value)
}

fn exact(value: &Value, keys: &[&str]) -> SourceCommandResult<()> {
    let object = value
        .as_object()
        .ok_or(SourceCommandError::Invalid("native invocation object"))?;
    if object.len() != keys.len() || object.keys().any(|key| !keys.contains(&key.as_str())) {
        return Err(SourceCommandError::Invalid("native invocation fields"));
    }
    Ok(())
}

fn bounded_read(input: impl Read, max: usize) -> SourceCommandResult<Vec<u8>> {
    let mut raw = Vec::new();
    input
        .take((max + 1) as u64)
        .read_to_end(&mut raw)
        .map_err(|_| SourceCommandError::Invalid("native command input read"))?;
    if raw.len() > max {
        return Err(SourceCommandError::Invalid("native command input budget"));
    }
    Ok(raw)
}

/// Implementation-only discovery uses the packaged descriptor. It does not
/// open a source, invocation, owner configuration or runtime policy.
pub fn discover_commands(handler: Option<&str>) -> SourceCommandResult<Value> {
    if handler.is_some_and(|value| value.len() > 128) {
        return Err(SourceCommandError::Invalid("source discovery handler"));
    }
    let mut catalog: Value = serde_json::from_str(include_str!("source_command_catalog.json"))
        .map_err(|_| SourceCommandError::Invalid("source discovery descriptor"))?;
    if let Some(handler) = handler {
        let handlers = catalog["handlers"]
            .as_array_mut()
            .ok_or(SourceCommandError::Invalid("source discovery handlers"))?;
        handlers.retain(|value| value["handler_id"].as_str() == Some(handler));
        if handlers.len() != 1 {
            return Err(SourceCommandError::Invalid(
                "unknown source discovery handler",
            ));
        }
        catalog["handler_count"] = json!(1);
    }
    Ok(catalog)
}

/// Complete one explicitly selected local invocation. Typed owner handlers
/// reread the protected configuration and invocation at their current-use edge.
pub fn run(invocation_path: &Path, input: impl Read) -> SourceCommandResult<Value> {
    run_selected(invocation_path, input, false, false)
}

/// Source-command entry used only by `tos-native-owner-command`'s local CLI.
/// It enables owner-process-only families such as native model preparation;
/// HTTP/source-command adapters call `run` and remain unable to select them.
pub fn run_local_owner(invocation_path: &Path, input: impl Read) -> SourceCommandResult<Value> {
    run_selected(invocation_path, input, false, true)
}

/// Only the local owner-process CLI calls this private disclosure route.
/// HTTP/source-command adapters continue to call `run` and cannot select it.
pub fn run_private_text(invocation_path: &Path, input: impl Read) -> SourceCommandResult<Value> {
    run_selected(invocation_path, input, true, true)
}

/// Private-stage child entry for the bounded Source Navigation compiler.
/// This accepts only its typed stdin request and never opens an owner grant or
/// a PostgreSQL connection.
pub fn run_source_navigation_model_compile_child() -> SourceCommandResult<()> {
    source_navigation_model_compile::run_stdin()
}

fn run_selected(
    invocation_path: &Path,
    input: impl Read,
    private_owner_process: bool,
    local_owner_process: bool,
) -> SourceCommandResult<Value> {
    let cancelled = Arc::new(AtomicBool::new(false));
    // Legacy native families retain their historical 60-second cooperative
    // deadline. The streamed bootstrap route derives its own bounded whole-
    // invocation deadline only after the canonical invocation is validated,
    // before opening source, STO or PostgreSQL state.
    let invocation_started = Instant::now();
    let read_deadline = invocation_started + Duration::from_secs(60);
    let uid = rustix::process::getuid().as_raw();
    if rustix::process::geteuid().as_raw() != uid {
        return Err(SourceCommandError::Denied("native command setuid refused"));
    }
    let selected = normalized_absolute(
        invocation_path
            .to_str()
            .ok_or(SourceCommandError::Invalid("native invocation path UTF-8"))?,
    )?;
    let raw = read_absolute(
        &selected,
        uid,
        true,
        MAX_INVOCATION,
        read_deadline,
        &cancelled,
    )?;
    let checked = cmd::parse(&raw)?;
    let invocation: Value = serde_json::from_slice(&cmd::canonical(&checked)?)
        .map_err(|_| SourceCommandError::Invalid("native invocation JSON"))?;
    let schema = text(&invocation, "schema_version")?;
    let mut deadline = if schema == "tos_local_pg_source_bootstrap_streamed_invocation_v1" {
        invocation_started
            .checked_add(pg_bootstrap_streamed::invocation_duration(&invocation)?)
            .ok_or(SourceCommandError::Invalid(
                "streamed bootstrap deadline overflow",
            ))?
    } else {
        read_deadline
    };
    let private_pg_text_invocation = schema == "tos_local_pg_private_text_invocation_v1";
    let private_pg_owner_invocation = schema == "tos_local_pg_private_owner_invocation_v1";
    let private_pg_assessment_invocation =
        schema == "tos_local_pg_private_assessment_invocation_v1";
    let private_pg_alignment_invocation = schema == "tos_local_pg_private_alignment_invocation_v1";
    let pg_navigation_policy_invocation =
        schema == "tos_local_pg_source_navigation_policy_invocation_v1";
    if private_owner_process
        && schema != "tos_local_native_source_invocation_v1"
        && !private_pg_text_invocation
        && !private_pg_owner_invocation
        && !private_pg_assessment_invocation
        && !private_pg_alignment_invocation
        && !pg_navigation_policy_invocation
    {
        return Err(SourceCommandError::Denied(
            "private text invocation profile",
        ));
    }
    if private_pg_text_invocation {
        if !private_owner_process {
            return Err(SourceCommandError::Denied(
                "private PostgreSQL Text requires the local owner process",
            ));
        }
        return pg_private_text::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if private_pg_owner_invocation {
        if !private_owner_process {
            return Err(SourceCommandError::Denied(
                "private PostgreSQL owner commands require the local owner process",
            ));
        }
        return pg_private_owner::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if private_pg_assessment_invocation {
        if !private_owner_process {
            return Err(SourceCommandError::Denied(
                "private PostgreSQL Assessment requires the local owner process",
            ));
        }
        return pg_private_assessment::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if private_pg_alignment_invocation {
        if !private_owner_process {
            return Err(SourceCommandError::Denied(
                "private PostgreSQL Alignment requires the local owner process",
            ));
        }
        return pg_private_alignment::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if pg_navigation_policy_invocation {
        if !local_owner_process || private_owner_process {
            return Err(SourceCommandError::Denied(
                "PostgreSQL source navigation policy requires the local owner process",
            ));
        }
        return pg_navigation_policy::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_record_revision_invocation_v1" {
        return pg_revision::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_growth_invocation_v1" {
        return pg_growth::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_global_claims_invocation_v1" {
        return pg_claims::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_public_text_invocation_v1" {
        return pg_public_text::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_forms_historical_invocation_v1" {
        return pg_forms_historical::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_item_adoption_invocation_v1" {
        return pg_item_adoption::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_artifact_creation_invocation_v1" {
        return pg_artifact_creation::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_agent_creation_invocation_v1" {
        return pg_creation::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_historical_profile_creation_invocation_v1" {
        return pg_creation::family::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_source_bootstrap_invocation_v1" {
        return pg_bootstrap::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_source_bootstrap_streamed_invocation_v1" {
        return pg_bootstrap_streamed::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if schema == "tos_local_pg_rights_revoke_invocation_v1" {
        return pg_rights_revoke::run(
            &selected,
            &raw,
            &invocation,
            input,
            uid,
            deadline,
            &cancelled,
        );
    }
    if matches!(
        schema,
        "tos_local_native_corpus_read_invocation_v1"
            | "tos_local_native_corpus_restore_invocation_v1"
    ) {
        let invocation_fence = || {
            if read_absolute(&selected, uid, true, raw.len(), deadline, &cancelled)? != raw {
                return Err(SourceCommandError::Conflict(
                    "corpus consumer invocation changed",
                ));
            }
            Ok(())
        };
        return corpus_consumer::run(
            &invocation,
            input,
            deadline,
            &cancelled,
            raw.len() as u64,
            &invocation_fence,
        );
    }
    let claim_invocation = schema == "tos_local_native_claim_invocation_v1";
    let item_invocation = schema == "tos_local_native_item_invocation_v1";
    let collection_invocation = schema == "tos_local_native_collection_invocation_v1";
    let agent_publication_invocation = schema == "tos_local_native_agent_publication_invocation_v1";
    let metadata_publication_invocation =
        schema == "tos_local_native_metadata_publication_invocation_v1";
    let source_invocation = schema == "tos_local_native_source_invocation_v1";
    let assessment_read_invocation = schema == "tos_local_native_assessment_read_invocation_v1";
    let mut keys = vec![
        "schema_version",
        "owner_config",
        "native_executable",
        "native_executable_sha256",
        "corpus_store",
        "source_revision",
        "software_capture",
        "software_restored_root",
        "software_selection",
        "software_components",
        "schema_worker",
        "budgets",
    ];
    keys.push(
        if item_invocation
            || claim_invocation
            || collection_invocation
            || assessment_read_invocation
        {
            "original_source_revision"
        } else {
            "owner_context"
        },
    );
    if source_invocation && invocation.get("locator_action").is_some() {
        keys.push("locator_action");
    }
    if source_invocation && invocation.get("native_text_read_profile").is_some() {
        keys.push("native_text_read_profile");
    }
    if source_invocation || agent_publication_invocation || metadata_publication_invocation {
        keys.extend(["original_source_revision", "assessment_schema_worker"]);
    } else if assessment_read_invocation {
        keys.push("assessment_schema_worker");
    }
    if agent_publication_invocation || metadata_publication_invocation {
        keys.extend([
            "prepared_database",
            "expected_binding_path",
            "source_inputs_path",
            "source_inputs_sha256",
            "catalog_path",
            "catalog_sha256",
            "descriptor_path",
            "descriptor_sha256",
            "publication_limits",
            "reviewed_execution_transition",
        ]);
    }
    if metadata_publication_invocation {
        keys.extend([
            "reviewed_metadata_transition",
            "expected_creation_receipt_sha256",
            "expected_creation_request_digest",
        ]);
    }
    exact(&invocation, &keys)?;
    if !item_invocation
        && !claim_invocation
        && !source_invocation
        && !assessment_read_invocation
        && !agent_publication_invocation
        && !metadata_publication_invocation
        && !collection_invocation
        && schema != "tos_local_native_owner_invocation_v1"
    {
        return Err(SourceCommandError::Invalid("native invocation profile"));
    }
    let runtime_observation = observe_executable(deadline, &cancelled)?;
    if runtime_observation.current_digest(deadline, &cancelled)?
        != digest(text(&invocation, "native_executable_sha256")?)?
    {
        return Err(SourceCommandError::Conflict(
            "native command executable identity",
        ));
    }
    let request_raw = bounded_read(input, MAX_REQUEST)?;
    let request = cmd::parse(&request_raw)?;
    let operation = cmd::text(
        &request,
        if agent_publication_invocation || metadata_publication_invocation {
            "action"
        } else {
            "operation"
        },
    )?;
    let request_schema = request
        .object_get("schema_version")
        .and_then(|value| value.as_str())
        .unwrap_or("");
    let mut initial_navigation_limits = None;
    if local_owner_process
        && schema == "tos_local_native_source_invocation_v1"
        && request_schema == "tos_local_source_navigation_model_prepare_request_v1"
        && operation == "prepare-initial"
    {
        let owner_path = absolute(text(&invocation, "owner_config")?)?;
        let owner_raw = read_absolute(&owner_path, uid, true, 1_048_576, deadline, &cancelled)?;
        let (read, cut, max_total_ms) =
            source_navigation_model_prepare::initial_invocation_limits(&owner_raw, uid)?;
        initial_navigation_limits = Some((read, cut));
        deadline = invocation_started
            .checked_add(Duration::from_millis(max_total_ms))
            .ok_or(SourceCommandError::Invalid(
                "source-navigation model deadline overflow",
            ))?;
    }
    let locator_request = source_invocation
        && request_schema == "tos_retained_text_locator_command_v1"
        && operation == "text-unit.locators-revise";
    if invocation.get("locator_action").is_some() != locator_request
        || locator_request && (!local_owner_process || private_owner_process)
    {
        return Err(SourceCommandError::Denied(
            "locator requires exact local owner route",
        ));
    }
    if locator_request {
        let max_manifest_bytes = 8 * 1024 * 1024;
        initial_navigation_limits = Some((
            ReadLimits {
                max_manifest_bytes,
                max_manifest_entries: 16384,
                max_selected_object_bytes: 16 * 1024 * 1024,
                json: JsonLimits {
                    max_bytes: max_manifest_bytes,
                    max_visits: 1_000_000,
                    ..JsonLimits::default()
                },
            },
            CutReadLimits {
                max_revisions: 4,
                max_members: 16384,
                max_total_bytes: 256 * 1024 * 1024,
                max_member_bytes: 16 * 1024 * 1024,
            },
        ));
        deadline = invocation_started
            .checked_add(Duration::from_secs(300))
            .ok_or(SourceCommandError::Invalid("locator deadline overflow"))?;
    }
    if private_owner_process != (operation == "native-text.read-private")
        || private_owner_process
            && (!source_invocation
                || request_schema != "tos_local_native_private_text_read_request_v1")
    {
        return Err(SourceCommandError::Denied(
            "private text requires local owner-process route",
        ));
    }
    let assessed_forms_request = request_schema
        == "tos_local_assessed_forms_materialization_request_v1"
        && operation == "materialize_assessed_forms";
    if (request_schema == "tos_local_assessed_forms_materialization_request_v1"
        || operation == "materialize_assessed_forms")
        && (!assessed_forms_request || !assessment_read_invocation)
    {
        return Err(SourceCommandError::Unsupported(
            "native assessed-form request profile",
        ));
    }
    if assessment_read_invocation && !assessed_forms_request {
        return Err(SourceCommandError::Unsupported(
            "native assessment read invocation requires its exact assessed-form request",
        ));
    }
    let implemented = if metadata_publication_invocation {
        matches!(
            operation,
            "describe-metadata-execution"
                | "reviewed-metadata-execution-bootstrap"
                | "publish-initial-metadata"
        )
    } else if agent_publication_invocation {
        matches!(
            operation,
            "describe-agent-execution"
                | "reviewed-agent-execution-bootstrap"
                | "publish-agent-correction"
                | "inspect-agent-publication"
        )
    } else if collection_invocation {
        matches!(
            operation,
            "describe" | "prepare-attach" | "collection.work.attach" | "collection.work.recover"
        )
    } else if source_invocation {
        // The fixed typed family validates its own exact operation grammar.
        true
    } else if assessment_read_invocation {
        operation == "materialize_assessed_forms"
    } else if claim_invocation {
        matches!(
            operation,
            "describe"
                | "prepare-create"
                | "claims.create"
                | "prepare-revise"
                | "claim.revise"
                | "inspect-version"
        )
    } else if item_invocation {
        matches!(
            operation,
            "describe" | "prepare-create" | "item.adopt" | "item.adoption.recover"
        )
    } else {
        matches!(
            operation,
            "describe"
                | "prepare-create"
                | "prepare-revise"
                | "alignment.create"
                | "alignment.revise"
                | "inspect"
                | "inspect-version"
                | "inspect-recovery"
        )
    };
    if !implemented {
        return Err(SourceCommandError::Unsupported(
            "native owner command operation",
        ));
    }
    let budgets = &invocation["budgets"];
    exact(
        budgets,
        &[
            "max_revisions",
            "max_members",
            "max_total_bytes",
            "max_member_bytes",
            "max_schema_receipts",
            "max_schema_receipt_bytes",
            "worker_cpu_seconds",
            "worker_address_space_bytes",
        ],
    )?;
    // Software components have their own bounded capture. Selecting a small
    // source-member ceiling must not constrain an unrelated software member.
    let software_read_limits = ReadLimits {
        max_manifest_bytes: 4_194_304,
        max_manifest_entries: 2048,
        max_selected_object_bytes: 8_388_608,
        json: JsonLimits::default(),
    };
    let (read_limits, cut_caps) = initial_navigation_limits.unwrap_or((
        software_read_limits,
        CutReadLimits {
            max_revisions: 4,
            max_members: 2048,
            max_total_bytes: 33_554_432,
            max_member_bytes: 8_388_608,
        },
    ));
    let store =
        CorpusReader::open_existing(&absolute(text(&invocation, "corpus_store")?)?, read_limits)
            .map_err(|_| SourceCommandError::Conflict("selected corpus store"))?;
    let revision = SourceRevision(digest(text(&invocation, "source_revision")?)?);
    if store
        .select_current()
        .map_err(|_| SourceCommandError::Conflict("corpus current pointer"))?
        .is_some_and(|current| current != revision)
    {
        return Err(SourceCommandError::Conflict(
            "corpus current revision changed",
        ));
    }
    let cut = store
        .open_source_cut(
            revision,
            CutReadLimits {
                max_revisions: usize::try_from(capped(
                    budgets,
                    "max_revisions",
                    cut_caps.max_revisions as u64,
                )?)
                .map_err(|_| SourceCommandError::Invalid("cut budget"))?,
                max_members: capped(budgets, "max_members", cut_caps.max_members)?,
                max_total_bytes: capped(budgets, "max_total_bytes", cut_caps.max_total_bytes)?,
                max_member_bytes: capped(budgets, "max_member_bytes", cut_caps.max_member_bytes)?,
            },
            deadline,
            &cancelled,
        )
        .map_err(|_| SourceCommandError::Conflict("selected corpus cut"))?;
    let selection = &invocation["software_selection"];
    exact(
        selection,
        &[
            "source_git_commit",
            "source_git_tree",
            "capture_manifest_sha256",
        ],
    )?;
    let software = SoftwareCaptureReader::open(
        &absolute(text(&invocation, "software_capture")?)?,
        &absolute(text(&invocation, "software_restored_root")?)?,
        SoftwareCaptureSelectionV1 {
            source_git_commit: text(selection, "source_git_commit")?.to_owned(),
            source_git_tree: text(selection, "source_git_tree")?.to_owned(),
            capture_manifest_sha256: digest(text(selection, "capture_manifest_sha256")?)?,
        },
        software_read_limits,
        deadline,
        &cancelled,
    )
    .map_err(|_| SourceCommandError::Conflict("selected software capture"))?;
    let component_values = invocation["software_components"]
        .as_array()
        .filter(|items| !items.is_empty() && items.len() <= 128)
        .ok_or(SourceCommandError::Invalid("selected software components"))?;
    let component_paths = component_values
        .iter()
        .map(|value| {
            RelativePath::parse(
                value
                    .as_str()
                    .ok_or(SourceCommandError::Invalid("selected component path"))?,
            )
            .map_err(|_| SourceCommandError::Invalid("selected component path"))
        })
        .collect::<SourceCommandResult<Vec<_>>>()?;
    let components = software
        .select_components(&component_paths)
        .map_err(|_| SourceCommandError::Conflict("selected software components"))?;
    if metadata_publication_invocation {
        return metadata_publication::run(
            &invocation,
            &request_raw,
            &store,
            &cut,
            &software,
            &components,
            deadline,
            &cancelled,
        );
    }
    if agent_publication_invocation {
        return agent_publication::run(
            &invocation,
            &request_raw,
            &store,
            &cut,
            &software,
            &components,
            deadline,
            &cancelled,
        );
    }
    if collection_invocation {
        return collection::run(
            &invocation,
            &request_raw,
            &store,
            &cut,
            &software,
            &components,
            deadline,
            &cancelled,
        );
    }
    if source_invocation || assessment_read_invocation {
        let owner_path = absolute(text(&invocation, "owner_config")?)?;
        let hint_raw = read_absolute(&owner_path, uid, true, 8_388_608, deadline, &cancelled)?;
        let hint = cmd::parse(&hint_raw)?;
        let owner_schema = cmd::text(&hint, "schema_version")?;
        if locator_request && owner_schema != "tos_retained_text_locator_revision_owner_v1" {
            return Err(SourceCommandError::Denied("locator owner family differs"));
        }
        if invocation.get("native_text_read_profile").is_some()
            && owner_schema != "tos_local_owner_profile_command_v1"
        {
            return Err(SourceCommandError::Denied(
                "independent private read selection outside private creation",
            ));
        }
        // This protected hint routes code only. Each family independently
        // reselects its full grant/current owner boundary before any use.
        if owner_schema == "tos_local_source_navigation_model_prepare_owner_v1" {
            if !local_owner_process || private_owner_process {
                return Err(SourceCommandError::Denied(
                    "source-navigation model preparation requires the local owner process",
                ));
            }
            return source_navigation_model_prepare::run(
                &selected,
                &raw,
                &invocation,
                &request_raw,
                uid,
                &store,
                &cut,
                &software,
                &components,
                deadline,
                &cancelled,
            );
        }
        if assessed_forms_request {
            if owner_schema != "tos_local_assessment_owner_v2" {
                return Err(SourceCommandError::Denied(
                    "assessed-form materialization requires public assessment owner v2",
                ));
            }
            let batch = private_assessment::run_public_v2_batch(
                &invocation,
                &request_raw,
                &store,
                &cut,
                &software,
                &components,
                None,
                deadline,
                &cancelled,
            )?;
            return Ok(serde_json::json!({
                "schema_version": "tos_local_native_source_result_v1",
                "grants_admission": false,
                "result": batch,
            }));
        }
        if assessment_read_invocation {
            return Err(SourceCommandError::Unsupported(
                "native assessment read request profile",
            ));
        }
        if private_owner_process {
            if owner_schema != "tos_native_private_text_read_v1"
                || invocation.get("assessment_schema_worker") != Some(&Value::Null)
            {
                return Err(SourceCommandError::Denied("private text owner family"));
            }
            cmd::exact_keys(
                &request,
                &["schema_version", "operation", "binding", "max_return_bytes"],
            )?;
            let source_root = absolute(cmd::text(&hint, "source_root")?)?;
            let context_path = absolute(cmd::text(cmd::field(&hint, "owner_context")?, "path")?)?;
            if absolute(text(&invocation, "owner_context")?)? != context_path {
                return Err(SourceCommandError::Denied(
                    "private text invocation context differs",
                ));
            }
            let mut worker = tos_validation::source_cut::InProcessCutSchemaExecutor::from_cut(
                &cut,
                FormatProfile::LegacyPythonObserved20260923,
                tos_validation::in_process::InputMode::SerdeNormalized,
                deadline,
                &cancelled,
            )
            .map_err(|_| SourceCommandError::Denied("native private text schema selection"))?;
            limit_schema(&mut worker, &invocation, deadline)?;
            let mut grant = crate::source_native_text_read::PrivateTextReadSelection::load(
                &owner_path,
                &source_root,
                &mut worker,
                deadline,
                &cancelled,
            )?;
            let max_bytes = usize::try_from(cmd::integer(&request, "max_return_bytes")?)
                .map_err(|_| SourceCommandError::Invalid("private text output budget"))?;
            let output = crate::source_native_text_read::read_private_native_unit(
                &mut grant,
                &mut worker,
                cmd::field(&request, "binding")?,
                max_bytes,
                deadline,
                &cancelled,
            )?;
            crate::source_sign::finish_worker(&mut worker, deadline, &cancelled)?;
            if read_absolute(&selected, uid, true, raw.len(), deadline, &cancelled)? != raw
                || read_absolute(&owner_path, uid, true, hint_raw.len(), deadline, &cancelled)?
                    != hint_raw
            {
                return Err(SourceCommandError::Conflict(
                    "private text invocation or grant changed",
                ));
            }
            return Ok(json!({"schema_version":"tos_local_native_source_result_v1",
                "grants_admission":false,
                "result":serde_json::from_slice::<Value>(&cmd::canonical(&output)?)
                    .map_err(|_|SourceCommandError::Invalid("private text output JSON"))?}));
        }
        match owner_schema {
            "tos_local_assessment_owner_v1"
            | "tos_local_assessment_owner_v2"
            | "tos_local_assessment_owner_v3"
            | "tos_local_assessment_owner_v4"
            | "tos_local_assessment_owner_v5"
            | "tos_local_assessment_owner_v6" => {
                return private_assessment::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_text_unit_create_owner_v1"
            | "tos_local_text_unit_create_owner_v2"
            | "tos_local_text_layer_create_owner_v1"
            | "tos_local_text_layer_derive_owner_v1"
            | "tos_local_text_layer_record_owner_ocr_v1"
            | "tos_local_text_layer_record_owner_page_ocr_v1" => {
                return text_owner::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_historical_create_owner_v1"
            | "tos_local_historical_create_owner_v2"
            | "tos_local_profile_create_owner_v1"
            | "tos_local_corpus_create_owner_v1"
            | "tos_local_corpus_create_owner_v2"
            | "tos_local_artifact_create_owner_v1"
            | "tos_local_sign_promote_owner_v1" => {
                return creation::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_source_command_owner_v1"
            | "tos_local_canonical_form_owner_v1"
            | "tos_local_claim_form_owner_v1"
            | "tos_local_claim_form_owner_v2" => {
                return forms::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_source_revision_owner_v1"
            | "tos_local_profile_revision_owner_v1"
            | "tos_local_profile_revision_owner_v2"
            | "tos_local_corpus_revision_owner_v1"
            | "tos_local_corpus_revision_owner_v2"
            | "tos_local_corpus_revision_owner_v3"
            | "tos_local_native_metadata_revision_owner_v1" => {
                return revisions::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_historical_claim_revision_owner_v1"
            | "tos_local_historical_claim_form_owner_v1" => {
                return legacy_claim::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_owner_profile_command_v1"
            | "tos_local_owner_claim_command_v1"
            | "tos_local_owner_claim_command_v2" => {
                return private_owner::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_retained_text_locator_revision_owner_v1" => {
                if !locator_request {
                    return Err(SourceCommandError::Denied("locator exact request required"));
                }
                return retained_locator::run(
                    &invocation,
                    &request_raw,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_public_native_text_create_owner_v1" => {
                return public_text::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    &runtime_observation,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_object_link_create_owner_v1" => {
                return object_link::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_expression_responsibility_owner_v1" => {
                return responsibility::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_expression_edition_owner_v1" => {
                return edition::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            "tos_local_work_expression_owner_v1" => {
                return work::run(
                    &invocation,
                    &request_raw,
                    &store,
                    &cut,
                    &software,
                    &components,
                    deadline,
                    &cancelled,
                );
            }
            _ => {
                return Err(SourceCommandError::Unsupported(
                    "native owner family awaits whole replacement; explicit legacy oracle retained",
                ));
            }
        }
    }
    if claim_invocation {
        return claim::run(
            &invocation,
            &request_raw,
            &store,
            &cut,
            &software,
            &components,
            deadline,
            &cancelled,
        );
    }
    if item_invocation {
        let mut schema = InProcessCutSchemaExecutor::from_cut(
            &cut,
            FormatProfile::LegacyPythonObserved20260923,
            tos_validation::in_process::InputMode::SerdeNormalized,
            deadline,
            &cancelled,
        )
        .map_err(|_| SourceCommandError::Denied("native Item schema selection"))?;
        limit_schema(&mut schema, &invocation, deadline)?;
        return run_item(
            &invocation,
            &request_raw,
            &cut,
            &store,
            &software,
            &components,
            &mut schema,
            deadline,
            &cancelled,
        );
    }
    let mut schema = tos_validation::source_cut::InProcessCutSchemaExecutor::from_cut(
        &cut,
        FormatProfile::LegacyPythonObserved20260923,
        tos_validation::in_process::InputMode::LegacyPythonObserved,
        deadline,
        &cancelled,
    )
    .map_err(|_| SourceCommandError::Denied("native Alignment schema selection"))?;
    limit_schema(&mut schema, &invocation, deadline)?;
    let context = absolute(text(&invocation, "owner_context")?)?;
    let owner = absolute(text(&invocation, "owner_config")?)?;
    let result = match operation {
        "describe" | "inspect" | "inspect-version" | "inspect-recovery" => {
            let profile = selected_owner_cli_profile(
                &context,
                &owner,
                &cut,
                &mut schema,
                deadline,
                &cancelled,
            )?;
            let prepare = if profile.delegated_operation == "alignment.create" {
                "prepare-create"
            } else {
                "prepare-revise"
            };
            let mut result = json!({"schema_version":"tos_local_native_alignment_result_v1",
                "authentication":"local-unix-account",
                "owner_configuration":profile.owner_configuration,"target_exists":profile.target_exists,
                "expected_source":null,"expected_revision":null,
                "supported_operations":[profile.delegated_operation],
                "command_operations":["describe",prepare,profile.delegated_operation,"inspect","inspect-version","inspect-recovery"],
                "receipt_sha256":null,"replayed":false,"content_disclosure":"withheld",
                "grants_admission":false,"assessment_applied":false,"aligner_executed":false});
            match operation {
                "describe" => {
                    let described = describe_owner_alignment_selected(
                        profile.context,
                        profile.grant,
                        &mut schema,
                        deadline,
                        &cancelled,
                    )?;
                    if described.delegated_operation != profile.delegated_operation
                        || described.target_exists != profile.target_exists
                    {
                        return Err(SourceCommandError::Conflict(
                            "native Alignment description changed",
                        ));
                    }
                }
                "inspect" | "inspect-version" => {
                    let exact = if operation == "inspect-version" {
                        Some(cmd::field(&request, "source")?)
                    } else {
                        None
                    };
                    let inspected = inspect_owner_alignment_selected(
                        profile.context,
                        profile.grant,
                        exact,
                        &mut schema,
                        deadline,
                        &cancelled,
                    )?;
                    let summary: Value =
                        serde_json::from_slice(&cmd::canonical(&inspected.mapping_summary)?)
                            .map_err(|_| SourceCommandError::Invalid("native Alignment summary"))?;
                    let object = result
                        .as_object_mut()
                        .ok_or(SourceCommandError::Invalid("native result object"))?;
                    object.insert(
                        "inspected_source_sha256".into(),
                        json!(inspected.inspected_source_sha256),
                    );
                    object.insert("record_version".into(), json!(inspected.record_version));
                    object.insert("claim_version".into(), json!(inspected.claim_version));
                    object.insert("change_kind".into(), json!(inspected.change_kind));
                    object.insert("history_depth".into(), json!(inspected.history_depth));
                    object.insert(
                        "metadata_verified".into(),
                        json!(inspected.metadata_verified),
                    );
                    object.insert("content_verified".into(), json!(inspected.content_verified));
                    object.insert("mapping_summary".into(), summary);
                    object.insert(
                        "competition_forward_count".into(),
                        json!(inspected.competing_forward_count),
                    );
                    object.insert(
                        "reverse_competition_posture".into(),
                        json!("derived_from_explicit_external_record_refs_not_claimed_complete"),
                    );
                }
                "inspect-recovery" => {
                    let recovery = inspect_owner_alignment_recovery_selected(
                        profile.context,
                        profile.grant,
                        &profile.source_path,
                        cmd::text(&request, "command_id")?,
                        &mut schema,
                        deadline,
                        &cancelled,
                    )?;
                    let state = match recovery {
                        NativeAlignmentRecovery::Absent => "absent",
                        NativeAlignmentRecovery::RetainedExactPlan => "retained_exact_plan",
                        NativeAlignmentRecovery::Committed => "committed",
                    };
                    let object = result
                        .as_object_mut()
                        .ok_or(SourceCommandError::Invalid("native result object"))?;
                    object.insert("recovery_state".into(), json!(state));
                    if state != "absent" {
                        object.insert("recovery_action".into(), json!("retry_exact_original_command; torn_or_foreign_stage_requires_owner_review"));
                    }
                }
                _ => unreachable!(),
            }
            result
        }
        "prepare-create" | "prepare-revise" => {
            let preview = prepare_owner_alignment_from_captures(
                &context,
                &owner,
                &request,
                &cut,
                &software,
                &components,
                &mut schema,
                deadline,
                &cancelled,
            )?;
            json!({"schema_version":"tos_local_native_alignment_result_v1", "authentication":"local-unix-account",
                "owner_configuration":preview.owner_configuration,"target_exists":preview.target_exists,
                "expected_source":null,"expected_revision":null,
                "supported_operations":[if operation == "prepare-create" {"alignment.create"} else {"alignment.revise"}],
                "command_operations":["describe",operation,if operation == "prepare-create" {"alignment.create"} else {"alignment.revise"},"inspect","inspect-version","inspect-recovery"],
                "receipt_sha256":null,"replayed":false,"content_disclosure":"withheld",
                "grants_admission":false,"assessment_applied":false,"aligner_executed":false,
                "expected_dependencies":preview.expected_dependencies})
        }
        "alignment.create" | "alignment.revise" => {
            let done = execute_owner_alignment_from_captures(
                &context,
                &owner,
                &request,
                &cut,
                &software,
                &components,
                &mut schema,
                deadline,
                &cancelled,
            )?;
            let receipt_raw = cmd::canonical(&done.receipt)?;
            json!({"schema_version":"tos_local_native_alignment_result_v1", "authentication":"local-unix-account",
                "owner_configuration":cmd::text(&done.receipt,"owner_configuration")?,
                "target_exists":true,"expected_source":null,"expected_revision":null,
                "supported_operations":[operation],
                "command_operations":["describe",if operation == "alignment.create" {"prepare-create"} else {"prepare-revise"},operation,"inspect","inspect-version","inspect-recovery"],
                "receipt_sha256":Digest256::of_bytes(&receipt_raw).to_prefixed(),"replayed":done.replayed,
                "content_disclosure":"withheld","grants_admission":done.grants_admission,
                "assessment_applied":false,"aligner_executed":done.aligner_executed})
        }
        _ => {
            return Err(SourceCommandError::Unsupported(
                "native owner command operation",
            ));
        }
    };
    Ok(result)
}

fn run_item(
    invocation: &Value,
    request_raw: &[u8],
    cut: &tos_source_store::CorpusCutReader,
    store: &CorpusReader,
    software: &SoftwareCaptureReader,
    components: &tos_source_store::SoftwareComponentSelectionV1,
    worker: &mut InProcessCutSchemaExecutor<()>,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> SourceCommandResult<Value> {
    use crate::source_creation_store::{self as owner, CreationFilesystem};
    let path = absolute(text(invocation, "owner_config")?)?;
    let fs = CreationFilesystem::select_item_owner(&path, deadline, cancelled)?;
    let configuration_raw = read_absolute(
        &path,
        rustix::process::getuid().as_raw(),
        true,
        MAX_INVOCATION,
        deadline,
        cancelled,
    )?;
    let config = cmd::parse(&configuration_raw)?;
    let request = cmd::parse(request_raw)?;
    let operation = cmd::text(&request, "operation")?;
    let mut files = Vec::with_capacity(components.members().count());
    for member in components.members() {
        let raw = software
            .read_selected_component(components, &member.path, 2_097_152, deadline, cancelled)
            .map_err(|_| SourceCommandError::Conflict("Item selected software component"))?;
        files.push(cmd::SourceFile {
            path: member.path.clone(),
            raw,
        });
    }
    let mut ctx = cmd::CommandContext {
        base_revision: cut.current().revision(),
        configuration_raw,
        request_raw: request_raw.to_vec(),
        recorded_at: crate::source_serialization::instant()?,
        effective_uid: u64::from(rustix::process::getuid().as_raw()),
        files,
    };
    let limits = tos_validation::item_rules::ItemLimits {
        max_member_bytes: 2_097_152,
        max_total_bytes: 134_217_728,
        max_state_bytes: 134_217_728,
        max_issues: 256,
        deadline,
    };
    let original = invocation
        .get("original_source_revision")
        .ok_or(SourceCommandError::Invalid("Item original cut selection"))?;
    let original_cut = if original.is_null() {
        None
    } else {
        let revision = SourceRevision(digest(
            original
                .as_str()
                .ok_or(SourceCommandError::Invalid("Item original revision"))?,
        )?);
        Some(
            store
                .open_source_cut(
                    revision,
                    CutReadLimits {
                        max_revisions: 4,
                        max_members: 2048,
                        max_total_bytes: 33_554_432,
                        max_member_bytes: 8_388_608,
                    },
                    deadline,
                    cancelled,
                )
                .map_err(|_| SourceCommandError::Conflict("Item original source cut"))?,
        )
    };
    let mut response = json!({"schema_version":"tos_edition_item_result_v1","authentication":"local-unix-account","owner_configuration":cmd::record_digest(&config)?.to_prefixed(),"operation":"item.adopt","command_operations":["describe","prepare-create","item.adopt","item.adoption.recover"],"allowed_operations":serde_json::from_slice::<Value>(&cmd::canonical(cmd::field(&config,"allowed_operations")?)?).map_err(|_|SourceCommandError::Invalid("Item result operations"))?,"edition_source_path":cmd::text(&config,"edition_source_path")?,"item_source_path":cmd::text(&config,"item_source_path")?,"receipt":null,"replayed":false,"grants_admission":false});
    if operation == "prepare-create" {
        if original_cut.is_some() {
            return Err(SourceCommandError::Invalid(
                "Item preview cannot select original replay cut",
            ));
        }
        let prepared = owner::prepare_isolated_item_adoption_from_proposal(
            &fs, &ctx, cut, software, components, worker, limits, cancelled,
        )?;
        let metadata = owner::item_result_fields(&fs, &ctx, cut, limits, cancelled)?;
        let metadata: Value = serde_json::from_slice(&cmd::canonical(&metadata)?)
            .map_err(|_| SourceCommandError::Invalid("Item metadata result"))?;
        for (key, value) in metadata.as_object().unwrap() {
            response
                .as_object_mut()
                .unwrap()
                .insert(key.clone(), value.clone());
        }
        let request: Value = serde_json::from_slice(&cmd::canonical(prepared.request())?)
            .map_err(|_| SourceCommandError::Invalid("Item preview result"))?;
        let object = response.as_object_mut().unwrap();
        for field in [
            "expected_source",
            "expected_revision",
            "expected_dependencies",
            "expected_publication",
            "inventory",
            "inventory_limitation",
            "fixity_verified_at",
        ] {
            object.insert(field.into(), request[field].clone());
        }
        object.insert("prepared_fields".into(), request["fields"].clone());
        let projection: Value =
            serde_json::from_slice(&cmd::canonical(prepared.projected_result())?)
                .map_err(|_| SourceCommandError::Invalid("Item projected result"))?;
        for (key, value) in projection.as_object().unwrap() {
            object.insert(key.clone(), value.clone());
        }
        object.insert("prepared_request".into(), request);
        object.insert("target_exists".into(), json!(false));
        return Ok(response);
    }
    if operation == "describe" {
        cmd::exact_keys(&request, &["schema_version", "operation"])?;
        if cmd::text(&request, "schema_version")? != "tos_local_item_adoption_command_v1" {
            return Err(SourceCommandError::Invalid("Item describe request"));
        }
        fs.current_context(&ctx, deadline, cancelled)?;
        cmd::validate_expiry(
            cmd::text(&config, "expires_at")?,
            &crate::source_serialization::instant()?,
        )?;
        worker.finish(deadline, cancelled).map_err(|reason| {
            SourceCommandError::SchemaExecution {
                path: "item.adopt".into(),
                root: "native Item description".into(),
                reason,
            }
        })?;
        let metadata = owner::item_result_fields(&fs, &ctx, cut, limits, cancelled)?;
        let metadata: Value = serde_json::from_slice(&cmd::canonical(&metadata)?)
            .map_err(|_| SourceCommandError::Invalid("Item description result"))?;
        for (key, value) in metadata.as_object().unwrap() {
            response
                .as_object_mut()
                .unwrap()
                .insert(key.clone(), value.clone());
        }
        return Ok(response);
    }
    let publication = if operation == "item.adoption.recover" {
        let original = original_cut.as_ref().unwrap_or(cut);
        ctx.base_revision = original.current().revision();
        owner::recover_isolated_item_adoption_from_captures(
            &fs, &ctx, original, software, components, worker, limits, cancelled,
        )?
    } else if let Some(original) = original_cut.as_ref() {
        ctx.base_revision = original.current().revision();
        owner::replay_isolated_item_adoption_from_captures(
            &fs, &ctx, original, cut, software, components, worker, limits, cancelled,
        )?
    } else {
        owner::execute_isolated_item_adoption_from_captures(
            &fs, &ctx, cut, software, components, worker, limits, cancelled,
        )?
    };
    let metadata = owner::item_result_fields(&fs, &ctx, cut, limits, cancelled)?;
    let metadata: Value = serde_json::from_slice(&cmd::canonical(&metadata)?)
        .map_err(|_| SourceCommandError::Invalid("Item current result"))?;
    for (key, value) in metadata.as_object().unwrap() {
        response
            .as_object_mut()
            .unwrap()
            .insert(key.clone(), value.clone());
    }
    let object = response.as_object_mut().unwrap();
    object.insert(
        "materializations".into(),
        publication
            .materializations()
            .map_or(Ok(Value::Null), |r| {
                serde_json::from_slice(&cmd::canonical(r)?)
                    .map_err(|_| SourceCommandError::Invalid("Item materialization result"))
            })?,
    );
    object.insert(
        "recovery".into(),
        if operation == "item.adoption.recover" {
            serde_json::from_slice(&cmd::canonical(publication.publication())?)
                .map_err(|_| SourceCommandError::Invalid("Item recovery result"))?
        } else {
            Value::Null
        },
    );
    object.insert("transaction_id".into(), json!(publication.transaction_id()));
    object.insert(
        "receipt".into(),
        publication.receipt().map_or(Ok(Value::Null), |r| {
            serde_json::from_slice(&cmd::canonical(r)?)
                .map_err(|_| SourceCommandError::Invalid("Item receipt result"))
        })?,
    );
    object.insert(
        "deposit".into(),
        serde_json::from_slice(&cmd::canonical(publication.deposit())?)
            .map_err(|_| SourceCommandError::Invalid("Item deposit result"))?,
    );
    object.insert("replayed".into(), json!(publication.replayed()));
    if !publication.metadata_committed() {
        object.insert("next_route".into(),json!("source inventory owner: add a bounded supported profile; explicit rollback retains these bytes"));
    }
    Ok(response)
}
/// Select the legacy-compatible scalar engine on the exact immutable cut, inside
/// the invocation's schema envelope.
fn selected_in_process_schema(
    invocation: &Value,
    cut: &tos_source_store::CorpusCutReader,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> SourceCommandResult<InProcessCutSchemaExecutor<()>> {
    let mut schema = InProcessCutSchemaExecutor::from_cut(
        cut,
        FormatProfile::LegacyPythonObserved20260923,
        tos_validation::in_process::InputMode::SerdeNormalized,
        deadline,
        cancelled,
    )
    .map_err(|_| SourceCommandError::Denied("native schema selection"))?;
    limit_schema(&mut schema, invocation, deadline)?;
    Ok(schema)
}

/// Bind an in-process executor to the invocation's schema envelope: the CPU,
/// address-space and receipt budgets the family's schema worker received.
pub(crate) fn limit_schema<I>(
    executor: &mut InProcessCutSchemaExecutor<I>,
    invocation: &Value,
    deadline: Instant,
) -> SourceCommandResult<()> {
    executor
        .set_operation_limits(revisions::invocation_schema_limits(invocation, deadline)?)
        .map_err(|_| SourceCommandError::Denied("native schema budget"))
}
