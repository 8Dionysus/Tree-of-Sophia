plugins {
    id("com.android.application") version "9.1.1"
}

providers.gradleProperty("tosAndroidBuildDir").orNull?.let { layout.buildDirectory.set(file(it)) }

val offlineAssets = file(providers.gradleProperty("tosOfflineAssets").orElse("build/offline-assets").get())
val releaseStore = providers.environmentVariable("TOS_ANDROID_KEYSTORE")
val releaseAlias = providers.environmentVariable("TOS_ANDROID_KEY_ALIAS")
val releaseStorePassword = providers.environmentVariable("TOS_ANDROID_STORE_PASSWORD")
val releaseKeyPassword = providers.environmentVariable("TOS_ANDROID_KEY_PASSWORD")

android {
    namespace = "com.treeofsophia.reader"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.treeofsophia.reader"
        minSdk = 29
        targetSdk = 36
        versionCode = providers.gradleProperty("tosVersionCode").map(String::toInt).orElse(1).get()
        versionName = providers.gradleProperty("tosVersionName").orElse("1.0.0").get()
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures { buildConfig = true }
    androidResources { noCompress += "onnx" }

    if (releaseStore.isPresent) {
        signingConfigs.create("operator") {
            storeFile = file(releaseStore.get())
            keyAlias = releaseAlias.get()
            storePassword = releaseStorePassword.get()
            keyPassword = releaseKeyPassword.get()
        }
        buildTypes.getByName("release").signingConfig = signingConfigs.getByName("operator")
    }

    sourceSets.getByName("main").assets.directories.add(offlineAssets.path)
}

dependencies {
    implementation("androidx.core:core:1.17.0")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("com.microsoft.onnxruntime:onnxruntime-android:1.23.2")
}

val verifyOfflineAssets by tasks.registering {
    inputs.dir(offlineAssets)
    doLast {
        val assets = offlineAssets
        check(assets.resolve("site/android-package.json").isFile) {
            "Prepare the complete public research build with access/android/tools/build-assets.sh."
        }
    }
}

tasks.matching { it.name.startsWith("merge") && it.name.endsWith("Assets") }.configureEach {
    dependsOn(verifyOfflineAssets)
}
