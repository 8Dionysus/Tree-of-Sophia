#!/usr/bin/env bash
# The local loop of the act desk in one command (TOS-D-0089): the person's bridge with their act journal and MCP for
# agents, and the bonsai's applier that writes a link the person accepts into this checkout's bonsai, so the
# Antiquity map draws it at once, with no build and no CI.
#
# The stands are served live from source (TOS-D-0090): a change an agent makes to the interface (access/web) is on
# the page at once, each such change is a local commit, and the page's «Интерфейс» panel takes back the last one or
# returns the interface to any earlier point (access/web/tools/interface-live/changes.mjs). --built serves the
# built site from the bridge instead, as before.
#
#   access/web/tools/local-loop.sh [--built] [--build] [--port 8742] [--store DIR] [--stand antiquity]
#
# --built    serve the built site from the bridge, without the live interface
# --build    build the public-research site again (with --built it is built once when missing)
# --port     the loopback port of the page (TOS_PORT, default 8742; live, the bridge takes the next one)
# --store    the person's act journal (TOS_STORE, default ~/.local/share/tos/acts)
# --stand    the stand whose accepted links are written (default antiquity)
#
# Everything stays on this machine: the page and the bridge listen on 127.0.0.1 only; the applier writes only the
# links of the stand's objects.json, interface commits hold only access/web, and nothing is written into ToS/.
# Ctrl-C stops everything.
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
port="${TOS_PORT:-8742}"
store="${TOS_STORE:-${XDG_DATA_HOME:-$HOME/.local/share}/tos/acts}"
stand="antiquity"
build=0
live=1
while [[ $# -gt 0 ]]; do
  case "$1" in
    --build) build=1 ;;
    --built) live=0 ;;
    --port) port="$2"; shift ;;
    --store) store="$2"; shift ;;
    --stand) stand="$2"; shift ;;
    -h|--help) sed -n '2,21p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "local-loop: unknown argument $1" >&2; exit 2 ;;
  esac
  shift
done

for tool in node npm cargo curl git; do
  command -v "$tool" >/dev/null || { echo "local-loop: $tool is not installed" >&2; exit 1; }
done
site="$repo/access/deploy/cloudflare-worker/dist-public-research"
cd "$repo"

if [[ ! -d access/web/node_modules ]]; then
  echo "local-loop: installing the site's packages"
  npm ci --prefix access/web --no-audit --no-fund
fi
if [[ ! -f access/deploy/cloudflare-worker/generated/tos_web_rules.js ]]; then
  echo "local-loop: the browser rules are not built (access/deploy/cloudflare-worker/generated);" >&2
  echo "  build them as access/web/INTERFACE_PLAN.md shows (cargo build -p tos-web-rules --features wasm, wasm-bindgen)" >&2
  exit 1
fi
if [[ $build -eq 1 || ( $live -eq 0 && ! -f "$site/home/index.html" ) ]]; then
  echo "local-loop: building the stands (once; a link accepted later needs no build)"
  npm run build:public-research --prefix access/web
fi
if [[ $live -eq 1 ]]; then
  # Behind the live page the bridge keeps the journal and MCP. It serves the built site's layers when there is a
  # build, and otherwise a page of its own for each stand, which only gives a page (and the applier) the key.
  bridge_port=$((port + 1))
  if [[ ! -f "$site/home/index.html" ]]; then
    site="$repo/target/tos-live-site"
    for page in access/web/*/index.html; do
      name="$(basename "$(dirname "$page")")"
      mkdir -p "$site/$name"
      printf '<!doctype html><meta charset="utf-8"><title>ToS bridge</title>\n' >"$site/$name/index.html"
    done
  fi
else
  bridge_port=$port
fi

echo "local-loop: building the bridge"
cargo build --release --quiet -p tos-access --bin tos-access
bin="$repo/target/release/tos-access"
bridge_url="http://127.0.0.1:$bridge_port"
page_url="http://127.0.0.1:$port"

pids=()
stop() { for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done; wait 2>/dev/null || true; }
trap stop EXIT INT TERM

mkdir -p "$store"
"$bin" bridge "127.0.0.1:$bridge_port" --site "$site" --store "$store" --bonsai "$repo/bonsai" &
pids+=($!)
for _ in $(seq 1 100); do
  curl -fsS "$bridge_url/__bridge/v1/hello" >/dev/null 2>&1 && break
  kill -0 "${pids[0]}" 2>/dev/null || { echo "local-loop: the bridge did not start" >&2; exit 1; }
  sleep 0.1
done

node bonsai/lib/cli.mjs apply-accepted "$stand" --bridge "$bridge_url" --follow &
pids+=($!)

if [[ $live -eq 1 ]]; then
  (cd access/web && TOS_BRIDGE="$bridge_url" exec node_modules/.bin/vite --mode public-research \
    --port "$port" --strictPort --clearScreen false) &
  pids+=($!)
  for _ in $(seq 1 200); do
    curl -fsS "$page_url/__interface/v1/changes" >/dev/null 2>&1 && break
    sleep 0.1
  done
fi

cat <<EOF

  Stand:   $page_url/$stand/
  MCP:     $page_url/mcp   (stdio: $bin bridge mcp --connect 127.0.0.1:$bridge_port)
  Journal: $store
  Bonsai:  $repo/bonsai/$stand/objects.json  (accepted links are written here; review them with git diff)

  An agent proposes a link (category «relation», change.link with both places); you accept it in «Рассмотрение»;
  the link is written into the bonsai and appears on the map.
EOF
if [[ $live -eq 1 ]]; then
  cat <<EOF

  Interface: an agent changes access/web, the page shows it at once, and the agent records it:
    node access/web/tools/interface-live/changes.mjs record "<what you asked for>"
  «Интерфейс» (bottom left) or Ctrl+Alt+Z takes back the last change; «Вернуть сюда» returns to any point.
EOF
fi
echo
echo "  Ctrl-C stops everything."
echo
wait -n "${pids[@]}"
