# Needs from the later direction

The earlier line (`kit.py` at 6c78ee512) admitted only an original public-domain
witness, rejected additional languages and accepted publication through 1929
and deaths through 1942 only. The owner's 12 November brief calls for:

- jurisdiction-specific public-domain and short-quotation bases with evidence
  for each participant, printing and lawful source;
- original plus the reader's language (ru, en, es, de, zh-Hans), including
  source-bound translated places and provenance for modernized Russian;
- a way to record actual, bounded searches without treating an unsearched
  translation as absent, and to admit lawfully sourced whole-sentence quotes.

PR #432 landed these mechanisms on 19 November. Complete source research,
territorial evidence and independent review remain necessary for each packet;
the legacy `owes` result described below is not evidence of that completion.

## Concrete evidence for the implementation

- `akane-ohashi.beyond-the-baby-schema`, DOI 10.1371/journal.pone.0340903:
  publisher JATS carries CC BY 4.0 and the actual target is Abstract / Discussion.
  Model coauthors individually and bind each place to this exact licensed version.
- `hiroshi-nittono.the-power-of-kawaii`, DOI 10.1371/journal.pone.0046362:
  publisher JATS says CC Attribution without a version; Crossref gives BY 4.0
  for an unspecified content version. Preserve the discrepancy for review.
- `howard-phillips-lovecraft.supernatural-horror-in-literature`: the 1927
  *Recluse* pp. 24–25 and Suhrkamp's licensed-access 2017 sample p. 12 provide
  corresponding source places. Its German translation needs short-quotation
  assessment and a page-image transcription, not a claimed open licence.
- `charles-sanders-peirce.what-is-a-sign`: MS 404 (1894) includes sections
  published at different times; the author death year and manuscript date
  alone cannot establish a single US rights basis. Navarra's Rivas translation
  is an institutional web text with section numbers but no printed pages;
  allow explicit structured locators where the source has no pagination.
- `george-santayana.the-sense-of-beauty`: local source E027/E028 point at §11
  in the 1896 edition, pp. 49–50; EU, Russian and Mexican transition rules
  need evidence-bound handling for each version rather than one global basis.

The detailed candidates and remaining searches are in
`bonsai/review/aesthetics/availability/later.json`; `research-pending` is an
unsearched state, never an assertion that a text does not exist.

- `heinrich-woelfflin.kunstgeschichtliche-grundbegriffe`: on 19 November the
  existing maker actually stopped at the 1942 death cutoff (Wölfflin died in
  1945), without preparing places. The owner assigns this work as available;
  assess the actual Russian, EU, US and Mexican rules and participants instead
  of treating the earlier first-wave cutoff as an exhaustive rights judgment.
  Heidelberg's 1915 edition and p. 57 are available at
  https://doi.org/10.11588/diglit.27250#0075; the translation search remains
  incomplete. Its blocked packet is a work-in-progress, not an absence record.

## Legacy packets after #432

On 19 November the new offline gate reports `gate: open, owes 7` for the
unaccepted Pope and Knight packets: older single-basis rights, undocumented
Russian absence/searches and missing edition locator, plus no es/de/zh-Hans
search record. The owner's direction requires real investigation and original
plus each reader language, so these `owes` are not evidence of readiness.
Please provide a maker route to complete legacy-packet rights and witnesses
before second-reader acceptance; `drive.py line --retake` otherwise advances
an already open gate directly to the second reader. Full search evidence is
in the later availability reports; no absence should be inferred.

## Licensed work with a coauthor lacking Wikidata

`winfried-menninghaus.towards-a-psychological-construct-of-being-moved`, DOI
10.1371/journal.pone.0128451, is a publisher version under CC BY 4.0. The
maker documented that Milena Kuehnast is named by both PLOS and PubMed but no
matching Wikidata person was found; `kit.py person` requires a QID or integer
`--died`, while the gate asks for every coauthor. Please support a
source-backed named participant with an explicitly unknown death date for a
licensed or short-quotation witness. Do not infer death or reuse a wrong QID.
The maker's `blocked.json` preserves the exact attempted sources; other
language searches and independent review remain outstanding.

`heinrich-woelfflin.kunstgeschichtliche-grundbegriffe` was technically
accepted with Russian marked as lacking source text and image. A publisher
preview https://books.yandex.ru/books/zlx1UDWc/read-online actually contains
the exact corresponding complete sentence in the 2023 revised edition of
Adrian Frankovsky's translation. Its page image, editor and territorial
rights still need checking; it is not proof of the 1930 edition's wording.
The locally accepted packet is withheld from planting pending correction,
complete search evidence for the other languages and independent review.
Please support reopening a technically accepted but not yet planted packet
for a material witness discovered after review, without silently accepting
the older missing-language claim.

