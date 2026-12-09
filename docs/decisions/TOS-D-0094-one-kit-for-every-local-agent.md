# TOS-D-0094 One Kit for Every Local Agent

## Index Metadata

- Decision ID: TOS-D-0094
- Original date: 2026-12-09
- Surface classes: access/agent-kit, access/webmcp
- ToS layers: access
- Tree classes: none
- Guard families: owner boundary, source-first authority
- Posture: accepted by explicit operator instruction

## Context

The stands already offer agents a wide surface: the page registers its commands
in `document.modelContext` (WebMCP: `tos.page.*`, `tos.bonsai.*`, the space's
eyes and hand `tos.space.*`, the keymap), and the bridge serves the act journal
over MCP (`tos.act.*`). A command-line agent on the person's machine (Claude
Code, Codex) reached none of the page's tools: it has no browser that speaks
WebMCP, and every new capability had to be explained to it again. The operator
asked that each capability be packed for agents at once, so that an agent has
it ready as a tool or a playbook.

## Decision

1. **One MCP server, `tos`** (`access/agent-kit/server.mjs`, stdio, no
   dependencies besides Playwright and the system Chromium). It opens a stand in
   the agent's own window and mirrors one to one every tool the page registers,
   through a small `modelContext` shim installed before the page runs (a native
   `modelContext` is kept and forwarded to). It relays the running bridge's
   tools. Its own tools cover what a page cannot do for itself: open a stand or
   a door, picture, recording, the contracts, the playbooks.
2. **Nothing is listed by hand.** The page's registry and the bridge's
   `tools/list` are the source of the tool list; `tos_kit_capabilities` reads
   the contracts in `access/contracts` when asked. A capability added to a page
   or a contract reaches every installed agent without a change to the kit.
   Names are made safe for agents (`tos.space.look` → `tos_space_look`);
   `tos_kit_call` reaches any tool by its Tree name for clients that do not
   refresh their tool list.
3. **Playbooks are skill folders** (`access/agent-kit/playbooks/*/SKILL.md`):
   one source for Claude Code and Codex skills, MCP prompts and
   `tos_kit_playbook`. `install.sh` registers the server and links the
   playbooks in the user's profile; it is opt-in and writes only to the home
   folder. This is the admission of these ToS-local procedures as skill
   projections (see `.agents/AGENTS.md`); they live and change with the access
   surface they describe.
4. **Recording is the browser's own screencast** held at a steady frame rate
   and encoded by ffmpeg, so a demo needs no desktop capture and records only
   the agent's window. The operator mode that clears the frame belongs to the
   page (`tos.space.operator`, TOS-D-0095); the kit passes it through.

## Boundary

The kit adds no authority. The stands' data change only by the person's
«Принять» (TOS-D-0089, TOS-D-0091); the agent's hand marks its events and the
act desk refuses them (TOS-D-0092). The agent's window uses its own browser
profile, without the person's sign-ins. Every service the kit reaches listens on
127.0.0.1.

## Rejected

- A hand-written tool list per capability: it falls behind the page at once.
- Requiring a browser with native WebMCP: none is available to the CLI agents
  on the operator's machine today; the shim gives way to it when it comes.
- Driving the person's own application window: an agent's demo must not take
  over the person's window, and the agent's window can be recorded alone.

## Removal condition

When the CLI agents speak WebMCP to a browser themselves, the mirror and the shim
are removed and the kit keeps only its own tools and playbooks.
