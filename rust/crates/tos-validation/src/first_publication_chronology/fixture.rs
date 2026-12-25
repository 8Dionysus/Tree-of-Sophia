//! A small invented corpus: the first batch over seven Works and one later batch.
use super::{ChronologyBatch, HOME};
use crate::biblio_rules::BiblioClaim;
use crate::record_biblio_cut::BiblioCurrentRecord;
use serde_json::{Value, json};
use std::collections::BTreeMap;
use tos_foundation::Digest256;

const WORKS: &str = "ToS/source-witnesses/works/friedrich-nietzsche";
const RUN: &str = "ToS/source-witnesses/discovery/runs/title-pages.v1.json";
const CONTRACTS: [&str; 2] = [
    "ToS/contracts/claim-packet.schema.json",
    "ToS/contracts/first-publication-chronology.schema.json",
];

pub(crate) struct Corpus(pub(crate) BTreeMap<String, Vec<u8>>);

impl Corpus {
    /// `edit` changes a draft of both batches before their digests are taken.
    /// Its `event` and `configuration` fields replace what the later event derives.
    /// Its `corrections` are claims of further batches, one each, from `correction`.
    pub(crate) fn new(edit: impl FnOnce(&mut Value)) -> Self {
        let edition = format!("{WORKS}/aurora/expressions/de/editions/first");
        let first: Vec<_> = (1..=7)
            .map(|index| {
                let stages = if index == 1 {
                    json!([{"stage":"one","date":"1883"},{"stage":"two","date":"1885"}])
                } else {
                    json!([{"stage":"one","date":"1886"}])
                };
                claim(
                    &format!("work-{index}"),
                    stages,
                    "model:codex",
                    ChronologyBatch::FIRST,
                    json!([
                        "ToS/source-witnesses/discovery/runs/authorial-witness-route.v1.json",
                        "ToS/research-packets/AUTHORIAL_WITNESS_ROUTE.md"
                    ]),
                )
            })
            .collect();
        let name = "2026-12-23";
        let mut draft = json!({
            "directory": name,
            "first": first,
            "later": claim(
                "aurora",
                json!([{"stage":"one","date":"1881","edition_ref":"tos.edition.aurora"}]),
                "model:reader",
                ChronologyBatch(name),
                json!([RUN, format!("{edition}/publication-claims.jsonl")]),
            ),
            "title_page": {
                "claim_id":"tos.claim.edition.aurora.title-page-year",
                "subject_ref":"tos.edition.aurora","predicate":"title_page_year",
                "object":"1881","epistemic_status":"observed"
            },
            "event": {}, "configuration": {}, "corrections": []
        });
        edit(&mut draft);

        let mut corpus = Self(BTreeMap::new());
        for path in CONTRACTS.into_iter().chain([
            RUN,
            "ToS/source-witnesses/discovery/runs/authorial-witness-route.v1.json",
            "ToS/research-packets/AUTHORIAL_WITNESS_ROUTE.md",
        ]) {
            corpus.write(path, &[json!({"path":path})]);
        }
        corpus.write(
            &format!("{edition}/publication-claims.jsonl"),
            &[draft["title_page"].clone()],
        );
        corpus.write(
            &format!("{edition}/edition.json"),
            &[
                json!({"record_id":"tos.edition.aurora","record_type":"edition",
                "embodies_expression_refs":["tos.expression.aurora"]}),
            ],
        );
        corpus.write(
            &format!("{WORKS}/aurora/expressions/de/expression.json"),
            &[
                json!({"record_id":"tos.expression.aurora","record_type":"expression",
                "work_ref":"tos.work.aurora"}),
            ],
        );
        for work in (1..=7)
            .map(|index| format!("work-{index}"))
            .chain(["aurora".into()])
        {
            corpus.write(
                &format!("{WORKS}/{work}/work.json"),
                &[
                    json!({"record_id":format!("tos.work.{work}"),"record_type":"work",
                    "chronology_claim_refs":[format!("tos.claim.work.{work}.chronology")]}),
                ],
            );
        }
        let first = draft["first"].as_array().unwrap().clone();
        corpus.batch(
            ChronologyBatch::FIRST,
            HOME,
            "model:codex",
            &first,
            &json!({}),
        );
        let home = format!("{HOME}{}/", draft["directory"].as_str().unwrap());
        let later = [draft["later"].clone()];
        corpus.batch(ChronologyBatch(name), &home, "model:reader", &later, &draft);
        for row in draft["corrections"].as_array().unwrap() {
            let name = row["directory"].as_str().unwrap();
            let batch = ChronologyBatch(name);
            let home = format!("{HOME}{name}/");
            let rows = [row["claim"].clone()];
            corpus.batch(batch, &home, "model:reader", &rows, &json!({}));
        }
        corpus
    }

    fn write(&mut self, path: &str, rows: &[Value]) {
        let raw = rows
            .iter()
            .map(|row| format!("{row}\n"))
            .collect::<String>();
        self.0.insert(path.into(), raw.into_bytes());
    }