The current witness workflow cuts an independently published translation
from a lawful source and requires page evidence. For a source under an open
licence or in the public domain where no suitable existing translation is
found, the direction also needs a route for a new translation with explicit
author, licence, source sentence, source image and independent linguistic
review. Such a translation must not be represented as a historical edition;
its use does not turn an incomplete search for existing editions into an
absence finding.

The accepted but unplanted `de-witt-henry-parker.the-principles-of-aesthetics`
packet records 124 language search outcomes generated from site-restricted web
searches. A read-only audit found these do not establish internal catalogue or
full-text searches, and its Russian, Spanish and German `book_url` fields
point to the English original rather than editions in those languages. The
Chinese 1965 Zhang Jin translation is catalogued but its target pages have not
been obtained. The gate returns `open`; the direction is withholding the
packet until the owner's required search and locator evidence is met.

`alison-hills.aesthetic-testimony-understanding-and-virtue`, DOI
10.1111/nous.12344, has an Oxford-hosted version-of-record PDF at
https://ora.ox.ac.uk/objects/uuid%3A111a83ff-75f2-4e0c-8cb7-46119b5efd71/files/rnk322f032
and Crossref identifies CC BY 4.0 for that version. The maker and independent
research have the actual PDF and target printed pages 23, 26 and 30, but the
line cannot turn a fetched PDF into a source-bound transcription and page
images; the publisher HTML/XML endpoints returned 403. Please provide a
versioned, digest-bound route to extract text and render selected PDF pages,
with the original PDF retained and both readers checking the page. The maker's
blocked packet documents attempts; translation searches remain incomplete.

The independent Parker audit also found the 124 `outcome` entries written in
one direct `json.dump` operation in the maker log, rather than through the
owner-mandated kit commands. Please make the kit-only packet-writing route
and its instructions consistent for new work; retain the evidence and repeat
review after correcting the packet. Audit: `audit-parker-31-20261119.md` in
the direction's external availability reports.

Follow-up on the PDF case: `kit.py page --file` does accept a locally rendered
PNG with a lawful PDF URL and records the image digest, so a direct image URL
is not technically required. This has only been verified from the command
implementation and image validation, not through a complete packet/gate. The
record does not by itself bind the rendered image digest to the source PDF's
digest and rendering operation. Please clarify or implement that provenance;
`fetch transcription --file` describes bytes fetched from its URL and must
not silently label locally extracted text as the original PDF bytes.

## Source-backed witness participant correction — 27 November

In the unplanted Pope packet, the 1733 German witness records the original
writer from DNB as `Pope, Alexander`, with a fetched source and dates. The
original packet records `Alexander Pope` / `Александр Поуп` with Q164047.
`witness-gate --second` does not match the inverted catalogue name to either
original name. `witness-person-remove` only accepts a QID, while the sourced
person has none; `witness-person-source` replaces only an exactly identical
name object. Please provide a history-preserving kit route to correct or remove
a source-backed person without a QID, then require renewed independent review.
The two e-rara page images and initial independent reading are retained in the
local witness; no acceptance or planting is claimed.

## Complete quotation whose final period follows attribution — 27 November

Lovecraft's Spanish candidate `I p24b` comes from Andrés Torres-Scott's
translation in footnote 9, printed p. 44 of the UNAM journal article
https://www.redalyc.org/journal/640/64069682002/64069682002.pdf#page=9.
The quoted words form the complete original sentence, but the printed period
follows the parenthetical `(traducción del autor)` outside the closing quotation
mark. The kit's `witness-gate` requires the stored translation itself to end in
sentence punctuation. Adding a period to the cited wording would invent a mark;
including the attribution parenthesis inside the translation would misattribute
it to Lovecraft. Please provide an evidence-bound representation of this case,
so both sentence completeness and exact source punctuation can be reviewed.
The parent work, this partial Spanish witness, the Mexico quotation assessment,
and the remaining language searches are not yet accepted.

## Recover a source scan binding after external page registration — 28 November

In the local `george-santayana.the-sense-of-beauty` packet the maker compared
both places against page-indexed Archive OCR, then used `kit.py page --file`
with an image from that very Archive scan. This assigns the synthetic
`external` scan to each place; `scan` changes only the default, `image` uses
`setdefault`, `cut` retains the old binding, and `scan-withdraw external`
refuses while places reference it. `compare` consequently does not use the
available Archive OCR even when `find` locates the same text in the named
scan. Please provide a source-evidenced, history-preserving kit command to
rebind a place to an already registered scan, retaining its page images and
requiring recomparison and a fresh second reading. Do not treat a supported
rebind as proof of textual agreement. The local packet remains blocked; its
translations and independent review are incomplete.

