//! The unit page maps of editions, each against its Item, inventory, anchors and
//! event, and the claims that an edition printed some parts of a Work first.
//!
//! Maps are found by their place, `items/<item>/structure/*page-map.json`, so a new
//! map needs no entry here. Older maps keep their contracts; all are read alike.
use super::*;
use crate::source_reading::MAX_SELECTED_PATH_DISCOVERY_ENTRIES;

const HOME: &str = "ToS/source-witnesses";
const PUBLICATION_CLAIMS: &str = "publication-claims.jsonl";
const PARTS_PREDICATE: &str = "first_publication_of_parts";
const PARTS_SCHEMA_PATH: &str = "ToS/contracts/first-publication-of-parts.schema.json";
const UNIT_MAP: &str = "tos_source_unit_page_map_v1";
/// The map of *Jenseits von Gut und Böse* (1886), which `numbered` checks by itself.
const FLAT_MAP: &str = "tos_numbered_unit_page_map_v1";
const TITLE_PAGE_YEAR: &str = "title_page_year";
/// Publication claims that date an edition. The last two say when it came out, more
/// closely and more surely than the year on its title page.
const DATED: [&str; 3] = [
    TITLE_PAGE_YEAR,
    "official_publication_on",
    "public_sale_released_on",
];

fn contract(version: &str) -> Option<&'static str> {
    Some(match version {
        UNIT_MAP => "ToS/contracts/source-unit-page-map.schema.json",
        "tos_hierarchical_source_numbered_unit_page_map_v1" => {
            "ToS/contracts/hierarchical-source-numbered-unit-page-map.schema.json"
        }
        "tos_page_image_numbered_unit_page_map_v1" => {
            "ToS/contracts/page-image-numbered-unit-page-map.schema.json"
        }
        _ => return None,
    })
}

/// A map as the claims about parts, and the maps that continue it, read it.
struct UnitMap {
    path: String,
    edition_home: String,
    id: String,
    work: String,
    expression: String,
    edition: String,
    series: Vec<Series>,
}
struct Series {
    key: String,
    label_kind: String,
    units: Vec<Unit>,
    /// The date of the issue that carries its last run of pages.
    last_issue: Option<String>,
}
struct Unit {
    key: String,
    title: Option<String>,
}

impl UnitMap {
    fn read(path: &str, map: &Value) -> Option<Self> {
        let edition_home = path.rsplit_once("/items/")?.0.to_owned();
        let units = |starts: &Value| {
            objects(starts)
                .map(|start| Unit {
                    key: text(&start["unit_key"]).to_owned(),
                    title: start["printed_title"].as_str().map(str::to_owned),
                })
                .collect()
        };
        let series = if map["schema_version"] == FLAT_MAP {
            vec![Series {
                key: "main".into(),
                label_kind: String::new(),
                units: units(&map["unit_starts"]),
                last_issue: None,
            }]
        } else {
            objects(&map["series"])
                .map(|series| Series {
                    key: text(&series["series_key"]).to_owned(),
                    label_kind: text(&series["label_kind"]).to_owned(),
                    units: units(&series["unit_starts"]),
                    last_issue: objects(&series["instalments"])
                        .last()
                        .and_then(issue_date)
                        .map(str::to_owned),
                })
                .collect()
        };
        Some(Self {
            path: path.into(),
            edition_home,
            id: text(&map["map_id"]).into(),
            work: text(&map["work_ref"]).into(),
            expression: text(&map["expression_ref"]).into(),
            edition: text(&map["edition_ref"]).into(),
            series,
        })
    }
    /// The units of one series from the first to the last named, both included.
    fn range(&self, part: &Value) -> Option<&[Unit]> {
        let series = self.series.iter().find(|s| part["series_key"] == *s.key)?;
        let place = |field: &str| series.units.iter().position(|u| part[field] == *u.key);
        let (first, last) = (place("first_unit_key")?, place("last_unit_key")?);
        series.units.get(first..=last)
    }
    /// Whether this map has the unit: a number in the series of that name, a title in any.
    fn has(&self, series: &str, unit: &Unit) -> bool {
        self.series.iter().any(|s| match &unit.title {
            Some(_) => s.units.iter().any(|u| u.title == unit.title),
            None => s.key == series && s.units.iter().any(|u| u.key == unit.key),
        })
    }
}

