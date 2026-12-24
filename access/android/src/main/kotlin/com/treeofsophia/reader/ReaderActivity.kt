package com.treeofsophia.reader

import android.app.Activity
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Insets
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import android.window.BackEvent
import android.window.OnBackAnimationCallback
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

class ReaderActivity : Activity() {
    private lateinit var root: FrameLayout
    private lateinit var reader: WebView
    private lateinit var documents: DocumentExport
    private lateinit var narration: ChapterNarration
    private lateinit var updates: AppUpdates
    private var fileRequest: ValueCallback<Array<Uri>>? = null
    private var fullscreen: View? = null
    private var fullCallback: WebChromeClient.CustomViewCallback? = null
    private var readerAvailable = false

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        keepPhoneUpright(resources.configuration)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        if (Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(false)
        else @Suppress("DEPRECATION") run {
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        }
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        root = FrameLayout(this).apply {
            setBackgroundColor(getColor(R.color.reader_night))
            setOnApplyWindowInsetsListener { view, insets ->
                if (Build.VERSION.SDK_INT >= 30) {
                    val safe = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                    val keyboard = insets.getInsets(WindowInsets.Type.ime())
                    val space = if (fullscreen == null) Insets.max(safe, keyboard) else keyboard
                    view.setPadding(space.left, space.top, space.right, space.bottom)
                } else @Suppress("DEPRECATION") run {
                    view.setPadding(insets.systemWindowInsetLeft, insets.systemWindowInsetTop,
                        insets.systemWindowInsetRight, insets.systemWindowInsetBottom)
                }
                insets
            }
        }
        setContentView(root)
        documents = DocumentExport(this, state, { startPicker(it, EXPORT) }, ::notice)
        narration = ChapterNarration(assets)
        updates = AppUpdates(this)
        installReader(state)
        if (Build.VERSION.SDK_INT >= 34) {
            // Predictive back: the gesture's progress reaches the page, whose topmost layer follows the finger.
            onBackInvokedDispatcher.registerOnBackInvokedCallback(0, object : OnBackAnimationCallback {
                override fun onBackStarted(event: BackEvent) = backProgress(event.progress, event.swipeEdge)
                override fun onBackProgressed(event: BackEvent) = backProgress(event.progress, event.swipeEdge)
                override fun onBackCancelled() = backProgress(-1f, BackEvent.EDGE_LEFT)
                override fun onBackInvoked() {
                    backProgress(-1f, BackEvent.EDGE_LEFT)
                    back()
                }
            })
        } else if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(0, ::back)
        }
    }

    private fun installReader(state: Bundle? = null, retry: String? = null) {
        val site = LocalSite(assets)
        reader = WebView(this).apply {
            setBackgroundColor(getColor(R.color.reader_night))
            overScrollMode = View.OVER_SCROLL_NEVER
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = false
                allowContentAccess = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                blockNetworkLoads = true
                javaScriptCanOpenWindowsAutomatically = false
                setSupportMultipleWindows(false)
                mediaPlaybackRequiresUserGesture = true
            }
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) = site.intercept(request)

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val uri = request.url
                    if (LocalSite.isLocal(uri)) return false
                    if (!request.isForMainFrame) return true
                    LocalSite.appLink(uri)?.let {
                        view.loadUrl(it.toString())
                        return true
                    }
                    if (request.hasGesture() && uri.userInfo == null && uri.scheme in setOf("https", "http", "mailto")) {
                        openSource(uri)
                    }
                    return true
                }

                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                    val address = view.url
                    narration.cancel()
                    readerAvailable = false
                    closeFullscreen()
                    root.removeView(view)
                    view.destroy()
                    if (!isFinishing) AlertDialog.Builder(this@ReaderActivity)
                        .setMessage(R.string.reader_restart)
                        .setPositiveButton(android.R.string.ok) { _, _ -> installReader(retry = address) }
                        .setOnCancelListener { finish() }
                        .show()
                    return true
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowCustomView(view: View, callback: CustomViewCallback) {
                    if (fullscreen != null) {
                        callback.onCustomViewHidden()
                        return
                    }
                    fullscreen = view
                    fullCallback = callback
                    visibility = View.INVISIBLE
                    root.addView(view, FrameLayout.LayoutParams(-1, -1))
                    setBars(visible = false)
                }

                override fun onHideCustomView() = closeFullscreen()

                override fun onShowFileChooser(
                    webView: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams
                ): Boolean {
                    fileRequest?.onReceiveValue(null)
                    fileRequest = callback
                    if (!startPicker(params.createIntent(), IMPORT)) {
                        fileRequest = null
                        callback.onReceiveValue(null)
                    }
                    return true
                }
            }
            if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                WebViewCompat.addWebMessageListener(this, "TosAndroid", setOf(LocalSite.ORIGIN)) {
                    _, message, origin, mainFrame, reply ->
                    if (!mainFrame || !LocalSite.isLocal(origin)) return@addWebMessageListener
                    val packet = runCatching { JSONObject(message.data.orEmpty()) }.getOrNull()
                        ?: return@addWebMessageListener
                    when (packet.optString("type")) {
                        "theme" -> setTheme(packet)
                        "clipboard" -> copy(packet.optString("text"))
                        "share" -> Uri.parse(packet.optString("url")).let { url ->
                            LocalSite.publicLink(LocalSite.appLink(url) ?: url)?.let(::share)
                        }
                        "voice.play" -> narration.play(packet, reply)
                        "voice.prepare" -> narration.prepare(packet)
                        "voice.cancel" -> narration.cancel()
                        "updates.open" -> updates.open()
                        "export.begin", "export.chunk", "export.end", "export.cancel" -> documents.onMessage(packet, reply)
                    }
                }
            }
        }
        root.addView(reader, FrameLayout.LayoutParams(-1, -1))
        readerAvailable = true
        val restored = state?.getBundle("reader")?.let(reader::restoreState)
        if (restored == null) {
            val url = LocalSite.appLink(intent.data)?.toString() ?: retry?.takeIf { LocalSite.isLocal(Uri.parse(it)) }
            reader.loadUrl(url ?: "${LocalSite.ORIGIN}/")
        }
    }

    // A phone keeps the stands upright: the map, its tools and the reading sheet need a tall screen, and a phone
    // turned sideways leaves the map a strip. Tablets and unfolded screens turn freely.
    private fun keepPhoneUpright(configuration: Configuration) {
        requestedOrientation = if (configuration.smallestScreenWidthDp in 1 until 600) {
            ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT
        } else {
            ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        }
    }

    override fun onConfigurationChanged(configuration: Configuration) {
        super.onConfigurationChanged(configuration)
        keepPhoneUpright(configuration)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (readerAvailable) LocalSite.appLink(intent.data)?.let { reader.loadUrl(it.toString()) }
    }

    private fun setTheme(message: JSONObject) {
        val color = message.optString("background").takeIf { it.matches(Regex("#[a-fA-F0-9]{6}")) }
            ?.let(Color::parseColor) ?: getColor(R.color.reader_night)
        root.setBackgroundColor(color)
        if (Build.VERSION.SDK_INT >= 30) {
            val light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if (Color.luminance(color) > .4f) light else 0, light)
        } else @Suppress("DEPRECATION") run {
            val light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
            val other = window.decorView.systemUiVisibility and light.inv()
            window.decorView.systemUiVisibility = if (Color.luminance(color) > .4f) other or light else other
        }
    }

    private fun setBars(visible: Boolean) {
        if (Build.VERSION.SDK_INT >= 30) {
            val types = WindowInsets.Type.systemBars()
            if (visible) window.insetsController?.show(types)
            else {
                window.insetsController?.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                window.insetsController?.hide(types)
            }
        }
        root.requestApplyInsets()
    }

    private fun closeFullscreen() {
        val content = fullscreen ?: return
        fullscreen = null
        root.removeView(content)
        reader.visibility = View.VISIBLE
        fullCallback?.onCustomViewHidden()
        fullCallback = null
        setBars(visible = true)
    }

    private fun back() {
        if (fullscreen != null) {
            closeFullscreen()
            return
        }
        if (!readerAvailable) {
            finish()
            return
        }
        reader.evaluateJavascript("window.tosAndroidBack?.() === true") { handled ->
            if (handled != "true" && readerAvailable) {
                // The choice of stands is the app's first screen; a stand opened from a link returns to it.
                val page = LocalSite.page(reader.url)
                when {
                    page == "" -> finish()
                    reader.canGoBack() -> reader.goBack()
                    page != null -> reader.loadUrl("${LocalSite.ORIGIN}/")
                    else -> finish()
                }
            }
        }
    }

    // The page lets the layer Back would close shrink toward the edge the finger comes from; a negative progress ends it.
    private fun backProgress(progress: Float, edge: Int) {
        if (!readerAvailable || fullscreen != null) return
        val value = String.format(java.util.Locale.ROOT, "%.3f", progress)
        val fromRight = if (edge == BackEvent.EDGE_RIGHT) 1 else 0
        reader.evaluateJavascript("window.tosAndroidBackProgress?.($value,$fromRight)", null)
    }

    @Deprecated("Used by Android 10–12")
    override fun onBackPressed() = back()

    private fun openSource(uri: Uri) {
        try {
            startActivity(Intent.createChooser(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE),
                getString(R.string.open_source)))
        } catch (_: ActivityNotFoundException) {
            notice(R.string.no_link_handler)
        }
    }

    private fun copy(text: String) {
        if (text.length > 180000) return
        getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(getString(R.string.app_name), text))
    }

    private fun share(uri: Uri) {
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND)
            .setType("text/plain").putExtra(Intent.EXTRA_TEXT, uri.toString()), null))
    }

    @Suppress("DEPRECATION")
    private fun startPicker(intent: Intent, code: Int): Boolean = try {
        startActivityForResult(intent, code)
        true
    } catch (_: ActivityNotFoundException) {
        notice(R.string.no_document_handler)
        false
    }

    @Deprecated("Platform document picker result")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            EXPORT -> documents.finish(data?.data.takeIf { resultCode == RESULT_OK })
            IMPORT -> {
                val files = WebChromeClient.FileChooserParams.parseResult(resultCode, data)?.filter { it.scheme == "content" }
                fileRequest?.onReceiveValue(files?.takeIf { it.isNotEmpty() }?.toTypedArray())
                fileRequest = null
            }
        }
    }

    private fun notice(message: Int) = Toast.makeText(this, message, Toast.LENGTH_SHORT).show()

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (readerAvailable) outState.putBundle("reader", Bundle().also(reader::saveState))
        documents.saveState(outState)
    }

    override fun onPause() {
        updates.pause()
        if (readerAvailable) {
            reader.evaluateJavascript("window.dispatchEvent(new Event('tos-android-inactive'))", null)
            reader.onPause()
        }
        narration.cancel()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (readerAvailable) reader.onResume()
        updates.resume()
    }

    override fun onDestroy() {
        updates.destroy()
        fileRequest?.onReceiveValue(null)
        fileRequest = null
        documents.destroy()
        narration.destroy()
        if (readerAvailable) {
            closeFullscreen()
            root.removeView(reader)
            reader.destroy()
        }
        super.onDestroy()
    }

    private companion object {
        const val EXPORT = 410
        const val IMPORT = 411
    }
}