## Spanish opening question mark in complete quotations — 28 November

The local Croce Spanish witness now has a complete question at `I p11b`,
from Sánchez-Rojas 1912 printed p. 55 (PDF p. 55): the printed sentence starts
`¿Cómo ...?`. The independent second reader checked the page and the Italian
alignment, but `witness-gate --second --accept` rejects it as lacking an
uppercase or uncased initial. `sentences` strips `OPENING` before testing the
first letter, and `OPENING` does not include the Spanish inverted question
mark `¿` (the corresponding `¡` also needs consideration). Please support
faithful complete Spanish punctuation in the owner's sentence validator, with
appropriate focused coverage. Do not drop `¿` or alter the witness to pass.
The witness remains unaccepted until the owner fix and renewed gate; the
parent packet and other languages remain incomplete.

## Kendall L. Walton: conflicting register life date

`registry/B/agents.jsonl` row C-A013 says `1939–2013`, while his University of Michigan curriculum vitae lists Stanford visiting professorships in 2015–2019 and an emeritus position from 2012 onwards: https://sites.lsa.umich.edu/kendallwalton/wp-content/uploads/sites/225/2025/10/Kendall-Walton-CV.pdf. The CV was opened and read; it contradicts death in 2013, but does not itself establish a current death date. Register C separately says born 1939. The registry preserves workbook rows as imported, so its historical text should not be silently rewritten. Please resolve the conflicting author date through the owning source/correction mechanism and refresh any affected derived chronology or rights classification. Until resolved, do not treat 2013 as an established death year or infer public-domain status from it.

## Mexico quotation where the three recorded bases are public domain

Kandinsky's 1912 German text is recorded as public domain in Russia, the USA and the EU; that does not establish Mexican public-domain status. The maker needs to assess a short quotation under Mexico's LFDA article 148(I) for the exact selected places. `kit.py mexico-quotation` currently rejects the assessment with `record a short-quotation basis before the Mexican quotation assessment` unless at least one of those other three jurisdictions is marked `short-quotation`. Please allow a separate Mexican assessment and independent review without misclassifying a public-domain basis elsewhere. Until then the Mexican assessment remains open; the source and the other jurisdictional bases must not be falsified to open the gate.

## Publisher-authored HTML summary as the original source

The local Lara Harb `arabic-poetics` packet draws C:A-I102 from the publisher's
chapter 5 Summary published at https://www.cambridge.org/core/books/abs/arabic-poetics/nazm-wonder-and-the-inimitability-of-the-quran/B980231F9936B751EF11029D69CF4554.
The source is the publisher's HTML summary itself, with the structural locator
`Chapter 5 Summary`, paragraph 2; it is not a scan or a claim that book pages
203–251 were read. The current gate reports `no scan is named`, requires a
scan and a transcription as witness sources, and requires a maker-fetched
raster page image digest for quotation evidence. Please assess an owner route
for a genuine born-digital source that binds exact fetched HTML bytes, source
URL and structural location to both independent readers and preserves checks
of text, context, lawful quotation and currentness. A screenshot alone should
not pretend to be a printed edition or serve as proof of rights. The packet is
not accepted: language searches and an independent assessment of the Mexican
quotation, including the effect of the selected quotation on the seven-sentence
summary, remain open. The first draft used two sentences; it was subsequently
reduced to one, which still requires a fresh independent assessment. The current
gate did not itself emit a `line:` prefix.

## Independent Mexico assessment needs an explicit outcome

The second reader could not affirm that the first Harb HTML quotation satisfied
the Mexican requirements: it reproduced the whole second paragraph, 74 of 184
words of the summary. The maker then reduced it to one 45-word sentence; a
fresh second reading confirms the wording but leaves the legal assessment
unresolved because the final display and other quotations are not yet known.
`mexico-quotation-review` currently records
an arbitrary assessment string; `mexico_problems` checks its length, reviewer,
date and digest but does not distinguish approval from rejection or pending.
Please support an explicit evidence-bound approval, rejection or pending
outcome, and require approval for a clean gate without converting uncertainty
into approval. The reader did not invoke the command, so no approval has been
recorded; the local packet remains unaccepted. The one-sentence revision
supports a narrower conception, but its reduced length does not itself
establish legal clearance.

## Welsch journal translator and edition chronology

