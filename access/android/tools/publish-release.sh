#!/usr/bin/env bash
set -euo pipefail

apk="$(realpath "$1")"
version="$2"
commit="$3"
repo="${GITHUB_REPOSITORY:?Set GITHUB_REPOSITORY to the release repository}"
[[ "$version" =~ ^1\.0\.([1-9][0-9]*)$ && "$commit" =~ ^[0-9a-f]{40}$ ]]
sequence="${version##*.}"
asset="Tree-of-Sophia-Android-$version.apk"
[[ "${apk##*/}" == "$asset" ]]
tag="android-v$version"
api="repos/$repo"
title="Tree of Sophia Android $version"
notes="$(printf '%s\n\n%s' \
    "Download $asset and open it on Android 10 or later. Installing over the existing Tree of Sophia app keeps your local work." \
    "Offline snapshot from [the published source commit](https://github.com/$repo/commit/$commit).")"

releases="$(gh api --paginate --slurp "$api/releases?per_page=100")"
newer="$(jq -r --argjson sequence "$sequence" '
    [.[][] | select(.draft == false) | . as $release
     | .tag_name | capture("^android-v1\\.0\\.(?<number>[1-9][0-9]*)$")
     | (.number | tonumber) as $number | select($number > $sequence)
     | {number: $number, url: $release.html_url}]
    | sort_by(.number) | last | .url // empty
' <<< "$releases")"
if [[ -n "$newer" ]]; then
    printf 'A newer Android release is already public.\n' >&2
    printf '%s\n' "$newer"
    exit 0
fi

release="$(jq -c --arg tag "$tag" '
    [.[][] | select(.tag_name == $tag)] |
    if length > 1 then error("Multiple releases claim the Android tag") else .[0] end
' <<< "$releases")"
ref="$(git ls-remote --refs "https://github.com/$repo.git" "refs/tags/$tag")"
if [[ -z "$ref" && "$release" == null ]]; then
    gh api --method POST "$api/git/refs" -f "ref=refs/tags/$tag" -f "sha=$commit" >/dev/null
fi
gh api "$api/git/ref/tags/$tag" |
    jq -e --arg commit "$commit" '.object.type == "commit" and .object.sha == $commit' >/dev/null

if [[ "$release" == null ]]; then
    release="$(jq -n --arg tag "$tag" --arg title "$title" --arg notes "$notes" --arg commit "$commit" '
        {tag_name: $tag, target_commitish: $commit, name: $title, body: $notes, draft: true, make_latest: "false"}
    ' | gh api --method POST "$api/releases" --input -)"
fi
release_id="$(jq -er '.id | select(type == "number")' <<< "$release")"
if [[ "$(jq -r '.draft' <<< "$release")" == false ]]; then
    jq -er --arg apk "$asset" '
        select(.prerelease == false) |
        select([.assets[] | select(.state == "uploaded" and (.name == $apk or .name == ($apk + ".sha256")))] | length == 2) |
        .html_url
    ' <<< "$release"
    exit 0
fi
jq -e --arg title "$title" --arg notes "$notes" '
    .draft == true and .name == $title and .body == $notes
' <<< "$release" >/dev/null

(
    cd "$(dirname "$apk")"
    sha256sum "$asset" > "$asset.sha256"
)

matches_asset() {
    jq -e --arg name "$1" --arg digest "$2" --argjson size "$3" '
        any(.[]; .name == $name and .state == "uploaded" and .digest == $digest and .size == $size)
    ' >/dev/null
}

asset_api="$api/releases/$release_id/assets?per_page=100"
uploaded="$(gh api "$asset_api")"
jq -e --arg apk "$asset" 'all(.[]; .name == $apk or .name == ($apk + ".sha256"))' <<< "$uploaded" >/dev/null
for file in "$apk" "$apk.sha256"; do
    read -r digest _ < <(sha256sum "$file")
    size="$(stat -c %s "$file")"
    if ! matches_asset "${file##*/}" "sha256:$digest" "$size" <<< "$uploaded"; then
        gh release upload --repo "$repo" "$tag" "$file" --clobber >&2
        uploaded="$(gh api "$asset_api")"
        matches_asset "${file##*/}" "sha256:$digest" "$size" <<< "$uploaded"
    fi
done
gh api --method PATCH "$api/releases/$release_id" -F draft=false -f make_latest=false |
    jq -er --arg tag "$tag" 'select(.tag_name == $tag and .draft == false and .prerelease == false) | .html_url'
