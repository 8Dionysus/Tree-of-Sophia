# TOS-D-0089 Accepted Links Written into the Local Bonsai

## Index Metadata

- Decision ID: TOS-D-0089
- Original date: 2026-12-09
- Surface classes: bonsai, access, access/web, rust
- ToS layers: personal work, derived projection
- Tree classes: none
- Guard families: source-first authority, bounded downstream seams, private payload custody
- Posture: accepted by explicit operator instruction

## Context

The interface plan (`access/web/INTERFACE_PLAN.md`, §6) let nothing the person
accepted at the act desk change a bonsai: accepted proposals were gathered into
a change packet, handed to an agent in the repository and applied by hand
through the owner's route. TOS-D-0083 likewise kept the bridge from writing
into a stand. The first scenario of the agent interface is one link end to end:
the person opens a place of the Phaedo, an agent finds a related place of
another author, shows both places with its reasons, the person accepts, and the
link is on the map. With the packet route that last step took a hand-applied
packet, a pull request, CI and a publication — tens of minutes for one link.

On 2026-12-09 Dionysus allowed «Принять» at the act desk to write the link into
the bonsai of the person's own local checkout at once.

## Decision

In the person's own checkout, a proposal of the category `relation` that names
its link exactly — `change.link = {kind, from, to, readings?}`, a kind of the
stand's links and both places as the stand's collection cites them — is
written into the stand's `objects.json` links when the person accepts it
(`accept` or `accept-with-edit`) at their own bridge:

- The writer is the bonsai's own applier, `bonsai/lib/apply-accepted.mjs`
  (`node bonsai/lib/cli.mjs apply-accepted <stand> --bridge <loopback url>
  [--follow]`). It follows the bridge on this machine, reads what the person
  decided, checks each link like every link of the module (its kind, both
  places, the two readings that cite them, no second copy of a link the stand
  holds) and writes it in the module's own layout as
  `{kind, from, to, form: "act:<proposal>", words, accepted: {proposal, review,
  decision, at}}`. A link it cannot write is answered in the journal with the
  reason; each proposal is answered once.
- `tos bridge --bonsai <checkout>/bonsai` reads the accepted links of a stand's
  objects for the person's page (`GET /__bridge/v1/bonsai/<stand>/links`); the
  bridge itself still writes nothing into a stand. The Antiquity page at the
  bridge draws each link between its two readings as soon as it is written,
  with no build.
- `access/web/tools/local-loop.sh` starts the bridge, the site and the applier
  with one command on the person's machine.

The written link stays the stand's proposal, exactly like the links the
stand's own structure gives: nothing reaches `ToS/`, nothing is admitted, and
the change is the person's to review with `git diff` and to land, or not,
through the ordinary route. Everything else accepted at the desk still leaves
as a change packet.

## Options Considered

- Keep the change packet for links: the person's decision reaches the map
  only after a hand-applied packet, a PR, CI and a publication.
- Let the bridge write the bonsai itself: a second writer of the module beside
  its builder, in another language, without the bonsai's place checks, and the
  bridge would stop being a reader of stands (TOS-D-0083).
- Draw accepted proposals from the journal alone: the map would show what no
  bonsai holds, and the Tree's export would never see it.

## Rationale

The person's acceptance is a review event of their own personal work; writing
the accepted link into their own checkout's bonsai keeps source → proposal →
review → projection intact, because a bonsai only proposes for its stand and
the checkout's Git history keeps every write visible and reversible. The
bonsai's own applier writes its module with its own checks, so the stand's
data has one owner; the bridge stays a reader. Because the bridge reads the
checkout, the map follows the decision in under a second instead of a
publication cycle.

## Consequences

- Supersedes, for this scope only, the line «Принятое не меняет ни бонсай, ни
  ToS» of `access/web/INTERFACE_PLAN.md` §6 and TOS-D-0083's «writes nothing
  into … a stand's bonsai» as far as the bridge's companion applier goes.
- Only links between places of texts with an exact pair of places are written;
  translations, words of the Tree, readings and other changes keep the packet.
- Accepted links do not take part in the stand's library identity: saved
  personal graphs keep their namespace.
- The builder of `antiquity/objects.json` keeps accepted links when it writes
  the module again.
- The published site draws accepted links only once they are landed and a
  build carries them; the local loop is the fast path.
- Removal condition of the transitional runner: `local-loop.sh` gives way when
  the installed product starts the bridge with its applier itself.

## Source Surfaces

- `bonsai/lib/accepted-links.mjs`, `bonsai/lib/apply-accepted.mjs`, `bonsai/lib/cli.mjs`
- `bonsai/review/anti/objects_antiquity.py`
- `rust/crates/tos-access/src/bridge.rs`
- `access/web/src/public-research/accepted-links-view.mjs`
- `access/web/tools/local-loop.sh`
- `access/contracts/act-kinds.v1.json`, `access/contracts/agent-roles.v1.json`
- `access/web/INTERFACE_PLAN.md`

## Validation

`cargo test -p tos-access --lib bridge`; the web suite
(`bonsai-accepted-links.test.mjs`, `accepted-links-view.test.mjs`);
`node bonsai/lib/cli.mjs check antiquity`; a live run of the bridge with an
agent's proposal over MCP, the person's review and the applier.
