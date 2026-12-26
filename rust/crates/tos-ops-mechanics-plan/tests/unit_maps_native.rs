//! Unit page maps and the claims that rest on them, over an invented Work printed
//! twice: in 1700 with sections 1–3, one image a page, and in 1710 in one PDF, with a
//! preface, a section 5 (the edition skips 4) and two titled songs added.
use serde_json::{Value, json};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::atomic::{AtomicI32, AtomicUsize, Ordering},
};
use tos_ops_mechanics_plan::{source_reading::sha256_bytes, witness_structure::run_unit_maps};

const WORK: &str = "ToS/source-witnesses/works/someone/book";
static NEXT: AtomicUsize = AtomicUsize::new(0);

struct Corpus(PathBuf);
impl Drop for Corpus {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}
impl Corpus {
    fn new() -> Self {
        let name = format!(
            "tos-unit-maps-{}-{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::Relaxed)
        );
        let root = std::env::temp_dir().join(name);
        let contracts = Path::new(env!("CARGO_MANIFEST_DIR"))
            .ancestors()
            .nth(3)
            .unwrap()
            .join("ToS/contracts");
        fs::create_dir_all(root.join("ToS/contracts")).unwrap();
        for name in [
            "source-unit-page-map",
            "first-publication-of-parts",
            "source-anchor",
            "provenance-event",
        ] {
            let name = format!("ToS/contracts/{name}.schema.json");
            fs::copy(
                contracts.join(name.rsplit('/').next().unwrap()),
                root.join(&name),
            )
            .unwrap();
        }
        Self(root)
    }
    fn put(&self, path: &str, content: &str) -> Value {
        let file = self.0.join(path);
        fs::create_dir_all(file.parent().unwrap()).unwrap();
        fs::write(file, content).unwrap();
        json!({"ref": path, "sha256": sha256_bytes(content.as_bytes())})
    }
    fn issues(&self) -> Vec<String> {
        run_unit_maps(&self.0, &AtomicI32::new(0))
            .unwrap()
            .into_iter()
            .map(|(_, message)| message)
            .collect()
    }
}

struct Print {
    year: &'static str,
    one_file: bool,
    pages: usize,
    /// How many units of its titled series an earlier volume holds.
    begun: usize,
    /// Series: name, printed titles or numbers, and each unit with its page.
    series: Vec<(&'static str, bool, Vec<(&'static str, usize)>)>,
}
fn first() -> Print {
    Print {
        year: "1700",
        one_file: false,
        pages: 3,
        begun: 0,
        series: vec![("main", false, vec![("1", 1), ("2", 1), ("3", 3)])],
    }
}
fn second() -> Print {
    Print {
        year: "1710",
        one_file: true,
        pages: 6,
        begun: 0,
        series: vec![
            ("preface", false, vec![("1", 1), ("2", 2)]),
            ("main", false, vec![("1", 3), ("2", 3), ("3", 4), ("5", 5)]),
            ("songs", true, vec![("To the Moon", 5), ("To the Sea", 6)]),
        ],
    }
}

fn homes(year: &str) -> (String, String, String) {
    let expression = format!("{WORK}/expressions/de-{year}");
    let edition = format!("{expression}/editions/town-{year}");
    let item = format!("{edition}/items/scan");
    (expression, edition, item)
}
fn map_path(year: &str) -> String {
    format!("{}/structure/unit-page-map.json", homes(year).2)
}

