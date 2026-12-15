//! Search over a public research index. The index hands each item's id, kind and canonical
//! texts once; this rule owns what a query means: its words, case, matching and the chosen items.
use serde_json::Value;

/// The longest part of a record's canonical text that a query reads.
const RECORD_CHARS: usize = 5000;
/// The most items one search returns.
const MAX_LIMIT: usize = 100;
const DEFAULT_LIMIT: usize = 30;

pub struct ResearchIndexSearch {
    items: Vec<Entry>,
}

struct Entry {
    id: String,
    kind: String,
    text: String,
}

impl ResearchIndexSearch {
    /// `documents` is `[{id, kind, title, record}]`: `title` and `record` are the index's canonical
    /// JSON texts of the item's title and record, in index order.
    pub fn new(documents: &[u8]) -> Result<Self, String> {
        let value: Value = serde_json::from_slice(documents).map_err(|e| e.to_string())?;
        let rows = value
            .as_array()
            .ok_or("research index documents must be an array")?;
        let mut items = Vec::with_capacity(rows.len());
        for row in rows {
            let field = |name: &str| row.get(name).and_then(Value::as_str).unwrap_or("");
            let id = row
                .get("id")
                .and_then(Value::as_str)
                .filter(|id| !id.is_empty())
                .ok_or("every research index document needs an id")?;
            let record: String = field("record").chars().take(RECORD_CHARS).collect();
            let text = format!("{id} {} {record}", field("title")).to_lowercase();
            items.push(Entry {
                id: id.to_owned(),
                kind: field("kind").to_owned(),
                text,
            });
        }
        Ok(Self { items })
    }

    /// `query` is `{query, limit?, kind?}`; the answer is the ids of the items whose text holds every
    /// word of the query, ignoring case, in index order.
    pub fn search(&self, query: &[u8]) -> Result<Vec<String>, String> {
        let value: Value = serde_json::from_slice(query).map_err(|e| e.to_string())?;
        let words: Vec<String> = value
            .get("query")
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_lowercase()
            .split_whitespace()
            .map(str::to_owned)
            .collect();
        let kind = value
            .get("kind")
            .and_then(Value::as_str)
            .filter(|kind| !kind.is_empty());
        let limit = value
            .get("limit")
            .and_then(Value::as_u64)
            .map_or(DEFAULT_LIMIT, |limit| limit as usize)
            .min(MAX_LIMIT);
        Ok(self
            .items
            .iter()
            .filter(|item| kind.is_none_or(|kind| item.kind == kind))
            .filter(|item| words.iter().all(|word| item.text.contains(word.as_str())))
            .take(limit)
            .map(|item| item.id.clone())
            .collect())
    }
}

/// The reading catalogue is a concordance. One contiguous phrase must occur
/// in one field. A match across adjacent steps would give a false citation.
/// Keep catalogue order and do not cut off long quotations or later routes.
pub struct ReadingIndexSearch {
    records: Vec<Vec<ReadingField>>,
}

/// Record, preferred field, excerpt and all whole-field matches in source order.
pub type ReadingMatch = (usize, Option<usize>, String, Vec<usize>);

struct ReadingField {
    display: String,
    folded: String,
}

