# Public research corpus

`selection.v1.json` selects the public source packets, versions, rights records,
text layers and proposed reading journeys for the public reader.
It does not admit a source, translation, interpretation or canon claim. The
new curated records live with `ToS/source-witnesses/`; journey questions live
with `ToS/research-packets/public-prototypes-20261026/`.

Zarathustra and Antiquity each select the same 51 works, comprising
*Zarathustra*, the 49 books in the retained Antiquity collection and Xenophon’s
*Memorabilia*. Aesthetics selects three of these works for the shared reader
(*Poetics*, *Symposium* and *Enneads*) and keeps additional passages in its bonsai.

The [selection](selection.v1.json) contains 139 reading versions. These include
19 Russian translations of Plato by Karpov from Wikisource, the complete English
*Memorabilia* by Dakyns and two readings of Platonova’s Russian *Rhetoric*
(the opening chapter and the full three books). Multiple readings of the same
edition count as one historical edition.

The 39 chapters of Dakyns’s *Memorabilia* retain the editorial footnotes.
The source prints chapter XII twice in Book III. The reader numbers the second
one 13 for navigation only.
Gutenberg's electronic editions and the pinned Perseus
repository revision are identified in `acquisition-index.v1.json` and the
individual source metadata snapshots. These are the selected electronic
representations, without a claim to critical-edition or transcription accuracy.
English and Greek sections can be compared by their supplied reference labels;
this is navigation between independently identified versions, not a general
alignment or assessment of translation equivalence. The selected Meno 70 packet
contains two source-bound model proposals for `διδακτὸν` / “can be
taught” and `ἀρετή` / “virtue”. They describe only those exact spans and remain
proposed after a bounded source-visible agent review for research use; formal
alignment admission remains pending. Editorial notes retained by the TEI extraction remain
visible in the reading text.

## Reading files

[reading-copies.v1.json](reading-copies.v1.json) selects the distribution
route for each version. Each scope digest binds the work, credit, version,
source, publication packet, rights record, licence, reading extent and
proofreading state. A new or changed version keeps its source link while
its own files await a decision. A failed packet, text or rights digest
stops the public build.

From the repository root, with the selected layers present, run

```sh
npm --silent --prefix access/web run discovery:copies
# Optional online audit of the commit-pinned XML, with a total byte budget
npm --silent --prefix access/web run discovery:copies -- --verify-tei 67108864
```

The JSON report lists the exact evidence, scope, remaining checks and
removed version IDs. Inspect the source and the territories of each
assessment before updating a choice. A source register can identify an
edition or a candidate URL. Only a separate assessment of the text, its
translation, digital edition and intended distribution can authorize a copy.
Keep private registers and agent reports outside this repository.

### Follow Wikisource revisions

