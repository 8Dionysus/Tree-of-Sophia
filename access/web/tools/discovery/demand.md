# Local search demand analysis

This read-only tool joins exported Google Search Console, Bing Webmaster Tools and Yandex query reports to the ToS public discovery index. Google Trends is kept as a relative topic proxy. The tool creates a local proposal queue for editors and agents. The import CLI runs offline. The optional Search Console fetcher uses an authorized read-only request. Both leave the site, the graph and account settings unchanged.

## Input

Use `/read/discovery.json` from the matching build. It holds address suffixes for the exact sections, units and quotes under each edition. A reduced example follows.

```json
{
  "schema": "tos.discovery.v1",
  "revision": "optional source revision",
  "pages": [
    {
      "id": "tos.work.friedrich-nietzsche.also-sprach-zarathustra",
      "kind": "work",
      "lang": "en",
      "path": "/read/en/work/friedrich-nietzsche.also-sprach-zarathustra/",
      "title": "Thus Spoke Zarathustra",
      "aliases": ["Also sprach Zarathustra"],
      "related": ["tos.bonsai.thought-image.lion"]
    }
  ]
}
```

Each language and page variant gets its own `pages` row. Use stable ToS or source IDs. The tool verifies required fields, one page per `id` and `lang`, and a canonical path with a trailing slash. Aliases must come from existing source metadata, reviewed bibliographic forms or an explicitly labeled export. The tool performs no translation, transliteration, stemming, embedding search or relation traversal.

One input file is supplied for each provider and date window. The selected CSV headers are normalized for case, Unicode compatibility and punctuation. CSV values remain provider-supplied.

- Search Console accepts aggregate CSV columns for query, page, clicks, impressions, CTR and position. Its Search Analytics JSON endpoint accepts `rows` with `keys`, metrics and optional `dimensions`.
- Bing and Yandex accept CSV columns with the corresponding English or Russian query, page, click, impression, CTR and position names.
- Trends related-query CSV accepts `seed`, `view`, `rank`, `query`, and `index_in_seed`. Weekly CSV accepts `week`, `week_label` or `Неделя` and one numeric series per remaining header. Weekly references include the series fingerprint so observations on the same line stay distinct.

