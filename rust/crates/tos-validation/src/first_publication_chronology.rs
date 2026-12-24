//! Batches of first-publication claims about the current Nietzsche Works.
//!
//! The batch of 2026-07-31 lies at the home itself and rests on its documentary
//! routes. A later batch lies in a directory named by its date, beside its own
//! provenance journal. It names its own maker and rests on the title pages of
//! editions the Tree holds.

use serde_json::Value;

const HOME: &str = "ToS/source-witnesses/chronology/friedrich-nietzsche/first-publication/";
const CLAIMS: &str = "work-chronology-claims.jsonl";
const JOURNAL: &str = "provenance.jsonl";
const PUBLICATION_CLAIMS: &str = "publication-claims.jsonl";
const DISCOVERY_RUNS: &str = "ToS/source-witnesses/discovery/runs/";
const EVENT: &str = "tos.event.annotation.friedrich-nietzsche.first-publication-chronology.";
const FIRST: &str = "2026-07-31";
const FIRST_METHOD: &str = "faceted-first-publication-chronology-materialization";
const LATER_METHOD: &str = "title-page-first-publication-chronology";
/// Publication claims that can date a stage more closely than its title page.
const RELEASES: [&str; 2] = ["official_publication_on", "public_sale_released_on"];

/// One batch, known by the date that opens its directory and closes its event ID.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) struct ChronologyBatch<'a>(&'a str);

impl<'a> ChronologyBatch<'a> {
    pub(crate) const FIRST: ChronologyBatch<'static> = ChronologyBatch(FIRST);

    /// The batch whose claim stream a path is.
    pub(crate) fn of_claims(path: &'a str) -> Option<Self> {
        Self::of_member(path, CLAIMS)
    }

    /// The batch whose provenance journal a path is.
    pub(crate) fn of_journal(path: &'a str) -> Option<Self> {
        Self::of_member(path, JOURNAL)
    }

    fn of_member(path: &'a str, basename: &str) -> Option<Self> {
        let directory = path.strip_prefix(HOME)?.strip_suffix(basename)?;
        if directory.is_empty() {
            return Some(Self(FIRST));
        }
        let name = directory.strip_suffix('/')?;
        later_name(name).then_some(Self(name))
    }

    pub(crate) fn is_first(self) -> bool {
        self.0 == FIRST
    }

    pub(crate) fn claims_path(self) -> String {
        self.member(CLAIMS)
    }

    pub(crate) fn journal_path(self) -> String {
        self.member(JOURNAL)
    }

    fn member(self, basename: &str) -> String {
        if self.is_first() {
            format!("{HOME}{basename}")
        } else {
            format!("{HOME}{}/{basename}", self.0)
        }
    }

    pub(crate) fn event_id(self) -> String {
        format!("{EVENT}{}", self.0)
    }

    pub(crate) fn method(self) -> &'static str {
        if self.is_first() {
            FIRST_METHOD
        } else {
            LATER_METHOD
        }
    }

    /// Whether an event has one named maker and, for a later batch, its date.
    pub(crate) fn event_is_dated_and_made(self, event: &Value) -> bool {
        let Some(agent) = sole_agent(event) else {
            return false;
        };
        if self.is_first() {
            agent == "model:codex" && text(&event["method"], "maker_type") == Some("model")
        } else {
            text(event, "ended_at").is_some_and(|ended| ended.starts_with(&self.0[..10]))
        }
    }

    /// Whether a claim names the maker of its batch event.
    pub(crate) fn made_by(self, maker: &Value, event: &Value) -> bool {
        maker.as_object().is_some_and(|fields| fields.len() == 2)
            && text(maker, "agent_ref").is_some_and(|agent| sole_agent(event) == Some(agent))
            && text(maker, "maker_type")
                .is_some_and(|kind| text(&event["method"], "maker_type") == Some(kind))
    }
}