`registry/D/works.jsonl` row `B-W068` attributes the 1996 *Theory, Culture &
Society* article to translator Andrew Inkpin. The publisher's catalogue
https://uk.sagepub.com/sites/default/files/tcs-catalogue_0.pdf credits Inkpin
for the 1997 book *Undoing Aesthetics*, which includes a chapter with a similar
title. Two readers inspected the 1996 journal scan at
https://www.welsch.uni-jena.de/papers/W_Welsch_aestheticization_processes.pdf:
its translator notes refer to a German original, but the inspected pages do not
name Inkpin or establish that the book and journal use the same translation.
An INIST/CNRS record https://pascal-francis.inist.fr/vibad/index.php?action=getRecordDetail&idt=4278536
also describes a German article with the same title in 1993; its relation to
the 1996 German chapter and English article remains to be checked. Please
verify the actual 1996 journal translator and edition history, and resolve the
imported attribution through the owning correction process. Until then the
translator remains unidentified; neither the absence of an attribution on
inspected pages nor the 1997 book credit proves who translated the 1996 text.
The local packet and its rights and language searches remain blocked.

## External image command prints an invented Archive link

In `joseph-kosuth.art-after-philosophy`, the maker used `kit.py image ...
--file` for a local copy of a Studio International page while the selected
scan was `external`. The command saved an `external-n55.jpg` image without a
source URL and printed an `archive.org/details/external/page/n55` link even
though the image is from Studio, not Internet Archive. The maker subsequently
used `kit.py page` to record the actual Studio URLs; the place links now point
to Studio, and no Archive provenance is claimed. `cmd_image` currently
constructs its printed URL unconditionally from the scan item. Please have
the owner prevent invented Archive links for external scans and preserve or
request the exact source URL for file-backed images, including an independent
reader's matching provenance. A printed link or a hash alone does not establish
source authority. The local packet remains unaccepted; its changed places
need fresh independent review, a Mexico assessment and language searches.

## David McNeill: unverified death year

`registry/B/agents.jsonl` row `A-A024` gives David McNeill (the author of
*Hand and Mind*) dates 1933–2022. The University of Chicago Press author page
https://press.uchicago.edu/ucp/books/author/M/D/au5484581.html identifies the
same author and lists him as professor emeritus without a death date; the
university's https://psychology.uchicago.edu/people/emeriti also lists G. David
McNeill as emeritus. These pages may be stale and do not prove that he is
alive, but neither establishes a 2022 death. The layer's Q5237449 record has
no death year. Please verify the imported date against an authoritative source
and use the owning correction process if appropriate. Until then do not infer
public-domain status from 2022 or present a death year as verified. The local
packet and rights assessment remain incomplete.

## Source-bound OCR for an image-only PDF

The local `david-mcneill.hand-and-mind` packet has the genuine chapter PDF from
https://pages.ucsd.edu/~rnunez/COGS155_Readings/McNeill_CH3_PS.pdf, SHA-256
`cc979c5a8f1d232df2c25961752922188850371bcccc5578b79e9b78fca3de66`.
Two readers examined printed pp. 75–81; the PDF has no extractable text layer,
so `pdf-text` cannot derive a transcription. A researcher generated provisional
OCR from rendered page halves using the installed Tesseract library and English
model; it contains recognition errors and has not been entered into the packet.
Treating those bytes as `fetch --file` from the PDF URL would misstate their
origin. Please consider a source-bound route that records the PDF digest,
physical page and crop, OCR engine/model/version and output digest, then
requires page-by-page human correction and independent review. It must not
claim that OCR is downloaded publisher text or that a page image establishes
rights. The Internet Archive OCR for a separate copy is private and was not
accessed. The packet, its rights and translation searches remain incomplete.

## Reader-position browser test failed before scrolling in CI

PR #535, run `46180009260`, job `141090724130`, failed
`test_reader_positions_survive_pagehide_before_debounce` at
`access/e2e/test_webmcp.mjs:73` because `assert.ok(pos.top > 0)` saw zero.
The same job's 171 web test files and typecheck passed, and the previous PR
#531 ran this browser suite successfully. The test waits for `.cr-pane` then
immediately computes `scrollHeight - clientHeight` and sets `scrollTop`; a
possible readiness race is that the pane exists before scrollable content is
laid out. This is a hypothesis, not an established cause. Please investigate
in the reader/test owner's lane, preserve the pagehide behavior check, and
avoid treating a rerun alone as proof that the underlying race is fixed.
The failed run has been retried separately while #535 awaits the merge window.

## Failed-only CI retry cannot find same-attempt artifact

For PR #535, run `46180009260`, an attempt to rerun only failed jobs produced
attempt 2 job `141092040075`, which failed before the browser test: it looked
for `tos-native-stage1-unqualified-46180009260-2`, while the successful stage
preparation had run only in attempt 1. A full rerun has been started. Please
have the workflow owner consider how a failed-only retry can obtain verified
same-attempt inputs or clearly require a full rerun; do not weaken artifact
provenance to make the retry pass. This failure does not decide whether the
original reader-position assertion is flaky or defective.

