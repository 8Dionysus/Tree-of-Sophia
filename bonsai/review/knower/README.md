# The Knower's review folder

The Knower bonsai follows one thought of Nietzsche's — *der Erkennende*, *wir
Erkennenden* — through everything he wrote
([TOS-D-0106](../../../docs/decisions/TOS-D-0106-knower-bonsai-and-the-oeuvre-foundation.md),
[CORE.md](../../CORE.md#a-core-of-a-thought)). Its foundation is planted from
this folder; the core of the thought will grow on it.

| File | What it is |
| --- | --- |
| `edition-contents.json` | the contents of the eKGWB edition as observed: every entry with the edition's category and label, and the page's URL, date, SHA-256 and size. Written by `observe.mjs`; never edited by hand |
| `catalogue.json` | the stand's authored layer: Russian and English titles, the branch each work is placed on with the words of its placement, the categories' names, the rings, which works the Tree already holds, and the first-edition route: for each work, the Tree edition, claim of first publication, structure map or stand that holds it |
| `observe.mjs` | reads a saved copy of the contents page and writes `edition-contents.json` |
| `plant.mjs` | writes `bonsai/knower/oeuvre.json`, `chronology.json`, `identities.json` and `addresses/<siglum>.json` from the two files above and the Tree records the route names; `--check` reports a file that differs |
| `forms.mjs` | the lexical criterion of the seed: which words count as the thought's words, in which class |
| `seed-reading.json` | the places of those words in the first editions the Tree maps (JGB, WA, GD, EH), read by a model on 2026-12-22: the unit, the scan page, the word as printed, whether it names knowing or only recognising, and whose voice or which earlier work it quotes; no text of the edition |
| `seed.mjs` | lists the places of the thought's words: anew over the witnesses the stands keep, and from `seed-reading.json` for the mapped first editions, checked against the criterion, the addresses and the structure maps; a reading list, not the core |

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
  (`ToS/source-witnesses/chronology/friedrich-nietzsche/first-publication/`);
  a later edition gives no addresses.
- What each work has now:

  | State | Works | What it gives |
  | --- | --- | --- |
  | `mapped` | JGB (Naumann 1886), WA (Naumann 1888), GD (Naumann 1889), EH (Insel 1908) | 523 numbered units from the Tree's structure maps (299, 12, 139, 73), model-reviewed candidates; unnumbered pieces open; GD’s “Sprüche und Pfeile” skips 26–27 (absent) and 28–36 (only on a leaf from another setting) |
  | `stand` | Za-I–Za-IV | the Zarathustra stand keeps the DTA first editions chapter by chapter; part IV's witness is the first public edition of 1891, after a private print of 1885 |
  | `later` | GM (1892, second edition), AC (1906) | no addresses, by the operator's answer of 2026-12-08 (first editions only); they wait for witnesses of the first prints (1887, 1895) |
  | `open` | GT (DTA, Leipzig 1872) | found by an earlier discovery, not acquired; the archive did not answer on 2026-12-08 |

  The other works have no witness yet, and the notebooks have no first editions:
  their addresses stay open.
- Ten works and parts are dated by first publication from the same claims, each
  with its claim's warning; Wikidata's values were not taken, since for the
  posthumous works they confuse completion with publication.

## What grows next

1. A person's review of the four maps; the unnumbered pieces of the mapped
   works and GD's skipped sayings.
2. The *Geburt der Tragödie* from the DTA when the archive answers, and
   discovery of first-edition witnesses for the works the Tree holds none of.
3. The seed of the thought from `forms.mjs` over every witness, read place by
   place into the first conceptions of the core.
4. The letters, then the early writings, as rings.