/// One page of an Item: the file that holds it and its place in that file.
struct Page<'a> {
    file: &'a Value,
    resource: &'a Value,
    place: i64,
}

fn pages<'a>(inventory: &'a Value, witness: &Value) -> Vec<Page<'a>> {
    let mut out: Vec<Page<'a>> = objects(&inventory["files"])
        .filter(|file| {
            file["profile"] == witness["inventory_profile"]
                && (witness["file_ref"].is_null() || file["file_id"] == witness["file_ref"])
        })
        .flat_map(|file| {
            objects(&file["resources"]).filter_map(move |resource| {
                Some(Page {
                    file,
                    resource,
                    place: resource["locator"]["page_index"].as_i64()?,
                })
            })
        })
        .collect();
    if !witness["file_ref"].is_null() {
        out.sort_by_key(|page| page.place);
    }
    out
}

/// The date an issue prints: a year, a month or a day.
fn issue_date(run: &Value) -> Option<&str> {
    run["issue"]["date"].as_str()
}

/// A printed number with the letter an edition may add: 65, 65a.
fn number(key: &str) -> Option<(u32, &str)> {
    let digits = key.len() - key.trim_start_matches(|c: char| c.is_ascii_digit()).len();
    Some((key[..digits].parse().ok()?, &key[digits..]))
}

fn is_map(path: &str) -> bool {
    path.ends_with("page-map.json")
        && path
            .rsplit_once("/structure/")
            .is_some_and(|(item, _)| item.contains("/items/"))
}

pub(super) fn validate(c: &mut Context<'_>) -> io::Result<()> {
    let paths = c.source.selected_files_with_limits(
        HOME,
        &|path, directory| {
            if directory {
                !path.ends_with("/payload")
            } else {
                is_map(path) || path.ends_with(&format!("/{PUBLICATION_CLAIMS}"))
            }
        },
        MAX_SELECTED_PATH_DISCOVERY_ENTRIES,
        4096,
        65_536,
    )?;
    // A map may continue another one, so all are read before any is checked.
    let mut documents = vec![];
    for path in paths.iter().filter(|path| is_map(path)) {
        if let Some(map) = c.json(path)? {
            documents.push((path, map));
        }
    }
    let maps: Vec<_> = documents
        .iter()
        .filter_map(|(path, map)| UnitMap::read(path, map))
        .collect();
    for (path, map) in &documents {
        let id = text(&map["map_id"]);
        c.require(
            maps.iter().filter(|other| other.id == id).count() == 1,
            path,
            format!("{id} names more than one unit page map"),
        )?;
        if map["schema_version"] != FLAT_MAP {
            let Some(schema) = contract(text(&map["schema_version"])) else {
                c.issue(path, "unit page map follows no known contract")?;
                continue;
            };
            c.schema(map, schema, path)?;
            c.no_text(map, path, "")?;
            check(c, path, map, &maps)?;
        }
    }
    for path in paths.iter().filter(|path| !is_map(path)) {
        let claims = c.jsonl(path)?;
        for (line, claim) in claims.iter().enumerate() {
            if claim["predicate"] == PARTS_PREDICATE {
                parts(c, &format!("{path}:{}", line + 1), claim, &claims, &maps)?;
            }
        }
    }
    Ok(())
}

