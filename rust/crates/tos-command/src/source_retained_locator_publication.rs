//! Fixed retained-locator publication planning. A plan is a proposal only;
//! its owner must recheck the exact selected source, rights, identities,
//! software and journal state while holding the actual corpus fence.
use super::work_transaction::{self as tx, SelectedFile, WorkPlan};
use crate::source_command::{self as cmd, SourceCommandError as E, SourceCommandResult as R};
use crate::source_retained_locator_owner::{
    PreparedRetainedLocatorPackage, RetainedLocatorSelection,
};
use tos_foundation::{Digest256, RelativePath};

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
    use crate::source_command::{CommandContext, SourceFile};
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
    let mut source_files = Vec::new();
    for member in components.members() {
        let bytes = software
            .read_selected_component(components, &member.path, 8_388_608, deadline, cancelled)
            .map_err(|_| E::Conflict("locator publication software changed"))?;
        source_files.push(SourceFile {
            path: member.path.clone(),
            raw: bytes,
        });
    }
    let fs = &selected.filesystem;
    let context = CommandContext {
        base_revision: package.source_revision,
        configuration_raw: selected.raw.clone(),
        request_raw: request_raw.to_vec(),
        recorded_at: crate::source_serialization::instant()?,
        effective_uid: fs.protected_uid().into(),
        files: source_files,
    };
    let plan = retained_locator_plan(selected, package)?;
    let sides = physical::selected_sides(&plan)?;
    let bindings = cmd::object(vec![
        ("catalog_and_sources", cmd::object(vec![])),
        ("contracts", cmd::object(vec![])),
        ("implementation", cmd::object(vec![])),
        ("retained_transactions", cmd::object(vec![])),
    ]);
    let layer_ref = cmd::text(cmd::field(&bound.packet, "source_layer")?, "text_layer_ref")?;
    let check_layer = || -> R<()> {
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
    };
    let fence = tx::WorkCorpusFence::hold(fs, deadline, cancelled)?;
    let snapshot = tx::PublicationSnapshot::select(fs, deadline, cancelled)?;
    if tx::inspect_committed_if_present(fs, &plan.transaction_id, deadline, cancelled)?.is_some() {
        return Err(E::Conflict(
            "locator request already committed; select replay",
        ));
    }
    selected.verify_complete_source(cut, deadline, cancelled)?;
    check_layer()?;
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
            selected.verify_capture_inputs(bound, layer_raw, deadline, cancelled)?;
            check_layer()?;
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
    check_layer()?;
    physical::software_current(fs, &context, deadline, cancelled)?;
    Ok(result)
}
