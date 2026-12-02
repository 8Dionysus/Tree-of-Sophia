//! Local-owner entry for an exact retained locator revision and its journal.
use super::{absolute, text};
use crate::source_command::{self as cmd, SourceCommandError as E, SourceCommandResult as R};
use crate::source_retained_locator_owner::{
    RetainedLocatorSelection, prepare_retained_locator_package,
};
use serde_json::{Value, json};
use std::sync::atomic::AtomicBool;
use std::time::Instant;
use tos_source_store::{CorpusCutReader, SoftwareCaptureReader, SoftwareComponentSelectionV1};

pub(crate) fn run(
    invocation: &Value,
    request_raw: &[u8],
    cut: &CorpusCutReader,
    software: &SoftwareCaptureReader,
    components: &SoftwareComponentSelectionV1,
    deadline: Instant,
    cancelled: &AtomicBool,
) -> R<Value> {
    if !invocation["assessment_schema_worker"].is_null() {
        return Err(E::Denied("locator independent assessment worker"));
    }
    let action = text(invocation, "locator_action")?;
    if !matches!(action, "revise" | "replay" | "resume" | "rollback") {
        return Err(E::Invalid("locator journal action"));
    }
    if text(invocation, "original_source_revision")? != text(invocation, "source_revision")? {
        return Err(E::Conflict("locator original source revision differs"));
    }
    let mut worker = tos_validation::source_cut::InProcessCutSchemaExecutor::from_cut(
        cut,
        tos_validation::FormatProfile::AssertedSourceCandidateV1,
        tos_validation::in_process::InputMode::SerdeNormalized,
        deadline,
        cancelled,
    )
    .map_err(|_| E::Denied("locator schema selection"))?;
    let selected = RetainedLocatorSelection::select(
        &absolute(text(invocation, "owner_config")?)?,
        cut,
        &mut worker,
        deadline,
        cancelled,
    )?;
    let plan = crate::source_text_owner::read_absolute(
        &absolute(text(invocation, "owner_context")?)?,
        rustix::process::getuid().as_raw(),
        true,
        cmd::SELECTED_SOURCE_MAX_MEMBER_BYTES,
        deadline,
        cancelled,
    )?;
    let layer = crate::source_creation_store::read_retained_locator_layer(
        &selected, cut, deadline, cancelled,
    )?;
    let bound = selected.bind_inputs(cut, &plan, &layer, &mut worker, deadline, cancelled)?;
    let result = match action {
        "revise" => {
            let package = prepare_retained_locator_package(
                &selected,
                &bound,
                request_raw,
                &layer,
                software,
                components,
                &mut worker,
                deadline,
                cancelled,
            )?;
            crate::source_creation_store::publish_fresh_retained_locator(
                &selected,
                &bound,
                &package,
                request_raw,
                &layer,
                cut,
                software,
                components,
                &mut worker,
                deadline,
                cancelled,
            )?
        }
        "replay" => crate::source_creation_store::replay_retained_locator(
            &selected,
            &bound,
            request_raw,
            &layer,
            cut,
            software,
            components,
            &mut worker,
            deadline,
            cancelled,
        )?,
        "resume" | "rollback" => crate::source_creation_store::recover_retained_locator(
            &selected,
            &bound,
            request_raw,
            &layer,
            cut,
            software,
            components,
            &mut worker,
            action == "rollback",
            deadline,
            cancelled,
        )?,
        _ => unreachable!(),
    };
    let publication: Value = serde_json::from_slice(&cmd::canonical(&result.publication)?)
        .map_err(|_| E::Invalid("locator publication result"))?;
    Ok(
        json!({"schema_version":"tos_local_native_source_result_v1", "authentication":"local-unix-account", "result": {"action":action,"transaction_id":result.transaction_id,"manifest_sha256":result.manifest_sha256,"committed":result.committed,"publication":publication},"grants_admission":false}),
    )
}
