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

## Build on Linux

Use the pinned Gradle Wrapper, JDK 21, Android SDK Platform 36 and Build-Tools
36.0.0. Prepare Node 22+, the repository's pinned Rust toolchain and WASM target,
and `wasm-bindgen 0.2.128` via the [existing release recipe](../../docs/RELEASING.md).
Set `TOS_PACKAGER_PYTHON` to a Python 3.12 environment with Pillow 12.3.0 and
piper-tts 1.4.2.

Place the three files from the [pinned Thorsten voice directory](https://huggingface.co/rhasspy/piper-voices/tree/9642c3d66c983be64ac78d7c95eaa30aee17f638/de/de_DE/thorsten/high)
in a local directory. The packager checks the model, configuration and model
card against SHA-256 values. The voice dataset is CC0 and the voice repository
is MIT-licensed. The app includes the model card.

Run from the repository root with absolute build paths.

```sh
access/android/tools/build-assets.sh /absolute/output/assets /absolute/build/cache /absolute/voice
access/android/gradlew -p access/android -PtosOfflineAssets=/absolute/output/assets assembleDebug
```

The packager uses the public site's Vite build and the existing ToS layer stores.
It verifies source digests, every edition in the current and retained manifests,
the whole set of Vite files, the dimensions and tiles of each museum image, and
the German narration inputs. The build may fetch these public inputs. The APK
ships with no network permission. Use a clean worktree because the public-site
builder captures the current research revision.

For a release APK, supply `TOS_ANDROID_KEYSTORE`, `TOS_ANDROID_KEY_ALIAS`,
`TOS_ANDROID_STORE_PASSWORD` and `TOS_ANDROID_KEY_PASSWORD` through the environment,
then use `assembleRelease`. Set `tosVersionCode` to an increasing integer for
updates. `-PtosAndroidBuildDir=/absolute/build/android` redirects Gradle outputs.
Keep your signing key for updates to this installation.

Verify the APK with the SDK's `apksigner verify`. On a clean Android 15 device
or emulator, install it and disable Wi-Fi and mobile data before first launch.
Exercise all four stands, full-text search, edition reading, a museum image at
zoom, parallel German narration, notebook persistence after restart, and a
document export and import.
