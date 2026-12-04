# Tree of Sophia for Android

The app installs the four public research stands and their public corpus on
Android 10 and later. A current Android System WebView supplies the renderer.
The Kotlin app serves the installed files at a private HTTPS origin. It includes
the same research interface, Rust/WASM rules, search indexes, original languages,
editions, retained revisions and visualizations as the public site.
The first launch works in airplane mode.

Research notebooks, graphs, the source shelf, view preferences and the act
journal are stored on the device. Android's document picker handles imports and
exports. Whole-work exports and individual research records use the site's
existing formats. The home screen links to the last place visited. Sharing
produces a public Tree of Sophia URL with the corresponding place or subject.

Museum images keep the captions and source links from the stands. Local image
pyramids preserve the full pixel dimensions of each admitted IIIF service and
load tiles as the reader zooms. Zarathustra's parallel reader uses a bundled
German Thorsten voice for synthetic narration and highlights the same phrases
as on the web. Its signed archive contains the voice weights and the phoneme
inputs for every phrase. Android generates one phrase at a time and prepares
the next phrase while audio plays.

External references can be opened by the user in another app. Those websites
have their own connectivity requirements. A new signed APK updates the embedded
snapshot. The app uses the same package ID and signing identity to retain on-device
work across updates.

## Install from GitHub Releases

Download the signed `Tree-of-Sophia-Android-*.apk` from the newest Android
release under [GitHub Releases](https://github.com/8Dionysus/Tree-of-Sophia/releases)
and open it on your phone. Install it over the existing app to keep local
notebooks, preferences and your reading position. Each verified site publication
builds and publishes an Android release from the same commit.

The app checks GitHub Releases when it opens with an internet connection and
offers any newer signed APK. **Updates** on the home screen checks on demand.
You choose whether to download the package and confirm the installation in
Android. The app checks the SHA-256, version and signing certificate before
handing the APK to Android. On the first in-app update, Android may ask you to
allow this source to install packages.

## Build from GitHub

Open [Actions → Android APK](https://github.com/8Dionysus/Tree-of-Sophia/actions/workflows/android-apk.yml)
and use **Run workflow** to build the selected ref. The run's artifacts
include an unsigned APK, its SHA-256 file and the public snapshot receipt.
The APK version code is the workflow run number plus one.

To sign a manual build, use the same key as the installed app and a higher
version code. The signer reads `TOS_ANDROID_KEYSTORE`,
`TOS_ANDROID_KEY_ALIAS`, `TOS_ANDROID_STORE_PASSWORD` and
`TOS_ANDROID_KEY_PASSWORD` from the environment.

```sh
access/android/tools/sign-apk.sh /absolute/downloaded-unsigned.apk /absolute/Tree-of-Sophia-update.apk
adb install -r /absolute/Tree-of-Sophia-update.apk
```

Keep the APK's `.sha256` companion beside the unsigned file for verification
during signing. The workflow run number is shared by the manual and automated
builds. Match the package receipt's source commit to the release you intend to
install before signing it.

## Build on Linux

Use the pinned Gradle Wrapper, JDK 21, Android SDK Platform 36 and Build-Tools
36.0.0. Set `ANDROID_HOME` and prepare Node 22+, the repository's pinned Rust
toolchain and WASM target, and `wasm-bindgen 0.2.128` on `PATH` via the
[existing release recipe](../../docs/RELEASING.md). Install the build-time Python
packages in a Python 3.12 environment using
[`tools/requirements.txt`](tools/requirements.txt). Set `TOS_PACKAGER_PYTHON` to
that environment's interpreter when it differs from `python3`.

Run from the repository root with absolute build paths.

```sh
access/android/tools/build-assets.sh /absolute/output/assets /absolute/build/cache
access/android/gradlew -p access/android -PtosOfflineAssets=/absolute/output/assets \
    -PtosVersionName="$NEXT_VERSION_NAME" -PtosVersionCode="$NEXT_VERSION_CODE" assembleRelease
```

Choose a version code above the installed one. With the signing environment
above, `assembleRelease` signs the APK. Supplying
`-PtosAndroidBuildDir=/absolute/build/android` redirects Gradle outputs.

The packager uses the site's Vite build and the existing ToS layer stores.
It resolves the public inputs before Vite runs and checks source digests,
editions in current and retained manifests, Vite assets, museum-image tiles,
and narration inputs. It downloads the
[pinned Thorsten voice files](https://huggingface.co/rhasspy/piper-voices/tree/9642c3d66c983be64ac78d7c95eaa30aee17f638/de/de_DE/thorsten/high)
and verifies their hashes. A third argument to `build-assets.sh` selects a
directory containing those three exact files. The voice dataset is CC0 and
the package carries the model card.

The build may fetch public inputs. The WebView reads from the installed APK
with network loads disabled. The native updater uses the internet independently.
Use a clean worktree because the site builder captures the current research
revision.

Verify the APK with the SDK's `apksigner verify`. On a clean Android 15 device
or emulator, install it and disable Wi-Fi and mobile data before first launch.
Exercise all four stands, full-text search, edition reading, a museum image at
zoom, parallel German narration, notebook persistence after restart, and a
document export and import.
