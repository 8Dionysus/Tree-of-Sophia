//! Fixed retained-locator publication planning. A plan is a proposal only;
//! its owner must recheck the exact selected source, rights, identities,
//! software and journal state while holding the actual corpus fence.
use super::work_transaction::{self as tx, SelectedFile, WorkPlan};
use crate::source_command::{self as cmd, SourceCommandError as E, SourceCommandResult as R};
use crate::source_retained_locator_owner::{
    PreparedRetainedLocatorPackage, RetainedLocatorSelection,
};
use tos_foundation::{Digest256, RelativePath};

#[cfg(test)]
thread_local! {
    static INTERRUPT_PENDING_ONCE: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

#[cfg(test)]
pub(crate) fn interrupt_pending_once_for_test() {
    INTERRUPT_PENDING_ONCE.with(|value| value.set(true));
}

pub(crate) fn retained_locator_plan(
    selected: &RetainedLocatorSelection,
    package: &PreparedRetainedLocatorPackage,
) -> R<WorkPlan> {
    if package.files.len() != 6 {
        return Err(E::Invalid("locator publication package member count"));
    }
    let predecessor = cmd::field(&selected.config, "predecessor")?;
    let successor = cmd::field(&selected.config, "successor")?;
    let authorization = cmd::object(vec![
        (
            "schema_version",
            cmd::string("tos_retained_text_locator_authorization_v1"),
        ),
        ("operation", cmd::string("text-unit.locators-revise")),
        (
            "principal_id",
            cmd::field(&selected.config, "principal_id")?.clone(),
        ),
        (
            "authority_ref",
            cmd::field(&selected.config, "authority_ref")?.clone(),
        ),
        (
            "owner_configuration_sha256",
            cmd::string(&Digest256::of_bytes(&selected.raw).to_hex()),
        ),
        (
            "source_revision",
            cmd::string(&package.source_revision.0.to_hex()),
        ),
        (
            "request_sha256",
            cmd::string(&package.request_sha256.to_hex()),
        ),
        ("predecessor", predecessor.clone()),
        ("successor", successor.clone()),
        (
            "locator_plan_sha256",
            cmd::field(&selected.config, "locator_plan_sha256")?.clone(),
        ),
    ]);
    let files = package
        .files
        .iter()
        .map(|(path, raw)| {
            let path =
                RelativePath::parse(path).map_err(|_| E::Invalid("locator publication path"))?;
            Ok(SelectedFile {
                path,
                before: None,
                after: Some(raw.clone()),
            })
        })
        .collect::<R<Vec<_>>>()?;
    let plan = WorkPlan {
        transaction_id: package.request_sha256.to_prefixed(),
        authorization,
        item_path_profile: None,
        files,
        new_directories: Vec::new(),
        source_readset: None,
        source_successor: None,
    };
    tx::validate_plan(&plan)?;
    Ok(plan)
}

fn retained_package(
    plan: &WorkPlan,
    revision: tos_foundation::SourceRevision,
    request_sha256: Digest256,
) -> R<PreparedRetainedLocatorPackage> {
    if plan.source_readset.is_some() || plan.source_successor.is_some() {
        return Err(E::Conflict(
            "locator retained journal source profile differs",
        ));
    }
    let mut files = std::collections::BTreeMap::new();
    for file in &plan.files {
        if file.before.is_some() {
            return Err(E::Conflict("locator retained journal before side"));
        }
        let raw = file
            .after
            .clone()
            .ok_or(E::Conflict("locator retained journal after side"))?;
        if files.insert(file.path.as_str().to_owned(), raw).is_some() {
            return Err(E::Conflict("locator retained journal duplicate"));
        }
    }
    Ok(PreparedRetainedLocatorPackage {
        source_revision: revision,
        files,
        request_sha256,
    })
}

fn selected_context(
    selected: &RetainedLocatorSelection,
    revision: tos_foundation::SourceRevision,
    request_raw: &[u8],
    software: &tos_source_store::SoftwareCaptureReader,
    components: &tos_source_store::SoftwareComponentSelectionV1,
    deadline: std::time::Instant,
    cancelled: &std::sync::atomic::AtomicBool,
) -> R<crate::source_command::CommandContext> {
    let mut files = Vec::new();
    for member in components.members() {
        let raw = software
            .read_selected_component(components, &member.path, 8_388_608, deadline, cancelled)
            .map_err(|_| E::Conflict("locator publication software changed"))?;
        files.push(crate::source_command::SourceFile {
            path: member.path.clone(),
            raw,
        });
    }
    Ok(crate::source_command::CommandContext {
        base_revision: revision,
        configuration_raw: selected.raw.clone(),
        request_raw: request_raw.to_vec(),
        recorded_at: crate::source_serialization::instant()?,
        effective_uid: selected.filesystem.protected_uid().into(),
        files,
    })
}

/// Read only the layer named by the exact selected predecessor, beneath its
/// Item payload. The bind step still validates the layer, manifest and rights.
pub(crate) fn read_retained_locator_layer(
    selected: &RetainedLocatorSelection,
    cut: &tos_source_store::CorpusCutReader,
    deadline: std::time::Instant,
    cancelled: &std::sync::atomic::AtomicBool,
) -> R<Vec<u8>> {
    selected.verify_current(deadline, cancelled)?;
    let predecessor = cmd::field(&selected.config, "predecessor")?;
    let reference = cmd::text(predecessor, "ref")?;
    let path =
        RelativePath::parse(reference).map_err(|_| E::Invalid("locator predecessor path"))?;
    let raw = cut
        .read_member(
            cut.current().revision(),
            &path,
            16_777_216,
            deadline,
            cancelled,
        )
        .map_err(|_| E::Conflict("locator predecessor absent"))?
        .raw;
    if Digest256::of_bytes(&raw).to_hex() != cmd::text(predecessor, "sha256")? {
        return Err(E::Conflict("locator predecessor digest changed"));
    }
    let packet = cmd::parse(&raw)?;
    let layer_ref = cmd::text(cmd::field(&packet, "source_layer")?, "text_layer_ref")?;
    let home = reference
        .rsplit_once('/')
        .ok_or(E::Invalid("locator predecessor home"))?
        .0;
    RelativePath::parse(layer_ref).map_err(|_| E::Invalid("locator layer path"))?;
    if !layer_ref.starts_with(&format!("{home}/payload/")) {
        return Err(E::Denied("locator layer outside selected Item payload"));
    }
    let (parent, name) = layer_ref
        .rsplit_once('/')
        .ok_or(E::Invalid("locator layer path"))?;
    let fs = &selected.filesystem;
    let dir = super::walk(fs.protected_root_file(), parent, fs.protected_uid())?;
    let bytes = tx::read_at(
        &dir,
        name,
        fs.protected_uid(),
        crate::source_text_unit_proposal::MAX_TEXT,
        deadline,
        cancelled,
    )?
    .ok_or(E::Conflict("locator live layer absent"))?;
    selected.verify_current(deadline, cancelled)?;
    Ok(bytes)
}

fn verify_live_layer(
    selected: &RetainedLocatorSelection,
    bound: &crate::source_retained_locator_owner::BoundRetainedLocatorInputs,
    layer_raw: &[u8],
    deadline: std::time::Instant,
    cancelled: &std::sync::atomic::AtomicBool,
) -> R<()> {
    let fs = &selected.filesystem;
    let layer_ref = cmd::text(cmd::field(&bound.packet, "source_layer")?, "text_layer_ref")?;
    let (parent, name) = layer_ref
        .rsplit_once('/')
        .ok_or(E::Invalid("locator live layer path"))?;
    let directory = super::walk(fs.protected_root_file(), parent, fs.protected_uid())?;
    let actual = tx::read_at(
        &directory,
        name,
        fs.protected_uid(),
        crate::source_text_unit_proposal::MAX_TEXT,
        deadline,
        cancelled,
    )?
    .ok_or(E::Conflict("locator live layer absent"))?;
    if actual != layer_raw {
        return Err(E::Conflict("locator live layer changed"));
    }
    Ok(())
}

fn empty_bindings() -> tos_foundation::JsonValue {
    cmd::object(vec![
        ("catalog_and_sources", cmd::object(vec![])),
        ("contracts", cmd::object(vec![])),
        ("implementation", cmd::object(vec![])),
        ("retained_transactions", cmd::object(vec![])),
    ])
}

/// Publish a freshly prepared exact package through the existing Work journal.
/// This does not implement replay or pending recovery; those remain distinct
/// owner operations and must use the original retained journal bytes.
#[allow(dead_code)]
pub(crate) fn publish_fresh_retained_locator(
    selected: &RetainedLocatorSelection,
    bound: &crate::source_retained_locator_owner::BoundRetainedLocatorInputs,
    package: &PreparedRetainedLocatorPackage,
    request_raw: &[u8],
    layer_raw: &[u8],
    cut: &tos_source_store::CorpusCutReader,
    software: &tos_source_store::SoftwareCaptureReader,
    components: &tos_source_store::SoftwareComponentSelectionV1,
    worker: &mut dyn tos_validation::source_cut::CutSchemaExecutor,
    deadline: std::time::Instant,
    cancelled: &std::sync::atomic::AtomicBool,
) -> R<tx::WorkTransportResult> {
    use super::work_expression as physical;
    use crate::source_retained_locator_owner::{
        check_cut_identities, verify_retained_locator_package,
    };
    if cut.current().revision() != package.source_revision {
        return Err(E::Conflict("locator publication cut changed"));
    }
    let digest = verify_retained_locator_package(
        selected,
        bound,
        request_raw,
        layer_raw,
        &package.files,
        software,
        components,
        worker,
        deadline,
        cancelled,
    )?;
    if digest != package.request_sha256 {
        return Err(E::Conflict("locator publication request changed"));
    }
    let fs = &selected.filesystem;
    let context = selected_context(
        selected,
        package.source_revision,
        request_raw,
        software,
        components,
        deadline,
        cancelled,
    )?;
    let plan = retained_locator_plan(selected, package)?;
    let sides = physical::selected_sides(&plan)?;
    let bindings = empty_bindings();
    let fence = tx::WorkCorpusFence::hold(fs, deadline, cancelled)?;
    let snapshot = tx::PublicationSnapshot::select(fs, deadline, cancelled)?;
    if tx::inspect_committed_if_present(fs, &plan.transaction_id, deadline, cancelled)?.is_some() {
        return Err(E::Conflict(
            "locator request already committed; select replay",
        ));
    }
    selected.verify_complete_source(cut, deadline, cancelled)?;
    verify_live_layer(selected, bound, layer_raw, deadline, cancelled)?;
    check_cut_identities(cut, selected, bound, deadline, cancelled)?;
    let prior =
        physical::original_prior_publication(cut, snapshot.token.as_deref(), deadline, cancelled)?;
    let base = cmd::object(vec![
        (
            "token",
            snapshot
                .token
                .as_deref()
                .map(cmd::string)
                .unwrap_or(tos_foundation::JsonValue::Null),
        ),
        ("generation", cmd::number(snapshot.generation)),
    ]);
    worker
        .finish(deadline, cancelled)
        .map_err(|_| E::Denied("locator schema worker FINAL"))?;
    let expected = plan.clone();
    let result = fence.apply(
        plan,
        &snapshot,
        |_, extent| {
            #[cfg(test)]
            if extent.pending_state.is_some()
                && package
                    .files
                    .keys()
                    .any(|path| fs.protected_root_path().join(path).is_file())
                && INTERRUPT_PENDING_ONCE.with(|value| value.replace(false))
            {
                return Err(E::Conflict("test interrupted locator pending publication"));
            }
            selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
            verify_live_layer(selected, bound, layer_raw, deadline, cancelled)?;
            physical::physical_current_for_retained_locator(
                fs,
                &context,
                cut,
                &sides,
                &bindings,
                Some(&snapshot),
                prior.as_deref().zip(snapshot.token.as_deref()),
                &extent,
                deadline,
                cancelled,
            )
        },
        deadline,
        cancelled,
    )?;
    if !result.committed {
        return Err(E::Conflict("locator fresh publication rolled back"));
    }
    let terminal = tx::PublicationSnapshot::select(fs, deadline, cancelled)?;
    physical::terminal_cut_current_for_retained_locator(
        fs, cut, &terminal, &expected, &base, false, deadline, cancelled,
    )?;
    selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
    verify_live_layer(selected, bound, layer_raw, deadline, cancelled)?;
    physical::software_current(fs, &context, deadline, cancelled)?;
    Ok(result)
}

/// Verify an already committed exact request from its retained journal bytes.
/// The original event and capture timestamps are never regenerated.
#[allow(dead_code)]
pub(crate) fn replay_retained_locator(
    selected: &RetainedLocatorSelection,
    bound: &crate::source_retained_locator_owner::BoundRetainedLocatorInputs,
    request_raw: &[u8],
    layer_raw: &[u8],
    cut: &tos_source_store::CorpusCutReader,
    software: &tos_source_store::SoftwareCaptureReader,
    components: &tos_source_store::SoftwareComponentSelectionV1,
    worker: &mut dyn tos_validation::source_cut::CutSchemaExecutor,
    deadline: std::time::Instant,
    cancelled: &std::sync::atomic::AtomicBool,
) -> R<tx::WorkTransportResult> {
    use super::work_expression as physical;
    use crate::source_retained_locator_owner::{
        check_cut_identities, verify_retained_locator_package,
    };
    let mut canonical = cmd::canonical(&cmd::parse(request_raw)?)?;
    canonical.push(b'\n');
    let request_sha256 = Digest256::of_bytes(&canonical);
    let fs = &selected.filesystem;
    let fence = tx::WorkCorpusFence::hold(fs, deadline, cancelled)?;
    let snapshot = tx::PublicationSnapshot::select(fs, deadline, cancelled)?;
    let (manifest_sha256, retained, base_publication, publication) =
        tx::inspect_committed(fs, &request_sha256.to_prefixed(), deadline, cancelled)?;
    let package = retained_package(&retained, cut.current().revision(), request_sha256)?;
    if verify_retained_locator_package(
        selected,
        bound,
        request_raw,
        layer_raw,
        &package.files,
        software,
        components,
        worker,
        deadline,
        cancelled,
    )? != request_sha256
    {
        return Err(E::Conflict("locator replay request differs"));
    }
    let expected = retained_locator_plan(selected, &package)?;
    if !physical::same_selected_plan(&expected, &retained)? {
        return Err(E::Conflict("locator replay journal plan differs"));
    }
    check_cut_identities(cut, selected, bound, deadline, cancelled)?;
    let context = selected_context(
        selected,
        package.source_revision,
        request_raw,
        software,
        components,
        deadline,
        cancelled,
    )?;
    worker
        .finish(deadline, cancelled)
        .map_err(|_| E::Denied("locator replay schema worker FINAL"))?;
    physical::terminal_cut_current_for_retained_locator(
        fs,
        cut,
        &snapshot,
        &retained,
        &base_publication,
        false,
        deadline,
        cancelled,
    )?;
    selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
    verify_live_layer(selected, bound, layer_raw, deadline, cancelled)?;
    physical::software_current(fs, &context, deadline, cancelled)?;
    fence.verify(deadline, cancelled)?;
    Ok(tx::WorkTransportResult {
        transaction_id: retained.transaction_id,
        manifest_sha256,
        publication,
        committed: true,
    })
}

/// Resume or roll back only the head-selected pending journal for the exact
/// original locator request and current protected grant. Retained capture bytes
/// and timestamps are checked, never regenerated.
#[allow(dead_code)]
pub(crate) fn recover_retained_locator(
    selected: &RetainedLocatorSelection,
    bound: &crate::source_retained_locator_owner::BoundRetainedLocatorInputs,
    request_raw: &[u8],
    layer_raw: &[u8],
    cut: &tos_source_store::CorpusCutReader,
    software: &tos_source_store::SoftwareCaptureReader,
    components: &tos_source_store::SoftwareComponentSelectionV1,
    worker: &mut dyn tos_validation::source_cut::CutSchemaExecutor,
    rollback: bool,
    deadline: std::time::Instant,
    cancelled: &std::sync::atomic::AtomicBool,
) -> R<tx::WorkTransportResult> {
    use super::work_expression as physical;
    use crate::source_retained_locator_owner::{
        check_cut_identities, verify_retained_locator_package,
    };
    let mut canonical = cmd::canonical(&cmd::parse(request_raw)?)?;
    canonical.push(b'\n');
    let request_sha256 = Digest256::of_bytes(&canonical);
    let fs = &selected.filesystem;
    let fence = tx::WorkCorpusFence::hold(fs, deadline, cancelled)?;
    let pending = tx::read_pending(fs, deadline, cancelled)?
        .ok_or(E::Conflict("locator pending journal absent"))?;
    if pending.plan.transaction_id != request_sha256.to_prefixed() {
        return Err(E::Conflict("locator pending request differs"));
    }
    let package = retained_package(&pending.plan, cut.current().revision(), request_sha256)?;
    if verify_retained_locator_package(
        selected,
        bound,
        request_raw,
        layer_raw,
        &package.files,
        software,
        components,
        worker,
        deadline,
        cancelled,
    )? != request_sha256
    {
        return Err(E::Conflict("locator recovery request differs"));
    }
    let expected = retained_locator_plan(selected, &package)?;
    if !physical::same_selected_plan(&expected, &pending.plan)? {
        return Err(E::Conflict("locator recovery journal plan differs"));
    }
    check_cut_identities(cut, selected, bound, deadline, cancelled)?;
    let context = selected_context(
        selected,
        package.source_revision,
        request_raw,
        software,
        components,
        deadline,
        cancelled,
    )?;
    let sides = physical::selected_sides(&pending.plan)?;
    let bindings = empty_bindings();
    let prior_token = cmd::field(&pending.base_publication, "token")?.as_str();
    let prior = physical::original_prior_publication(cut, prior_token, deadline, cancelled)?;
    let authorization = cmd::object(vec![
        (
            "schema_version",
            cmd::string("tos_retained_text_locator_recovery_authorization_v1"),
        ),
        (
            "principal_id",
            cmd::field(&selected.config, "principal_id")?.clone(),
        ),
        (
            "authority_ref",
            cmd::field(&selected.config, "authority_ref")?.clone(),
        ),
        (
            "owner_configuration_sha256",
            cmd::string(&Digest256::of_bytes(&selected.raw).to_hex()),
        ),
        ("request_sha256", cmd::string(&request_sha256.to_hex())),
        ("transaction_id", cmd::string(&pending.plan.transaction_id)),
        (
            "decision",
            cmd::string(if rollback { "rollback" } else { "resume" }),
        ),
    ]);
    worker
        .finish(deadline, cancelled)
        .map_err(|_| E::Denied("locator recovery schema worker FINAL"))?;
    let result = fence.recover(
        &pending,
        rollback,
        Some(authorization),
        |_, extent| {
            selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
            verify_live_layer(selected, bound, layer_raw, deadline, cancelled)?;
            physical::physical_current_for_retained_locator(
                fs,
                &context,
                cut,
                &sides,
                &bindings,
                None,
                prior.as_deref().zip(prior_token),
                &extent,
                deadline,
                cancelled,
            )
        },
        deadline,
        cancelled,
    )?;
    if result.committed == rollback {
        return Err(E::Conflict("locator recovery outcome differs"));
    }
    let terminal = tx::PublicationSnapshot::select(fs, deadline, cancelled)?;
    physical::terminal_cut_current_for_retained_locator(
        fs,
        cut,
        &terminal,
        &pending.plan,
        &pending.base_publication,
        rollback,
        deadline,
        cancelled,
    )?;
    selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
    verify_live_layer(selected, bound, layer_raw, deadline, cancelled)?;
    physical::software_current(fs, &context, deadline, cancelled)?;
    fence.verify(deadline, cancelled)?;
    Ok(result)
}
