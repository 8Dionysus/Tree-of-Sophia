# TOS-D-0095 The Operator Mode Gives a Recording a Clean Frame

## Index Metadata

- Decision ID: TOS-D-0095
- Original date: 2026-12-09
- Surface classes: access/web, access/webmcp
- ToS layers: access
- Tree classes: none
- Guard families: source-first authority, person-owned settings
- Posture: accepted by explicit operator instruction

## Context

TOS-D-0092 gave the agent eyes and a hand in the stands' space, so that a screen
recording of its work reads as a person's. A recording of a stand also shows
everything the stand offers a person who has just arrived: the bars, the lens
rail, the map's tools, the controls card, the legend, the hints. The operator
asked for an operator's mode in two forms, both needed: one where the agent
puts away what is in its way while it works, and one that starts at once with a
frame that keeps only what matters for the recording.

## Decision

1. **Three modes in a ring: off, soft, full.** `access/web/src/public-research/operator-mode.mjs`
   owns them. The mode belongs to the visit; nothing is stored.
2. **Soft: the hand tidies as a person does.** Before each gesture of the agent's
   hand (open, point, click, turn, zoom, pinch) the layers in its way are put away
   with their own close or with Escape: the controls card, an open menu, palette
   or settings always; a card or search results only when they cover the point
   the hand reaches for. A recording shows why each layer went.
3. **Full: a clean frame.** The bar, the lens rail, the map tools, the controls
   card, the relation legend, the footer, the column tab, hints, the tray and
   toasts fade out and then leave the layout, so the space takes their room. The
   space, its title, the open card or reading, the review sheet and the agent's
   hand stay.
4. **One chord, one tool, one address.** A person turns the ring with Alt+O
   (Alt+Shift+O the other way), in the places family of the key registry
   (TOS-D-0093), and sees the mode's name for a moment; an agent's turn shows
   nothing. An agent calls `tos.space.operator {mode}`, `tos.space.clutter` and
   `tos.space.tidy`; `?operator=full` (or `soft`) opens a stand in that mode for a
   recording that starts clean.
5. **The agent's close is not the person's answer.** The controls card remembers
   "don't show again" only when a person closes it; a close by the agent's hand
   (`event.tosAgent`) puts it away for this view only.

## Options Considered

- Hide the chrome by a fixed screenshot crop: loses the room the space could take
  and keeps the controls card over the stars.
- Let the soft mode remove layers directly from the page: fast, but a recording
  would show layers vanishing without a cause, unlike a person's work.
- Store the mode: a later visit by the person would open without its interface.

## Rationale

A recording is about the agent's work in the Tree, and its frame should hold the
Tree and the work. The soft form keeps the stand whole and only removes what is
in the way, in a person's manner; the full form is the clean frame of a
broadcast. Both are computed from the same registry of layers, so an agent can
ask what is on screen and what would go before it acts.

## Consequences

- `access/contracts/keymap.v1.json` (TOS-D-0093) gains the binding
  `operator: Alt+KeyO` and its inverse when that contract lands.
- A new chrome element of the stands is added to `OPERATOR_CHROME`; a new
  dismissable layer to `OPERATOR_LAYERS`.
- Search lives in the hidden bar: in the full mode an agent searches through
  `tos.page.search`, or turns to the soft mode first.

## Source Surfaces

- `access/web/src/public-research/operator-mode.mjs`, `operator-mode.css`
- `access/web/src/public-research/space-agent.mjs`, `page-agent.mjs`
- `access/web/src/public-research/space-controls.mjs`

## Validation

- `npx vitest run src/public-research/operator-mode.test.mjs` in `access/web`.
- A live run on a stand: soft mode closes the controls card with the hand before
  opening a star; full mode leaves the space, title, card and hand.
