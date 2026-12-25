//! The Work link grant: one Work gains the one `has_expression` Claim that its
//! own topology batch already states for an Expression already in its home.
use super::*;
use serde_json::{Value, json};

const HOME: &str = "ToS/source-witnesses/works/synthetic/parent";
const FIRST: &str = "tos.claim.synthetic.first";
const EARLIER: &str = "tos.claim.synthetic.earlier";

fn expression(slug: &str) -> Value {
    json!({
        "schema_version": "tos_corpus_record_v1",
        "record_type": "expression",
        "record_id": format!("tos.expression.synthetic.{slug}"),
        "record_version": 1,
        "preferred_label": "Synthetic printed edition",
        "variant_labels": [],
        "identity_status": "provisional",
        "source_refs": ["https://example.invalid/source"],
        "external_identifiers": [],
        "same_as_posture": "no_equivalence_claim",
        "work_ref": "tos.work.synthetic.parent",
        "language": "de",
        "expression_role": "original",
        "responsibility_claim_refs": [],
        "embodiment_claim_refs": ["tos.claim.synthetic.embodied"],
        "derivation_claim_refs": [],
        "supersedes_ref": null,
        "notes": "Synthetic record that an earlier batch admitted."
    })
}

fn claim(slug: &str) -> Value {
    json!({
        "schema_version": "tos_claim_packet_v1",
        "claim_id": format!("tos.claim.synthetic.{slug}"),
        "claim_type": "bibliographic",
        "assertion_layer": "bibliographic_assertion",
        "subject_ref": "tos.work.synthetic.parent",
        "predicate": "has_expression",
        "object": format!("tos.expression.synthetic.{slug}"),
        "evidence_refs": [
            format!("{HOME}/work.json"),
            format!("{HOME}/expressions/{slug}/expression.json")
        ],
        "maker": {"maker_type": "model", "agent_ref": "model:synthetic"},
        "provenance_event_ref": "tos.event.synthetic.batch",
        "epistemic_status": "observed",
        "review_status": "unreviewed",
        "reviews": [],
        "visibility": "public_metadata_only",
        "claim_version": 1,
        "supersedes_claim_ref": null
    })
}

fn stream(claims: &[Value]) -> Vec<u8> {
    let mut raw = Vec::new();
    for claim in claims {
        raw.extend(serde_json::to_vec(claim).unwrap());
        raw.push(b'\n');
    }
    raw
}

fn store(root: &Path, reference: &str, raw: &[u8]) {
    let path = root.join(reference);
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, raw).unwrap();
}

fn protect(owner: &Path, configuration: &Value) {
    fs::write(owner, serde_json::to_vec(configuration).unwrap()).unwrap();
    fs::set_permissions(owner, fs::Permissions::from_mode(0o600)).unwrap();
}

fn proposal(references: &[&str]) -> Value {
    json!({
        "schema_version": "tos_local_source_command_v1",
        "operation": "prepare-revise",
        "fields": {"expression_claim_refs": references},
        "forms": [
            {"field_id": "metadata.preferred-name", "form_id": "tos.form.synthetic.parent.name"},
            {"field_id": "metadata.source-note", "form_id": "tos.form.synthetic.parent.note"}
        ],
        "reason": "The admitted Expression is named by its Work."
    })
}

