package com.treeofsophia.reader

import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.URL
import javax.net.ssl.HttpsURLConnection

internal class AndroidRelease private constructor(
    val version: String,
    val versionCode: Long,
    val bytes: Long,
    val sha256: String,
) {
    val apkName = "Tree-of-Sophia-Android-$version.apk"
    val downloadUrl = "https://github.com/$REPOSITORY/releases/download/android-v$version/$apkName"

    companion object {
        internal const val REPOSITORY = "8Dionysus/Tree-of-Sophia"
        private const val RELEASE_ASSET_LIMIT = 2L * 1024 * 1024 * 1024
        private val versionPattern = Regex("""1\.0\.([1-9][0-9]*)""")
        private val shaPattern = Regex("[0-9a-f]{64}")

        fun fromAsset(version: String, bytes: Long, sha256: String): AndroidRelease? {
            val sequence = versionPattern.matchEntire(version)?.groupValues?.get(1)?.toLongOrNull()
                ?: return null
            // The Android build uses versionName 1.0.<run number> and versionCode run number + 1.
            if (sequence >= Int.MAX_VALUE || bytes !in 1L until RELEASE_ASSET_LIMIT || !shaPattern.matches(sha256)) {
                return null
            }
            return AndroidRelease(version, sequence + 1, bytes, sha256)
        }

        fun latest(releases: JSONArray): AndroidRelease? = releases.objects().mapNotNull { release ->
            val tag = release.optString("tag_name")
            if (!tag.startsWith("android-v") || release.optBoolean("draft", true) ||
                release.optBoolean("prerelease", true)) return@mapNotNull null
            val version = tag.removePrefix("android-v")
            val asset = release.optJSONArray("assets")?.objects()?.singleOrNull {
                it.optString("name") == "Tree-of-Sophia-Android-$version.apk" &&
                    it.optString("state") == "uploaded"
            } ?: return@mapNotNull null
            val digest = asset.optString("digest")
            if (!digest.startsWith("sha256:")) return@mapNotNull null
            val update = fromAsset(version, asset.optLong("size"), digest.removePrefix("sha256:"))
                ?: return@mapNotNull null
            update.takeIf { asset.optString("browser_download_url") == it.downloadUrl }
        }.maxByOrNull { it.versionCode }

        private fun JSONArray.objects(): Sequence<JSONObject> =
            (0 until length()).asSequence().mapNotNull(::optJSONObject)
    }
}

internal object GitHubReleases {
    private const val PAGE_SIZE = 20
    private const val MAX_PAGES = 5
    private const val MAX_PAGE_BYTES = 4 * 1024 * 1024

    fun latest(): AndroidRelease? {
        for (page in 1..MAX_PAGES) {
            val url = URL("https://api.github.com/repos/${AndroidRelease.REPOSITORY}/releases?per_page=$PAGE_SIZE&page=$page")
            val connection = (url.openConnection() as HttpsURLConnection).apply {
                instanceFollowRedirects = false
                connectTimeout = 6_000
                readTimeout = 8_000
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
            }
            try {
                if (connection.responseCode != 200) throw IOException("Could not read GitHub Releases")
                val releases = connection.inputStream.use { input ->
                    val output = ByteArrayOutputStream()
                    val buffer = ByteArray(8192)
                    var count = input.read(buffer)
                    while (count >= 0) {
                        if (output.size() + count > MAX_PAGE_BYTES) throw IOException("Release page is too large")
                        output.write(buffer, 0, count)
                        count = input.read(buffer)
                    }
                    JSONArray(output.toString(Charsets.UTF_8.name()))
                }
                // The publisher does not make an older Android version public after a newer one.
                AndroidRelease.latest(releases)?.let { return it }
                if (connection.getHeaderField("Link")?.contains("rel=\"next\"") != true) return null
            } finally {
                connection.disconnect()
            }
        }
        throw IOException("Android release not found within the release feed limit")
    }
}
