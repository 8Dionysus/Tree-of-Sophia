# The Knower's review folder

The Knower bonsai follows one thought of Nietzsche's — *der Erkennende*, *wir
Erkennenden* — through everything he wrote
([TOS-D-0106](../../../docs/decisions/TOS-D-0106-knower-bonsai-and-the-oeuvre-foundation.md),
[CORE.md](../../CORE.md#a-core-of-a-thought)). Its foundation and the
core of the thought that stands on it are planted from this folder.

| File | What it is |
| --- | --- |
| `edition-contents.json` | the contents of the eKGWB edition as observed: every entry with the edition's category and label, and the page's URL, date, SHA-256 and size. Written by `observe.mjs`; never edited by hand |
| `catalogue.json` | the stand's authored layer: Russian and English titles, the branch each work is placed on with the words of its placement, the categories' names, the rings, the books a work was joined from, and the first-edition route: for each work or such book, the Tree edition, claim of first publication, structure map or stand that holds it |
| `observe.mjs` | reads a saved copy of the contents page and writes `edition-contents.json` |
| `plant.mjs` | writes `bonsai/knower/oeuvre.json`, `chronology.json`, `identities.json` and `addresses/<siglum>.json` from the two files above and the Tree records the route names; `--check` reports a file that differs |
| `forms.mjs` | the lexical criterion of the seed: which words count as the thought's words, in which class |
| `seed-reading.json` | the places of those words in the twenty first editions the Tree maps, in the five first prints of BA and CV (`BA-1893`, `BA-1894`, `CV-1895`, `CV-1896`, `CV-1921`), and in the parts later editions printed first (`MA-I-1886`, `GT-1886`, `M-1887`, `FW-1887`, `BA-1903`), read by a model on the day each witness names (2026-12-22 for JGB, WA, GD and EH, 2026-12-25 for WB, MA-I, IM, FW, AC, NW and the later editions of 1886 and 1887, 2026-12-26 for PHG, WL, BA and CV, 2026-12-24 for the other eight): the unit, the scan page, the word as printed, whether it names knowing or only recognising, and whose voice or which earlier work it quotes; no text of the edition |
| `seed.mjs` | lists the places of the thought's words: anew over the witnesses the stands keep, and from `seed-reading.json` for the mapped first editions, checked against the criterion, the addresses and the structure maps; a reading list, not the core |
| `claims/` | the core as its makers claim it, one file for each circle: the circle's rule, the concept it opens, one conception for each place, the links from later places to earlier ones, and the reason for every place that has no conception ([TOS-D-0115](../../../docs/decisions/TOS-D-0115-core-of-a-thought.md)) |
| `readings/` | the verdicts of readers who read the places and the claims, one file for each reader. A reader does not get the maker's reasons. A `revise` verdict holds the corrected text |
| `thought.mjs` | grows `bonsai/knower/thought.json` from the two above, the seed and the oeuvre: the places of each circle, datings, years, order and admissions are derived; `plant.mjs` runs it |

```sh
curl -sSL -o <dir>/index.html https://www.nietzschesource.org/eKGWB/index
node bonsai/review/knower/observe.mjs contents <dir>/index.html --url https://www.nietzschesource.org/eKGWB/index --observed YYYY-MM-DD
node bonsai/review/knower/plant.mjs
node bonsai/lib/cli.mjs check knower
node bonsai/review/knower/seed.mjs
```

## Sources and their limits

- The contents page (`/eKGWB/index`) is open to automated readers; it carries
  sigla, categories and labels and no text of the works.
- The pages that hold the texts (`/texts/`) are closed to automated readers by
  the site's `robots.txt`. No page there is read or used. The edition's texts are
  licensed CC BY-NC-ND 4.0, and the Tree's rights record
  (`tos.rights.ekgwb.za-i-vorrede-1.v1`) keeps them local.
- The addresses of units come from the first editions the Tree holds — the
  operator's choice of 2026-12-08
  ([TOS-D-0106](../../../docs/decisions/TOS-D-0106-knower-bonsai-and-the-oeuvre-foundation.md));
  the request to Nietzsche Source (the draft
  `ToS/source-witnesses/access-requests/public-ledger/nietzsche-source-ekgwb.access-request.json`)
  is not sent. Which held edition is the first is read from the Tree's claims of
  first publication
  (`ToS/source-witnesses/chronology/friedrich-nietzsche/first-publication/`,
  one file for each batch of claims); a later edition gives no addresses, except
  for the parts it printed first.
- Those parts are a stratum of the work. The edition's own claim names them and
  the earlier editions without them
  ([TOS-D-0111](../../../docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md)),
  and `plant.mjs` lists exactly those units of its map. The route keeps them under
  `strata` in `catalogue.json`. GT has one of 1886, the *Versuch einer
  Selbstkritik*; MA-I has one of 1886, its preface and the epilogue in verse; M has
  one of 1887, its preface; FW has one of 1887; BA has one of 1903, the planned
  introduction. The songs of FW carry titles, so a
  song's unit is its place in the series (`FW-lieder-1` to `FW-lieder-14`); the
  Tree's map holds the titles.
- BA and CV first came out in parts
  ([TOS-D-0114](../../../docs/decisions/TOS-D-0114-works-first-printed-in-parts.md)).
  The route lists the editions that printed them as `prints`, in the order of the
  claim's stages, and `plant.mjs` fails when the two differ. Each print has its own
  witness, date and address file, and the work is dated from the first print to the
  last. A lecture the journal spread over several issues has one unit, addressed in
  the print it began in: `BA-1` stands in the volume of 1893, and its end in that of
  1894. A preface of CV has one unit, named by its title
  (`CV-pathos-der-wahrheit-1`).
- The claim for GM names the first print in words alone ("Naumann first print
  E 40") and no edition record. The stand takes the held Naumann edition of 1887
  as that print because the edition's own claim gives 1887 as the year on its
  title page. This is the stand's inference. The witness names that claim as
  `title_page`, and `plant.mjs` fails when the two years differ.
- The Tree can correct a claim of first publication with a later one, and the
  corrected claim stays as recorded
  ([TOS-D-0113](../../../docs/decisions/TOS-D-0113-corrections-of-first-publication-claims.md)).
  A route names the claim that stands. `plant.mjs` fails when another claim it
  reads corrects the named one, and the stand says which claim was corrected. AC
  is dated this way: the July claim calls the print of 1895 posthumous.
- A chapter of NW without numbers has one unit, the chapter itself
  (`NW-wir-antipoden-1`). The poems of IM carry titles, so a poem's unit is its
  place in the row (`IM-1` to `IM-8`).
- What each work has now:

  | State | Works | What it gives |
  | --- | --- | --- |
  | `mapped` | GT (Fritzsch 1872, and Fritzsch 1886 for the part printed first there), DS (Fritzsch 1873), HL (Fritzsch 1874), SE (Schmeitzner 1874), WB (Schmeitzner 1876), MA-I (Schmeitzner 1878, and Fritzsch 1886 for the parts printed first there), MA-II as its two books VM (Schmeitzner 1879) and WS (Schmeitzner 1880), IM (*Internationale Monatsschrift*, Schmeitzner 1882), M (Schmeitzner 1881, and Fritzsch 1887 for the part printed first there), FW (Schmeitzner 1882, and Fritzsch 1887 for the parts first printed there), JGB (Naumann 1886), GM (Naumann 1887), WA (Naumann 1888), GD (Naumann 1889), AC and NW (Naumann 1895, one volume), PHG and WL (Naumann 1896, one volume), EH (Insel 1908), BA (*Das Magazin für Litteratur* 1893 and 1894, and Naumann 1903 for the introduction), CV (*Die Zukunft* 1895, Naumann 1896, Musarion 1921) | 3246 units from the Tree's structure maps (25 and 7, 12, 10, 8, 11, 638 and 10, 408, 350, 8, 572 and 5, 405 and 59, 299, 78, 12, 139, 63 and 18, 21 and 3, 73, 1 and 5 and 1, 1 and 3 and 1), read by models and by no person; unnumbered pieces open; M skips 306–308 (their page is absent from the mapped scan); FW has the prelude 1–63 and books I–IV, 1–342, from 1882, and the preface 1–4, book V, 343–383, and the songs 1–14 from 1887; GD’s “Sprüche und Pfeile” skips 26–27 (absent) and 28–36 (only on a leaf from another setting) |
  | `stand` | Za-I–Za-IV | the Zarathustra stand keeps the DTA first editions chapter by chapter; part IV's witness is the first public edition of 1891, after a private print of 1885 |
  | `held` | NJ (*Musikalisches Wochenblatt*, 1873), SGT (Basel 1871, private print) | the first print, which carries no numbered sections to map |
  | `later` | none now | a later edition alone gives no addresses, by the operator's answer of 2026-12-08 (first editions only) |

  The other works have no witness yet, and the notebooks have no first editions:
  their addresses stay open.
- MA-II is the second volume of 1886, joined from two books printed apart. Each
  book has its own Tree work, witness, dating and address file (`MA-II-VM`,
  `MA-II-WS`, as the edition's sigla have it). The preface added in 1886 stands
  in neither first edition and stays open.
- Twenty-eight works and parts are dated by first publication from the same claims, the
  five prints of BA and CV by their stages, and the five strata from their editions' claims, each with its claim's warning; Wikidata's
  values were not taken, since for the posthumous works they confuse completion with
  publication.

## First editions to acquire

The Knower is a bonsai of its own and feeds on all of Nietzsche's works, so
every work without a first edition in the Tree needs one. Catalogue records read
on 2026-12-22 name the digital copies below. Five scans on Wikimedia Commons
were downloaded on 2026-12-23, six volumes and three single pages of the
Bavarian State Library on 2026-12-24, and on 2026-12-25 (UTC) one PDF each of the
TU Wien and the Zentralbibliothek Zürich, two scans of the Internet Archive, two
volumes of the Basel University Library, and one volume and nine single pages of the
Austrian National Library. Volumes IX and X of the works of 1896 followed from the
same library on 2026-12-26 (UTC), and on that day the journals and volumes that first
printed BA and CV from the Internet Archive. Eighteen first editions read from these scans
are now in the Tree: SGT, GT, DS, HL, SE, NJ, WB, MA-I, VM, WS, IM, M, FW, GM, AC, NW, PHG
and WL, with the five first prints of BA and CV. The later editions of GT, MA-I, M, FW and BA
are there too, for the parts they printed first. Still missing are the preface to MA-II and the first prints of the other
writings that Nietzsche left unpublished.

### Five scans read

The bytes and the unit lists stay outside Git. Each file has the size and SHA-1
Commons gives for it. "Units" are the places whose start was found in the scan;
a model checked every number on a crop of its page, and no person has yet.

| Work | Title page or heading | Units | SHA-256 |
| --- | --- | --- | --- |
| SGT | *Sokrates und die griechische Tragoedie*, Basel 1871 | no numbered sections found | `581cc180b6e3231284a4f82b8f8d0efe4e0a88511607270970dcb4703a8f091b` |
| VM | *Menschliches, Allzumenschliches. Anhang: Vermischte Meinungen und Sprüche*, Chemnitz, Ernst Schmeitzner 1879 | 408: 1–408 | `6e88d2a3cca3162cc4db310a48aeb255d32ad5683a3d4bdf42b71645f4357c9b` |
| M | *Morgenröthe*, Chemnitz, Ernst Schmeitzner 1881 | 572: 1–575 without 306–308 | `6701abc6edfef31842765b6cb7b6deff94453446b525e5fcddb17f30c7a4bec3` |
| IM | *Idyllen aus Messina*, *Internationale Monatsschrift* I, pages 269–275; Commons dates the issue May 1882 | 8 titled poems | `c4744235b95f8b2d765570b92d92d523d595270ea82e248858c426a33ce9809f` |
| FW | *Die fröhliche Wissenschaft. Neue Ausgabe mit einem Anhange: Lieder des Prinzen Vogelfrei*, Leipzig, E. W. Fritzsch 1887 | 59: preface 1–4, 343–383, 14 titled songs | `96b161206e71e9b6e6759f223aea6e9401561787a2bb68a372a899076d547f79` |

- In the scan of M, page 247 of the file repeats page 347, and printed page 245
  is absent. The starts of 306, 307 and 308 stand on it. The page is now held
  from the Munich copy, see below.
- The FW of 1887 is the first print of its preface, book V and songs only.
  Books I–IV stand in the edition of 1882, see below. Printed page XII, the end
  of the preface's section 4, is absent. A second scan on Commons, of Harvard's
  copy (`Die fröhliche Wissenschaft-1887-Nietzsche.djvu`), has it. It was read on
  2026-12-25 for this page and holds none of the words; the Tree does not hold it.
- Commons names the facsimiles of Nietzsche Source (DFGA) as the source of all
  five, and the copies carry the stamp of the Weimar Zentralbibliothek der
  Deutschen Klassik. Commons marks the files as public domain. The Tree's
  discovery records hold another statement for DFGA: CC BY-NC-ND 4.0 for the
  content of Nietzsche Source, and a separate agreement for non-commercial
  derivatives. The two are not reconciled, so no page image is published.
- SGT, VM and M are in the Tree, with section maps of VM (408) and M (572 of
  575). The FW of 1887 is there with a map of its whole numbering, 464 units, of
  which the stand takes the 59 first printed in it. IM waits for its journal's
  title page and gets no map before the Tree holds its edition.

### Munich page images read

The library serves these volumes as one JPEG for each page. The bytes, the
manifests and the SHA-256 of every image (`retrieval-bsb.json`) stay outside Git,
beside the five scans. All 921 images decode at the size their manifest gives.
The printed page numbers were compared with the library's labels, by OCR where
it could read them and by a model on crops of the pages where it could not; no
person has yet. No page of the text is missing. "Digest" is that of
`sha256sum *.jpg | sha256sum` over the directory.

| Work | Volume | Title page or heading | Images | Pages | Digest |
| --- | --- | --- | --- | --- | --- |
| GT | `bsb11009597` | *Die Geburt der Tragödie aus dem Geiste der Musik*, Leipzig, E. W. Fritzsch 1872 | 156 | to Wagner (III–IV), 1–143, printer's note | `5abc8f7b687156202d425302d71da20a88df0b1fdda41d0073064cbf460c2621` |
| DS | `bsb11164045` | *Unzeitgemässe Betrachtungen. Erstes Stück: David Strauss*, Leipzig, E. W. Fritzsch 1873 | 108 | 1–101, errata (image 107) | `30b228291c6bd5ad356d4c1c7e8667f982ac4b75b337222ae29239680cdede95` |
| HL | `bsb11190037` | *Unzeitgemässe Betrachtungen. Zweites Stück: Vom Nutzen und Nachtheil der Historie für das Leben*, Leipzig, E. W. Fritzsch 1874 | 112 | preface III–VI, 7–111, printer's note | `f862db47d4bcafdb3e6a8aabbb0effc8c3aba52e180ce60f08f50526482e44c9` |
| SE | `bsb11190038` | *Unzeitgemässe Betrachtungen. Drittes Stück: Schopenhauer als Erzieher*, Schloss-Chemnitz, Ernst Schmeitzner 1874 | 118 | 3–113 | `c41900079f1d8ee755ab57f58d49a16e67b02818fd4b793db5bb854dc9f149a3` |
| WS | `bsb11170163` | *Der Wanderer und sein Schatten*, Chemnitz, Ernst Schmeitzner 1880 | 214 | 3–185, errata (image 190), the publisher's report I–XVIII | `bc8c7a8f83d3f9edee3b0ce61c26d672835115fb5cf52e4ac81c49326e6574ca` |
| GM | `bsb11878449` | *Zur Genealogie der Moral*, Leipzig, C. G. Naumann 1887 | 210 | preface III–XIV, 1–182, contents | `c11dccb70a1d9a4365b53cfb14ea50d8df42c35b557a9a7febfcf71a9b7df000` |
| NJ | `bsb11034608` | *Musikalisches Wochenblatt* IV, 17 January 1873: *Ein Neujahrswort an den Herausgeber der Wochenschrift „Im neuen Reich“*, signed | 2 | 33 (the issue's head) and 38 | `f130d2da52bbda40a0c0cb3e4acce58a6e158b220ebbda84a06a2cd02e5fa892` |
| M | `bsb11170164` | the page the Commons scan lacks | 1 | 245 | `b6c9cab2619c5f30eb4641832ece105644af1174a3f6124031b3406d43c87580` |

- The library's statement is NoC-NC: no copyright, non-commercial use only. No
  page image is published.
- DS and WS print their own errata. A reading of either text applies them as a
  separate step and keeps the word as printed.
- Pencil marks and underlining in SE, GM and GT are those of readers of the
  Munich copies.
- All but M's page 245 are in the Tree. That page would be a second Item of the
  1881 edition, and 306–308 stay without an address until it is one.
- Unit lists give the page on which each unit starts. A model read every number
  on image crops and page strips; no person has yet.

  | Work | Units |
  | --- | --- |
  | GT | 26: the foreword to Wagner, 1–25 |
  | DS | 12: 1–12 |
  | HL | 11: the foreword, 1–10; the 5 is crossed out by a reader's pencil |
  | SE | 8: 1–8 |
  | WS | 352: 1–350 between two dialogues that carry no number and no title |
  | GM | 78: preface 1–8, essays 1–17, 1–25, 1–28 |
  | NJ | 1: the whole piece |

  The 483 numbered sections of the six books are section maps of the Tree. The
  forewords, the dialogues and NJ carry no number, so they are in the lists only.
  The maps have their own `schema_version`,
  `tos_page_image_numbered_unit_page_map_v1`, which `plant.mjs` reads.

### Two library PDFs read

The bytes, the retrieval records and the unit lists stay outside Git. A model
read the title pages, every printed page number and every section number on the
page images; no person has yet. No page of the text is missing.

| Work | Copy | Title page | PDF pages | Units | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| WB | TU Wien, SITTE 3480 I, `10.34726/dig.18000051` | *Unzeitgemässe Betrachtungen. Viertes Stück: Richard Wagner in Bayreuth*, Schloss-Chemnitz, Ernst Schmeitzner 1876 | 108; printed 3–98 are 7–102 | 11: 1–11 | `3036efa6b5e55f04445534148afcf01ba8e04d923b73f74c84570286f18c02c8` |
| FW | Zentralbibliothek Zürich, 43.271, `10.3931/e-rara-72849` | *Die fröhliche Wissenschaft*, Chemnitz, Ernst Schmeitzner 1882 | 265; printed 1–255 are 6–260 | 405: prelude 1–63, books I–IV 1–342 | `50ce5987e763ff564b08ebec23a74f7387f54b2716721269eb63a9038e0fee60` |

- A second edition of WB carries the same year and says “Zweite Auflage” on its
  title page. The Internet Archive's `bub_gb_dm47AAAAIAAJ` is that edition; the
  Vienna copy has no such words.
- Both libraries mark the scan with the Public Domain Mark. The Zentralbibliothek
  asks to be named with the persistent identifier and told where the document is
  shown. No page image is published.
- The Zurich copy came to the library in 1890 by the will of Gottfried Keller.
- e-rara is closed to general automated clients. An agent the operator had sent
  there opened the record in a browser and took the PDF by the page's own link.

### Basel page images read

The library shows these two volumes at `books-as-data.ch`; Google made the scans. It
allows non-commercial use only and forbids passing the images or its recognized text
on until the embargo ends (2040-01-13 for the book of 1878, 2039-04-02 for that of
1886). The operator accepted these terms. The export gave a server error in place of
every image on that day; an agent the operator had sent there then took the pages one
by one from the site's image service. The digest is that of the list of all files.

| Work | Copy | Title page | Images | Units | SHA-256 of `fixity.sha256` |
| --- | --- | --- | --- | --- | --- |
| MA-I | UBH if 765:1:1 | *Menschliches, Allzumenschliches. Ein Buch für freie Geister*, Chemnitz, Ernst Schmeitzner 1878 | 388; printed 1–377 are 9–385 | 638: 1–638 | `a603631501c88c70f6ced8f620cd23bdc9db5e4ca12ef6c55ca4f5ef7d578ea1` |
| MA-I, preface and epilogue | UBH if 163:1 | the same, first volume, new edition with an introductory preface, Leipzig, E. W. Fritzsch 1886 | 408; printed 1–377 are 23–399 | 10: preface 1–8, epilogue 1–2; the map also holds the 638 | `e56cb929f1b9b0b2347ee03e8aea2f828d9eba308a0db1dc587778344b773b6d` |

- Both editions misprint the same two numbers: 21 stands as “·12” and 179 as “189.”.
  Lines and type agree on the three pages laid side by side. The book of 1886 may hold
  leftover sheets of 1878; this was not proved.

### Vienna page images read

The Austrian National Library shows the three volumes at `data.onb.ac.at/rep/<object>`;
Google made the scans, and the library allows non-commercial use. The pages were taken
one by one from its image service. The digest is that of the list of all files.

| Work | Copy | Title page | Images | Units | SHA-256 of `fixity.sha256` |
| --- | --- | --- | --- | --- | --- |
| IM | `131CEE14`, shelfmark 248671-B.1882,1 | *Internationale Monatsschrift*, volume I, Chemnitz, Ernst Schmeitzner 1882 | 9 of 810: title page, contents, printed 269–275 | 8 titled poems | `20e06d37a04b919b60ea7b60d0e9a976cf71b4a2bc08c38b1e08e0b075e3e5f8` |
| AC | `1322FB9A`, shelfmark 392167-B.8 | *Nietzsche's Werke*, first division, volume VIII, Leipzig, C. G. Naumann 1895 | 410; printed 1–378 are 17–394 | 63: preface, 1–62 | `9a54f98e8720ffce63d758302b3734753c64860707631c5bad23a33433d373db` |
| NW | the same volume | the same | the same | 18 in 11 chapters | the same |
| PHG | `1322FB9C`, shelfmark 392167-B.10 | *Nietzsche's Werke*, second division, volume X, Leipzig, C. G. Naumann 1896 | 504; printed 1–478 are 19–496 | 21: two prefaces, 1–19 | `bd72e8a11359982a549eeffb9e8c3129098ddab45fe49a5cdbf71c9f807f2796` |
| WL | the same volume | the same | the same | 3 | the same |

- The volume is the first edition of AC and the first of NW on sale. Its editor, Fritz
  Koegel, says in a postscript what he left out of AC, and from which earlier books the
  chapters of NW were taken. The Tree's record of the volume keeps both.
- IM was held before from the scan on Commons, without the volume's title page.
- PHG is an unfinished manuscript. The volume dates its second preface to the end of 1879
  and prints it after the first. By the editor's postscript *Die Zukunft* had printed the
  introduction in 1894 and the chapter on Heraclitus in 1895. The Tree does not hold these
  issues.

### The first prints of BA and CV read

Volumes of two journals and three volumes of the collected works hold them. The bytes stay outside Git; the digests are
in the Tree's records of the Items. A model read the headings, the dates of the issues
and the page numbers; no person has yet.

| Print | Copy | What it is | Images | Units |
| --- | --- | --- | --- | --- |
| BA 1893 | Internet Archive `ldpd_11897896_062`, Columbia | *Das Magazin für Litteratur* 62, no. 52, 30 December 1893 | 5 taken; the piece on 2–5 | the first lecture begins |
| BA 1894 | `bub_gb_820ZAAAAYAAJ`, Princeton, scanned by Google | the same journal 63, nos. 1–6, 9, 13–15 and 19, January to May 1894 | 850; the piece on 37 pages between 12 and 306 | the first lecture ends; lectures 2–5; the preface |
| BA 1903 | `in.ernet.dli.2015.362314`, Osmania | *Nietzsche's Werke* IX, Leipzig, C. G. Naumann 1903 | 511; the introduction on 325–330 | the planned introduction |
| CV 1895 | `diezukunft16hardgoog`, Michigan, scanned by Google | *Die Zukunft* 10, 30 March 1895 | 642; the piece on 617–626 | the third preface |
| CV 1896 | Austrian National Library, *Werke* IX | *Nietzsche's Werke* IX, Leipzig, C. G. Naumann 1896 | 448; 253–264, 275–278, 421–425 | the fifth, second and fourth prefaces |
| CV 1921 | `gesammeltewerke04nietuoft`, Toronto | *Gesammelte Werke*, Musarionausgabe IV, München 1921 | 476; 153–160 | the first preface |

- *Werke* IX of 1896 reprints BA; by its editor's postscript it leaves out repeated
  passages. The reprint is set in Antiqua and was read once as a control. It showed three
  words that both passes over the journal had missed, two of them broken by a line's end.
- *Werke* IX of 1896 also prints an earlier version of the third preface, as a chapter
  planned for GT. It showed one more missed word. The passage where the earlier version
  says *erkenne ich* does not stand in the print of 1895.
- Google asks that its scans be used for non-commercial purposes. No page image is
  published.

### Copies found

Read on 2026-12-24 and 2026-12-25 (UTC). "Title read" means the title page was
read on the page image; "held" means the copy is one of those above.
BSB is the Bavarian State Library (`https://www.digitale-sammlungen.de/view/<id>`,
statement NoC-NC: no copyright, non-commercial use only).

| Work | First edition | Digital copy | State |
| --- | --- | --- | --- |
| SGT | Basel 1871 | Commons, `Sokrates und die griechische Tragoedie-Nietzsche-1871.djvu` | held |
| GT | Fritzsch 1872 | BSB `bsb11009597`; a second copy is `bsb10999253` | held |
| DS | Fritzsch 1873 | BSB `bsb11164045` | held; the publisher is Fritzsch, not Schmeitzner |
| HL | Fritzsch 1874 | BSB `bsb11190037` | held |
| SE | Schmeitzner 1874 | BSB `bsb11190038` | held |
| WB | Schmeitzner 1876 | TU Wien `10.34726/dig.18000051`; Weimar 1182841414 and 1644437589, title read, no word of a second edition; HathiTrust 102359960 | held; BSB `bsb11337665` has no title page, and the Archive's `bub_gb_dm47AAAAIAAJ` is the second edition |
| NJ | *Musikalisches Wochenblatt* IV, no. 3, 17 January 1873, page 38 | BSB `bsb11034608`, images 45 and 50 | held |
| MA-I | Schmeitzner 1878 | UB Basel `991026054979705501`; Weimar 1252332904; HathiTrust `uc1.b4613774` | held |
| MA-I, preface and epilogue | Fritzsch 1886 | UB Basel `991017480499705501`; Weimar 1255106514 | held |
| MA-II, preface | Fritzsch 1886 | Weimar 125512315X, Nietzsche's own copy; HathiTrust `uc1.b4676502` | open: Weimar shows the whole volume, the preface on images 3–14, with all rights reserved and private use allowed. HathiTrust gave five images and then blocked the reader |
| VM | Schmeitzner 1879 | Commons, `Menschliches, Allzumenschliches-Anhang-Nietzsche-1879.djvu`; BSB `bsb11170162` | held |
| WS | Schmeitzner 1880 | BSB `bsb11170163` | held |
| M | Schmeitzner 1881 | Commons, `Morgenröthe-Nietzsche-1881.djvu`; BSB `bsb11170164` | held; page 245 with 306, 307 and the start of 308 is image 249 of the BSB copy |
| IM | *Internationale Monatsschrift* I, no. 5, May 1882 | ÖNB `131CEE14`; Commons, `Idyllen aus Messina-Nietzsche-1882.djvu`; Weimar 1531000657 | held; the issue's cover read in Weimar, all rights reserved |
| FW, prelude and books I–IV | Schmeitzner 1882 | e-rara `10.3931/e-rara-72849`; Weimar 1229486070; HathiTrust 010390509 | held |
| FW, preface, book V and songs | Fritzsch 1887 | Commons, `Die fröhliche Wissenschaft-Nietzsche-1887.djvu` | held; printed page XII only in Commons, `Die fröhliche Wissenschaft-1887-Nietzsche.djvu` |
| GM | Naumann 1887 | BSB `bsb11878449` | held |
| AC | Naumann 1895, *Werke* VIII | ÖNB `1322FB9A`; HathiTrust 011986751, `coo.31924024495412` | held; the year of the HathiTrust copy is not read. The Internet Archive's `werkeniet08niet` is the printing of 1899 |
| DD | appendix to *Zarathustra* IV, Naumann 1891 | in the Tree already: the DTA text of that edition holds six of the poems | no download needed |
| NW | Naumann 1895, *Werke* VIII; before it a private print, dated 1889 in catalogues and never sold | ÖNB `1322FB9A`; of the private print none open to an automated reader, Princeton `pudl0106` says it holds every first edition | held. The Bavarian union catalogue calls *Werke* VIII of 1895 the first edition of NW, AC and the poems |
| PHG | Naumann 1896, *Werke* X; before it two parts in *Die Zukunft*, 3 November 1894 and 5 October 1895 | ÖNB `1322FB9C`; BSB `bsb11821577` | held; the two issues are not in the Tree |
| WL | Naumann 1896, *Werke* X | the same volume | held |

- HathiTrust and Princeton answer an automated reader with a check for robots,
  and e-rara's `robots.txt` closes the site to general clients. A person opens
  them.
- Weimar numbers are records of haab-digital.klassik-stiftung.de. ÖNB is the Austrian
  National Library.
- The Bavarian PDF download asks the reader to accept a rights notice. Its page
  images carry the same NoC-NC statement and are served one by one.
- The Internet Archive dates `bub_gb_VaA7AAAAYAAJ` to 1872, but the scan holds
  the preface added in 1886.
- The first prints of the other writings that Nietzsche left unpublished were searched
  on 2026-12-25 in the postscripts of *Werke* IX and X and in library catalogues. Those of
  BA and CV are held, see above. MD is in Elisabeth
  Förster-Nietzsche's *Das Leben Friedrich Nietzsche's* II/1 of 1897. Catalogues give
  Leipzig prints by Hadl for GMD (1926), ST (1927) and DW (1928); *Werke* IX has only
  parts of them, and no open copy of the three was found. The first print of
  GG is not settled. The notebooks have no first editions.
- Google Books, the K10plus catalogue and the full-text search of the Internet
  Archive did not answer on that day.

## The core

- The first circle is every section of the books read where a word of the class
  `figure` stands: 46 places in the first editions and 11 chapters of
  *Zarathustra*. In seven of them the participle belongs to an act, a drive or a
  science, or a logician Nietzsche quotes says it; `outside` gives the reason for each.
- The second circle is the sections that speak of knowledge or knowing and do not
  name the knower: 312 of them, 118 with two such words or more. Its first part is
  the 39 of these 118 written by 1876, from *Die Geburt der Tragödie* to *Richard
  Wagner in Bayreuth*. Two of them say nothing of their own about knowledge, and
  `outside` tells why.
- Where a first print names the year of a text, `written` is that year: 1872 for the
  lectures and the prefaces, 1873 for PHG and WL. The other early books keep the
  years of their branch.
- Each place was read whole. The phrases in
  [`bonsai/knower/fragments.json`](../../knower/fragments.json) were transcribed
  from the page image and compared with it line by line. They are Nietzsche's text,
  in the public domain; no image is published, whatever its terms.
- The print's stress, letterspacing or italics, is recorded where the stressed word
  stands once in the phrase, which is what the fragments format can mark. A note names
  the others.
- Two models' readings stand behind every claim, the maker's and a reader's. What a
  reader compared with the images and what with the recognised text is said in its
  record. No person has reviewed them.

## What grows next

1. The first editions still missing (above), admitted through the Tree's
   source-witness route and mapped by the same method. The preface
   of 1886 to MA-II is a stratum of the same kind as those of GT, MA-I, M, FW and BA.
2. The seed of the thought from `forms.mjs` over every work, in the order the
   works were written. The twenty-two mapped works and books and *Zarathustra* are read. Of
   the books Nietzsche put on sale only the preface to MA-II is unread.
3. The rest of the second circle: 56 sections with two words of knowing or more
   written by 1882 and 23 later ones, then the 194 with one word.
4. A person's review of the core's readings and of the maps; the unnumbered pieces of the mapped works and
   GD's skipped sayings.
5. The letters, then the early writings, as rings.