/// One map against the records of its Item.
fn check(c: &mut Context<'_>, path: &str, map: &Value, maps: &[UnitMap]) -> io::Result<()> {
    let (item_home, _) = path.rsplit_once("/structure/").unwrap_or_default();
    let (edition_home, _) = item_home.rsplit_once("/items/").unwrap_or_default();
    let witness = if map["witness"].is_object() {
        &map["witness"]
    } else {
        &map["address_witness"]
    };
    if let Some(manifest) = c.json(&format!("{item_home}/item.manifest.json"))? {
        c.require(
            manifest["item_id"] == witness["item_ref"]
                && manifest["embodiment_ref"] == map["edition_ref"],
            path,
            "unit page map names another Item or Edition than its folder",
        )?;
    }
    if let Some(edition) = c.json(&format!("{edition_home}/edition.json"))? {
        c.require(
            edition["record_id"] == map["edition_ref"]
                && arr(&edition["embodies_expression_refs"]).contains(&map["expression_ref"]),
            path,
            "unit page map names an Expression its Edition does not embody",
        )?;
    }
    // An Edition of collected writings lies outside the homes of its Expressions.
    if let Some((expression_home, _)) = edition_home.rsplit_once("/editions/") {
        let record = format!("{expression_home}/expression.json");
        if c.source.is_file(&record)? {
            if let Some(expression) = c.json(&record)? {
                c.require(
                    expression["record_id"] == map["expression_ref"]
                        && expression["work_ref"] == map["work_ref"],
                    path,
                    "unit page map names another Work or Expression than its folder",
                )?;
            }
        }
    }
    for (field, record) in [
        ("inventory", "resource-inventory.json"),
        ("rights", "rights.json"),
    ] {
        let record = format!("{item_home}/{record}");
        let bound = &witness[field];
        if bound["ref"] != record || !c.source.is_file(&record)? {
            c.issue(
                path,
                format!("unit page map binds no {field} of its own Item"),
            )?;
            return Ok(());
        }
        let digest = c.digest(&record)?;
        c.require(
            bound["sha256"] == digest,
            path,
            format!("unit page map {field} digest drifted"),
        )?;
    }
    let Some(inventory) = c.json(text(&witness["inventory"]["ref"]))? else {
        return Ok(());
    };
    let pages = pages(&inventory, witness);
    c.require(
        inventory["item_id"] == witness["item_ref"] && !pages.is_empty(),
        path,
        "unit page map inventory holds no pages of its Item",
    )?;
    for field in ["page_count", "page_file_count"] {
        c.require(
            witness[field].is_null() || witness[field] == pages.len(),
            path,
            "unit page map counts other pages than the inventory",
        )?;
    }
    let anchor_path = check_event(c, path, map)?;
    let anchors = match &anchor_path {
        Some(anchor_path) => c.anchors(anchor_path)?,
        None => vec![],
    };
    let by_id: Index<'_> = anchors
        .iter()
        .filter_map(|anchor| anchor["anchor_id"].as_str().map(|id| (id, anchor)))
        .collect();
    let mut series_keys = BTreeSet::new();
    let mut unit_count = 0usize;
    let mut anchored = BTreeSet::new();
    for (place, series) in objects(&map["series"]).enumerate() {
        let key = text(&series["series_key"]);
        c.require(
            series_keys.insert(key.to_owned()) && series["series_sequence"] == place + 1,
            path,
            format!("series {key} is repeated or out of order"),
        )?;
        let units: Vec<_> = objects(&series["unit_starts"]).collect();
        unit_count += units.len();
        let begun = begun_elsewhere(c, path, map, series, maps)?;
        check_labels(c, path, map, series, &units, begun)?;
        check_instalments(c, path, series, &units, begun)?;
        let starts = numbers(units.iter().map(|unit| unit["source_page"].clone()));
        let (first, last) = (series["start_page"].as_i64(), series["end_page"].as_i64());
        c.require(
            monotonic(&starts, false)
                && starts.first().copied() >= first
                && starts.last().copied() <= last
                && first >= map["represented_page_range"]["start_page"].as_i64()
                && last <= map["represented_page_range"]["end_page"].as_i64(),
            path,
            format!("series {key} leaves its pages or runs backwards"),
        )?;
        for unit in units {
            let unit_key = text(&unit["unit_key"]);
            let page = unit["source_page"]
                .as_u64()
                .and_then(|page| pages.get((page as usize).checked_sub(1)?));
            let Some(page) = page else {
                c.issue(
                    path,
                    format!("{key}:{unit_key} stands on no page of the Item"),
                )?;
                continue;
            };
            let one_file_a_page =
                map["schema_version"] == UNIT_MAP && witness["container"] == "page_files";
            c.require(
                (unit["file_ref"].is_null() && !one_file_a_page
                    || unit["file_ref"] == page.file["file_id"])
                    && (unit["resource_id"].is_null()
                        || unit["resource_id"] == page.resource["resource_id"]),
                path,
                format!("{key}:{unit_key} names another page file than the inventory"),
            )?;
            let anchor = get(&by_id, &unit["anchor_ref"]);
            let region = objects(&anchor["selectors"]).find(|s| s["type"] == "page_region");
            let route = objects(&anchor["selectors"]).find(|s| s["type"] == "structural");
            c.require(
                anchored.insert(text(&unit["anchor_ref"]).to_owned())
                    && anchor["item_id"] == witness["item_ref"]
                    && anchor["file_id"] == page.file["file_id"]
                    && anchor["file_sha256"] == page.file["file_sha256"]
                    && region.is_some_and(|region| region["page"] == page.place)
                    && route.is_some_and(|route| {
                        arr(&route["path"]).contains(&json!(format!("series:{key}")))
                            && arr(&route["path"])
                                .last()
                                .and_then(Value::as_str)
                                .is_some_and(|last| last.rsplit(':').next() == Some(unit_key))
                    }),
                path,
                format!("{key}:{unit_key} has no anchor on its page"),
            )?;
        }
    }
    c.require(
        anchored == keys(&by_id),
        path,
        "anchors and units do not answer one another",
    )?;
    let summary = &map["summary"];
    let counted = if map["schema_version"] == UNIT_MAP {
        &summary["unit_count"]
    } else {
        &summary["numbered_unit_count"]
    };
    c.require(
        *counted == unit_count && summary["series_count"] == series_keys.len(),
        path,
        "unit page map summary miscounts its units",
    )
}