/// Write one print with its map; `change` alters the map before its event binds it.
fn write(corpus: &Corpus, print: &Print, change: impl Fn(&mut Value)) {
    let year = print.year;
    let (expression, edition, item) = homes(year);
    let id = |kind: &str| format!("tos.{kind}.someone.book.{year}");
    corpus.put(
        &format!("{expression}/expression.json"),
        &json!({"record_id": id("expression"), "work_ref": "tos.work.someone.book"}).to_string(),
    );
    corpus.put(
        &format!("{edition}/edition.json"),
        &json!({"record_id": id("edition"), "embodies_expression_refs": [id("expression")]})
            .to_string(),
    );
    corpus.put(
        &format!("{item}/item.manifest.json"),
        &json!({"item_id": id("item"), "embodiment_ref": id("edition")}).to_string(),
    );
    let rights = corpus.put(&format!("{item}/rights.json"), "{}");
    let digest = |name: String| sha256_bytes(name.as_bytes());
    let resource = |page: usize| json!({"resource_id": format!("page-{page:04}"), "locator": {"page_index": page}});
    let file = |name: String, profile: &str, resources: Vec<Value>| {
        let sha = digest(name);
        json!({"file_id": format!("tos.file.sha256.{sha}"), "file_sha256": sha, "profile": profile, "resources": resources})
    };
    let (profile, files) = if print.one_file {
        let resources = (1..=print.pages).map(resource).collect();
        (
            "pdf_pages_v1",
            vec![file(year.into(), "pdf_pages_v1", resources)],
        )
    } else {
        let one = |page| file(format!("{year}-{page}"), "jpeg_page_v1", vec![resource(1)]);
        ("jpeg_page_v1", (1..=print.pages).map(one).collect())
    };
    let inventory = corpus.put(
        &format!("{item}/resource-inventory.json"),
        &json!({"item_id": id("item"), "files": files}).to_string(),
    );
    let event = format!("tos.event.source-unit-page-map.someone.book.{year}");
    let mut anchors = String::new();
    let mut series = vec![];
    for (place, (name, titled, units)) in print.series.iter().enumerate() {
        let mut starts = vec![];
        for (index, (label, page)) in units.iter().enumerate() {
            let key = if *titled {
                (print.begun + index + 1).to_string()
            } else {
                (*label).into()
            };
            let held = if print.one_file {
                &files[0]
            } else {
                &files[page - 1]
            };
            let anchor = format!("tos.anchor.someone.book.{year}.{name}.unit-{key}");
            let mut start = json!({"sequence": index + 1, "unit_key": key, "source_page": page, "printed_page": page.to_string(), "anchor_ref": anchor});
            if *titled {
                start["printed_title"] = json!(label);
            }
            if !print.one_file {
                start["file_ref"] = held["file_id"].clone();
            }
            starts.push(start);
            anchors += &json!({"schema_version": "tos_source_anchor_v1", "anchor_id": anchor, "item_id": id("item"),
                "file_id": held["file_id"], "file_sha256": held["file_sha256"],
                "selectors": [{"type": "structural", "path": [format!("series:{name}"), format!("unit:{key}")], "scheme": "invented"},
                    {"type": "page_region", "page": if print.one_file { *page } else { 1 }, "x": 0, "y": 0, "width": 1, "height": 1, "coordinate_space": "normalized_0_1"}],
                "selector_method": {"maker_type": "model", "method": "invented", "version": "1"},
                "status": "proposed", "provenance_event_ref": event, "anchor_version": 1}).to_string();
            anchors.push('\n');
        }
        let mut entry = json!({"series_key": name, "series_sequence": place + 1,
            "label_kind": if *titled { "printed_title" } else { "printed_number" },
            "start_page": units[0].1, "end_page": units[units.len() - 1].1, "unit_starts": starts});
        if units.iter().any(|unit| unit.0 == "5") {
            entry["unlocated_units"] =
                json!([{"unit_key": "4", "reason": "The edition skips the number."}]);
        }
        series.push(entry);
    }
    let structure = format!("{item}/structure");
    let mut witness = json!({"item_ref": id("item"), "container": if print.one_file { "paged_file" } else { "page_files" },
        "inventory_profile": profile, "page_count": print.pages, "inventory": inventory, "rights": rights});
    if print.one_file {
        witness["file_ref"] = files[0]["file_id"].clone();
    }
    let units: usize = print.series.iter().map(|series| series.2.len()).sum();
    let mut map = json!({"$schema": "https://tree-of-sophia.local/ToS/contracts/source-unit-page-map.schema.json",
        "schema_version": "tos_source_unit_page_map_v1", "map_id": format!("tos.source-unit-page-map.someone.book.{year}"),
        "work_ref": "tos.work.someone.book", "expression_ref": id("expression"), "edition_ref": id("edition"), "witness": witness,
        "represented_page_range": {"start_page": 1, "end_page": print.pages, "basis": "An invented edition for a test, every page of it."},
        "source_text_included": false,
        "method": {"name": "invented", "version": "1", "maker_type": "model", "human_repeat_performed": false},
        "series": series, "unmapped_parts": [], "summary": {"series_count": print.series.len(), "unit_count": units},
        "status": "proposed", "review_status": "unreviewed", "review_refs": [],
        "provenance_ref": format!("{structure}/provenance.unit-page-map.jsonl"), "provenance_event_ref": event,
        "map_version": 1, "supersedes_map_ref": null, "authority_boundary": "Invented.",
        "does_not_establish": ["source_text", "exact_line_boundaries", "exact_passage_end_boundaries", "textual_identity", "edition_equivalence", "semantics", "rights_clearance", "canon_promotion"]});
    change(&mut map);
    let mut outputs = [
        corpus.put(&map_path(year), &map.to_string()),
        corpus.put(&format!("{structure}/unit-anchors.jsonl"), &anchors),
    ];
    for output in &mut outputs {
        output["role"] = json!("invented");
    }
    corpus.put(
        &format!("{structure}/provenance.unit-page-map.jsonl"),
        &json!({"schema_version": "tos_provenance_event_v1", "event_id": event, "event_type": "segmentation",
            "started_at": "2026-12-25T00:00:00Z", "ended_at": "2026-12-25T00:00:00Z", "agent_refs": ["model:invented"],
            "inputs": [], "outputs": outputs, "status": "completed", "event_version": 1,
            "method": {"maker_type": "model", "name": "invented", "version": "1", "configuration": {}}})
        .to_string(),
    );
    corpus.put(
        &format!("{edition}/publication-claims.jsonl"),
        &title_page(year).to_string(),
    );
}
fn title_page(year: &str) -> Value {
    json!({"subject_ref": format!("tos.edition.someone.book.{year}"), "predicate": "title_page_year", "object": year})
}
fn parts_claim() -> Value {
    json!({"subject_ref": "tos.edition.someone.book.1710", "predicate": "first_publication_of_parts",
        "evidence_refs": [map_path("1700"), map_path("1710")],
        "object": {"date": "1710", "precision": "year", "availability": "public",
            "earlier_edition_refs": ["tos.edition.someone.book.1700"],
            "parts": [{"series_key": "preface", "first_unit_key": "1", "last_unit_key": "2"},
                {"series_key": "main", "first_unit_key": "5", "last_unit_key": "5"},
                {"series_key": "songs", "first_unit_key": "1", "last_unit_key": "2"}],
            "ordering_warning": "The year dates the added parts."}})
}