## Botvinick and Cohen: one-page article and author name

`registry/B/works.jsonl` row `A-W020` and `readings.jsonl` row `A-I023` cite
Nature 391 pp. 756–758 for *Rubber Hands “Feel” Touch That Eyes See*. The
publisher DOI record https://doi.org/10.1038/35784 and PubMed
https://pubmed.ncbi.nlm.nih.gov/9486643/ both give the article as p. 756 only;
the university-hosted article image is also one page. The publisher identifies
the authors as Matthew Botvinick and Jonathan Cohen, whereas the imported
Russian name says John. Please verify and correct the imported locator and
name through their owning correction process and refresh affected derivatives.
Do not infer that either experiment lies on pp. 757–758. Translation and rights
research is still open.

## Massumi passage is not the article's conclusion

`registry/B/readings.jsonl` row `B-I031` describes the passage on affect and
emotion as the “closing discussion” while identifying the 1996 reprint
pp. 228–229. An independent reader inspected the 1995 journal p. 96 and the
1996 reprint p. 228: the selected sentence occurs before further argument
and examples, not at the end of either article. Please verify the locus and
correct the imported description through its owning process. The reading's
substance and the separate rights/translation assessment remain under review.

## Source-bound transcription for a multicolumn PDF

The local `matthew-botvinick.rubber-hands-feel-touch-that-eyes-see` packet
contains the genuine one-page university PDF at
https://petit.ucdavis.edu/sites/g/files/dgvnsk13046/files/inline-files/botvinik%20cohen%20rubber%20hand.pdf.
The kit's PDF text extraction interleaves the three columns, so the needed
complete sentences cannot be cut as continuous source text. The maker has
not fabricated a transcription; alternatives tried were an empty-text teaching
PDF and a scholarly PDF blocked by a TLS error. Please consider a reproducible
source-bound way to derive text from a specified page and column region, with
PDF digest, coordinates, extraction method and result digest, then require
independent page comparison. A manually reordered string must not be treated
as publisher bytes, and page access must not stand in for quotation rights. The
packet is blocked; its original, translations and Mexico assessment remain
unaccepted.

## Quotation review must cover the actual reader presentation

In the local Massumi *The Autonomy of Affect* packet, the maker assessed two
English places (55 words in total), but an independent reader found that
`fillPlace` can show the original alongside a reader-language witness and
copy the displayed languages. The visible label uses author, title,
`place.label` and `witness.short`; the latter is unset in this packet, while
full edition data are in witness metadata and the link. The reader has not
established that complete source attribution accompanies the actual rendered
text and copied output. Please have the presentation and quotation owners
verify attribution, neighbouring commentary, combined display and copy in the
actual product, and assess the aggregate exact display before publication;
adding translations or places requires a new assessment. The source's JSTOR
notice is neither a project publication licence nor proof that a particular
operator is bound by that historical notice.

Separately, the independent reviewer could not approve Mexico quotation for
this exact scope: the two short places contain central formulations, and
qualitative significance, effect on exploitation and final presentation remain
unresolved. The available second-review command would mark that requirement
as complete without expressing this non-positive outcome, so it was not run.
Please consider an explicit unresolved or negative review outcome that remains
visible to the gate. No packet acceptance or legal conclusion is implied.

## Pikulik book subtitle needs source-owner verification

`registry/A/works.jsonl` W078 calls the 2014 book *Ästhetik des Interessanten:
Zum Wandel der Kunstanschauung seit dem 18. Jahrhundert*. The university
catalogue at https://ci.nii.ac.jp/ncid/BB17267298 instead lists Lothar Pikulik,
*Ästhetik des Interessanten: zum Wandel der Kunst- und Lebensanschauung in der
Moderne*, Olms 2014, 232 pages, ISBN 9783487151083. An independent reader also
reported the DNB table of contents at https://d-nb.info/1047859785/34, which
returned 502 to my browser tool. Please verify the actual book title and update
its imported title and affected derivatives in the owning lane. The book's
relevant pages and quotation rights are still unverified; the discrepancy
alone is no evidence about the reading's substance.

## PDF-derived transcription and source-address gate