Run `npm --silent --prefix access/web run discovery:wikisource -- 100`
from the repository root with the selected layers present. The argument
is a maximum number of sequential API calls. Save stdout in private
storage. The command sends public revision numbers from the rights
records and recorded page lists to the corresponding Wikisource site.
It reads [revision metadata](https://www.mediawiki.org/wiki/API:Revisions)
and returns the edition, the expected and observed revision IDs, the
comparison link and a list of cases for an agent to inspect.

An unchanged article can include a changed scan page. Compare both
the recorded revisions and the set of pages included by the articles.
The report distinguishes three bases for `membership`.

- `source-pages` compares the set with the recorded transclusions and
  checks the revision of every recorded page.
- `later-observation` compares the current set of titles and revision IDs
  with a dated `scanObservation`. Save each reviewed list in private storage.
  This check detects later changes. It cannot recover acquisition history.
- `article-only` has no baseline of included pages. Discovery of pages
  creates a review task.

For the Antonovsky scan the witness also records a cutoff across all pages.
A newer edit flags the page without assuming its previous state or the
nature of the change.

Review differences against the exact print witness. Preserve historical
omissions and existing corrections. Markup or proofread-status changes do
not warrant replacing text. A missing revision returns a nonzero status.
The command never rewrites witnesses, packets, licences or published files.

### Comparing the print

Edition pages and their JSON indexes link to the selected sources. A
Wikisource `scans` entry with `index` and `leaf` points to the beginning of
the text in that volume. This is not a locator for every quotation. Other
`scans` entries identify a comparison by title, contributor or year.
Use `kind: comparison` for an identified comparison copy, `other-print`
for a different printing or an independent edition where the original
is unknown, and `catalogue` or `restricted-record` for a record without
a promise of full access. The printed comparison never replaces the
source of transcription. Multi-volume links are grouped on the edition
page under `#scans`.

`teiViewers` preserves links from the selected XML's `sourceDesc`. The
online audit reports candidates and fails if a listed link disappears.
Check the printing and the provider's access rules before using a library
copy. Keep catalogue references (`teiCatalogue`) separate from a licence
declaration (`teiNotice`). A link never grants permission to host a scan.

### Distribution decisions

- The [CC BY-SA terms](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en)
  cover the rights offered by the licensor. Retain the original credit,
  licence link, change statement, source return and share-alike terms.
  Check underlying translations and editorial contributions separately.
- A [Public Domain Mark](https://creativecommons.org/publicdomain/mark/1.0/)
  describes a status. For the two Platonova readings use the translation
  assessment and each reading's own preparation notes. Keep the excerpt
  distinct from the full electronic reading.
- `reviewed-countries` limits **our file delivery** to the explicit countries
  in the selected record where territorial questions remain. It adds no
  terms to the reader's licence. The release may remove this limitation
  after evidence covers the outstanding rights. A country list alone is
  insufficient to establish a licence.
- Follow the [Project Gutenberg linking policy](https://www.gutenberg.org/policy/linking.html)
  through the official eBook page. Keep the download formats and terms
  there with their provider.

For TEI, compare the exact source commit and header digest with the
version's publication evidence. The October 2026
[publication review](../../ToS/research-packets/public-prototypes-20261026/PUBLICATION-REVIEW.md)
describes the Lamb, Burnet and Fowler versions as carrying a file licence.
The pinned headers for these three readings contain no `availability`
element. Distinguish a file declaration from the repository default and its
item-specific caveat in the
[Greek](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/341e309c821d5eca8c976bebca77c28b10bad58f/README.md)
and [Latin](https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/8668397510ca77fec6406f7d48f405e50d296764/README.md)
repositories.

For each selected XML the build binds the acquisition digest, publication
packet and reading revision. The online command compares the complete
upstream file digest and the exact TEI header against the choice and exits
with a failure on disagreement. Multiple readings can share one XML. The
reading page and files preserve the edition, title-statement credits,
source URL, licence and changes. The published copies explicitly offer
the changes back to Perseus.

- `header` means the pinned XML declares the licence.
- `edition` uses the default at the pinned commit after checking the file
  and its catalogue metadata for exceptions. The publisher also supplies
  a licence for that exact edition identifier. Its current XML link can
  resolve to a later revision. Always use the pinned file for fixity.
- `repository` covers the older Latin readings of *De Fato*, *De Natura
  Deorum* and *De Officiis*. Their individual source and rights assessments,
  pinned repository terms and header checks apply. The exact records are
  absent from the Beta catalogue. Perseus Atlas identifies the editions
  and editors without a separate licence. Keep distribution within the
  reviewed territories. Newer readings cannot supply their licence or text.
- An unresolved `review-tei` keeps the public source link and withholds
  local files.

Use the underlying print contributors as a separate warning signal when
considering international delivery. For this selection we held expansion
for unresolved contributors and deaths after 1925 pending territorial
review. Older dates alone confer no rights. The electronic contributions
still carry their own terms. See the [CC access guidance](https://creativecommons.org/faq/#can-i-share-cc-licensed-material-on-password-protected-sites).
An explicit country rule applies to the additional file only. A reader
outside the selected countries can still follow the published source.

The public build generates EPUB and UTF-8 TXT from the ordered units in
the selected snapshot. It includes the extent and source notes in each
file and the digest and size in the public index. `modified` in the selection is
the default EPUB publication timestamp. For revised books set `modified` on
their individual entries. Keep it unchanged for updates to web links so
unaffected files retain their addresses.

Change the owning witness first when corrections arrive. Compare unit IDs, ordinals,
changed passages and omissions, retain the predecessor, reassess the
copy scope and run the [site verification](../web/README.md#public-reading-citation-and-search).
Validate new EPUBs with [EPUBCheck](https://www.w3.org/publishing/epubcheck/).
Withdraw a copy by removing its choice or marking it for review and
rebuilding the release. Confirm that its former file URL no longer resolves.

## Rebuild

The maintained native owner is `tos-access public-corpus-build`. With a binary
built from the selected checkout, choose a fresh absolute output directory:

```sh
tos-access public-corpus-build \
  --source-root /absolute/Tree-of-Sophia \
  --selection access/public-corpus/selection.v1.json \
  --output /absolute/fresh-public-corpus \
  --max-input-bytes 536870912 --max-output-bytes 268435456 --max-seconds 180
```

Only explicitly public, publication-authorized packets covered by the selected
digest-bound rights records pass. Source work identity, text-layer bytes,
Unicode code-point anchors, ordered units, journey targets and analysis layer
bindings are checked before output. All output is deterministic JSON, with
hash-bound document manifests and pages. An HTTPS source return on a content
anchor is carried with its unit when it differs from the edition source;
additional HTTPS returns on the selected scope anchor are carried with the
version for the source panel. Pages contain at most 40 units and 262144 bytes; one unit is capped at 65536 UTF-8 bytes. The exact surface index
does not fold case, spelling or Unicode, and does not infer lemmas. A bounded
page scan remains available when an index exceeds its cap.

If a selected text-layer file is absent from the checkout but its exact revision
is present in the last published snapshot, stage the closed builder input set
without restoring raw text into the checkout:

```sh
python3 access/public-corpus/recover_missing_layers.py \
  --source-root /absolute/Tree-of-Sophia \
  --published-snapshot /absolute/previous-public-corpus \
  --expected-manifest-sha256 <verified-prior-manifest-sha256> \
  --stage-root /absolute/scratch/public-corpus-inputs \
  --report /absolute/scratch/public-corpus-recovery.json

tos-access public-corpus-build \
  --source-root /absolute/scratch/public-corpus-inputs \
  --selection access/public-corpus/selection.v1.json \
  --output /absolute/fresh-public-corpus \
  --max-input-bytes 536870912 --max-output-bytes 268435456 --max-seconds 180
```

The manifest SHA pins the prior snapshot. Recovery then requires the same work,
version and text revision, verifies each published page and unit, and checks
that every ordered unit matches one contiguous packet content anchor before it
writes into the external stage. A present but digest-mismatching source file
stops for packet regeneration; it is never replaced by older reader text. The
helper also enforces each selected packet's public visibility and digest-bound
redistribution record. Keep the stage and its recovery receipt outside the
checkout; the helper does not modify the published snapshot.

Before refreshing, verify that the current public layers are present. Then
combine the native build with the exact previous snapshot so earlier pinned
links and citations remain addressable:

```sh
node bonsai/lib/layers.mjs status access/public-corpus

python3 access/public-corpus/retain_snapshot.py \
  --previous-snapshot /absolute/current-public-corpus \
  --expected-previous-manifest-sha256 <verified-current-manifest-sha256> \
  --expected-previous-retained-sha256 <verified-current-retained-sha256> \
  --fresh-build /absolute/fresh-public-corpus \
  --output /absolute/merged-public-corpus \
  --report /absolute/scratch/public-corpus-retention.json
```

The retention step verifies every previous and fresh manifest, document and
referenced asset by SHA-256; preserves old assets byte-for-byte; adds the prior
current manifest to `revisions/` and `retained.json`; and refuses to remove
published work/version IDs or renumber citation units. The retention report
records any source revisions that changed. This is structural and fixity
verification; it does not review a transcription or change rights.

Review the merged output, then replace `access/web/public/public-corpus/` as a
whole and build the public Worker assets. Its pages, indexes, document
manifests and analyses live in R2 and stay out of git; `layers.json` here is
their digest manifest, and the snapshot's own `manifest.json`, `retained.json`,
`revisions/` and `mappings/` stay tracked. After replacing the merged snapshot:

```sh
node bonsai/lib/layers.mjs manifest access/public-corpus   # the new digests
node bonsai/lib/layers.mjs send access/public-corpus       # new files onto layers/transfer
```

A checkout brings the files with `node bonsai/lib/layers.mjs fetch
access/public-corpus` ([layers kept in R2](../../bonsai/README.md#layers-kept-in-r2-tosbonsailayersv1)). The exporter does not traverse the
private local corpus or discover an installed data root. It refuses symlink
source references and has finite byte/time budgets.

Raw acquisition and the initial proposed segmentation were one-off preparation
steps, recorded separately in each item's provenance. The public snapshot is
native-generated; the metadata inventories themselves do not claim native
source-catalog admission. That protected owner check needs its own issued
invocation and stage ticket.

`prepare_retained_corpus.py` imports the explicitly selected 96 saved reading
JSON files from the separate Antiquity worktree. It retains their exact bytes
as physical source items and records their upstream TEI or historical-page
provenance separately. Missing upstream TEI bytes are not represented as
retained files. Reading text, notes, headings and variant information are
carried into source-bound native units; large sections are split without
discarding text. The companion `retained-library-map.v1.json` contains only
navigation metadata. It connects the existing collection material IDs to
the native work, version and section IDs without renaming saved graph nodes.

Completeness here means all sections of the saved reading representations.
It does not certify transcription quality against scans or critical editions.
Historical Wikisource transclusions retain their recorded proofreading limits.

The Karpov translations identify the 1863–1879 edition, translator, license,
article oldids, per-page revisions and proofreading status. Exact parse API
responses and reading-layer bytes remain in local Item payload custody; the
repository carries their digests and source records. The 16 dialogue captures
and ten separately captured books of *Republic* retain their source renderings;
the latter have a Wikisource template error outside the text body. Captured
pages were not collated against scans, and the alignment is unreviewed. The
preparation scripts extract reading text and margin references without silently
correcting source errors; they do not independently verify historical rights
or semantic equivalence. *Republic* intake also requires the native inventory
owner to account for each retained response.

## Editorial marks in the reader

`editorial-annotations.v1.json` is bounded presentation metadata, generated
from the exact source and immutable reading-layer bytes by
`python3 access/public-corpus/prepare_editorial_annotations.py`. It does not
rebuild or change the public corpus. It records the source digest, version,
layer digest, unit, Unicode-code-point range and exact text for every displayed
mark. The reader applies a mark only when all these bindings still match.

The pinned Rackham TEI maps 696 source `<note>` elements to their own units;
an ambiguous note makes generation fail. The retained Athenian Constitution
HTML maps 56 editorial additions and 26 gap marks; the retained Greek Ethics
HTML maps 80 addition, deletion and gap spans. Three ambiguous Greek Ethics
spans were rejected and are not displayed as editorial marks. The retained
HTML is evidence of its own markup, not proof of an editor's identity, a full
critical apparatus, or a semantic judgment. Text and existing selectors stay
unchanged; quoted selected ranges identify any mapped editorial material.

The provisional source-visible comparison of one phrase in Adams's
*On the Sacred Disease* is separately recorded in
`ToS/research-packets/public-prototypes-20261026/reader-textual-variants.v1.json`.
The reader preserves and attributes the digital reading while showing the
different reading in the linked printed witness. This is not a complete
collation or a replacement text layer.

The software reader consumes the byte-identical derived companion
[`reader-textual-variants.v1.json`](reader-textual-variants.v1.json), together
with [`contained-reading-targets.v1.json`](contained-reading-targets.v1.json).
Their authored owners remain the same-named packets under
`ToS/research-packets/public-prototypes-20261026/`. Refresh only these bounded
metadata projections, then verify their byte parity:

```sh
node access/public-corpus/prepare-reader-companions.mjs --write
node access/public-corpus/prepare-reader-companions.mjs
```

This route does not rebuild texts or change references. Software builds consume
the derived files under Access and do not require the authored research-packet
checkout.

## Morphology and dictionaries

The two `morphology.*.v1.json` files contain retained, unranked tool candidates,
bound to exact text-layer hashes and analysis versions. German uses DWDSmor
Open 0.18.0; the Greek sample uses retained Morpheus responses. The public
reader makes no per-click request to the retired hosted Morpheus service.
Tool/software licensing and generated linguistic judgments remain distinct.

German preparation queried 11384 exact forms, with candidates for 6575 and
4809 explicitly unrecognized forms. Greek preparation queried 78 of 2467
distinct source forms; 77 returned candidates. These are preparation counts,
not accuracy or occurrence-coverage scores. Known historical spellings are
not silently modernized. Candidate lists do not select a contextually correct
lemma; truncation is explicit. Unrecognized, not processed, provider failure
and unsupported language have different results. No candidate is an etymology.

DWDS and Logeion search links use the exact selected form; candidate links use
the supplied lemma where one is known. They are navigation to identified
reference services; no dictionary entry or license to redistribute its contents
is implied. The bounded review
and known quality limitations are recorded in
[`MORPHOLOGY-REVIEW.md`](../../ToS/research-packets/public-prototypes-20261026/MORPHOLOGY-REVIEW.md).

## Bonsai witness delivery

`prepare_bonsai_witnesses.py` projects the retained DTA and Antonovsky units
from `bonsai/zarathustra/witnesses/*.json` without changing their text or IDs.
Its `tos_bonsai_public_text_packet_v1` and
`tos_bonsai_public_rights_projection_v1` are bounded delivery inputs to
`public-corpus-build`, **not** ToS source-text-unit packets or rights-owner
records. This distinction matters because the Antonovsky units retain their
stand-local `ru1913.*` IDs. The builder still checks the selected packet and
rights digests, public conditions, every Unicode-code-point anchor and its
exact text hash. The concatenated text is a delivery layer; it is not an
assertion that the four DTA first editions are one historical edition.
Their original identities, source links, attribution, rights and transcription
limits remain in `bonsai/zarathustra/witnesses.json`. The existing Gutenberg
versions and IDs are retained separately. DWDSmor candidates are reused only
for exactly equal forms, unranked and without a contextual correctness claim.
The bonsai's automatic sentence alignment is displayed as unreviewed and
only after target text agrees exactly with the selected reader version.

The Platonova 1894 reading of Aristotle's *Rhetoric* covers the main text of
all 60 chapters in three books, printed pp. 1–204. The five chapters quoted
by the stand use transcriptions compared with the scan. The other chapters
use independent OCR with its proofreading status shown in the attribution.
The introduction, chapter synopses and footnotes stay with the linked
edition. The historical I.1 version remains addressable. The stand also flags
the difference in meaning at 1356a. [Source comparison](../../bonsai/review/anti/2026-11-20-rhetoric-platonova-full-review.md).
