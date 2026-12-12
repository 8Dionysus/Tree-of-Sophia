# TOS-D-0107 Public reading and source return

## Index Metadata

- Decision ID: TOS-D-0107
- Original date: 2026-12-12
- Surface classes: access
- ToS layers: access
- Tree classes: none
- Guard families: source-first authority, owner boundary
- Posture: accepted by explicit operator instruction

## Context

Readers need to share a passage, compare a translation and take a permitted
copy away from the site. A link into the research space used to open a useful
interactive view after startup. Its initial HTML still described the stand.
The operator requested stable pages for the whole public collection, including
search and agent access, and a way to identify gaps from observed questions.

## Decision

Keep the world of the Tree at [the main address](TOS-D-0100-the-sites-address-is-the-world-of-the-tree.md).
Derive a library under `/read/` during the same public build from public
bonsai, their resolved identities, the selected reader snapshot and its
digest-bound packets. A public article has a canonical address for each
available language. Each source text has one address in its own language.
A quote identifies the version, text revision and exact Unicode range. Both
people and tools can follow it to the surrounding text and the reader.

Keep distribution decisions in the [public corpus](../../access/public-corpus/README.md).
A changed selection invalidates a copy until its scope is checked again.
Private demand reports may propose a question or identify a technical gap.
Editors retain responsibility for evidence, meaning, rights and publication.

## Options Considered

A JavaScript-only view requires consumers to boot the application and resolve
the selection. A manually edited catalogue introduces another owner for
titles and links. A separate file per URL puts the collection over the asset
budget even before adding more languages. Instead the Worker reads the
requested pre-rendered page from a group selected by a hash of its exact path.

## Rationale

The existing display catalogues can supply translations where authored forms
exist. The reader owns edition order and the original words. Keeping those
sources separate preserves omissions, proposed interpretations and uncertain
equivalences. Search engines and agents see the same source and credits as a
reader. A frequency count can guide research without making a historical claim.

## Consequences

The public build needs the hydrated data and verifies its finished output.
The sitemap lists only indexable canonical pages. A browser can reach
additional precise locations even when their text repeats a larger section.
Public reading files and their URLs are bound to an exact build. The service
can withdraw an individual file on a new release. Historical reader links
continue to use the retained snapshot route.

## Source Surfaces

- [Public site and agent access](../../access/web/README.md)
- [Reading projection](../../access/web/tools/discovery/build.mjs)
- [Public Worker](../../access/deploy/cloudflare-worker/src/public-research-entry.ts)
- [Private demand analysis](../../access/web/tools/discovery/demand.md)

## Validation

The public build exercises the Worker against the generated assets and verifies
source text, publication links, language pairs, sitemap, quotations and files.
Check the deployed revision separately. Search indexing, traffic and citation
by a third party require independent observations.