The local Lamarque packet fetched the institutional publisher PDF, recorded its
SHA-256, derived text from that exact PDF with `kit.py pdf-text` (including tool,
version and output digest), cut two places from the derived text, and bound each
to a rendered PDF page personally checked by the maker. The second reader has
independently inspected both pages and is reviewing the interpretation. The
witness honestly names the one PDF URL. The current offline gate still asks
for two source URLs: its `from_scan` exception appears to cover scan OCR cuts,
while these PDF-derived text cuts have provenance under `derived_from` instead.
Please assess whether the owner can recognize this specific verified PDF-derived
case without inventing a second independent source or weakening page comparison,
quotation, attribution and rights checks. The packet remains unaccepted; this
request does not determine whether the quotation is lawful.

## Belting presence claim and English page locator

`registry/D/readings.jsonl` B-I015 identifies the English introduction pp.13–14
for local memory, institutional setting and the claim of visible presence.
A second reader inspected the linked Jephcott PDF: it begins partway through
p.14, discusses local memory and place there, and locates the immediate divine
presence claim on p.15. Please verify the exact source and update the imported
locator if warranted; the German original and the missing p.13 have not been
seen, and p.15 of a translation is not automatically p.15 of the original.
The reading's broader meaning and publication rights remain under review.

## Stolnitz aesthetic-attitude locator and source status

`registry/B/readings.jsonl` A-I007 describes pp.78–83 as a primary book
fragment and says it was read. Its linked University of Houston page
https://www.uh.edu/~cfreelan/courses/1361/Stolnitz.htm is a teaching page
headed “Stolnitz ABQ Ch. 7” with numbered p.78–83, a quoted definition and
unquoted summaries of its components; it does not itself identify those
numbers as pagination of the original 1960 book. A reader inspected Chinese
scholarly quotation https://www.xsyk021.com/fileXSYK/journal/article/xsyk/2021/2/PDF/202102chengxiangzhan.pdf#page=4
which cites the book's p.35 for the definition, but neither reader has seen the
book page. Please verify the edition, pagination and source classification in
their owning source, distinguish the exact quote from the teaching paraphrase,
and refresh derivatives if needed. This request does not reject the thesis.

## Dickie article copy and source availability

`registry/B/sources.jsonl` A-S006 links a third-party hosted JSTOR scan and
labels the full text available. Its host's authority to distribute that copy
has not been established in this search; the JSTOR notice in the scan is not
itself permission for that host. Please verify the source's availability and
provenance in its owning record, or replace the link with an authorized source.
Stanford's secondary account https://plato.stanford.edu/entries/aesthetic-experience/
quotes disjoint phrases attributed to p.60; it does not verify the specific
pp.58–59 locator of A-I008. This request does not reject the reading's thesis.

## Staal ritual syntax locator

`registry/D/readings.jsonl` B-I014 places embedding and modification at
pp.19–21 of Staal 1979. The Heidelberg dissertation
https://archiv.ub.uni-heidelberg.de/volltextserver/6570/1/Jens_Kreinath_Semiose_des_Rituals_2006_06_14.pdf
p.89 lists four rules and cites Staal 1979 pp.16–19 together with Staal 1986;
it cites pp.19–21 for a different discussion. This is secondary and cannot
establish the exact original location. Please compare the original article and
correct the owning locator if warranted; no substantive thesis is rejected.

## Mäcklin scope of the necessity claim

`registry/B/readings.jsonl` A-I016 says that self-forgetfulness is not
necessary for aesthetic experience. In the published article
https://tuhat.helsinki.fi/ws/portalfiles/portal/170551380/ayab019.pdf p.528,
Mäcklin explicitly declines to claim it is necessary for every aesthetic
experience; that is not itself a positive proof of non-necessity. He separately
states it is not unique to aesthetic experience. Please review the owning
interpretation against the full context and qualify the necessity claim if
warranted. The article itself indicates CC BY 4.0; third-party quoted works
and translation requirements must be considered separately.

## Empson definition and edition

`registry/C/readings.jsonl` A-I084 gives the alternative-reactions definition
as a secondary reading. The inspected 1930 first edition title page and p.1
https://archive.org/download/hseventypesofamb0000will/page/n12_w1800.jpg
use a different formulation, while secondary sources attribute the familiar
formulation to later editions. Please verify the edition behind the reading and
keep the definitions and their page locators distinct; later edition pages have
not yet been directly inspected. This request does not reject the reading.

## Rosenkranz p.68 maker image binding

The unplanted, historically accepted packet
`karl-rosenkranz.aesthetik-des-haesslichen` binds its maker image for `I p68`
to `aesthetikdeshass00rose-n86.jpg`; I personally opened that cached image and
it shows printed p.69, not p.68. The second-reader image n85 shows p.68 and
its complete sentence; the packet's whole-place note also names n85. Its
`image_offset` is -1. The line currently reports `gate: open, owes`, but the
maker image binding does not by itself prove that the maker checked the right
page. Please provide an owner-approved correction/reopening route for this
accepted but unplanted packet, bind maker and second checks to the correct
image and obtain fresh review. Preserve the accepted history and existing
language-search debts; do not infer that the sentence itself is wrong.

