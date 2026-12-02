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