fn later_name(name: &str) -> bool {
    let bytes = name.as_bytes();
    bytes.len() >= 10
        && bytes[..10].iter().enumerate().all(|(index, byte)| {
            if matches!(index, 4 | 7) {
                *byte == b'-'
            } else {
                byte.is_ascii_digit()
            }
        })
        && &name[..10] > FIRST
        && (bytes.len() == 10
            || bytes[10] == b'-'
                && name[11..].split('-').all(|part| {
                    !part.is_empty()
                        && part
                            .bytes()
                            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit())
                }))
}

/// Whether a path is an ordered discovery receipt.
pub(crate) fn discovery_receipt(path: &str) -> bool {
    path.starts_with(DISCOVERY_RUNS)
}

/// The publication claims that lie beside an Edition record.
pub(crate) fn publication_claims_beside(edition_path: &str) -> Option<String> {
    let (home, _) = edition_path.rsplit_once('/')?;
    Some(format!("{home}/{PUBLICATION_CLAIMS}"))
}

/// What a stage of a later batch lacks in the publication claims of its Edition.
/// The title page always carries a year; another release date needs its own claim.
pub(crate) fn undated_stage<'c>(
    publication_claims: impl Iterator<Item = &'c Value> + Clone,
    edition: &str,
    date: &str,
) -> Option<&'static str> {
    let mut about = publication_claims.filter(|claim| text(claim, "subject_ref") == Some(edition));
    let title_page = about.clone().find(|claim| {
        text(claim, "predicate") == Some("title_page_year")
            && text(claim, "epistemic_status") == Some("observed")
    });
    let Some(title_page) = title_page else {
        return Some("chronology stage edition lacks an observed title-page year");
    };
    let dated = text(title_page, "object") == Some(date)
        || about.any(|claim| {
            text(claim, "predicate").is_some_and(|predicate| RELEASES.contains(&predicate))
                && text(claim, "object")
                    .or_else(|| text(&claim["object"], "date"))
                    .is_some_and(|released| released.starts_with(date))
        });
    (!dated).then_some("chronology stage date is absent from its edition's publication claims")
}

fn sole_agent(event: &Value) -> Option<&str> {
    match event["agent_refs"].as_array()?.as_slice() {
        [agent] => agent.as_str(),
        _ => None,
    }
}

fn text<'v>(value: &'v Value, field: &str) -> Option<&'v str> {
    value.get(field).and_then(Value::as_str)
}

#[cfg(test)]
pub(crate) mod fixture;

#[cfg(test)]
mod tests {
    use super::fixture::Corpus;
    use super::*;
    use crate::item_rules::{ItemLimits, ItemRefusal};
    use crate::layer_family_rules::LayerFamilySource;
    use serde_json::json;
    use std::collections::{BTreeMap, BTreeSet};
    use std::fs;
    use std::sync::atomic::AtomicBool;
    use std::time::{Duration, Instant};
    use tos_foundation::{Digest256, JsonLimits, SourceRevision};
    use tos_source_store::{CorpusReader, CutReadLimits, ReadLimits};

    fn claims_of(directory: &str) -> String {
        format!("{HOME}{directory}{CLAIMS}")
    }

    #[test]
    fn a_batch_is_known_by_its_directory() {
        let first = claims_of("");
        let first = ChronologyBatch::of_claims(&first).unwrap();
        assert!(first.is_first());
        assert_eq!(first, ChronologyBatch::FIRST);
        assert_eq!(first.event_id(), format!("{EVENT}2026-07-31"));

        for name in ["2026-12-23", "2026-12-23-morgenroethe"] {
            let path = claims_of(&format!("{name}/"));
            let batch = ChronologyBatch::of_claims(&path).unwrap();
            assert!(!batch.is_first());
            assert_eq!(batch.claims_path(), path);
            assert_eq!(batch.event_id(), format!("{EVENT}{name}"));
            assert_eq!(
                ChronologyBatch::of_journal(&batch.journal_path()),
                Some(batch)
            );
        }
        for name in [
            "2026-07-31/",
            "2026-07-30/",
            "later/",
            "2026-12-23-/",
            "2026-12-23-A/",
            "2026-12-23x/",
            "2026-12-23/deeper/",
            "двадцать-три/",
        ] {
            assert_eq!(ChronologyBatch::of_claims(&claims_of(name)), None, "{name}");
        }
        assert_eq!(
            ChronologyBatch::of_claims("ToS/source-witnesses/works/w/work-chronology-claims.jsonl"),
            None
        );
    }