fn with_map(change: impl Fn(&mut Value)) -> Vec<String> {
    let corpus = Corpus::new();
    write(&corpus, &second(), change);
    corpus.issues()
}
fn with_claim(change: impl Fn(&mut Value)) -> Vec<String> {
    let corpus = Corpus::new();
    write(&corpus, &first(), |_| {});
    write(&corpus, &second(), |_| {});
    let mut claim = parts_claim();
    change(&mut claim);
    corpus.put(
        &format!("{}/publication-claims.jsonl", homes("1710").1),
        &format!("{}\n{claim}\n", title_page("1710")),
    );
    corpus.issues()
}
fn told(issues: &[String], expected: &str) {
    assert!(
        issues.iter().any(|issue| issue.contains(expected)),
        "expected “{expected}” in {issues:#?}"
    );
}

#[test]
fn a_map_of_either_container_and_a_claim_about_added_parts_agree_with_their_records() {
    assert_eq!(with_claim(|_| {}), Vec::<String>::new());
}

#[test]
fn a_map_answers_to_its_item() {
    told(
        &with_map(|map| map["edition_ref"] = json!("tos.edition.someone.book.1700")),
        "another Item or Edition",
    );
    told(
        &with_map(|map| map["work_ref"] = json!("tos.work.someone.other")),
        "another Work or Expression",
    );
    told(
        &with_map(|map| map["witness"]["page_count"] = json!(7)),
        "counts other pages",
    );
    told(
        &with_map(|map| map["series"][2]["unit_starts"][1]["source_page"] = json!(5)),
        "songs:2 has no anchor on its page",
    );
    let corpus = Corpus::new();
    write(&corpus, &second(), |_| {});
    let inventory = corpus
        .0
        .join(homes("1710").2)
        .join("resource-inventory.json");
    fs::write(&inventory, fs::read_to_string(&inventory).unwrap() + " ").unwrap();
    told(&corpus.issues(), "inventory digest drifted");
    let anchors = corpus
        .0
        .join(homes("1710").2)
        .join("structure/unit-anchors.jsonl");
    let kept = fs::read_to_string(&anchors).unwrap();
    fs::write(&anchors, kept.split_once('\n').unwrap().1).unwrap();
    let issues = corpus.issues();
    told(&issues, "does not bind the bytes");
    told(&issues, "preface:1 has no anchor on its page");
}

