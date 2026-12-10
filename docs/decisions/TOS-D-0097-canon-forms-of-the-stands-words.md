# TOS-D-0097 Canon Forms of the Stand's Words

## Index Metadata

- Decision ID: TOS-D-0097
- Original date: 2026-12-09
- Surface classes: bonsai, access, access/web
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: source-first authority, bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

TOS-D-0091 made a link acceptable only with a filled form. The stand's own
words remained outside any form: the title of a reading or of its step, the
words of an image (the text a screen reader speaks and the caption under it)
and the fragment a reading shows. A proposal to change them went to the
packet of edits and was applied by hand, with nothing that showed the person
what stood before, what would stand after, in which languages, and on what
the new words rest. On 2026-12-09 Dionysus asked for these forms too, under
the same rule: the canon changes only through «Принять» with a filled form.

## Decision

Three more forms join `access/contracts/canon-forms.v1.json`, each found by
its discriminator in an existing act category, so the act registry does not
change and other proposals of those categories still go to the packet:

- **title** (`reading`, `change.title`): the reading and its step, the title as
  it stands now, the new title in every language of the stand (ru, en, es, de,
  zh-Hans; 2–120 characters each), the reason and the grounds. The bonsai
  checks that the title now is the one named and shows the place the reading
  cites as a source card. A reading on a route of the first branches is shown
  on the map by its route title (`first-branches.json`): when `from` names
  that title, the route title changes; a step's title changes in
  `readingSteps` and in its twin in `argument.steps` alike.
- **caption** (`media`, `change.caption`): the use of an image in
  `media.json` (`subject`, `image`, `role`), the screen reader text in every
  language (10–250 characters), an optional caption (≤200), and `basis`, the
  fields of the provider's record the words rest on. The bonsai checks that
  each field exists and shows the provider's record in tiers: what the work
  is; holder, inventory, kind, materials, size, rights; record, image service,
  observation and digest.
- **fragment** (`reading`, `change.fragment`): the reading, the citation's
  index, the place cited now and the new place in the same work, and the new
  fragment's opening and closing words (8–200 characters). The bonsai finds the
  new place in the original and checks that it opens and closes with them.

`bonsai/lib/canon-edits.mjs` is the one entry for every form (`checkForm`,
`formProblems`, `applyEdit`); it is pure, so the act desk checks the
proposer's part on the device. The applier writes a filled form into the
module that owns it, in that module's own layout (`canon-writers.mjs`:
`collection.json` with its inline citations, `media.json`), Russian and
English in the module and the other languages in `bonsai/locales/`, and only
when the bonsai's own check finds no new problem; otherwise the proposal is
refused with the reason. `media.json` uses may carry `alt` and `caption`, and
the stand shows them.

The desk shows each form as the person reads it: a title as «Было → Станет»
in the person's language with the other languages folded below, an image's
words over the image and its record, a fragment as the old place and the new
one joined by «Было → Станет» with its edges.

## Options Considered

- New act categories for each kind of edit. Rejected: the registry and every
  reader of it would change for what a discriminator already says.
- One generic "text edit" form. Rejected: a title, an image's words and a
  fragment rest on different sources, and the form must show the right one.
- Leaving these edits in the packet. Rejected by the operator's rule.

## Rationale

The canon begins with the canon: the stand's words are the first thing a
reader meets, and a change to them must cite what it rests on as plainly as a
link does. Screen reader text is part of the canon, not decoration; asking it
in every language and against the provider's record keeps it true to the
object.

## Consequences

- The desk keeps «Принять» closed for these proposals until the form is filled.
- The applier writes titles, image words and fragments; the packet keeps only
  proposals without a form.
- A new language of the stand must be added to the forms' `locales`.
