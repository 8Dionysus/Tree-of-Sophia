# Ancient direction: bounded ancient death dates

Vitruvius (`Q47163`) has a Wikidata death claim circa 15 BCE. `entity_year`
returns `None` for its approximation qualifier, and `public_domain_by_dates`
therefore cannot establish public domain in Russia or the EU even for Rose's
1899 edition (editor Q87564, died 1916). The maker correctly refused to record
an invented exact year; the packet is currently blocked with this evidence.

The line needs a sourced upper bound or another explicit, independently
reviewable way to establish that an ancient author died before the applicable
cutoffs, without converting an approximate date into a fabricated exact year.
The evidence and rights wording must retain the uncertainty, and the gate must
verify the bound as well as every later editor and translator. This is a line
contract change; ancient owns script folds only.

## Attributed source with unidentified translator

The John of Damascus packet located a short Spanish quotation in the Vatican's
2009 audience and checked the PDF page, but that publication does not name the
translator. `witness-gate` requires a named translator, so the maker cannot
record the source faithfully without inventing an identity. The publisher,
place, page and observed absence of a translator are known; the individual
translator and its death date are not. See the packet's `blocked.json` and
its search evidence for exact links. Chinese and other searches are incomplete.

The line needs an explicit, independently reviewed representation of an
unidentified translation hand for a short quotation from a lawful, attributed
source. It must not infer public domain, identify the hand from silence, or
weaken the citation and jurisdiction-specific review requirements.

## Transcription derived from a source PDF

The Kenko packet has an exact Spanish quotation in the publisher Siruela's
PDF preview and a Russian translation in the Institute of Oriental Manuscripts'
PDF. `witness-fetch` records the original PDF bytes, but `witness-cut` reads
those bytes as text and cannot extract the passage. Substituting extracted text
under the PDF URL would misrepresent the fetched bytes. The packet's
`blocked.json` records the publications and locations; searches for other
languages remain incomplete.

The line needs a provenance-preserving way to bind extracted text and the
independently inspected page to the original PDF bytes, or an exact-edition
machine-readable transcription with its own truthful source. Such extraction
must not itself establish fidelity, translation alignment or quotation rights.