/// The series of another Item's map that this one goes on from. It has to come first:
/// its last issue is dated before the first issue of this one.
fn begun_elsewhere<'m>(
    c: &mut Context<'_>,
    path: &str,
    map: &Value,
    series: &Value,
    maps: &'m [UnitMap],
) -> io::Result<Option<&'m Series>> {
    let reference = &series["continues_map_ref"];
    if reference.is_null() {
        return Ok(None);
    }
    let begun = maps
        .iter()
        .filter(|earlier| {
            earlier.path != path
                && *reference == *earlier.id
                && map["work_ref"] == *earlier.work
                && map["expression_ref"] == *earlier.expression
        })
        .flat_map(|earlier| &earlier.series)
        .find(|earlier| {
            series["series_key"] == *earlier.key && series["label_kind"] == *earlier.label_kind
        });
    c.require(
        begun.is_some(),
        path,
        format!(
            "series {} continues no such series of its Expression in {}",
            text(&series["series_key"]),
            text(reference)
        ),
    )?;
    if let Some(earlier) = begun {
        let first = objects(&series["instalments"]).next().and_then(issue_date);
        c.require(
            first
                .zip(earlier.last_issue.as_deref())
                .is_some_and(|(first, last)| precedes(last, first)),
            path,
            format!(
                "series {} does not date its first issue after the last one in {}",
                text(&series["series_key"]),
                text(reference)
            ),
        )?;
    }
    Ok(begun)
}

/// The runs of pages of a series printed in parts, each against the units around it.
fn check_instalments(
    c: &mut Context<'_>,
    path: &str,
    series: &Value,
    units: &[&Value],
    begun: Option<&Series>,
) -> io::Result<()> {
    if series["instalments"].is_null() {
        return Ok(());
    }
    let key = text(&series["series_key"]);
    let page = |value: &Value| value.as_i64().unwrap_or_default();
    let runs: Vec<_> = objects(&series["instalments"])
        .map(|run| (page(&run["start_page"]), page(&run["end_page"]), run))
        .collect();
    c.require(
        runs.iter().all(|(start, end, _)| start <= end)
            && runs.windows(2).all(|pair| pair[0].1 < pair[1].0)
            && runs.first().map(|run| run.0) == series["start_page"].as_i64()
            && runs.last().map(|run| run.1) == series["end_page"].as_i64(),
        path,
        format!("the instalments of series {key} do not fill it from first page to last"),
    )?;
    let dates: Vec<_> = runs.iter().filter_map(|run| issue_date(run.2)).collect();
    c.require(
        dates.windows(2).all(|pair| !precedes(pair[1], pair[0])),
        path,
        format!("the issues of series {key} are out of order"),
    )?;
    for unit in units {
        let start = page(&unit["source_page"]);
        c.require(
            runs.iter()
                .any(|(first, last, _)| (*first..=*last).contains(&start)),
            path,
            format!(
                "{key}:{} begins between the instalments",
                text(&unit["unit_key"])
            ),
        )?;
    }
    for (start, _, run) in runs {
        let resumed = &run["resumes_unit_key"];
        let open = units
            .iter()
            .rfind(|unit| page(&unit["source_page"]) < start)
            .map(|unit| text(&unit["unit_key"]))
            .or_else(|| Some(begun?.units.last()?.key.as_str()));
        let agrees = if resumed.is_null() {
            units.iter().any(|unit| page(&unit["source_page"]) == start)
        } else {
            resumed.as_str() == open
        };
        c.require(
            agrees,
            path,
            format!("the instalment of series {key} on page {start} opens with no unit, or resumes another than the last one begun"),
        )?;
    }
    Ok(())
}