## Licence evidence when the publisher embeds HTTP

The Hills published PDF at
https://ora.ox.ac.uk/objects/uuid%3A111a83ff-75f2-4e0c-8cb7-46119b5efd71/files/rnk322f032
states Creative Commons Attribution and its embedded link is
`http://creativecommons.org/licenses/by/4.0/`. The maker inspected the page
and PDF link, but `kit.py licence` requires an HTTPS URL and rejects it when
the exact HTTPS spelling is not in the source bytes. Please assess a bounded
normalization for this known CC licence URI that preserves the actual embedded
URI, exact source digest and independent rightsholder/version review. Do not
substitute an unrelated source or infer rights for third-party quotations. The
Hills packet remains unaccepted with language searches and other line issues
still open.

## Parker dramatic development and unity

`registry/C/readings.jsonl` A-I041 says that an excessively convoluted or fast
plot destroys perceptible unity. The independently inspected 1920 printed p.92
https://archive.org/download/principlesofaest00parkiala/page/n101_w1400.jpg
distinguishes two dangers: a tortuous development loses the reader in detours,
whereas an end reached too simply and quickly becomes boring for lack of
incidents. The preceding discussion separately relates excessive contrast to
loss of perceived unity. Please check and qualify the owning argument rather
than assign the same mechanism to both cases. The local Parker packet already
records the dramatic-unity thesis with `verdict: revise`; it remains withheld
for incomplete language searches and other outstanding evidence.

## Elgin journal pagination in the source layer

`registry/B/sources.jsonl` D-S006 describes *Fiction as Thought Experiment*
as Perspectives on Science 22:55–75, propagated to the source and two reading
edition fields in `layer`. The publisher DOI record at
https://api.crossref.org/works/10.1162/posc_a_00128 identifies volume 22,
issue 2, pp. 221–241 (2014); Project MUSE also lists that journal range at
https://muse.jhu.edu/article/546461. Please correct the source-owned journal
metadata and its derived companions through the owning route. The cited
https://catherineelgin.com/undg/fictionte.pdf is an author manuscript; its
locators pp. 5 and 16–17 remain manuscript pages and must not be silently
converted to journal page numbers. The journal pages themselves have not been
visually inspected.

## Bullot and Reber section locator

`registry/D/readings.jsonl` B-I143 and the derived D:B-I143 reading locate
§3.3.3, “The appreciation of look-alikes and forgeries”, on printed p.130.
The publisher-version PDF at
https://research-management.mq.edu.au/ws/portalfiles/portal/64124287/Publisher%20version%20%28open%20access%29.pdf
was personally inspected independently by two researchers: §3.3.3 is printed
p.132 (PDF page 11). Please correct the source-owned locator and derived reading via the owner
route. The authors present some art-appreciation predictions as preliminary
and note lack of direct evidence; the royal-object study cited there should not
be described as an experiment directly on artworks.

## Shusterman article publication year

`registry/B/works.jsonl` A-W012 and its related readings date “Thinking Through
the Body, Educating for the Humanities: A Plea for Somaesthetics” to 2012.
Two researchers independently checked the author-hosted journal PDF,
https://www.fau.edu/artsandletters/humanitieschair/thinking-through-the-body-webpdf.pdf:
the title page states Journal of Aesthetic Education 40(1), Spring 2006, and
copyright 2006. The issue is also documented at https://muse.jhu.edu/issue/10436
and DOI 10.1353/jae.2006.0010. Please correct the source-owned work and
associated reading dates and refresh their derived companions; the 2012 book is
a separate work and must not be silently substituted for this article.

## Grotesque author metadata conflict

`registry/A/works.jsonl` W032 and reading E116 attribute the Spring 2018 ILA
entry “Grotesque” to Claudio Rozzoni alone, following publisher card
https://lexicon.mimesisjournals.com/international_lexicon_of_aesthetics_item_detail.php?item_id=30.
That card’s PDF link and publisher card item 21 lead to the same DOI
10.7413/18258630014 and the same PDF,
https://lexicon.mimesisjournals.com/archive/2018/spring/Grotesque.pdf.
Two researchers independently inspected its first page, which credits
Maddalena Mazzocut-Mis **and** Claudio Rozzoni; item 21 and the University of
Milan catalogue https://air.unimi.it/handle/2434/573711 also list both.
Please resolve this publisher metadata conflict through the owning author and
source correction route and refresh affected projections, preserving evidence
of the single-author card. The opening etymological wording begins with a
fragment, which also needs attention when selecting a whole sentence.