fn reading_text(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

impl ReadingIndexSearch {
    /// Input is an array of records, each an ordered array of independent texts.
    pub fn new(documents: &[u8]) -> Result<Self, String> {
        let records: Vec<Vec<String>> =
            serde_json::from_slice(documents).map_err(|e| e.to_string())?;
        let records = records
            .into_iter()
            .map(|fields| {
                fields
                    .into_iter()
                    .map(|field| {
                        let display = reading_text(&field);
                        let folded = display.to_lowercase();
                        ReadingField { display, folded }
                    })
                    .collect()
            })
            .collect();
        Ok(Self { records })
    }

    /// Prefer the whole field over a substring, breaking ties in field order.
    /// Retain every repetition. The browser owns each field's address
    /// (route, step and quotation), never a guessed string offset.
    pub fn search(&self, query: &str) -> Vec<ReadingMatch> {
        let phrase = reading_text(query).to_lowercase();
        self.records
            .iter()
            .enumerate()
            .filter_map(|(row, fields)| {
                if phrase.is_empty() {
                    return Some((row, None, String::new(), Vec::new()));
                }
                let mut partial = None;
                let mut whole = Vec::new();
                for (column, field) in fields.iter().enumerate() {
                    if field.folded == phrase {
                        whole.push(column);
                    } else if whole.is_empty() && partial.is_none() {
                        partial = field.folded.find(&phrase).map(|at| (column, field, at));
                    }
                }
                if let Some(&column) = whole.first() {
                    return Some((row, Some(column), fields[column].display.clone(), whole));
                }
                partial.map(|(column, field, at)| {
                    (row, Some(column), field.excerpt(at, phrase.len()), whole)
                })
            })
            .collect()
    }
}

impl ReadingField {
    fn excerpt(&self, offset: usize, length: usize) -> String {
        // Folded byte offsets must never index the original Unicode text.
        let mut bytes = 0;
        let mut chars = self.display.chars();
        let mut before = 0usize;
        let mut end = 0;
        while bytes < offset + length {
            let Some(c) = chars.next() else { break };
            bytes += c.to_lowercase().map(char::len_utf8).sum::<usize>();
            end += 1;
            if bytes <= offset {
                before = end;
            }
        }
        let start = before.saturating_sub(43);
        let mut visible = self.display.chars().skip(start);
        let mut sample = String::new();
        if start > 0 {
            sample.push('…');
        }
        sample.extend(visible.by_ref().take(end - start + 60));
        if visible.next().is_some() {
            sample.push('…');
        }
        sample
    }
}

#[cfg(test)]
mod tests {
    use super::{ReadingIndexSearch, ResearchIndexSearch};

    #[test]
    fn reading_keeps_phrase_boundaries_and_late_occurrences() {
        let mut rows = vec![vec!["euch".to_string(), "finden".to_string()]];
        rows.extend(vec![
            vec![
                "euch finden und verlieren".to_string(),
                "euch\nfinden".to_string(),
                "EUCH finden".to_string()
            ];
            105
        ]);
        rows.push(vec![format!("{}ИСТИНА", "İ".repeat(5100))]);
        let index = ReadingIndexSearch::new(&serde_json::to_vec(&rows).unwrap()).unwrap();
        let matches = index.search("  EUCH  finden ");
        assert_eq!(matches.len(), 105);
        assert_eq!(
            matches[104],
            (105, Some(1), "euch finden".to_string(), vec![1, 2])
        );
        let partial = index.search("find");
        assert_eq!(partial[1].1, Some(0));
        assert!(partial[1].3.is_empty());
        assert!(index.search("истина")[0].2.ends_with("ИСТИНА"));
        assert_eq!(index.search("  ").len(), rows.len());
    }

    fn index() -> ResearchIndexSearch {
        ResearchIndexSearch::new(
            r#"[
              {"id":"overman","kind":"concept","title":"{\"en\":\"Overman\",\"ru\":\"Сверхчеловек\"}","record":"{}"},
              {"id":"rope","kind":"figure","title":"{\"en\":\"The tightrope walker\",\"ru\":\"Канатный плясун\"}","record":"{\"note\":\"over the market\"}"},
              {"id":"child","kind":"concept","title":"{\"en\":\"Child\"}","record":"{}"}
            ]"#.as_bytes(),
        )
        .unwrap()
    }

    #[test]
    fn every_word_matches_ignoring_case_in_index_order() {
        let index = index();
        assert_eq!(
            index.search(r#"{"query":"OVER"}"#.as_bytes()).unwrap(),
            ["overman", "rope"]
        );
        assert_eq!(
            index
                .search(r#"{"query":"сверхЧЕЛОВЕК"}"#.as_bytes())
                .unwrap(),
            ["overman"]
        );
        assert_eq!(
            index
                .search(r#"{"query":"tightrope market"}"#.as_bytes())
                .unwrap(),
            ["rope"]
        );
        assert!(
            index
                .search(r#"{"query":"tightrope child"}"#.as_bytes())
                .unwrap()
                .is_empty()
        );
    }

    #[test]
    fn kind_and_limit_select_the_items() {
        let index = index();
        assert_eq!(
            index
                .search(r#"{"query":"over","kind":"figure"}"#.as_bytes())
                .unwrap(),
            ["rope"]
        );
        assert_eq!(
            index
                .search(r#"{"query":"over","limit":1}"#.as_bytes())
                .unwrap(),
            ["overman"]
        );
        assert_eq!(
            index
                .search(r#"{"query":"","limit":1000}"#.as_bytes())
                .unwrap()
                .len(),
            3
        );
    }

    #[test]
    fn a_record_is_read_up_to_its_bound() {
        let far = format!("{}needle", "x".repeat(5000));
        let documents = serde_json::to_vec(&serde_json::json!([
            {"id":"far","kind":"passage","title":"","record":far}
        ]))
        .unwrap();
        let index = ResearchIndexSearch::new(&documents).unwrap();
        assert!(
            index
                .search(r#"{"query":"needle"}"#.as_bytes())
                .unwrap()
                .is_empty()
        );
    }

    #[test]
    fn a_document_without_an_id_is_refused() {
        assert!(ResearchIndexSearch::new(r#"[{"kind":"concept"}]"#.as_bytes()).is_err());
    }
}
