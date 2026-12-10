#!/usr/bin/env bash
# The local loop of the act desk in one command (TOS-D-0089): the person's bridge serving the built stands, their act
# journal (the quest journal), MCP for agents, and the bonsai's applier that writes what the person accepts into this
# checkout's bonsai — on every stand, each proposal into its own (TOS-D-0099) — so the map draws it at once, with no
# build and no CI.
#
#   access/web/tools/local-loop.sh [--live] [--build] [--port 8742] [--store DIR] [--stand antiquity] [--only STAND]
#
# --live       the live interface (TOS-D-0090): the stands come from the dev server on --live-port (TOS_LIVE_PORT,
#              default 8743) with the panel «Интерфейс». An agent's change of the site's source shows at once; each
#              change is a local commit (access/web/tools/interface-edits/cli.mjs) and the panel takes it back.
#              The canon still changes only through «Принять».
# --build      build the public-research site again (it is built once when missing)
# --port       the loopback port of the bridge (TOS_PORT, default 8742)
# --store      the person's act journal (TOS_STORE, default ~/.local/share/tos/acts)
# --stand      the stand the page opens on (default antiquity); the applier follows every stand regardless
# --only       write accepted forms of this stand only (default: every stand)
#
# Everything stays on this machine: the bridge and the dev server listen on 127.0.0.1 only; the applier writes only
# what the forms name in the stands' bonsai of this checkout and nothing into ToS/. Ctrl-C stops everything.
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
port="${TOS_PORT:-8742}"
store="${TOS_STORE:-${XDG_DATA_HOME:-$HOME/.local/share}/tos/acts}"
stand="antiquity"
only=""
build=0
live=0
live_port="${TOS_LIVE_PORT:-8743}"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --live) live=1 ;;
    --live-port) live_port="$2"; shift ;;
    --build) build=1 ;;
    --port) port="$2"; shift ;;
    --store) store="$2"; shift ;;
    --stand) stand="$2"; shift ;;
    --only) only="$2"; shift ;;
    -h|--help) sed -n '2,21p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "local-loop: unknown argument $1" >&2; exit 2 ;;
  esac
  shift
done

for tool in node npm cargo curl; do
  command -v "$tool" >/dev/null || { echo "local-loop: $tool is not installed" >&2; exit 1; }
done
site="$repo/access/deploy/cloudflare-worker/dist-public-research"
bridge_url="http://127.0.0.1:$port"
cd "$repo"

if [[ ! -d access/web/node_modules ]]; then
  echo "local-loop: installing the site's packages"
  npm ci --prefix access/web --no-audit --no-fund
fi
# The browser rules feed the live source server and a build; a site already built carries its own copy.
needs_build=0
[[ $build -eq 1 || ! -f "$site/home/index.html" ]] && needs_build=1
if [[ ( $live -eq 1 || $needs_build -eq 1 ) && ! -f access/deploy/cloudflare-worker/generated/tos_web_rules.js ]]; then
  echo "local-loop: the browser rules are not built (access/deploy/cloudflare-worker/generated);" >&2
  echo "  build them as access/web/INTERFACE_PLAN.md shows (cargo build -p tos-web-rules --features wasm, wasm-bindgen)" >&2
  exit 1
fi
if [[ $needs_build -eq 1 ]]; then
  echo "local-loop: building the stands (once; a link accepted later needs no build)"
  npm run build:public-research --prefix access/web
fi

# TOS_BRIDGE_BIN: a bridge built elsewhere (the application's practice ground shares the person's checkout's build).
if [[ -n "${TOS_BRIDGE_BIN:-}" && -x "$TOS_BRIDGE_BIN" ]]; then
  bin="$TOS_BRIDGE_BIN"
else
  echo "local-loop: building the bridge"
  cargo build --release --quiet -p tos-access --bin tos-access
  bin="$repo/target/release/tos-access"
fi

pids=()
stop() { for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done; wait 2>/dev/null || true; }
trap stop EXIT INT TERM

mkdir -p "$store"
"$bin" bridge "127.0.0.1:$port" --site "$site" --store "$store" --bonsai "$repo/bonsai" &
pids+=($!)
for _ in $(seq 1 100); do
  curl -fsS "$bridge_url/__bridge/v1/hello" >/dev/null 2>&1 && break
  kill -0 "${pids[0]}" 2>/dev/null || { echo "local-loop: the bridge did not start" >&2; exit 1; }
  sleep 0.1
done

node bonsai/lib/cli.mjs apply-accepted ${only:+"$only"} --bridge "$bridge_url" --follow &
pids+=($!)

if [[ $live -eq 1 ]]; then
  (cd access/web && TOS_INTERFACE_LIVE=1 TOS_BRIDGE="$bridge_url" \
    exec ./node_modules/.bin/vite --mode public-research --host 127.0.0.1 --port "$live_port" --strictPort --clearScreen false) &
  pids+=($!)
  cat <<EOF

  Live stand: http://127.0.0.1:$live_port/$stand/   (the panel «Интерфейс» is at the bottom left)
  Bridge:     $bridge_url   (MCP: $bridge_url/mcp)

  Tell an agent in this checkout what to change («сделай карту плотнее»). It edits access/web/src, the page shows it
  at once, and it records the change:   node access/web/tools/interface-edits/cli.mjs commit "<the person's words>"
  Back: «Откатить последнюю», «К этой точке», «Вернуть» in the panel, or cli.mjs undo | rollback <commit|base> | redo <commit>.
  The canon still changes only through «Принять». Ctrl-C stops everything.

EOF
  wait -n "${pids[@]}"
  exit
fi

cat <<EOF

  Stand:   $bridge_url/$stand/
  MCP:     $bridge_url/mcp   (stdio: $bin bridge mcp --connect 127.0.0.1:$port)
  Journal: $store
  Bonsai:  $repo/bonsai/   (accepted forms are written into the stand they belong to; review them with git diff)

  An agent proposes (a link between two places, a title, an image's words, a fragment) on any stand; you accept it
  in «Рассмотрение» once its form is filled; it is written into that stand's bonsai and appears on its map.
  Ctrl-C stops everything.

EOF
wait -n "${pids[@]}"