    fn batch(
        &mut self,
        batch: ChronologyBatch<'_>,
        home: &str,
        agent: &str,
        claims: &[Value],
        edits: &Value,
    ) {
        let path = format!("{home}{}", super::CLAIMS);
        self.write(&path, claims);
        let mut inputs: Vec<_> = claims
            .iter()
            .flat_map(|claim| claim["evidence_refs"].as_array().unwrap())
            .map(|reference| reference.as_str().unwrap())
            .chain(CONTRACTS)
            .collect();
        inputs.sort_unstable();
        inputs.dedup();
        let inputs: Vec<_> = inputs
            .into_iter()
            .map(|reference| json!({"ref":reference,"sha256":self.digest(reference)}))
            .collect();
        let staged = claims
            .iter()
            .filter(|claim| claim["object"]["sequence_posture"] == "staged_sequence")
            .count();
        let mut event = json!({
            "event_id":batch.event_id(),"event_type":"annotation","agent_refs":[agent],
            "ended_at":format!("{}T12:00:00Z", &batch.0[..10]),"status":"completed_with_warnings",
            "method":{"maker_type":"model","name":batch.method(),"version":"1","configuration":{
                "works_materialized":claims.len(),"chronology_claims_materialized":claims.len(),
                "staged_sequence_claims":staged,"single_event_claims":claims.len() - staged,
                "chronology_claims_reviewed":0,"composition_claims_created":0,
                "source_text_admitted":false,"human_review_performed":false,
                "semantic_claims_created":0,"canon_promotion_performed":false}},
            "inputs":inputs,
            "outputs":[{"ref":path,"role":"unreviewed-evidence-bearing-work-chronology-claims",
                "sha256":self.digest(&path)}]
        });
        replace(&mut event, &edits["event"]);
        replace(
            &mut event["method"]["configuration"],
            &edits["configuration"],
        );
        self.write(&format!("{home}{}", super::JOURNAL), &[event]);
    }

    fn digest(&self, path: &str) -> String {
        Digest256::of_bytes(&self.0[path]).to_hex()
    }

    fn rows(&self, basename: &str) -> impl Iterator<Item = (&String, usize, Value)> {
        self.0
            .iter()
            .filter(move |(path, _)| path.ends_with(basename))
            .flat_map(|(path, raw)| {
                std::str::from_utf8(raw)
                    .unwrap()
                    .lines()
                    .enumerate()
                    .map(move |(index, row)| (path, index + 1, serde_json::from_str(row).unwrap()))
            })
    }

    pub(crate) fn claims(&self) -> Vec<BiblioClaim> {
        self.rows(super::CLAIMS)
            .map(|(path, line, value)| BiblioClaim {
                path: path.clone(),
                line,
                value,
                raw_sha256: self.digest(path),
                native: false,
            })
            .collect()
    }

    pub(crate) fn events(&self) -> BTreeMap<String, Value> {
        self.rows(super::JOURNAL)
            .map(|(_, _, event)| (event["event_id"].as_str().unwrap().to_owned(), event))
            .collect()
    }

    pub(crate) fn records(&self) -> BTreeMap<String, BiblioCurrentRecord> {
        ["/work.json", "/expression.json", "/edition.json"]
            .into_iter()
            .flat_map(|basename| self.rows(basename))
            .map(|(path, _, value)| {
                let record = BiblioCurrentRecord {
                    path: path.clone(),
                    kind: value["record_type"].as_str().unwrap().into(),
                    value,
                };
                (
                    record.value["record_id"].as_str().unwrap().to_owned(),
                    record,
                )
            })
            .collect()
    }
}

fn claim(
    work: &str,
    stages: Value,
    agent: &str,
    batch: ChronologyBatch<'_>,
    evidence: Value,
) -> Value {
    let dates: Vec<_> = stages
        .as_array()
        .unwrap()
        .iter()
        .map(|stage| stage["date"].clone())
        .collect();
    let (posture, boundary) = if dates.len() == 1 {
        ("single_event", "single_stage")
    } else {
        ("staged_sequence", "earliest_stage_to_sequence_completion")
    };
    json!({
        "claim_id":format!("tos.claim.work.{work}.chronology"),"claim_type":"bibliographic",
        "assertion_layer":"scholarly_report","subject_ref":format!("tos.work.{work}"),
        "predicate":"first_publication_chronology",
        "object":{"interval":{"start":dates[0],"end":dates[dates.len() - 1],"boundary_meaning":boundary},
            "sequence_posture":posture,"stages":stages},
        "evidence_refs":evidence,"maker":{"maker_type":"model","agent_ref":agent},
        "provenance_event_ref":batch.event_id(),"epistemic_status":"reported",
        "review_status":"unreviewed","reviews":[],"visibility":"public_metadata_only"
    })
}

/// The claim of a later batch that corrects a claim about the later batch's Work.
pub(crate) fn correction(directory: &str, corrects: &str) -> Value {
    let edition = format!("{WORKS}/aurora/expressions/de/editions/first");
    let mut claim = claim(
        "aurora",
        json!([{"stage":"one","date":"1881","edition_ref":"tos.edition.aurora"}]),
        "model:reader",
        ChronologyBatch(directory),
        json!([RUN, format!("{edition}/publication-claims.jsonl")]),
    );
    claim["claim_id"] = json!(format!("tos.claim.work.aurora.chronology.{directory}"));
    claim["supersedes_claim_ref"] = json!(corrects);
    claim["qualifiers"] = json!({"correction_reason":"The earlier claim misread the page."});
    json!({"directory":directory,"claim":claim})
}

fn replace(target: &mut Value, fields: &Value) {
    for (field, value) in fields.as_object().into_iter().flatten() {
        target[field] = value.clone();
    }
}
