#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 ]]; then
    printf 'Usage: %s AAPT APK\n' "$0" >&2
    exit 2
fi

permissions="$( "$1" dump permissions "$2" )"
while IFS= read -r permission; do
    case "$permission" in
        android.permission.INTERNET|android.permission.ACCESS_NETWORK_STATE|android.permission.REQUEST_INSTALL_PACKAGES)
            ;;
        com.treeofsophia.reader.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION)
            # AndroidX Core declares this signature permission for its own receivers.
            ;;
        *)
            printf 'Unexpected permission in the Android APK: %s\n' "$permission" >&2
            exit 1
            ;;
    esac
done < <(sed -nE "s/^uses-permission(-sdk-[0-9]+)?: name='([^']+)'.*$/\2/p" <<< "$permissions")
