#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 ]]; then
    printf 'Usage: %s UNSIGNED_APK SIGNED_APK\n' "$0" >&2
    exit 2
fi

input="$(realpath "$1")"
output="$(realpath -m "$2")"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Set ANDROID_HOME to the Android SDK}}"
tools="$sdk/build-tools/36.0.0"
: "${TOS_ANDROID_KEYSTORE:?Set the path to the app signing keystore}"
: "${TOS_ANDROID_KEY_ALIAS:?Set the app signing key alias}"
: "${TOS_ANDROID_STORE_PASSWORD:?Set the keystore password}"
: "${TOS_ANDROID_KEY_PASSWORD:?Set the app signing key password}"

if [[ -e "$output" || -L "$output" ]]; then
    printf 'Output already exists: %s\n' "$output" >&2
    exit 1
fi

if [[ -f "$input.sha256" ]]; then
    read -r digest _ < "$input.sha256"
    [[ "$digest" =~ ^[0-9a-f]{64}$ ]]
    printf '%s  %s\n' "$digest" "$input" | sha256sum --check --status
fi

package="$("$tools/aapt" dump badging "$input")"
if [[ "$package" != "package: name='com.treeofsophia.reader' "* ]]; then
    printf 'Expected a Tree of Sophia APK.\n' >&2
    exit 1
fi
permissions="$("$tools/aapt" dump permissions "$input")"
if [[ "$permissions" == *android.permission.INTERNET* ]]; then
    printf 'The APK requests Internet access.\n' >&2
    exit 1
fi
if "$tools/apksigner" verify "$input" >/dev/null 2>&1; then
    printf 'The input APK already has a valid signature.\n' >&2
    exit 1
fi

"$tools/zipalign" -c -P 16 4 "$input"
temporary="$(mktemp -d --tmpdir="$(dirname "$output")" .tos-sign.XXXXXX)"
trap 'rm -rf -- "$temporary"' EXIT

"$tools/apksigner" sign --ks "$TOS_ANDROID_KEYSTORE" --ks-key-alias "$TOS_ANDROID_KEY_ALIAS" \
    --ks-pass env:TOS_ANDROID_STORE_PASSWORD --key-pass env:TOS_ANDROID_KEY_PASSWORD \
    --v4-signing-enabled false --out "$temporary/update.apk" "$input"
verified="$("$tools/apksigner" verify --print-certs "$temporary/update.apk")"
if [[ -n "${TOS_ANDROID_SIGNER_SHA256:-}" ]]; then
    signer="$(awk -F ': ' '/^Signer #[0-9]+ certificate SHA-256 digest:/ {print $2}' <<< "$verified")"
    if [[ "$signer" != "$TOS_ANDROID_SIGNER_SHA256" ]]; then
        printf 'APK signing certificate differs from the release certificate.\n' >&2
        exit 1
    fi
fi
printf '%s\n' "$verified"
ln -- "$temporary/update.apk" "$output"
printf 'Signed APK: %s\n' "$output"
