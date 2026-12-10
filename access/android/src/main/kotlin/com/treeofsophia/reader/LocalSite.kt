package com.treeofsophia.reader

import android.content.res.AssetManager
import android.net.Uri
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.IOException

internal class LocalSite(private val assets: AssetManager) {
    private val layerIndex by lazy {
        assets.open("site/android-layer-index.json").bufferedReader().use { JSONObject(it.readText()) }
    }

    fun intercept(request: WebResourceRequest): WebResourceResponse {
        if (!isLocal(request.url)) return text(403, "Forbidden")
        val head = request.method == "HEAD"
        if (!head && request.method != "GET") return text(405, "Method Not Allowed")

        val path = request.url.path ?: "/"
        val asset = assetFor(path)
        if (asset == null) {
            return if (request.isForMainFrame) open("not-found/index.html", 404, head)
            else text(404, "Not Found")
        }
        return open(asset, 200, head)
    }

    private fun assetFor(path: String): String? {
        routes[path.trimEnd('/')]?.let { return it }
        if (path in rootFiles) return path.drop(1)
        if (path.startsWith("/og/") && path.drop(4).matches(ogFile)) return path.drop(1)
        if (!path.startsWith(BASE)) return null
        return path.removePrefix(BASE).takeIf { candidate ->
            candidate.split('/').all { part ->
                part.matches(assetComponent) && !part.startsWith('.')
            }
        }
    }

    private fun open(asset: String, status: Int, head: Boolean): WebResourceResponse {
        val stored = if (asset.startsWith("public-corpus/")) layerIndex.getJSONObject("aliases").optString(asset, asset) else asset
        val stream = try {
            assets.open("site/$stored", AssetManager.ACCESS_STREAMING)
        } catch (_: IOException) {
            return text(404, "Not Found")
        }
        val type = when {
            asset.startsWith("layers/sha256/") -> layerIndex.getJSONObject("layerTypes").optString(asset.substringAfterLast('/'), "application/octet-stream")
            else -> mimeTypes[asset.substringAfterLast('.')] ?: "application/octet-stream"
        }
        val headers = securityHeaders.toMutableMap()
        val length = stream.available().toLong()
        headers["Content-Length"] = length.toString()
        val data = if (head) { stream.close(); empty() } else stream
        val encoding = if (type.startsWith("text/") || type in textTypes) "UTF-8" else null
        return WebResourceResponse(type, encoding, status, if (status == 200) "OK" else "Not Found", headers, data)
    }

    private fun text(status: Int, message: String) = WebResourceResponse(
        "text/plain", "UTF-8", status, message, securityHeaders, ByteArrayInputStream(message.toByteArray())
    )

    companion object {
        const val HOST = "appassets.androidplatform.net"
        const val ORIGIN = "https://$HOST"
        private const val BASE = "/__research/"
        private val routes = mapOf(
            "" to "home/index.html",
            "/zarathustra" to "zarathustra/index.html",
            "/antiquity" to "antiquity/index.html",
            "/aesthetics" to "aesthetics/index.html",
            "/population" to "population/index.html"
        )
        private val rootFiles = setOf("/theme.js", "/favicon.svg", "/favicon.ico", "/apple-touch-icon.png", "/robots.txt", "/sitemap.xml")
        private val assetComponent = Regex("[A-Za-z0-9_.-]{1,255}")
        private val ogFile = Regex("[a-z-]+\\.jpg")
        private val textTypes = setOf("application/javascript", "application/json", "application/xml", "image/svg+xml")
        private val mimeTypes = mapOf(
            "html" to "text/html", "js" to "application/javascript", "mjs" to "application/javascript",
            "css" to "text/css", "json" to "application/json", "wasm" to "application/wasm",
            "svg" to "image/svg+xml", "png" to "image/png", "jpg" to "image/jpeg", "jpeg" to "image/jpeg",
            "webp" to "image/webp", "gif" to "image/gif", "avif" to "image/avif", "ico" to "image/x-icon",
            "woff2" to "font/woff2", "woff" to "font/woff", "ttf" to "font/ttf", "otf" to "font/otf",
            "dzi" to "application/xml", "xml" to "application/xml", "txt" to "text/plain",
        )
        private val securityHeaders = mapOf(
            "Content-Security-Policy" to "default-src 'self'; base-uri 'none'; object-src 'none'; frame-src 'none'; " +
                "frame-ancestors 'none'; form-action 'self'; script-src 'self' 'wasm-unsafe-eval'; " +
                "style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:",
            "Cross-Origin-Opener-Policy" to "same-origin",
            "Cross-Origin-Embedder-Policy" to "require-corp",
            "Cross-Origin-Resource-Policy" to "same-origin",
            "X-Content-Type-Options" to "nosniff",
            "Referrer-Policy" to "no-referrer",
            "Cache-Control" to "no-store"
        )

        fun isLocal(uri: Uri) = uri.scheme == "https" && uri.host == HOST && uri.userInfo == null && uri.port == -1

        fun appLink(uri: Uri?): Uri? {
            if (uri?.scheme != "https" || uri.userInfo != null || uri.port != -1) return null
            if (uri.host != "treeofsophia.com" && uri.host != "www.treeofsophia.com") return null
            val path = uri.path?.trimEnd('/') ?: ""
            if (path !in routes) return null
            return uri.buildUpon().authority(HOST).path("$path/").build()
        }

        fun publicLink(uri: Uri): Uri? {
            if (!isLocal(uri) || (uri.path?.trimEnd('/') ?: "") !in routes) return null
            return uri.buildUpon().authority("treeofsophia.com").build()
        }

        /** The page a local address shows: "" for the choice of stands, a stand's path, or null for anything else. */
        fun page(address: String?): String? {
            val uri = address?.let(Uri::parse) ?: return null
            return (uri.path?.trimEnd('/') ?: "").takeIf { isLocal(uri) && it in routes }
        }

        private fun empty() = ByteArrayInputStream(ByteArray(0))

    }
}