- Use `bing_ai csv` for the [Bing AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/) page report with `URL,Citations`. Each exact cited location can be checked separately. Keep the grounding-query sample separate from page rows.
- Use `google_ai csv` for [Google's generative search performance](https://developers.google.com/search/blog/2026/12/search-generative-ai-insights) with `Page` or `Query group` and available `Clicks,Impressions,CTR`. Preserve each source's scope. Total search performance can include generative results, so adding the two reports can count events twice. A visit, a mention and a citation measure different things.
- Site CSV accepts pre-aggregated `page,event,count`, one public `/read/` path without a query or fragment, event type and nonnegative integer per row. Supported events are `page_view`, `reader_open`, `comparison`, `citation_copy`, `source_out`, `file_click` and the distinct `http_200`, `http_206`, `http_304`, `http_403`, `http_404` responses. A range request, response and click have separate totals. None measures completed reading. A missing link proposes a technical check. The importer collects no visitor identifiers or browser events. Use aggregated reports only, with no raw request or session logs.

If a report has dimensions such as country or device, the input records them as a dimension declaration when present. Aggregate rows are not deduplicated. Keep reports, properties, dates and dimensions distinct across runs. The date period is required because the export metadata is separate from its CSV data.

## Matching and proposals

An exact provider landing path maps only to a page with the same path on the configured ToS origin. A query maps to a page only when its normalized text exactly matches the page title or an authored alias. A longer query containing a whole alias is retained as a weaker candidate. An author with a matching work or an edition of that work may support the same search. Other multiple matches, unexplained names and conflicting landing pages become disambiguation tasks. Download proposals identify candidate versions, allowed locations and missing formats. A format request cannot authorize a new publication.

Intent labels include reading, download and citation terms. Any other phrase remains research intent. The tool groups duplicate suggestions and includes a provider and row reference, candidate IDs, intent, owning work area and review criteria. Every task remains `proposed`. Query popularity never mints an entity, link, canonical judgement, source record or thesis. The operator must review the source query and primary evidence before delegating or admitting new meaning.

Search engines report clicks, impressions, CTR and position. CTR aggregates are calculated from summed clicks divided by summed impressions within the same import. They are not mixed across sources. A technical snippet check is proposed for a known landing page with at least 20 impressions, average position of 10 or better and CTR under 1 percent. These are conservative queue thresholds, stored with the analysis, not search ranking guarantees.

Trends scores stay attached to their individual seed and view. They are never added to search clicks or compared across seeds. The tool creates a hypothesis for human inspection from related-query terms but records the source as `google_trends_relative`. Weekly values are retained individually.

## Privacy

Search queries can contain unpublished research or personal information. Give the CLI a fresh output directory outside the Git checkout. It creates the directory as `0700` and files as `0600`, and refuses an output directory inside the checkout or one that already exists. `analysis.json` contains the source query and path values for operator review. `tasks.json` includes hashed query fingerprints, candidate IDs, proposed actions, public targets and input row references. Neither file belongs in `public/`, Git, issue trackers or a public agent packet. Share only the sanitized task after review and only with an authorized agent.

The CLI is local-only. It requires no API key, sends no report to Google, Bing, Yandex or a model, and does not gather an index on its own. Obtain any query export through the relevant owner and keep it in the owner's private storage.

## Optional Google Search Console API fetch

For an owner-authorized, one-time read-only fetch, `demand-gsc.mjs` obtains Search Analytics rows for `query,page` and immediately invokes the existing demand CLI. The default property is the URL prefix `https://treeofsophia.com/`. Use `--property sc-domain:treeofsophia.com` for a separately verified domain property. The date window is inclusive and limited to 31 days; the output cap is 50,000 rows by default and can only be lowered with `--max-rows`.

Provide an already-issued OAuth access token only through `GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN`. The script does not run an OAuth flow, look for credentials, accept a token argument, or persist/print the token. The token should carry Google's read-only `https://www.googleapis.com/auth/webmasters.readonly` scope. Requests use finalized `web` data and Google’s official Search Analytics endpoint. See [Search Analytics: query](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) and [Authorize Requests](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing).

```sh
node access/web/tools/discovery/demand-gsc.mjs \
  --index /private/toS/discovery.json \
  --out /private/tos-demand/gsc-2026-11 \
  --start 2026-11-01 --end 2026-11-30
```

The command writes `search-analytics.json` and invokes `demand-cli.mjs` to produce `analysis/analysis.json`, `analysis/tasks.json`, and `analysis/summary.md`. The entire new output directory is `0700`; files are `0600`. `analysis.json` and the API export contain raw query text and remain private. The queue remains sanitized and proposals remain unreviewed.

The API is paged at 25,000 rows per request, the documented maximum. A one-row continuation probe marks `retrieval.truncated` when the local row cap cuts off additional results. Google also documents that Search Analytics may return only top rows and does not guarantee every row; `retrieval.sourceMayOmitRows` therefore remains `true` even when local pagination reaches a short page. The output is an observed aggregate, not a completeness proof. No background schedule is installed.

## Run

```sh
node access/web/tools/discovery/demand-cli.mjs \
  --index /private/toS/discovery.json \
  --out /private/tos-demand/2026-12 \
  --input search_console search-json 2026-11-01..2026-11-30 /private/exports/gsc.json \
  --input bing csv 2026-11-01..2026-11-30 /private/exports/bing.csv \
  --input yandex csv 2026-11-01..2026-11-30 /private/exports/yandex.csv \
  --input site csv 2026-11-01..2026-11-30 /private/exports/aggregate-events.csv \
  --origin https://treeofsophia.com
```

For CSV use `csv` as the format. Trends can be analyzed in a separate run with the same page index and an explicitly described period:

```sh
node access/web/tools/discovery/demand-cli.mjs \
  --index /private/toS/discovery.json \
  --out /private/tos-demand/trends-2026 \
  --input trends csv 2025-12-01..2026-11-30 /private/exports/trends-related.csv
```

Three outputs are created. `summary.md` contains counts, not queries. `tasks.json` is a sanitized proposed queue. `analysis.json` contains the full private matching evidence, import file hashes and per-row query metrics. Choose a separate private directory for each run so inputs and evidence remain attributable.

## Local agent reports

Proposal IDs are reproducible for the same index, origin and imports. A different export or reporting window produces a new assignment even when the graph target recurs. Keep each report with its original queue.

The queue can be handed to an authorized agent inside the local Codex session without sending it to an external service. Share only the selected sanitized task and give the agent an explicit private location for its returned JSON. The agent report format is:

```json
{
  "schema": "tos.demand.agent-report.v1",
  "taskId": "proposal-…",
  "indexRevision": "the revision in tasks.json",
  "status": "completed",
  "summary": "What was verified and what the evidence supports.",
  "evidence": [
    {"sourceRef": "bing:1#row:2"},
    {"url": "https://example.org/primary-source"},
    {"artifactPath": "/private/research/evidence.pdf", "sha256": "…"}
  ],
  "unresolved": []
}
```

`status` can be `completed`, `blocked` or `needs_review`. Cite at least one source reference from the assigned task, an HTTPS page or a local artifact with its SHA-256. No message is sent by the receiver. The intake command requires a private `0700` directory, and writes a new `0600` receipt outside Git. It checks the task ID, source revision and cited artifact digest. Its receipt stays `unreviewed`; it does not accept semantic findings, change the task state, update the graph or publish a page.

```sh
node access/web/tools/discovery/demand-report.mjs \
  --tasks /private/tos-demand/2026-12/tasks.json \
  --task-id proposal-… \
  --report /private/agent-results/report.json \
  --out /private/tos-demand/2026-12/intake/agent-report.json
```

The intake directory must already exist with mode `0700`. The report is returned to the local operator as a file. Evidence assessment and any source, rights or ontology changes continue through their established owners.

## Coverage and limits

Coverage counts exact path or alias associations with pages in the supplied index, and reports ambiguous or unmapped rows separately. It does not show index coverage from Google or completeness of ToS. Search report row limits and provider privacy filters may omit rare queries. A report export is evidence of the observed source window, not a complete list of demand. A proposed download task still requires the exact edition's source-owned rights decision and approved delivery artifact.

Run the small unit set with `cd access/web && npm test -- tools/discovery/demand.test.mjs`.
Test the opt-in fetch without credentials or network using `cd access/web && npm test -- tools/discovery/demand-gsc.test.mjs`.

## Compare two search windows

Use two `analysis.json` files written by `demand-cli.mjs`:

```sh
node access/web/tools/discovery/demand-compare.mjs \
  --before /private/tos-demand/period-a/analysis.json \
  --after /private/tos-demand/period-b/analysis.json \
  --out /private/tos-demand/comparison
```

Each window must contain one import from the same search provider, with equal-length, non-overlapping periods. The private report joins rows by the query fingerprint plus the observed canonical path, reports exact path-matched ToS IDs separately, and lists new/removed URLs, entity mapping changes, and metric changes. Totals sum available click/impression values; missing values remain `null` and are counted. CTR uses only rows with both clicks and impressions. The candidate table is capped at 200 groups and contains no raw queries. It detects observed URL and ID changes, not changes to snippets, rank or their causes. Trends scores and service events are rejected.

## Inspect explicitly selected Search Console URLs

The optional `demand-inspect.mjs` command checks up to ten explicit HTML addresses in `discovery.json`. Supply a page path or the exact path formed by appending an edition’s listed section, unit or quotation address to its path. Downloads are excluded.

```sh
node access/web/tools/discovery/demand-inspect.mjs \
  --index /private/toS/discovery.json \
  --path /read/en/zarathustra/ \
  --path /read/ru/zarathustra/ \
  --out /private/tos-demand/url-inspection
```

It uses the same `GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN` environment variable and fixed `treeofsophia.com` property choices as the Search Analytics fetch. It writes a private report with Google index verdict, crawl time, user and Google canonicals, structured AMP/mobile/rich-result issues, request errors, and fields left unknown. Requests run sequentially. The response marks mobile-usability data as deprecated. The local cap is ten per run; Google's documented per-site URL Inspection quota is 2,000 requests per day and 600 per minute. This API returns the version in Google's index and cannot test live indexability ([method](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect), [response fields](https://developers.google.com/webmaster-tools/v1/urlInspection.index/UrlInspectionResult), [usage limits](https://developers.google.com/webmaster-tools/limits)).

Run the compact offline/mock suite with `cd access/web && npm test -- tools/discovery/demand.test.mjs tools/discovery/demand-gsc.test.mjs tools/discovery/demand-compare.test.mjs tools/discovery/demand-inspect.test.mjs`.
