# Source-witness chronology

`chronology/` owns evidence-bearing temporal claims over corpus identities. It
does not own one universal timeline.

The bounded profile lives in `friedrich-nietzsche/first-publication/`. Each
current Nietzsche Work points to one `first_publication_chronology` claim. A later
claim can [correct](#corrections) it. The claim keeps an interval, its boundary meaning, the publication sequence, and
an ordering warning together. A downstream list may order by the beginning or
end of that interval only when it names that facet; it may not silently call
either value “the date of the work.”

Composition, manuscript inscription, printing completion, title-page year,
public sale, posthumous editing, reception, and digitization remain distinct
temporal predicates. The current profile materializes only first-publication
chronology. It does not infer composition chronology, author-final text,
textual equivalence, rights, human acceptance, semantic truth, or canon.

## Batches

The claims enter in batches. Each batch is one `work-chronology-claims.jsonl`
beside the `provenance.jsonl` of its own event.

- The batch of 2026-07-31 lies at the home itself: seven Works, made by
  `model:codex`, on the documentary routes of that July. It stays as recorded.
- A later batch lies in a directory named by its date, `<YYYY-MM-DD>/` or
  `<YYYY-MM-DD>-<slug>/`. Its event ID is
  `tos.event.annotation.friedrich-nietzsche.first-publication-chronology.<directory>`,
  its method is `title-page-first-publication-chronology`, version `1`, and it
  ends on that date.
- The batch of [2026-12-24](friedrich-nietzsche/first-publication/2026-12-24/work-chronology-claims.jsonl)
  holds three Works: *Sokrates und die griechische Tragoedie*, *Vermischte
  Meinungen und Sprüche* and *Morgenröthe*.
- The batch of [2026-12-24-munich](friedrich-nietzsche/first-publication/2026-12-24-munich/work-chronology-claims.jsonl)
  holds six Works read from page images of the Bavarian State Library: *Die
  Geburt der Tragödie*, the first three *Unzeitgemässe Betrachtungen*, *Der
  Wanderer und sein Schatten* and *Ein Neujahrswort*.
- The batch of [2026-12-25](friedrich-nietzsche/first-publication/2026-12-25/work-chronology-claims.jsonl)
  holds two Works read from library scans: *Richard Wagner in Bayreuth* and
  *Die fröhliche Wissenschaft*, its prelude and first four books.
- The batch of [2026-12-25-human-all-too-human](friedrich-nietzsche/first-publication/2026-12-25-human-all-too-human/work-chronology-claims.jsonl)
  holds one Work read from page images of the Basel University Library:
  *Menschliches, Allzumenschliches*, the book of 1878.
- The batch of [2026-12-25-vienna](friedrich-nietzsche/first-publication/2026-12-25-vienna/work-chronology-claims.jsonl)
  holds two Works read from page images of the Austrian National Library:
  *Idyllen aus Messina* and *Nietzsche contra Wagner*.
- The batch of [2026-12-25-antichrist-correction](friedrich-nietzsche/first-publication/2026-12-25-antichrist-correction/work-chronology-claims.jsonl)
  corrects the July claim about *Der Antichrist*, which calls the edition of 1895
  posthumous.
- The batch of [2026-12-26-vienna](friedrich-nietzsche/first-publication/2026-12-26-vienna/work-chronology-claims.jsonl)
  holds two Works read from page images of the Austrian National Library:
  *Die Philosophie im tragischen Zeitalter der Griechen* and *Über Wahrheit und
  Lüge im aussermoralischen Sinne*, both from volume X of the works, 1896.
- The batch of [2026-12-26-in-parts](friedrich-nietzsche/first-publication/2026-12-26-in-parts/work-chronology-claims.jsonl)
  holds two Works that came out part by part: *Über die Zukunft unserer
  Bildungsanstalten*, in twelve issues of a journal, and *Fünf Vorreden zu fünf
  ungeschriebenen Büchern*, in three volumes from 1895 to 1921.

A later batch names one maker, the same in the event and in every claim. Each
claim cites:

- a discovery receipt from `discovery/runs/` that states why this edition is
  the first;
- for every stage, an Edition the Tree holds, and the `publication-claims.jsonl`
  beside it, which holds an observed `title_page_year`.

The stage's date is the year on the title page. For a piece first printed in a
journal, the head of the issue stands for the title page. A release at another
date, such as a book sold in December under the next year's title page, needs
its own `official_publication_on` or `public_sale_released_on` claim in the
same file. The check confirms that these claims exist and agree. Whether the
edition is the first, and whether the page was read correctly, stays a matter
of review.

A Work first printed in parts has a `staged_sequence`: the date runs from the
first part to the last, and every stage names the Edition that printed the part.
An issue of a journal is dated by an `official_publication_on` claim beside the
Edition of the volume, with the date at the head of the issue
([TOS-D-0114](../../../docs/decisions/TOS-D-0114-works-first-printed-in-parts.md)).

A later edition can add parts to a Work, as the 1887 edition of *Die fröhliche
Wissenschaft* added a preface, a fifth book and songs. The Work keeps its claim
and its date. The later Edition says in its own `publication-claims.jsonl` which
units it printed first, with the predicate `first_publication_of_parts`
([TOS-D-0111](../../../docs/decisions/TOS-D-0111-unit-maps-and-parts-printed-first-later.md)).

A print that never went on sale has the posture `author_lifetime_private` and a
stage with the availability `private`. That it was private rests on a report,
which the claim's warning names.

A first print that others prepared without the author has an editorial posture:
`author_lifetime_editorial_public` while the author lived,
`posthumous_editorial_public` after the author's death, and
`author_lifetime_and_posthumous_editorial_public` when the parts of one Work came
out on both sides of it. *Nietzsche contra Wagner*
came out in 1895, when Nietzsche was ill; an earlier print that was never sold is
named in the claim's warning.

A Work whose first edition the Tree does not hold waits for that edition.

## Corrections

A wrong claim is not rewritten. A later batch holds a new claim that corrects it:

- its own ID, and in `supersedes_claim_ref` the ID of the claim it corrects;
- in `qualifiers.correction_reason`, what was wrong;
- the whole chronology as it should read, on the evidence every later batch needs.

The corrected claim stays as recorded, and the Work keeps pointing to the claim that
opened its chronology. To read what stands, start there and look for the claim that
corrects it, then for the one that corrects that, until none does. A claim has at
most one correction, always in another batch of the same day or a later one, about
the same Work ([TOS-D-0113](../../../docs/decisions/TOS-D-0113-corrections-of-first-publication-claims.md)).

A correction changes what the Tree claims. It is not a review of either claim.

The authored JSONL and its digest-bound provenance event are source authority.
The catalog and graph are rebuildable navigation.