#[test]
fn a_work_gains_exactly_the_link_its_topology_batch_states() {
    let deadline = Instant::now() + Duration::from_secs(600);
    let cancelled = AtomicBool::new(false);
    let repository = repository();
    let native = PathBuf::from(
        std::env::var_os("TOS_NATIVE_OWNER_COMMAND_PATH").expect("immutable native CLI required"),
    );
    let schema_worker = PathBuf::from(
        std::env::var_os("TOS_SCHEMA_WORKER_PATH").expect("immutable worker required"),
    );
    let shared = tempfile::tempdir().unwrap();
    let inputs = IMPLEMENTATIONS
        .iter()
        .map(|path| ((*path).to_owned(), Vec::new()))
        .collect::<BTreeMap<_, _>>();
    let (software, components) =
        software(&repository, &inputs, shared.path(), deadline, &cancelled);
    let selection = software.selection();

    for interrupted in [false, true] {
        let temporary = tempfile::tempdir().unwrap();
        let isolated =
            IsolatedCreationRoot::create(temporary.path(), deadline, &cancelled).unwrap();
        let root = isolated.path();
        crate::source_creation_store::source_native_test_fixtures::work_expression(
            &repository,
            root,
        );
        for path in IMPLEMENTATIONS {
            store(root, path, &fs::read(repository.join(path)).unwrap());
        }
        let work_path = format!("{HOME}/work.json");
        let expression_path = format!("{HOME}/expressions/first/expression.json");
        let batch = format!("{HOME}/topology/first-batch/work-expression-claims.jsonl");
        let stated = stream(&[claim("second"), claim("first")]);
        store(root, &batch, &stated);
        for slug in ["first", "second"] {
            store(
                root,
                &format!("{HOME}/expressions/{slug}/expression.json"),
                &serde_json::to_vec_pretty(&expression(slug)).unwrap(),
            );
        }

        let owner = root.join("link-owner.json");
        let grant = json!({
            "schema_version": "tos_local_work_expression_link_owner_v1",
            "uid": fs::metadata(root).unwrap().uid(),
            "principal_id": "test:linker",
            "source_root": root.canonicalize().unwrap(),
            "source_path": work_path,
            "record_id": "tos.work.synthetic.parent",
            "record_type": "work",
            "expression_id": "tos.expression.synthetic.first",
            "expression_source_path": expression_path,
            "claim_id": FIRST,
            "claim_source_path": batch,
            "authority_ref": "test:one-link",
            "allowed_form_ids": [
                "tos.form.synthetic.parent.name",
                "tos.form.synthetic.parent.note"
            ],
            "allowed_fields": ["expression_claim_refs"],
            "allowed_operations": ["record.revise", "record.recover"],
            "expires_at": "2099-01-01T00:00:00Z"
        });
        protect(&owner, &grant);

        let cuts = temporary.path().join("cut");
        let invocation_path = temporary.path().join("invocation.json");
        let invocation = |revision: &SourceRevision, original: &SourceRevision| {
            json!({
                "schema_version": "tos_local_native_source_invocation_v1",
                "owner_config": owner,
                "owner_context": null,
                "assessment_schema_worker": null,
                "native_executable": native,
                "native_executable_sha256": revision_cli_image(&native).0.to_prefixed(),
                "corpus_store": cuts,
                "source_revision": revision.0.to_prefixed(),
                "original_source_revision": original.0.to_prefixed(),
                "software_capture": shared.path().join("software-capture"),
                "software_restored_root": shared.path().join("software-restored"),
                "software_selection": {
                    "source_git_commit": selection.source_git_commit,
                    "source_git_tree": selection.source_git_tree,
                    "capture_manifest_sha256": selection.capture_manifest_sha256.to_prefixed()
                },
                "software_components":
                    components.members().map(|member| member.path.as_str()).collect::<Vec<_>>(),
                "schema_worker": {
                    "absolute_path": schema_worker,
                    "sha256": revision_cli_image(&schema_worker).0.to_prefixed()
                },
                "budgets": {
                    "max_revisions": 4,
                    "max_members": 2048,
                    "max_total_bytes": cmd::SELECTED_SOURCE_MAX_BYTES,
                    "max_member_bytes": cmd::SELECTED_SOURCE_MAX_MEMBER_BYTES,
                    "max_schema_receipts": 128,
                    "max_schema_receipt_bytes": 262144,
                    "worker_cpu_seconds": 3,
                    "worker_address_space_bytes": 1073741824
                }
            })
        };
        let observe = |request: &Value| {
            let (revision, _) = cut(&authored(root), &cuts, deadline, &cancelled);
            freeze_invocation(&invocation_path, &invocation(&revision, &revision));
            revision_cli_observe(&native, &invocation_path, request, deadline)
        };
        let refused = |request: &Value, reason: &str| {
            let (accepted, answer) = observe(request);
            assert!(
                !accepted && answer.to_string().contains(reason),
                "expected {reason:?}, received {answer}"
            );
        };
        let accepted = |request: &Value| {
            let (accepted, answer) = observe(request);
            assert!(accepted, "{answer}");
            answer
        };
        let work = || -> Value {
            serde_json::from_slice(&fs::read(root.join(&work_path)).unwrap()).unwrap()
        };

        // The Work already names one earlier Expression; its order must hold.
        let mut listed = work();
        listed["expression_claim_refs"] = json!([EARLIER]);
        store(
            root,
            &work_path,
            &serde_json::to_vec_pretty(&listed).unwrap(),
        );
        fs::remove_file(root.join(HOME).join("work.human-forms.json")).unwrap();

        let before = authored(root);
        if !interrupted {
            for references in [
                &[FIRST, EARLIER][..],
                &[FIRST],
                &[EARLIER],
                &[EARLIER, "tos.claim.synthetic.second"],
                &[EARLIER, "tos.claim.synthetic.second", FIRST],
                &[EARLIER, FIRST, FIRST],
            ] {
                refused(
                    &proposal(references),
                    "Work link appends exactly the granted Claim",
                );
            }
            let mut wider = proposal(&[EARLIER, FIRST]);
            wider["fields"]["notes"] = json!("Another wording.");
            assert!(!observe(&wider).0);

            for (reference, raw, reason) in [
                (
                    &batch,
                    stream(&[claim("second")]),
                    "topology batch does not state the granted link",
                ),
                (
                    &batch,
                    stream(&[claim("first"), claim("first")]),
                    "topology batch states the granted link more than once",
                ),
                (
                    &batch,
                    stream(&[{
                        let mut other = claim("first");
                        other["object"] = json!("tos.expression.synthetic.second");
                        other
                    }]),
                    "granted Claim states another link",
                ),
                (
                    &expression_path,
                    serde_json::to_vec(&{
                        let mut other = expression("first");
                        other["work_ref"] = json!("tos.work.synthetic.other");
                        other
                    })
                    .unwrap(),
                    "granted Expression does not name this Work",
                ),
            ] {
                store(root, reference, &raw);
                refused(&proposal(&[EARLIER, FIRST]), reason);
                store(root, reference, &before[reference]);
            }

            for (field, value) in [
                (
                    "claim_source_path",
                    json!(format!("{HOME}/expressions/first/source-claims.jsonl")),
                ),
                (
                    "expression_source_path",
                    json!(
                        "ToS/source-witnesses/works/synthetic/other/expressions/first/expression.json"
                    ),
                ),
                ("record_type", json!("expression")),
            ] {
                let mut wrong = grant.clone();
                wrong[field] = value;
                protect(&owner, &wrong);
                refused(
                    &proposal(&[EARLIER, FIRST]),
                    "Work link grant exact Expression and Claim homes",
                );
            }
            protect(&owner, &grant);
            assert_eq!(authored(root), before, "a refusal changed a source");
        }

        let prepared = accepted(&proposal(&[EARLIER, FIRST]));
        let mut request = proposal(&[EARLIER, FIRST]);
        request["operation"] = json!("record.revise");
        request["command_id"] = json!("test:one-link");
        for (field, value) in [
            ("expected_configuration", "owner_configuration"),
            ("expected_source", "source"),
            ("expected_revision", "revision"),
            ("expected_dependencies", "expected_dependencies"),
            ("expected_publication", "expected_publication"),
        ] {
            request[field] = prepared[value].clone();
        }

        // A stream that changed after the preview is another dependency.
        store(root, &batch, &[stated.as_slice(), b"\n"].concat());
        assert!(!observe(&request).0);
        store(root, &batch, &stated);

        let (original_revision, original) = cut(&before, &cuts, deadline, &cancelled);
        if interrupted {
            let owner_raw = fs::read(&owner).unwrap();
            let filesystem =
                CreationFilesystem::select_isolated(&isolated, &owner, deadline, &cancelled)
                    .unwrap();
            let mut files = before.clone();
            for path in IMPLEMENTATIONS {
                files.insert((*path).into(), fs::read(repository.join(path)).unwrap());
            }
            let context = command_context(original_revision, &owner_raw, &request, &files);
            pending_factory(
                &filesystem,
                &context,
                &original,
                &software,
                &components,
                deadline,
                &cancelled,
            );
            let transaction = tx::read_pending(&filesystem, deadline, &cancelled)
                .unwrap()
                .unwrap()
                .plan
                .transaction_id;
            let recovery = json!({
                "schema_version": "tos_local_source_command_v1",
                "operation": "record.recover",
                "transaction_id": transaction,
                "decision": "resume",
                "expected_configuration": prepared["owner_configuration"]
            });
            freeze_invocation(
                &invocation_path,
                &invocation(&original_revision, &original_revision),
            );
            store(root, &batch, &stream(&[claim("first")]));
            assert!(!revision_cli_observe(&native, &invocation_path, &recovery, deadline).0);
            assert!(pending(&filesystem, deadline, &cancelled).unwrap());
            store(root, &batch, &stated);
            let (recovered, answer) =
                revision_cli_observe(&native, &invocation_path, &recovery, deadline);
            assert!(recovered, "{answer}");
            assert!(!pending(&filesystem, deadline, &cancelled).unwrap());
        } else {
            let written = accepted(&request);
            assert_eq!(written["replayed"], false);
            let after = authored(root);
            let (current, _) = cut(&after, &cuts, deadline, &cancelled);
            freeze_invocation(&invocation_path, &invocation(&current, &original_revision));
            let (repeated, answer) =
                revision_cli_observe(&native, &invocation_path, &request, deadline);
            assert!(repeated, "{answer}");
            assert_eq!(answer["replayed"], true);
            assert_eq!(answer["receipt"], written["receipt"]);
            assert_eq!(authored(root), after);
        }

        let mut expected = listed.clone();
        expected["expression_claim_refs"] = json!([EARLIER, FIRST]);
        expected["record_version"] = json!(5);
        assert_eq!(work(), expected);
        for (path, raw) in &before {
            if path != &work_path {
                assert_eq!(fs::read(root.join(path)).unwrap(), *raw, "{path}");
            }
        }
        // The same grant cannot name the Claim twice.
        refused(
            &proposal(&[EARLIER, FIRST, FIRST]),
            "Work link appends exactly the granted Claim",
        );
    }
}