/// The order of the labels, and in the general map an account of every number passed over.
/// A series begun in another Item is counted on from its last unit there.
fn check_labels(
    c: &mut Context<'_>,
    path: &str,
    map: &Value,
    series: &Value,
    units: &[&Value],
    begun: Option<&Series>,
) -> io::Result<()> {
    let key = text(&series["series_key"]);
    for (place, unit) in units.iter().enumerate() {
        c.require(
            unit["sequence"] == place + 1,
            path,
            format!("series {key} does not count its units from 1"),
        )?;
    }
    let last_there = begun.and_then(|series| number(&series.units.last()?.key));
    if series["label_kind"] == "printed_title" {
        let there = last_there.map_or(0, |(place, _)| u64::from(place));
        return c.require(
            units.iter().all(|unit| {
                let here = unit["sequence"].as_u64().unwrap_or_default();
                unit["unit_key"] == there.saturating_add(here).to_string()
            }),
            path,
            format!("series {key} keys a title by something else than its place"),
        );
    }
    let labels: Vec<_> = last_there
        .into_iter()
        .chain(
            units
                .iter()
                .filter_map(|unit| number(text(&unit["unit_key"]))),
        )
        .collect();
    let ordered = labels.len() == units.len() + usize::from(last_there.is_some())
        && labels.windows(2).all(|pair| pair[0] < pair[1]);
    c.require(
        ordered,
        path,
        format!("series {key} has numbers out of order"),
    )?;
    if !ordered || map["schema_version"] != UNIT_MAP {
        return Ok(());
    }
    // The numbers passed over are counted, not listed: a map may set 1 beside 4294967295.
    let passed_over: u64 = labels
        .windows(2)
        .map(|pair| u64::from(pair[1].0 - pair[0].0).saturating_sub(1))
        .sum();
    let accounted: BTreeSet<&str> = objects(&series["unlocated_units"])
        .map(|unit| text(&unit["unit_key"]))
        .collect();
    let between = |key: &str| {
        number(key).is_some_and(|(value, _)| {
            key == value.to_string()
                && labels
                    .binary_search_by_key(&value, |label| label.0)
                    .is_err_and(|place| place > 0 && place < labels.len())
        })
    };
    c.require(
        accounted.len() as u64 == passed_over && accounted.iter().all(|key| between(key)),
        path,
        format!("series {key} does not account for the numbers it passes over"),
    )
}

/// The event that made the map binds the map and its anchors. Returns the anchors' path.
fn check_event(c: &mut Context<'_>, path: &str, map: &Value) -> io::Result<Option<String>> {
    let (structure, _) = path.rsplit_once('/').unwrap_or_default();
    let journal = text(&map["provenance_ref"]).to_owned();
    if !journal.starts_with(&format!("{structure}/")) {
        c.issue(path, "unit page map names no event journal beside it")?;
        return Ok(None);
    }
    let events = c.events(&journal)?;
    let Some(event) = c.event(
        &events,
        &map["provenance_event_ref"],
        None,
        path,
        "unit page map event does not resolve exactly once",
    )?
    else {
        return Ok(None);
    };
    let mut anchors = None;
    let mut binds_map = false;
    for output in objects(&event["outputs"]) {
        let reference = text(&output["ref"]);
        if !reference.starts_with("ToS/") {
            continue;
        }
        let digest = c.digest(reference)?;
        c.require(
            output["sha256"] == digest,
            path,
            format!("unit page map event does not bind the bytes of {reference}"),
        )?;
        binds_map |= reference == path;
        if reference.starts_with(&format!("{structure}/")) && reference.ends_with("anchors.jsonl") {
            anchors = Some(reference.to_owned());
        }
    }
    c.require(
        binds_map && anchors.is_some(),
        path,
        "unit page map event names no map or no anchors",
    )?;
    Ok(anchors)
}

