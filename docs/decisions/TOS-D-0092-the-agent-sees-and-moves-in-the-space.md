# TOS-D-0092 The Agent Sees and Moves in the Space as a Reader Does

## Index Metadata

- Decision ID: TOS-D-0092
- Original date: 2026-12-09
- Surface classes: access/web, access/webmcp
- ToS layers: access
- Tree classes: none
- Guard families: source-first authority, determinism
- Posture: accepted by explicit operator instruction

## Context

The stands' space is already three-dimensional: `constructor/sky.mjs` lays the
stars in a world of three axes and draws them through an orbit camera (yaw,
pitch, zoom, pan) in perspective. Agents reached the stands only through
`tos.page.*` and `tos.bonsai.*` commands that name things and never look: they
could not tell where a star is drawn, what lies in front of what, what a click
would reach, or turn the space themselves. The operator asked for an agent that
explores the Tree as a person does, so that a screen recording of its work cannot
be told from a person's, and for an interface that is mathematically computable:
the screen a function of the Tree's data and the camera, with fast, model-free
programs that prepare what the agent sees.

## Decision

1. **The projection is a pure function.** `constructor/sky-camera.mjs` holds the
   camera frame and `projectPoint`, `unprojectPoint` and `screenRay`. The sky
   draws with them; an agent computes with the same functions, so a star's
   screen place after a turn is known before the turn (`predict`) and checked
   after it.
2. **The sky reports what it drew.** `camera()`, `scene()`, `predict()`,
   `unproject()`, `reach()`, `settled()` and `onRest()` read the state a frame
   is drawn from and change nothing. What a pointer would reach is decided by
   the sky's own rules (a control over the sky by hit test, a star by the aim
   rule a click uses), not by a separate model of it.
3. **Eyes are sensors without a model** (`space-agent.mjs`): a compact scene of
   the stars in sight as typed rows, focus, a diff against a scene the agent
   holds, and the time each took. A scene is read once per full frame and again
   on its own when the space comes to rest.
4. **The body is a hand that moves as a person's.** `agent-hand.mjs` plans each
   reach before it starts from Fitts's law, a minimum-jerk profile, a slight
   bend, and a primary movement with a correction; it sends the same pointer,
   mouse and wheel events a mouse sends, and shows its own pointer. Gestures are
   computed from the camera: a turn of an angle is a drag of angle / turn per
   pixel, a zoom by a ratio is a wheel of ln(ratio) / zoom per wheel pixel.
   Every gesture is seeded and recorded; a record replays exactly.
5. **The app knows its own speed.** The sky keeps running averages of the
   gap between frames, a frame's script time and a full frame's cost; reading
   them (`performance()`) measures nothing anew. The hand reads the frame time
   and makes each reach last at least ten frames, so a slow device still draws
   it whole.
6. **Keys and fingers.** The hand presses the stand's keys with a typist's
   rhythm from the person's own key settings (`control-prefs.mjs`), one registry
   for the person and the agent, and acts with fingers as on a phone: a one-finger
   drag and a two-finger pinch.
7. **Agents reach all of it as WebMCP tools `tos.space.*`** and, for an agent
   driving the browser, as the page's `tosSpace`.

## Options Considered

- Rewrite the map on a general 3D engine (three.js or similar): rejected; the
  sky already is a 3D scene with its own painter, budgets and gestures, and a
  second scene would split what the agent sees from what the person sees.
- Drive the camera only through API calls (`turnTo`): kept for the stand's own
  code, but not the agent's route; an agent acting through the person's events
  is seen by the person and exercises the same code the person does.
- Vision on screenshots: rejected as the primary sense; the numbers that place
  every star are already in the page and are exact and cheap.

## Rationale

The sensors and the hand read and act on the interface only; they cannot write
the Tree. Canon still changes only through «Принять» (TOS-D-0089, TOS-D-0091).
Seeded gestures keep an agent's session reproducible, which makes it reviewable
evidence of how a link was found.

## Consequences

- A change of the sky's projection changes `sky-camera.mjs` and its tests, and
  agents see it at once.
- The hand's events are synthetic (`isTrusted` is false); a page that required
  trusted events would refuse the agent, and the stands do not.
- Scene reading costs a few milliseconds per full frame on a software renderer
  for the 910 stars of Aesthetics; `tos.space.timings` keeps the measure.
- Removal condition: none; this is the agent's interface to the space. The
  `window.tosSpace` handle gives way to WebMCP once browsers ship
  `document.modelContext` natively.

## Source Surfaces

- `access/web/constructor/sky-camera.mjs`, `access/web/constructor/sky.mjs`
- `access/web/src/public-research/space-agent.mjs`, `agent-hand.mjs`, `agent-hand.css`
- `access/web/src/public-research/page-agent.mjs`, `public-space.mjs`

## Validation

`npx vitest run constructor/sky-camera.test.mjs src/public-research/agent-hand.test.mjs
src/public-research/space-agent.test.mjs` in `access/web`; a live run on a
stand: look, predict a turn, turn with the hand, compare, zoom, open a star,
replay the record.