#[test]
fn a_map_orders_its_labels_and_accounts_for_the_numbers_it_passes_over() {
    let main = |change: fn(&mut Value)| with_map(move |map| change(&mut map["series"][1]));
    told(
        &main(|series| {
            series.as_object_mut().unwrap().remove("unlocated_units");
        }),
        "does not account for the numbers",
    );
    told(
        &main(|series| series["unit_starts"][1]["unit_key"] = json!("4")),
        "numbers out of order",
    );
    // The largest number the check reads, far after the others and before them.
    told(
        &main(|series| series["unit_starts"][3]["unit_key"] = json!("4294967295")),
        "does not account for the numbers",
    );
    told(
        &main(|series| series["unit_starts"][0]["unit_key"] = json!("4294967295")),
        "numbers out of order",
    );
    for key in ["3", "6", "04", "4a"] {
        assert!(
            !with_map(|map| map["series"][1]["unlocated_units"][0]["unit_key"] = json!(key))
                .is_empty(),
            "{key} is not the number passed over"
        );
    }
    told(
        &with_map(|map| map["series"][2]["unit_starts"][0]["unit_key"] = json!("3")),
        "keys a title by something else",
    );
    assert!(
        !with_map(|map| {
            map["series"][2]["unit_starts"][0]
                .as_object_mut()
                .unwrap()
                .remove("printed_title");
        })
        .is_empty()
    );
    assert!(!with_map(|map| map["review_status"] = json!("reviewed")).is_empty());
}

#[test]
fn an_edition_prints_a_part_first_only_when_no_earlier_map_has_it() {
    told(
        &with_claim(|claim| claim["object"]["parts"][1]["first_unit_key"] = json!("3")),
        "1700 already prints main:3",
    );
    told(
        &with_claim(|claim| claim["object"]["parts"][1]["last_unit_key"] = json!("9")),
        "no units main:5–9",
    );
    told(
        &with_claim(|claim| claim["object"]["date"] = json!("1711")),
        "absent from the edition's publication claims",
    );
    told(
        &with_claim(|claim| claim["evidence_refs"] = json!([map_path("1710")])),
        "does not cite the unit page map of",
    );
    told(
        &with_claim(|claim| {
            claim["object"]["earlier_edition_refs"] = json!(["tos.edition.someone.book.1690"]);
        }),
        "1690 has no unit page map",
    );
    told(
        &with_claim(|claim| {
            claim["object"]["earlier_edition_refs"] = json!(["tos.edition.someone.book.1690"]);
        }),
        "leaves out the earlier edition tos.edition.someone.book.1700",
    );
}