    #[test]
    fn a_stage_needs_the_title_page_of_its_edition() {
        let edition = "tos.edition.m";
        let claim = |predicate: &str, status: &str, object: Value| json!({"subject_ref":edition,"predicate":predicate,"epistemic_status":status,"object":object});
        let title = claim("title_page_year", "observed", json!("1880"));
        let sale = claim(
            "public_sale_released_on",
            "reported",
            json!({"date":"1879-12-18"}),
        );
        let printed = claim("printing_completed_on", "reported", json!("1879-11-30"));
        let undated = |claims: &[&Value], edition: &str, date: &str| {
            undated_stage(claims.iter().copied(), edition, date)
        };

        assert_eq!(undated(&[&title], edition, "1880"), None);
        assert_eq!(undated(&[&title, &sale], edition, "1879-12"), None);
        assert!(undated(&[&title], edition, "1879").is_some());
        assert!(undated(&[&title, &printed], edition, "1879-11").is_some());
        assert!(undated(&[&sale], edition, "1879-12").is_some());
        assert!(undated(&[&title], "tos.edition.other", "1880").is_some());
        let reported = claim("title_page_year", "reported", json!("1880"));
        assert!(undated(&[&reported], edition, "1880").is_some());
    }

    struct Files<'a>(&'a BTreeMap<String, Vec<u8>>);

    impl LayerFamilySource for Files<'_> {
        fn current(
            &mut self,
            path: &str,
            _: usize,
            _: Instant,
        ) -> Result<Option<Vec<u8>>, ItemRefusal> {
            Ok(self.0.get(path).cloned())
        }
        fn recorded(
            &mut self,
            path: &str,
            digest: &str,
            _: usize,
            _: Instant,
        ) -> Result<Option<Vec<u8>>, ItemRefusal> {
            let raw = self.0.get(path);
            Ok(raw
                .filter(|raw| Digest256::of_bytes(raw).to_hex() == digest)
                .cloned())
        }
        fn schema(&mut self, _: &str, _: &[u8], _: &str, _: Instant) -> Result<bool, ItemRefusal> {
            Ok(true)
        }
        fn generation(&self) -> String {
            "invented-corpus".into()
        }
        fn checkpoint(&self, _: Instant) -> Result<(), ItemRefusal> {
            Ok(())
        }
    }

    /// What the full audit's closure says about chronology in one corpus.
    fn chronology_issues(corpus: &Corpus) -> Vec<String> {
        let store = tempfile::tempdir().unwrap();
        fs::create_dir(store.path().join("objects")).unwrap();
        let mut members = Vec::new();
        for (path, raw) in &corpus.0 {
            let sha = Digest256::of_bytes(raw).to_hex();
            fs::write(store.path().join("objects").join(&sha), raw).unwrap();
            members.push(json!({"path":path,"sha256":sha,"size_bytes":raw.len(),"mode":0o644}));
        }
        let mut manifest = json!({"schema_version":"tos_corpus_snapshot_v1","base_revision":null,
            "files":members,"identities":{},"dependencies":{},"retirements":[],
            "validator_sha256":"aa".repeat(32)});
        let canonical = |manifest: &Value| {
            let mut sorted = manifest.clone();
            sorted.sort_all_objects();
            format!("{sorted}\n")
        };
        let revision = Digest256::of_bytes(canonical(&manifest).as_bytes());
        manifest["revision"] = json!(revision.to_hex());
        let home = store.path().join("revisions").join(revision.to_hex());
        fs::create_dir_all(&home).unwrap();
        fs::write(home.join("snapshot.json"), canonical(&manifest)).unwrap();

        let deadline = Instant::now() + Duration::from_secs(60);
        let cancelled = AtomicBool::new(false);
        let cut = CorpusReader::open_existing(
            store.path(),
            ReadLimits {
                max_manifest_bytes: 65_536,
                max_manifest_entries: 64,
                max_selected_object_bytes: 65_536,
                json: JsonLimits::default(),
            },
        )
        .unwrap()
        .open_source_cut(
            SourceRevision(revision),
            CutReadLimits {
                max_revisions: 1,
                max_members: 64,
                max_total_bytes: 1_048_576,
                max_member_bytes: 65_536,
            },
            deadline,
            &cancelled,
        )
        .unwrap();
        let report = crate::source_foundation_closure::inspect_source_foundation_closure(
            &mut Files(&corpus.0),
            &cut,
            // The closure reads the batch journals itself.
            &BTreeMap::new(),
            &corpus.records(),
            &BTreeMap::new(),
            &corpus.0.keys().cloned().collect::<Vec<_>>(),
            &Default::default(),
            &BTreeSet::new(),
            &BTreeSet::new(),
            &corpus.claims(),
            ItemLimits {
                max_member_bytes: 65_536,
                max_total_bytes: 16_777_216,
                max_state_bytes: 16_777_216,
                max_issues: 256,
                deadline,
            },
        )
        .unwrap();
        report
            .issues
            .into_iter()
            .map(|(location, message)| format!("{location}: {message}"))
            .filter(|issue| issue.contains("chronology"))
            .collect()
    }

    #[test]
    fn the_full_audit_accepts_a_later_batch_and_names_each_fault() {
        assert_eq!(
            chronology_issues(&Corpus::new(|_| {})),
            Vec::<String>::new()
        );

        type Edit = fn(&mut Value);
        let faults: [(&str, Edit); 12] = [
            ("maker of its batch event", |draft| {
                draft["later"]["maker"]["agent_ref"] = json!("model:codex");
            }),
            ("provenance posture drifted", |draft| {
                draft["event"]["ended_at"] = json!("2026-12-24T12:00:00Z");
            }),
            ("provenance posture drifted", |draft| {
                draft["event"]["agent_refs"] = json!(["model:reader", "model:other"]);
            }),
            ("ordered discovery receipt", |draft| {
                draft["later"]["evidence_refs"]
                    .as_array_mut()
                    .unwrap()
                    .remove(0);
            }),
            (
                "lacks the publication claims of tos.edition.aurora",
                |draft| {
                    draft["later"]["evidence_refs"]
                        .as_array_mut()
                        .unwrap()
                        .remove(1);
                },
            ),
            ("lacks an observed title-page year", |draft| {
                draft["title_page"]["predicate"] = json!("printing_completed_in");
            }),
            ("stage date is absent", |draft| {
                draft["title_page"]["object"] = json!("1882");
            }),
            ("must name an edition the Tree holds", |draft| {
                draft["later"]["object"]["stages"] = json!([{"stage":"one","date":"1881"}]);
            }),
            ("configuration differs", |draft| {
                draft["configuration"]["single_event_claims"] = json!(2);
            }),
            ("only in an owned batch home", |draft| {
                draft["directory"] = json!("undated");
            }),
            ("do not close over the current Nietzsche Works", |draft| {
                draft["later"]["subject_ref"] = json!("tos.work.work-2");
            }),
            // The first batch keeps its own maker.
            ("maker of its batch event", |draft| {
                draft["first"][1]["maker"]["agent_ref"] = json!("model:reader");
            }),
        ];
        for (expected, edit) in faults {
            let issues = chronology_issues(&Corpus::new(edit));
            assert!(
                issues.iter().any(|issue| issue.contains(expected)),
                "{expected}: {issues:#?}"
            );
        }
    }
}
