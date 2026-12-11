# TOS-D-0103 The Application Follows Main by Itself

## Index Metadata

- Decision ID: TOS-D-0103
- Original date: 2026-12-10
- Surface classes: access/app
- ToS layers: personal work, delivery
- Tree classes: none
- Guard families: bounded downstream seams
- Posture: accepted by explicit operator instruction

## Context

The desktop application (access/app, TOS-D-0093) runs from one checkout on the
person's machine. Every merge left it behind until someone fetched and checked
out by hand. The checkout also holds the person's own Tree: accepted links
written into the bonsai (TOS-D-0089), interface edits as commits (TOS-D-0090),
and local data git does not keep (corpus layers, witness payloads).

On 2026-12-10 Dionysus asked that the application always update itself.

## Decision

- `access/app/update.mjs` follows `origin/main`. A user timer
  (`tos-app-update.timer`, every 15 minutes, idle priority) runs `update.mjs run`.
- Each new commit is built in a release of its own, a git worktree beside the
  checkout (`../tos-app-releases/<sha>`), never in the release in use. The
  build is the launch's own preparation (`tos-app.mjs --prepare`) with one
  cargo target shared by the releases; local data is hard-linked from the
  release in use, the site's packages too while the lock file is the same.
- A release is taken only after its check: the application's scripts parse,
  the bridge and the stands are built, and the application's tests pass. A
  failed build is removed, named in the hub, and not tried again until main
  moves on. The builds run at idle priority; a floor of free memory, if a
  machine needs one, is that machine's profile data (`min_free_memory_mb` in
  the application's `config.json`), set after measuring a build there.
- The application is its window: when no window of its own browser profile is
  left, the hub, bridge and live site go down (a hub left by an older version is
  ended at the next launch). "Closed" for the updater means no such window and
  no launcher's running mark, not a quiet port.
- The move happens only while the application is closed: at the next launch,
  or by the timer. It carries the person's Tree onto the new release: their
  commits not in main are picked onto it (what main already holds is dropped),
  their uncommitted changes are applied with a three-way merge, their new
  files are copied (a new file that the release also has with other contents
  stops the move). If any of it would not lie cleanly, there is no move: the
  release in use stays and the hub says so in one plain line (the details are
  in its hint and the log). Commits the new version already holds in another
  form (the same patch or tree, or listed in a squash merge's message) are not
  the person's edits and are not carried.
- A release whose updater differs from the one in use is moved by its own
  updater (checked with the release): the updater in use hands the move over
  once, so a fix to the updater reaches the person with the release that
  brings it, without a hand step on the machine.
- Two symbolic links in `~/.local/share/tos/app/` name the release in use and
  the one before. A release that does not start within 30 seconds of a fresh
  move gives way to the one before by itself; `update.mjs rollback` does it by
  hand. A way back carries the person's Tree too: what they did since the move
  goes onto the release before, or the way back is refused. The version left is not staged again until main moves on. Only the
  release in use and the one before are kept; the first checkout is never
  removed.
- The hub shows the version in use, a new version waiting for the next launch,
  or a version that was not taken and why.
- `install.sh` sets this up by default; `--no-auto-update` keeps the launcher
  on the checkout as it is.

## Options Considered

- Pull into the checkout in place: a failed build or a conflict would leave
  the person on a broken or half-merged application, with no way back.
- Restart the running application when a new version is ready: it would cut
  the person's work in the middle; the next launch is soon enough.
- Build every release from scratch: the corpus would download again and the
  Rust build would take tens of minutes each time.

## Rationale

The release in use is never touched until a whole, checked release stands
beside it and the application is closed, so an update can fail without the
person noticing anything but a line in the hub. The person's Tree goes with
every move or the move does not happen.

## Consequences

- The application is on the newest main within about a quarter of an hour of
  a merge plus a build, from the next launch on.
- Disk holds two releases; local data is shared by hard links.
- A merge that conflicts with the person's own interface edit waits for them:
  the hub names it.

## Source Surfaces

- `access/app/update.mjs`, `access/app/install.sh`, `access/app/tos-app.mjs`
- `access/app/hub/index.html`, `hub.js`, `hub.css`
- `access/web/src/public-research/app-update.test.mjs`

## Validation

- `npx vitest run src/public-research/app-update.test.mjs` (access/web):
  staging, the carried Tree, a failed check, a conflicting edit, the way back,
  the hand-off to a new updater.