## Independent witnesses in the same language

For Lovecraft `supernatural-horror-in-literature`, the existing unaccepted
Spanish Torres-Scott witness has its own source, candidate and rights history.
A different complete translation of both I p24a and I p24b by Jorge Velazco
appears in the UNAM journal facsimile
https://www.revistadelauniversidad.mx/downloads/577ea1b6-73e4-4ca2-bab6-d8962e353864/rum-FEB.1975-art%C3%ADculos-el-miedo-a-lo-sobrenatural-en-la-literatura.pdf
(PDF1 credits translator; PDF2 contains both places, independently seen by two
readers). Its printed page and rights remain unverified, and `dovetailing of a
plot` becomes `desenlace de una trama`, requiring explicit alignment review.
The current `witness-open` refuses a second `es.json`, and `witness-candidate`
changes the existing witness and clears its review; extension is for the same
edition and non-overlapping places. Please provide an owner-approved route for
multiple same-language witnesses with separate identity, source provenance,
rights and reviews, or a history-preserving replacement route. Preserve the
Torres-Scott witness and review history; neither candidate is accepted here.

## Curwen et al.: subjective ratings and the performance comparison

`registry/B/readings.jsonl` row `A-I051` attributes stronger sensorimotor
responses in music-colour synaesthetes to expressive performance compared
with neutral performance. In the publisher's final article,
https://link.springer.com/article/10.1007/s00426-023-01856-2, the
synaesthete-only analysis on p. 357 reports **ratings** and compares two human
performances with a deadpan electronic performance; it does not isolate
expressivity from whether a person performed. The authors acknowledge this
limitation on p. 359. In the combined analysis, group and interaction effects
were not significant. Please review the source claim and distinguish subjective
ratings and the actual comparison from a separately established causal effect
or measured motor activity. The association with embodied recognition is an
interpretation, not a demonstrated unique mechanism. The 29 synaesthetes were
self-reported; the authors note independent verification was not performed.

## Preserve an earlier cut when changing the source of an unaccepted place

The local `albert-camus.nobel-banquet-speech` packet has two French places cut
from the official Nobel HTML. A later institutional republication, the 2018
French ministry report https://www.enseignementsup-recherche.gouv.fr/sites/default/files/imported_files/documents/Rapport_885815.pdf,
provides both sentences and context on pp. 37–38 and explicitly cites *Les Prix
Nobel en 1957* (1958). Two readers inspected these images. The report is a
later typeset republication, not a scan of the 1958 book, and uses straight
apostrophes where the Nobel HTML uses typographic ones.

The existing `cut` overwrites a place's text and transcription pointer without
recording the previous cut as an event; `import places` replaces the file, and
`reopen` applies only to accepted packets. Please provide a supported route to
change the source of an unaccepted cut while preserving its prior places and
evidence state, recording the new edition and source-bound transcription, and
requiring renewed comparison and independent review. We have retained the
existing Nobel cuts and the newly derived report evidence without substituting
one for the other. Translation research and rights, including Mexico, remain
open; the packet is blocked and unaccepted.

## Translator evidence from a university and the signed source

The local Spanish witness for `gian-carlo-rota.the-phenomenology-of-mathematical-beauty`
uses a translation signed on both PDF pages by A. Martín and A. Villaveces.
Andrés Villaveces hosts the very PDF from his own page
https://avillavecesn.net/about/philosophy-and-other-stuff/traducciones-de-articulos-de-filosofia-y-matematica/;
the National University of Colombia identifies him as a mathematics professor
at https://ciencias.bogota.unal.edu.co/docente/villaveces-nino-andres/.
The signed source and university profile support identity and publication, but
`witness-person-source` rejects these domains because the trusted-reference
list contains neither. The other translator's identity and both people's dates
still need independent evidence; no death or public-domain conclusion follows.
Please consider an evidence-reviewed route for authoritative institutional or
translator-provided sources when an appropriate authority record is unavailable,
without weakening identity checks or substituting a generic domain allowlist for
actual review. The witness remains unaccepted and its rights remain open.

A further identity check found Wikidata Q102163132 associates this mathematician
with GND 1173293833 and a 1978 birth year. His own university-hosted CV
https://www.math.cmu.edu/users/villavec/anviespJuly2002.html records a 1996
mathematics PhD; a same-name epidemiologist also exists. The chronology and
record linkage warrant investigation, not an automatic conclusion that the
birth date is correct or that the people are identical. Please preserve this
conflict and avoid importing the date solely to satisfy the gate.
