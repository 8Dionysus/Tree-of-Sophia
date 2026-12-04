#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 && $# != 3 ]]; then
    printf 'Usage: %s OUTPUT_DIR BUILD_WORK_DIR [VERIFIED_VOICE_DIR]\n' "$0" >&2
    exit 2
fi

tools_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(cd "$tools_dir/../../.." && pwd)"
output="$(realpath -m "$1")"
work="$(realpath -m "$2")"
voice="$(realpath -m "${3:-$work/thorsten}")"
voice_options=()
if [[ $# == 2 ]]; then
    voice_options=(--download-voice)
fi
export CARGO_TARGET_DIR="$work/cargo"
mkdir -p "$work"
cd "$repo"

[[ $(wasm-bindgen --version) == "wasm-bindgen 0.2.128" ]]
cargo build --locked --release -p tos-web-rules --features wasm --target wasm32-unknown-unknown
wasm-bindgen --target web --out-name tos_web_rules --out-dir access/deploy/cloudflare-worker/generated \
    "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/tos_web_rules.wasm"
# Populate the owner-declared files before Vite discovers imports on a fresh checkout.
homes="$(node bonsai/lib/layers.mjs homes)"
while IFS= read -r home; do
    node bonsai/lib/layers.mjs fetch "$home"
done <<< "$homes"
npm ci --no-audit --no-fund --prefix access/web
npm --prefix access/web run build:android -- --outDir "$work/site"
"${TOS_PACKAGER_PYTHON:-python3}" "$tools_dir/prepare_media.py" "$work/iiif"
"${TOS_PACKAGER_PYTHON:-python3}" "$tools_dir/prepare_audio.py" "$voice" "$work/audio" "${voice_options[@]}"
node "$tools_dir/stage-package.mjs" "$work/site" "$work/iiif" "$work/audio" "$output"