Independent image review has the same gap even when the PDF already has a
searchable text layer: in `bhatta-nayaka.hrdayadarpana`, the second reader
found that the previously recorded page image for Sheldon Pollock's
[university-hosted article](https://www.columbia.edu/cu/mesaas/faculty/directory/pollock_pub/pollock_What%20was%20Bhatta%20Nayaka%20Saying.pdf),
p. 163, now returns HTTP 410, and `witness-image` cannot register the PDF as
a page image. Please allow each reader to generate and register the selected
page image from independently fetched, digest-verified PDF bytes, with the
page number, render method, resulting image digest and separate reader
identity preserved. A successful render is evidence of an image, not an
independent reading, textual acceptance or permission to quote.

## Anonymous ancient author

The author of *On the Sublime* is unknown, according to the Cambridge
manuscript catalogue linked in the Longinus packet's `blocked.json`; the
1907 editor's death date is recorded separately. An author entity without an
integer death year cannot pass the current public-domain-by-dates route. This
needs an explicit, sourced and jurisdiction-specific route for an anonymous
ancient work where a reliable historical witness establishes an appropriate
upper bound. It must retain the author's anonymity, account for later textual
contributors and avoid inventing a year or presuming all editions are free.

## Mahima Bhatta identity and unknown death

The Vyaktiviveka maker located a possible author entity Q15140044, but the
layer's `mahima-bhatta` identity remains unresolved; its English label differs
from the layer label, and the kit cannot supply alternative names for an item
without supplying a fabricated exact death year. Open Library's author record
https://openlibrary.org/authors/OL13268938A identifies Mahimabhatta as active
in the eleventh century and lists *Vyaktiviveka*; it is evidence for review,
not by itself proof that this is Wikidata Q15140044. The packet's
`blocked.json` has the searches and distinctions. Please resolve the identity
through the line's source route and preserve uncertain dates. The recent 1964
edition has an editor whose independent contribution and rights also need
separate assessment; ancient authorship alone does not free that edition.

## Legacy Arabic encoding and PDF licence evidence

For al-Farabi's *Kitab al-shiʿr*, the publisher-served Özpilavcı (2026)
critical edition is a PDF whose first page visibly states CC BY-NC 4.0; the
publisher's article API also returns that licence URL. The kit's licence
check searches raw PDF bytes for the URL and does not establish the visible
statement. The edition is not public domain; attribution, noncommercial scope,
third-party material and any jurisdiction-specific quotation basis remain
subject to independent review. The exact source, PDF digest, first page and
printed p. 48 are recorded in the packet's `blocked.json`.

A separate Arabic quotation at https://www.ahewar.org/debat/show.art.asp?aid=266761
is served as Windows-1256, while the transcription path assumes UTF-8 and
inserts replacement characters. It is a separate edition whose rights and
alignment still require review. The line needs source-byte-preserving handling
of declared encodings and verifiable page or publisher-API licence evidence;
converting bytes and claiming they were fetched unchanged is not a solution.

## A Latin sentence beginning in lowercase

In Mayhoff's 1897 Pliny XXXV.145, a period on the printed page precedes the
lowercase opening `illud`; the maker and a second reader observed the page
https://archive.org/details/cplinisecundina19plingoog/page/n299/mode/1up .
The kit and the shared whole-sentence helper reject it solely on initial case.
Another edition has an uppercase opening and is being evaluated separately.

Please support such a source-verified lowercase Latin sentence in a way that
uses the actual language and preserves the normal capital-initial check for
modern translations; the source text and independent page reading still need to
establish the boundary. The call from `plant.mjs` is owned by the line. A
blanket exemption for every Latin-script translation would weaken the check.

## A printed footnote after a full stop

In Kirchmann's German *On the Soul* (1871), printed p. 149,
https://archive.org/details/aristotelesdrei00arisgoog/page/n161/mode/1up ,
a full stop is followed by the superscript footnote marker `220)` and then a
new sentence. The maker's two OCR witnesses preserve or corrupt that marker;
`witness-cut` rejects the next sentence as opening inside the previous one.
The operator also inspected the actual page. The source-page review is still
needed for the whole translation and its alignment.

Please let the transcription boundary check recognize a clearly identified
trailing footnote marker after sentence punctuation without treating arbitrary
words as footnotes or weakening the whole-sentence rule. Preserve the original
source bytes and the independent page-reading requirement. Other language
searches are incomplete; this is not a missing-translation finding.

## Repairing provisional witness participants

In the Pliny packet, the English witness was opened with three preliminary
string-valued participant names without evidence; `witness-person` then added
the same author and translators with QIDs and fetched evidence, leaving the
original unsupported entries in place. The gate correctly rejects those
entries, while `witness-info` protects persons and the witness commands offer
no removal or replacement. See the packet's `blocked.json` and `witnesses/en`
for the exact records. The prepared English text, page images and proper person
evidence should be retained.

Please provide a supported, audited way to remove or replace an erroneous
provisional witness participant, invalidating the second review as needed.
Do not silently equate names or suppress unsupported participants; the maker's
error and every identity still require review.

## Preserve existing reader logs when resuming a line

On 27 November the `aristotle.de-anima` output directory already contained
`01-maker.jsonl` and `01-maker.md`, while its `state.json` had no recorded
sessions. `drive.py` chooses the next filename from `len(sessions) + 1` and
opens the JSONL with mode `w`. A retake consequently overwrote the earlier
`01-maker.jsonl`; the old final message and the directed continuation's
JSONL and message remain. The current session is writing to the same name,
so the previous event log cannot be inferred from it.

Please make allocation of reader log and final-message names collision-safe
against files already present, even when state is missing, stale, or an
interrupted reader has not yet been recorded. Preserve existing evidence and
concurrent readers; report a failure instead of overwriting. A new output
directory is the interim workaround, not a recovery of the lost log.

## Pliny witness: repair unsupported legacy participants

On fresh main `d5471497`, the Pliny retake confirmed that
`witness-person-remove` requires a QID. The three original English witness
participant records are dictionaries with string-valued `name` and no QIDs, while independently sourced
structured participants were subsequently added alongside them. The supported
command cannot select the unsupported records, so the witness gate still
fails. Please provide an auditable correction for these exact pre-existing
records without deleting the evidenced participants or changing the source
witness. The packet also reports a separate imprecise-death-date mismatch and
an English two-page image binding to resolve; Spanish and other translations
remain unfinished.

After line #517, `witness-person-remove-legacy` selects a person record that
is itself a string; it does not select these dictionaries. The earlier phrase
“participant records are strings” was imprecise: the values of their `name`
fields are strings. Each record also retains its role, stated death year and
source, but lacks the fetched evidence required by the gate. The three
independently evidenced QID records remain alongside them. Please support an
exact, auditable selection of an unsupported record without a QID, preserving
the removed dictionary and reason and invalidating review. Do not remove the
evidenced records or infer identity merely from matching names.

The separate two-page maker binding has now been recorded with
`witness-add-page`: the printed transition is after “For in such” on p. 280,
continuing “works as these” on p. 281. The offline maker gate no longer reports
missing page coverage; it still reports three unsupported hands. Both pages
and all text still need an independent second reading before acceptance.

## A translation-source block and original-language OCR

The `aristotle.de-anima` retake verified that the footnote boundary is fixed:
the English and German witness maker gates now pass. Russian, Spanish and
Chinese witness searches remain incomplete. A `sources` block explaining
that those translation pages have not been established was rejected because
the packet has page-indexed OCR of its Greek original. The check in
`gate` applies to any OCR scan without considering which language the
blocked source must supply. Original Greek OCR cannot provide a translated
witness. The maker recorded a `kit` block with the exact reproduction; the
blocked state does not claim that any translation is absent.

Please distinguish a missing original transcription, where the OCR fallback
is appropriate, from an identified translation-source obstacle. Preserve the
requirement for an actual documented search and do not turn incomplete search
into a finding of absence.

## Sourced ancient author bounds in translation witnesses

For Pseudo-Longinus, the fresh retake confirmed that `person --died-before`
can represent an anonymous original author with a sourced bound. Translation
witnesses also record the original author, but `witness-person-source` only
accepts an exact `--died` year, and `witness-person` cannot recover a usable
bound from the anonymous Wikidata identity. Please support the same sourced,
uncertainty-preserving bound and anonymity in the translation-witness route,
with independently reviewable evidence and all translator/editor rights kept
separate. The available alternative of quotation or licence still needs
assessment for the actual passages; this request asserts neither public
domain for an edition nor absence of other sources.

## Original text transcribed directly from a printed page

For the butterfly dream in the Zhuangzi packet, a dated 1445 printing of
Lin Xiyi's *Nanhua zhenjing kouyi* is available as page 57 of the copy
recorded at https://commons.wikimedia.org/wiki/Special:Redirect/page/201074579.
The print reads 翔翔 where a separately sourced Wikisource transcription
reads 栩栩, and the scanned edition also varies 胡蝶/蝴蝶. The maker has
visually located the passage, but has not completed a character-by-character
reading or established all contributors' rights. The separately acquired
transcription cannot be claimed as this printing without an explicit collation.

The current original `cut` route requires a fetched machine-readable source or
page-indexed OCR, and `witness-transcribe-page` records a translation witness
with translator requirements. Please provide an auditable original-language
page transcription route, recording the exact page image, the transcriber's
identity, any editorial punctuation, and an independent second reader;
retain the source and edition distinction. Alternatively, a documented way to
collate an existing transcription against a different printing must preserve
both sources and each correction. A transcription or scan alone establishes
neither a verified reading nor the contributors' rights.

## Independent image of a lawful web edition

The Sophocles *Antigone* packet has identified an authorized electronic
edition at https://yunqi.qq.com/read/25912987/5; its
https://yunqi.qq.com/detail/25912987 catalogue names the translator, publisher
and the digital rights provider's authorization. Both short prologue passages
are visible in the HTML chapter. The edition does not show print pagination,
but chapter 5 is an exact structural locator; the maker fetched the HTML through
the kit and has not claimed to inspect a printed page.

`witness-cut` still requires a registered page image. `witness-image` can
record an image URL and optional supplied image bytes, but does not represent
a browser screenshot as a derivative of an independently visited HTML URL:
using the HTML URL as if it delivered those image bytes would obscure their
origin. Please provide a verifiable route for recording a browser-rendered
page screenshot or other independently inspectable visual evidence of an
unpaginated lawful electronic edition, with source URL, capture time and
method, image digest and separate maker/second-reader evidence. This should
not turn a screenshot into proof of authority, text accuracy, equivalence,
or permission to quote; the reader must still inspect the page and assess
rights in each jurisdiction.

## Modern translator identified by library and contemporary review

For Kenkō's *Tsurezuregusa* §137, the publisher-hosted journal article
https://clc.shisu.edu.cn/CN/article/downloadArticleFile.do?attachType=PDF&id=35
credits its Chinese quotation to 王新禧 in its note on printed p. 138 and
shows all three selected sentences on p. 145. CiNii's authority record
https://ci.nii.ac.jp/author/DA17317409 identifies that translator and his
2011 translation of *Tsurezuregusa* and *Hōjōki*; the contemporary review
https://wyb.chinawriter.com.cn/Pad/content/201202/01/content33096.html
identifies him as a gardener under 30 when that edition appeared. The
article cites a 2016 edition; neither source establishes its exact page or
proves identity of every word with the 2011 edition. A current, identifiable
translator's works cannot be treated as public domain on the strength of the
ancient author's date.

`witness-person-source` rejects CiNii and the journal review's domain, while
no confidently matched Wikidata identity has been found. Please support an
auditable, bounded identification and rights assessment for a named living or
recent translator, backed by suitable national library authority and primary
bibliographic evidence, without requiring an invented exact date or an
unverified QID. The review must retain source URLs and the distinction between
bibliographic identity, corroborated age, present-day status and any legal
basis. A short-quotation assessment remains specific to the actual three
sentences and independently reviewed use; this request does not itself admit
or license them. The separate PDF-derivative evidence gap also remains.

## Exclusive death-year bound from a Julian Wikidata claim

For the English witness of Kenkō's *Tsurezuregusa*, Wikidata Q372772 gives
P570 in Julian 1350 with year precision. `death_bound` correctly widens the
latest possible Gregorian calendar year to 1351, but `witness-person
--bounded` stores that inclusive latest year as `died_before: 1351`. The
second-reader instructions require evidence that death happened **before**
the recorded year; a death in January 1351 is not before 1351. The online and
offline gates nevertheless report open after the review. The same field is
used by original-person handling, and Vitruvius has also been represented
through a computed bound; please audit both routes and existing readers.

Please make the semantics explicit and consistent: either record the strict
exclusive bound 1352, or use an accurately named inclusive-latest-year
representation everywhere. Preserve the Julian calendar, precision and
original claim evidence; update review and acceptance invalidation as needed.
The distinction does not change the public-domain conclusion for this ancient
hand, but a gate must not accept a statement stronger than its evidence. This
request is separate from the modern translator's own quotation-rights review.

## Independently retrieved image, different rendering digest

In `gaius-plinius-secundus.naturalis-historia`, Huerta 1629 p. 652, the maker's image for IA n669 has SHA-256 `b606a3641ff30277cd5d68206b9b400a4e4ac508c8d18ebe30d429b0ac2df670`. A second reader independently retrieved and inspected that same numbered page through IA's JP2-to-JPEG route; its JPEG has SHA-256 `9b3df1e10ab3492b3ba24d9c5a228d59ccc38e625f7808c9d09de0f97aacc1f5`. The images have different renderings, not equal bytes. The reader also inspected a cached larger page image and reported a textual error, so this is not an acceptance request.

`witness-gate --second` requires the second image to have exactly the maker's digest and URL, which rejects this independent rendering even when the same archival leaf can be examined. Please assess a supported way to retain each reader's actual image, digest and retrieval provenance and explicitly assess their page identity, while keeping the original maker's page and text revision binding. It should not assume that two differently rendered images are equivalent merely because their URLs or leaf numbers match, or relax text, rights, and independent review checks. A route to refetch the exact maker bytes, if available and independently reproducible, may also resolve this individual case. The reader's report and packet retain the actual evidence; the witness remains unaccepted.

## Bekker line ranges and preserving a witness correction

For `aristotle.problemata`, Forster's `XXX.1 p953a` and `XXX.1 p954b` each occupy a single image (IA leaves n326 and n331). The witness page labels also contain the Bekker line ranges `10–14` and `21–28`. The current witness gate treats those numbers as printed page ranges and requires an image for every intervening page, although these are lines on one leaf. Please distinguish a structured line locator from an actual printed-page range without weakening coverage of real multipage quotations.

The existing witness includes the page-verified OCR correction `atra- 25 bilious` → `atrabilious`. `witness-cut` and `witness-cut-candidate` replace the place record, so recutting with a different address would discard its previous cut and correction history. Please provide a supported address correction or migration that retains the complete predecessor and its corrections, records the relation to the new record, binds the real images and invalidates stale review as needed. Until then the existing witness remains unchanged and unaccepted; dates, rights and independent review remain separate requirements.

## Unknown original author and historical attribution

For `pseudo-longinus.peri-hypsous`, the original author's identity is disputed. The [Basel edition](https://www.ub.unibas.ch/cmsdata/spezialkataloge/gg/images/gg0233_001_tit.jpg) names Dionysius Longinus; its title and [1554 dedication](https://www.ub.unibas.ch/cmsdata/spezialkataloge/gg/images/gg0233_002_vor.jpg) support an early named edition, not an observed anonymous first publication. A historic attribution is not proof of authorship, an authorial pseudonym, lawful initial disclosure, or a death date. The named modern translator and the editor of a particular Greek text are separate contributors.

The existing `witness-anonymous` route describes an anonymously published translation and cannot honestly represent this unknown original author. Please assess a source-backed representation of disputed or unknown original authorship and, where evidence permits, the relevant publication and jurisdiction-specific rights assessments, each with independent review. Alternatively, consider how a justified conservative historical death bound recorded for the original contributor can be carried into the witness without inventing a precise year. Keep the gate closed when the necessary facts or legal basis are not established; do not transfer an old original's status to a later translation, editorial text, or scan.

## Видимое различие перевода

`aristotle.de-anima` III.3 p122b: у Снегирёва 1885 на с. 78 финальные δεινὰ ἢ θαρραλέα переданы как «страшнаго и ужаснаго», хотя ранее в том же предложении отдельно есть «возбуждающим смелость». Это проверено двумя читателями по Hicks, с. 122, и Снегирёву, с. 78. Это историческое расхождение, а не опечатка для молчаливого исправления.

В witness JSON поле `places[loc].alignment` прямо фиксирует различие, однако в `plant.mjs` после #534 это поле не проецируется в место `fragments`: туда проходят текст, ссылки, адреса, выходные данные и обоснование цитаты. Пока не найден пользовательский канал, показывающий это различие возле перевода. Пожалуйста, предложить владельческий маршрут для проверенной, локализованной и видимой оговорки о существенном расхождении перевода с оригиналом, либо явно документировать существующий; не маскировать расхождение в тексте свидетеля и не смешивать его с лицензией. До появления подходящего отображения или замены переводом Попова/Иткина 1976 с проверенными правами данное место не принимаем. Это конкретный запрос без принятия свидетеля.

## Старые словари участников в свидетельстве Плиния — ответ линии #561

В `gaius-plinius-secundus.naturalis-historia/witnesses/en.json` три старых неподтверждённых словаря участников существуют рядом с отдельными документированными QID-записями. В #561 появились `witness-person-list-unsupported` и `witness-person-remove-unsupported`: последняя выбирает конкретный неподтверждённый словарь по digest, сохраняет удалённую запись и предыдущее review и не затрагивает QID или evidence-записи. Это отвечает на прежний запрос; после обновления своего checkout применим команды к трём конкретным записям и независимо проверим участников и права. Никаких неподтверждённых старых записей вручную не удаляли.

## Традиционный источник и zh-Hans

Пакет Aristotle De anima: Chen Fei-ting, «亞里斯多德論構想力», 2018, печ. с. 56–57, издательский PDF SHA-256 ca4453460de89b55651a35aab12f70cc1e50e4c2fe856ab8694fa687a5d52f27, содержит точный human translation второго выбранного места, напечатанный традиционными знаками. Интерфейс требует zh-Hans; допустимый традиционный исходный текст, точная трекинговая нормализация в упрощённую письменность, независимая сверка обоих и локальных вариантов должны оставаться разными слоями. В текущем kit `_HAN_VARIANTS` — частичная таблица исключительно для сравнения, а не преобразование всего текста. Нельзя объявить традиционную строку zh-Hans или скрыть замену знаков.

Нужен предусмотренный владельцем маршрут: хранить оригинальные точно считанные фразы, фиксировать конкретную версию и правила обратимо проверяемой/отслеживаемой нормализации, давать читателю увидеть и проверить каждое изменённое соответствие и контекст, по-прежнему применять территориальную оценку и авторство. Поскольку соответствие традиционных и упрощённых иероглифов не всегда взаимно однозначно, простое посимвольное сопоставление с универсальной гарантией недопустимо. Источник Chen — охраняемая статья, PDF copy:no; оценка допустимого использования и соблюдение ограничений являются отдельным условием. Это предложение после конкретной найденной потребности, не изменение kit, не принятый witness и не заявка на обход PDF-ограничения. Маршрут проверен по kit после #534.

Проверка версии kit после #534: `_HAN_VARIANTS` по-прежнему ограничена небольшой таблицей для `key(..., script='zh')`; команды транскрипции специального пути традиционный → zh-Hans с фиксацией изменённых знаков не содержат. Нормализация русской орфографии в witness — отдельная реализация и не подтверждает наличие китайского пути.

## Граница года издания при расходящихся каталогах

В `aristotle.de-anima/witnesses/es.json` выбран скан Azcárate, *Obras de Aristóteles*, т. IV; просмотренные титулы года не называют. [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Obras_de_Arist%C3%B3teles_-_Tomo_IV.djvu) указывает 1874, [каталог UCM](https://patrimoniodigital.ucm.es/s/grabadosdioscorides/item/446169) — диапазон 1872–1875, другая каталожная запись — 1875. Каталоги относят том к XIX веку, но выбор точного года без первичного разрешения противоречия был бы вымыслом. В `witness.year` честно записано null. [Датированные газетные сообщения](https://filosofia.org/ave/001/a163.htm) в современной транскрипции относят выход первого тома психологии к периоду до 16 января 1874; сами факсимиле не просмотрены, а тождество конкретного скана первому тиражу ещё не установлено.

Текущий `public_domain_by_dates` для США принимает только точный integer год публикации; поэтому честная неопределённость даты в пределах каталожных свидетельств не может быть выражена как проверенный верхний предел. Возможный маршрут владельца: источник и независимо проверенный консервативный верхний предел публикации именно данного тома с явной семантикой и bound evidence, не подменяющий год издания и не снимающий обязанность проверять права конкретной редакции и её участников. Само свидетельство надо ещё проверить и связать с конкретным экземпляром; запись США и приёмка пока не выполнялись.
# Чжуан-цзы: перенос существующего места на собственную транскрипцию по листу

`transcribe-original-page` позволяет записать авторское чтение скана с происхождением и независимой проверкой, но отклоняет место, уже существующее в `places.json` или `evidence.json`. В пакете `zhuangzi.zhuangzi` `II p39` уже привязано к другому изданию; корректная транскрипция листа 正統道藏 1445 (`dao57.jpg`) должна иметь именно свою привязку и не может быть подменена старым источником. Создание параллельного места тем же фрагментом даёт дубль и оставляет старые ссылки на прежнем чтении.

Нужен штатный сохраняющий историю маршрут замены существующего непринимаемого места: явно сохранить старый place и evidence, записать новый image-bound human-page с тем же идентификатором, сбросить сравнения и независимое review и повторно проверить привязанные трактовки, права и места переводов. Не утверждается, что перенос уже выполнен или что любые два издания тождественны. Предыдущая независимая сверка листа и ограничения в `ancient-zhuangzi-1445-20261127/maker.md`, пакет не менялся.

## Ответ на адреса строк Беккера

Для English `aristotle.problemata` маршрут `witness-address-correct` уже позволяет отдельно записать страницу 953a/954b и структурные диапазоны строк. На актуальном kit этот маршрут применён, предыдущее свидетельство и OCR correction сохранены; независимый читатель сверил оба листа, адреса и исправление, false page-range gate исчез. Запрос о самом разделении и сохранении поправки выполнен. Права РФ/ЕС и сомнение в авторстве корпуса остаются отдельными вопросами; witness не принят.

# Отзыв неподтверждённого правового основания свидетеля

В `aristotle.problemata/witnesses/en.json` для РФ и ЕС ранее записан `basis: public-domain` с обоснованием только по смерти переводчика Forster в 1950. Независимое чтение предисловия этого издания обнаружило, что editor W. D. Ross (ум. 1971) не только прочёл корректуру, но предложил содержательные улучшения во многих местах. Его статус применительно к двум фрагментам и применимое право не установлены; безусловный вывод только по Forster недостаточен. Текущий gate корректно закрыт, но прежнее утверждение остаётся в JSON.

`witness-rights` требует выбрать одно из пяти конкретных оснований и не предоставляет pending/withdraw; выбирать другую категорию без доказательств нельзя. Просьба владельцу линии рассмотреть штатный отзыв неподтверждённой записи права с сохранением предыдущих bytes/digest, причины и review, сбросом зависимых оценок и удержанием gate до нового доказанного основания. Это запрос на точную историю и честный открытый вопрос, не утверждение что Росс обязательно соавтор или что короткая цитата запрещена. Evidence: `ancient-problemata-en-second-20261202/report.md`.

# Ссылка лицензии как PDF-аннотация

Для немецкого witness `xie-he.gu-huapin-lu`, `obert.pdf`, издательский PDF SHA-256 `3bc56e5c71302a3b856f650405769f82cc7bb93bba11424958919219b11db4a9` содержит на каждой странице значок CC BY с активной URI-аннотацией `https://creativecommons.org/licenses/by/4.0/`. Лично проверено `pdfinfo -url .../obert.pdf` и изображениями с.449–453; независимое чтение и источник — `ancient-xie-he-de-independent-20261202/report.md`. Обозначение Open Access и CC BY видимо в PDF, а версия 4.0 содержится в ссылке аннотации, не в обычном извлечённом тексте.

Команда `licence ... obert.pdf https://creativecommons.org/licenses/by/4.0/ ... --language de` ответила `source changed or does not contain the licence URL`: `source_names_licence` ищет URL в сырых байтах либо извлечённом тексте, но ссылка находится в сжатой PDF-аннотации. Просьба владельцу линии рассмотреть вычисляемую проверку URI-аннотаций точных байтов PDF (например, документированным парсером Poppler), с сохранением source digest и независимым review. Не переписывать PDF, не добавлять URL в чужой текст и не приравнивать один значок к правам всех участников: источник древнего текста, авторство перевода, объём лицензии и фактическое использование проверяются отдельно.

# Многократный рендер независимо полученного PDF

В немецком свидетельстве Xie He обе цитаты охватывают физические страницы 19–23 точного PDF издателя `obert.pdf` (SHA-256 `3bc56e5c71302a3b856f650405769f82cc7bb93bba11424958919219b11db4a9`). Второй читатель самостоятельно получил такой PDF и просмотрел все пять страниц (`ancient-xie-he-de-second-20261202/report.md`). Штатный `pdf-page ... --by second` для страницы 19 независимо снова получил совпадающие байты, привязал источник и записал рендер; четыре следующих запроса к тому же URL вернули HTTP 403, поэтому формальный review всех страниц не записан.

Просьба рассмотреть маршрут, в котором один факт независимого получения точного PDF, уже записанный и связанный с reader, URL, SHA и датой, может при неизменных локальных байтах использоваться для последующих воспроизводимых рендеров других страниц того же PDF тем же вторым читателем. Каждый рендер должен сохранять физическую страницу, инструмент и его версию, digest, а gate — проверять исходный независимый receipt, весь набор страниц и самостоятельный page review. Не подменять источник, не копировать maker image как second и не обходить 403: в данном случае совпадение полного PDF уже действительно получено, но существующая команда требует сетевого получения заново для каждого листа.

# Независимая оценка границы смерти без QID

В `john-of-damascus.the-fount-of-wisdom` maker использовал штатный `person ... author --name 'John of Damascus' --source https://en.wikipedia.org/wiki/John_of_Damascus --died-before 787 --bound-note ...`. Источник говорит о Втором Никейском соборе 787 года как о состоявшемся спустя десятилетия после смерти; BAdW отдельно отмечает смерть после 749 и отсутствие современных биографических источников. Независимый читатель изучил источник и область неопределённости (`ancient-damascus-fount-author-bound-second-20261202/report.md`), но `person-bound-review ... author Q51884 ...` отказал: source-named запись имеет `died_before`, `death_bound` и `identity_evidence`, но не имеет поля `qid`; команда выбирает только по `p.qid`.

При этом `original_bound_problems` для записи без `qid` и без `bound_reference` возвращает пустой список, и `gate --second` не требует независимой оценки этой границы. Тем самым вычисленные права могут выглядеть готовыми до обязательного review. История конкретной записи сохранена вне пакета как `evidence-bound-before-withdraw.json`; через kit автор возвращён к бездатной записи, поэтому РФ/ЕС опять закрыты. Формальный bound-review не был записан, acceptance не выполнялся.

Просьба к владельцу линии: рассмотреть единый source-bound маршрут для исходного участника без QID с сохранением точных source bytes/digest, bound, объяснения и версии записи; адресуемое независимое review по стабильному идентификатору или digest и fail-closed при отсутствии либо устаревании такого review. Существующие QID-bound маршруты и прежние свидетельства сохранить; не считать имя или повторный fetch доказательством тождества без проверки. Речь о независимом подтверждении границы, а не автоматическом принятии прав всех редакторов и переводчиков.
### Human-page quotation boundary across two printed pages — Pliny Russian candidate

`gaius-plinius-secundus.naturalis-historia`, ru witness `XXXV.145 p56`: IPhRAS journal PDF of Hume's essay, printed pp. 72–73, contains a Russian Taronian quotation embedded in Hume's sentence. The maker transcribed it from both page images through `witness-transcribe-page` plus `witness-add-page`; on p. 73 the quotation closes with `угасла» (см. прим. 4).` The period belongs to the enclosing sentence after the parenthetical note, so adding a period inside the quotation would alter the source. The PDF has no useful text layer. `witness-sentence-boundary` currently requires `place.source` and exact text+suffix in a fetched transcription (`cmd_witness_sentence_boundary`, `witness_boundary_problems`) and ties the boundary to the first page; the human-page route has no `place.source`, and this boundary occurs on the second image.

Could the line owner provide a fail-closed, independently reviewed route for a printed suffix personally transcribed from the exact final page of a multi-page human transcription? Preserve the quoted words separately from the suffix, bind both readers' final-page image hashes and every page/span, invalidate stale reviews and test altered suffix/image and missing review. This is a source-boundary need only: the independent reader reports an interpretive difference in the Russian translation; no alignment yes, lawful publication, Mexico assessment, or acceptance follows automatically. Direct 1994 p.107 remains unseen. Research: `ancient-pliny-ru-search-20261128/report.md` and `ancient-pliny-ru-second-20261202/report.md`.
### B:B-I018: distinguish the subject of a secondary reading from its actual source

The register row B-I018 (row 38) and `layer/readings.json` name `aristotle.poetics` as the work under discussion, with `basis: secondary` and `source: B:B-S024`. B-S024 is Bywater's *1909 commentary*; his printed p. 152 was independently inspected by two readers. Its claim about the article and a family of disturbing emotions is Bywater's interpretation, not a passage that Aristotle himself states. The next paragraph explicitly favours physiological over religious interpretation. See `ancient-bywater-katharsis-20261128/report.md` and `ancient-bywater-katharsis-independent-20261202/report.md`.

Please determine the existing owner-correct route for representing the distinct commentary work, Bywater as speaker and `B:B-I018` as its register provenance while retaining Aristotle's Poetics as its subject and preserving the original row. Current `kit open` and register-ground checks require a reading keyed to the packet's work; no safe reassignment command was established. Do not plant a commentary passage as Aristotle's own words or silently rewrite the register. This source/attribution issue is separate from independent transcription, legal rights and five-language searches.

### Successor maker retiring an unaccepted translation witness

`aristotle.de-anima` RU has an unaccepted Snegirev witness made by `codex-01a22092-ancient-ru`; its independent review identified a real semantic error in the image comparison (the frightening/encouraging alternatives become two frightening alternatives). A newly inspected IPhRAS 1976 scan, p.430, gives a different Popov/Itkin candidate, with its own limitations and unresolved quotation rights: `ancient-de-anima-ru-itkin-followup-20261202/report.md`. The existing `witness-retire --maker` requires the previous maker's ID and records it as the actor, so a successor cannot truthfully retire the superseded witness without impersonation if that maker is unavailable. This is the same attributable-handoff family noted in NEEDS-empty #569. Please provide a reviewed successor route preserving the old exact witness, source and adverse finding, and explicitly recording both successor and prior maker before a new edition is opened. No new witness, rights or acceptance is asserted by this request.
### Gate loses explicit image identity for a rebound PDF page

In `john-of-damascus.on-holy-images` ES, an existing maker `page2.png` and a later `pdf-page` rendering had the same URL and image SHA, but only the latter had `derived_from` proof. `witness-page-rebind` recorded that rendered image in the place's `image_file`; independent `witness-review` saw the full place and accepted the second reader's separately fetched PDF page. Yet `witness-gate --second` reported `second reader page image is missing`: its call to `second_witness_image` builds a shortened page without `image_file`, so the helper sees two maker candidates with distinct provenance and rejects the ambiguity. See `ancient-damascus-images-es-second-20261202/report.md` for exact independent evidence and hashes.

The local packet can proceed conservatively by `witness-image-withdraw` of the superseded direct image after the explicit rebind: its bytes, record and prior review are retained, and the independent review must be repeated. This does not resolve the underlying gate inconsistency. Please preserve `image_file` when the gate chooses the exact maker proof and add a test with same URL/SHA but different provenance, plus mismatch/ambiguity fail-closed cases. A partial linguistic alignment and unresolved Mexican quotation assessment remain separate and must not become acceptance.
### Sequential overlapping corrections in a Sanskrit original

`mahima-bhatta.vyaktiviveka` original `I p133`, 1964 p.133: an earlier maker correction replaced `भुङ्क्थाः-इत्यादावपि` with the print reading `भुक्था इत्यादावपि`. A later independent reader saw that the printed opening example is inside single quotation marks and has no comma after भक्षय. I personally checked the page and `kit correct` changed `विषं भक्षय, मा चास्य गृहे भुक्था` to `‘विषं भक्षय मा चास्य गृहे भुक्था’`. This inserts a closing mark inside the earlier corrected run. A renewed independent reader confirms the final text; prior review SHA and the exact earlier maker history are preserved. Nevertheless `gate --second` requires the old contiguous `correction.to` in the final text and reports it missing. The two corrections are sequential and each was source-supported; the final text matches the print.

Please support an auditable correction chain, or a separately reviewed supersession of an unaccepted correction, preserving exact predecessor, author, page evidence and all second-reader findings. Verify intermediate states instead of requiring every old result to be a substring of the final text; fail closed on ambiguous, reordered or altered chains. Evidence and hashes are in `ancient-mahima-original-second-20261202/report.md`; the packet remains shut for this and separately for rights and five languages. Do not silently delete history or auto-accept.
