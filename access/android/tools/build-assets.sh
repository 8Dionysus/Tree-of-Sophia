#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 3 ]]; then
    printf 'Usage: %s OUTPUT_DIR BUILD_WORK_DIR VERIFIED_VOICE_DIR\n' "$0" >&2
    exit 2
fi

tools_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(cd "$tools_dir/../../.." && pwd)"
output="$(realpath -m "$1")"
work="$(realpath -m "$2")"
voice="$(realpath "$3")"
export CARGO_TARGET_DIR="$work/cargo"
mkdir -p "$work"
cd "$repo"

[[ $(wasm-bindgen --version) == "wasm-bindgen 0.2.128" ]]
cargo build --locked --release -p tos-web-rules --features wasm --target wasm32-unknown-unknown
wasm-bindgen --target web --out-name tos_web_rules --out-dir access/deploy/cloudflare-worker/generated \
    "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/tos_web_rules.wasm"
npm ci --prefix access/web
npm --prefix access/web run build:android -- --outDir "$work/site"
"${TOS_PACKAGER_PYTHON:-python3}" "$tools_dir/prepare_media.py" "$work/iiif"
"${TOS_PACKAGER_PYTHON:-python3}" "$tools_dir/prepare_audio.py" "$voice" "$work/audio"
node "$tools_dir/stage-package.mjs" "$work/site" "$work/iiif" "$work/audio" "$output"