/// The date a publication claim gives an edition.
fn dated(claim: &Value) -> Option<&str> {
    let object = &claim["object"];
    DATED
        .contains(&text(&claim["predicate"]))
        .then(|| object.as_str().or_else(|| object["date"].as_str()))?
}

/// Whether one date surely comes before another. Dates that agree as far as the
/// shorter one goes, such as 1710 and 1710-06, stay undecided.
fn precedes(one: &str, other: &str) -> bool {
    one.bytes()
        .zip(other.bytes())
        .find(|(a, b)| a != b)
        .is_some_and(|(a, b)| a < b)
}

/// A claim that an edition printed some parts first, against the maps of the editions it names.
fn parts(
    c: &mut Context<'_>,
    location: &str,
    claim: &Value,
    beside: &[Value],
    maps: &[UnitMap],
) -> io::Result<()> {
    let object = &claim["object"];
    c.schema(object, PARTS_SCHEMA_PATH, location)?;
    let edition = text(&claim["subject_ref"]);
    let date = text(&object["date"]);
    c.require(
        beside.iter().any(|claim| {
            claim["subject_ref"] == edition
                && dated(claim).is_some_and(|dated| dated.starts_with(date) && !date.is_empty())
        }),
        location,
        "the date of the parts is absent from the edition's publication claims",
    )?;
    let evidence = string_set(&claim["evidence_refs"]);
    if !maps.iter().any(|map| map.edition == edition) {
        return c.issue(
            location,
            "the edition has no unit page map to name its parts by",
        );
    }
    // An edition may have several maps, a volume one for each Work it prints. The claim rests on the one it cites.
    let own: Vec<_> = maps
        .iter()
        .filter(|map| map.edition == edition && evidence.contains(&map.path))
        .collect();
    let Some(work) = own.first().map(|map| &map.work) else {
        return c.issue(
            location,
            "the claim does not cite the edition's unit page map",
        );
    };
    c.require(
        own.iter().all(|map| map.work == *work),
        location,
        "the claim cites the edition's maps of several Works",
    )?;
    let units = |part: &Value| {
        own.iter()
            .find_map(|map| map.range(part))
            .unwrap_or_default()
    };
    let earlier = string_set(&object["earlier_edition_refs"]);
    let others: BTreeMap<_, _> = maps
        .iter()
        .filter(|map| {
            map.work == *work && map.edition != edition && !earlier.contains(&map.edition)
        })
        .map(|map| (&map.edition, &map.edition_home))
        .collect();
    for (other, home) in others {
        let claims = format!("{home}/{PUBLICATION_CLAIMS}");
        let claims = if c.source.is_file(&claims)? {
            c.jsonl(&claims)?
        } else {
            vec![]
        };
        let dates: Vec<_> = claims
            .iter()
            .filter(|claim| claim["subject_ref"] == **other)
            .filter_map(|claim| Some((claim["predicate"] != TITLE_PAGE_YEAR, dated(claim)?)))
            .collect();
        let released = dates.iter().any(|(release, _)| *release);
        c.require(
            !dates
                .iter()
                .any(|(release, dated)| *release == released && precedes(dated, date)),
            location,
            format!("the claim leaves out the earlier edition {other}"),
        )?;
    }
    for reference in &earlier {
        // Any map of the earlier edition can show that it already had a part.
        let held: Vec<_> = maps
            .iter()
            .filter(|map| map.edition == *reference && map.work == *work)
            .collect();
        if held.is_empty() {
            c.issue(
                location,
                format!("{reference} has no unit page map of this Work"),
            )?;
            continue;
        }
        c.require(
            held.iter().any(|map| evidence.contains(&map.path)),
            location,
            format!("the claim does not cite the unit page map of {reference}"),
        )?;
        for part in objects(&object["parts"]) {
            let series = text(&part["series_key"]);
            for unit in units(part) {
                c.require(
                    !held.iter().any(|map| map.has(series, unit)),
                    location,
                    format!("{reference} already prints {series}:{}", unit.key),
                )?;
            }
        }
    }
    for part in objects(&object["parts"]) {
        c.require(
            !units(part).is_empty(),
            location,
            format!(
                "the edition's map has no units {}:{}–{}",
                text(&part["series_key"]),
                text(&part["first_unit_key"]),
                text(&part["last_unit_key"])
            ),
        )?;
    }
    Ok(())
}