#[test]
fn a_song_is_known_by_its_title_and_not_by_its_place() {
    let corpus = Corpus::new();
    let mut earlier = first();
    earlier
        .series
        .push(("poems", true, vec![("Winter", 3), ("To the Sea", 3)]));
    write(&corpus, &earlier, |_| {});
    write(&corpus, &second(), |_| {});
    corpus.put(
        &format!("{}/publication-claims.jsonl", homes("1710").1),
        &format!("{}\n{}\n", title_page("1710"), parts_claim()),
    );
    let issues = corpus.issues();
    assert_eq!(issues.len(), 1, "{issues:#?}");
    told(&issues, "1700 already prints songs:2");
}

/// A second map of the print of 1710, found before the first one, without its songs.
fn beside(corpus: &Corpus, change: impl Fn(&mut Value)) -> String {
    let structure = format!("{}/structure", homes("1710").2);
    let read =
        |name: &str| fs::read_to_string(corpus.0.join(format!("{structure}/{name}"))).unwrap();
    let mut map: Value = serde_json::from_str(&read("unit-page-map.json")).unwrap();
    map["map_id"] = json!("tos.source-unit-page-map.someone.book.1710-alternative");
    map["series"].as_array_mut().unwrap().pop();
    map["summary"] = json!({"series_count": 2, "unit_count": 6});
    map["provenance_ref"] = json!(format!("{structure}/provenance.alternative.jsonl"));
    change(&mut map);
    let anchors: String = read("unit-anchors.jsonl")
        .lines()
        .filter(|line| !line.contains("series:songs"))
        .map(|line| format!("{line}\n"))
        .collect();
    let mut event: Value = serde_json::from_str(&read("provenance.unit-page-map.jsonl")).unwrap();
    let alternative = format!("{structure}/alternative-page-map.json");
    event["outputs"] = json!([
        corpus.put(&alternative, &map.to_string()),
        corpus.put(&format!("{structure}/alternative-anchors.jsonl"), &anchors),
    ]);
    for output in event["outputs"].as_array_mut().unwrap() {
        output["role"] = json!("invented");
    }
    corpus.put(
        &format!("{structure}/provenance.alternative.jsonl"),
        &event.to_string(),
    );
    alternative
}

#[test]
fn a_claim_rests_on_the_map_it_cites_when_the_edition_has_several() {
    let corpus = Corpus::new();
    write(&corpus, &first(), |_| {});
    write(&corpus, &second(), |_| {});
    let alternative = beside(&corpus, |_| {});
    let claims = format!("{}/publication-claims.jsonl", homes("1710").1);
    let mut claim = parts_claim();
    corpus.put(&claims, &format!("{}\n{claim}\n", title_page("1710")));
    assert_eq!(corpus.issues(), Vec::<String>::new());

    claim["evidence_refs"] = json!([map_path("1700"), alternative]);
    corpus.put(&claims, &format!("{}\n{claim}\n", title_page("1710")));
    let issues = corpus.issues();
    assert_eq!(issues.len(), 1, "{issues:#?}");
    told(&issues, "no units songs:1–2");
}

#[test]
fn a_map_id_names_one_map() {
    let corpus = Corpus::new();
    write(&corpus, &first(), |_| {});
    write(&corpus, &second(), |_| {});
    beside(&corpus, |map| {
        map["map_id"] = json!("tos.source-unit-page-map.someone.book.1710")
    });
    let issues = corpus.issues();
    assert_eq!(issues.len(), 2, "{issues:#?}");
    told(&issues, "names more than one unit page map");
}

#[test]
fn a_claim_in_a_volume_of_several_works_is_about_the_one_it_cites() {
    let corpus = Corpus::new();
    write(&corpus, &first(), |_| {});
    write(&corpus, &second(), |_| {});
    let other = "tos.expression.someone.other.1710";
    let another = beside(&corpus, |map| {
        map["work_ref"] = json!("tos.work.someone.other");
        map["expression_ref"] = json!(other);
    });
    // The volume lies outside the homes of the two Works it prints.
    let (home, edition, _) = homes("1710");
    fs::remove_file(corpus.0.join(format!("{home}/expression.json"))).unwrap();
    let own = "tos.expression.someone.book.1710";
    corpus.put(
        &format!("{edition}/edition.json"),
        &json!({"record_id": "tos.edition.someone.book.1710", "embodies_expression_refs": [other, own]})
            .to_string(),
    );
    let claims = format!("{edition}/publication-claims.jsonl");
    let mut claim = parts_claim();
    corpus.put(&claims, &format!("{}\n{claim}\n", title_page("1710")));
    assert_eq!(corpus.issues(), Vec::<String>::new());

    claim["evidence_refs"] = json!([map_path("1700"), map_path("1710"), another]);
    corpus.put(&claims, &format!("{}\n{claim}\n", title_page("1710")));
    told(&corpus.issues(), "maps of several Works");
}

#[test]
fn an_edition_is_earlier_only_when_its_dates_say_so() {
    let issues = |title: &str, release: Option<&str>| {
        let corpus = Corpus::new();
        write(&corpus, &first(), |_| {});
        write(&corpus, &second(), |_| {});
        let other = Print {
            year: "1710-b",
            ..first()
        };
        write(&corpus, &other, |_| {});
        let release_of = |year: &str, date: &str| {
            json!({"subject_ref": format!("tos.edition.someone.book.{year}"),
                "predicate": "official_publication_on", "object": {"date": date}})
        };
        let mut year = title_page("1710-b");
        year["object"] = json!(title);
        let dates: Vec<_> = std::iter::once(year)
            .chain(release.map(|date| release_of("1710-b", date)))
            .map(|claim| claim.to_string())
            .collect();
        corpus.put(
            &format!("{}/publication-claims.jsonl", homes("1710-b").1),
            &dates.join("\n"),
        );
        let mut claim = parts_claim();
        claim["object"]["date"] = json!("1710-06");
        claim["object"]["precision"] = json!("month");
        let own = release_of("1710", "1710-06-01");
        corpus.put(
            &format!("{}/publication-claims.jsonl", homes("1710").1),
            &format!("{}\n{own}\n{claim}\n", title_page("1710")),
        );
        corpus.issues()
    };
    let clear = Vec::<String>::new();
    assert_eq!(issues("1710", Some("1710-12-01")), clear);
    assert_eq!(issues("1710", None), clear, "the same year decides nothing");
    assert_eq!(issues("1709", Some("1710-12-01")), clear);
    for (title, release) in [("1709", None), ("1710", Some("1710-05"))] {
        told(
            &issues(title, release),
            "leaves out the earlier edition tos.edition.someone.book.1710-b",
        );
    }
}

type Units = Vec<(&'static str, usize)>;

/// A work that a journal printed in issues across two of its volumes: the volume of 1720
/// begins it on its last pages, and the one of 1721 goes on with it between other matter.
fn serial(titled: bool, units: [Units; 2], change: impl Fn(&mut Value)) -> Vec<String> {
    let corpus = Corpus::new();
    let [begins, goes_on] = units;
    let begun = Print {
        year: "1720",
        one_file: false,
        pages: 3,
        begun: 0,
        series: vec![("letters", titled, begins)],
    };
    write(&corpus, &begun, |map| {
        map["series"][0]["end_page"] = json!(3);
        map["series"][0]["instalments"] = json!([{"start_page": 2, "end_page": 3, "printed_page": "2",
            "issue": {"number": "52", "date": "1720-12-30"}}]);
    });
    let continued = Print {
        year: "1721",
        one_file: true,
        pages: 9,
        begun: 1,
        series: vec![("letters", titled, goes_on)],
    };
    let expression = "tos.expression.someone.book.1720";
    write(&corpus, &continued, |map| {
        map["expression_ref"] = json!(expression);
        let series = &mut map["series"][0];
        series["start_page"] = json!(1);
        series["end_page"] = json!(9);
        series["continues_map_ref"] = json!("tos.source-unit-page-map.someone.book.1720");
        series["instalments"] = json!([
            {"start_page": 1, "end_page": 2, "printed_page": "1", "resumes_unit_key": "1",
                "issue": {"date": "1721-01-06"}},
            {"start_page": 4, "end_page": 5, "printed_page": "4", "resumes_unit_key": units_key(series, 0),
                "issue": {"date": "1721-01-13"}},
            {"start_page": 7, "end_page": 7, "printed_page": "7"},
            {"start_page": 9, "end_page": 9, "printed_page": "9", "resumes_unit_key": units_key(series, 1)}]);
        change(map);
    });
    // One Expression in two volumes: the second one lies outside its home.
    let (home, edition, _) = homes("1721");
    fs::remove_file(corpus.0.join(format!("{home}/expression.json"))).unwrap();
    corpus.put(
        &format!("{edition}/edition.json"),
        &json!({"record_id": "tos.edition.someone.book.1721", "embodies_expression_refs": [expression]})
            .to_string(),
    );
    corpus.issues()
}
fn units_key(series: &Value, unit: usize) -> Value {
    series["unit_starts"][unit]["unit_key"].clone()
}

#[test]
fn a_unit_broken_off_in_one_volume_goes_on_in_the_next() {
    let letters = |change: fn(&mut Value)| {
        let units = [
            vec![("First Letter", 2)],
            vec![("Second Letter", 2), ("Third Letter", 7)],
        ];
        serial(true, units, move |map| change(&mut map["series"][0]))
    };
    assert_eq!(letters(|_| {}), Vec::<String>::new());
    for (expected, change) in [
        (
            "on page 1 opens with no unit",
            (|series| series["instalments"][0]["resumes_unit_key"] = json!("2")) as fn(&mut Value),
        ),
        ("on page 4 opens with no unit", |series| {
            series["instalments"][1]
                .as_object_mut()
                .unwrap()
                .remove("resumes_unit_key");
        }),
        ("on page 9 opens with no unit", |series| {
            series["instalments"][3]["resumes_unit_key"] = json!("2")
        }),
        ("3 begins between the instalments", |series| {
            series["instalments"].as_array_mut().unwrap().remove(2);
        }),
        ("do not fill it from first page to last", |series| {
            series["end_page"] = json!(8)
        }),
        ("do not fill it from first page to last", |series| {
            series["instalments"][1]["start_page"] = json!(2)
        }),
        ("keys a title by something else than its place", |series| {
            series.as_object_mut().unwrap().remove("continues_map_ref");
        }),
        ("continues no such series", |series| {
            series["continues_map_ref"] = json!("tos.source-unit-page-map.someone.book.1721");
        }),
        (
            "does not date its first issue after the last one",
            |series| series["instalments"][0]["issue"]["date"] = json!("1720-12-23"),
        ),
        (
            "does not date its first issue after the last one",
            |series| series["instalments"][0]["issue"]["date"] = json!("1720-12-30"),
        ),
        (
            "does not date its first issue after the last one",
            |series| {
                series["instalments"][0]
                    .as_object_mut()
                    .unwrap()
                    .remove("issue");
            },
        ),
        ("the issues of series letters are out of order", |series| {
            series["instalments"][1]["issue"]["date"] = json!("1721-01-05")
        }),
    ] {
        told(&letters(change), expected);
    }
}

#[test]
fn numbers_go_on_from_the_earlier_volume_without_a_silent_gap() {
    let numbered = |next: Units, gap: Option<&str>| {
        serial(false, [vec![("1", 2)], next], |map| {
            if let Some(key) = gap {
                map["series"][0]["unlocated_units"] =
                    json!([{"unit_key": key, "reason": "The journal skips the number."}]);
            }
        })
    };
    let clear = Vec::<String>::new();
    assert_eq!(numbered(vec![("2", 2), ("3", 7)], None), clear);
    assert_eq!(numbered(vec![("3", 2), ("4", 7)], Some("2")), clear);
    told(
        &numbered(vec![("3", 2), ("4", 7)], None),
        "does not account for the numbers",
    );
    told(
        &numbered(vec![("1", 2), ("2", 7)], None),
        "numbers out of order",
    );
}
