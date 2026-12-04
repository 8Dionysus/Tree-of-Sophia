package com.treeofsophia.reader

import android.app.Activity
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.format.Formatter
import android.widget.FrameLayout
import android.widget.ProgressBar
import android.widget.Toast
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

internal class AppUpdates(private val activity: Activity) {
    private sealed interface Snapshot {
        data object Quiet : Snapshot
        data object Offline : Snapshot
        data object Current : Snapshot
        data object Unavailable : Snapshot
        data class Offer(val release: AndroidRelease) : Snapshot
        data class Download(val status: UpdateDownloads.Status) : Snapshot
    }

    private data class Progress(val dialog: AlertDialog, val bar: ProgressBar)

    private val context = activity.applicationContext
    private val downloads = UpdateDownloads(context)
    private val preferences = context.getSharedPreferences("android-updates", Context.MODE_PRIVATE)
    private val main = Handler(Looper.getMainLooper())
    private val poll = Runnable { refresh() }
    private var progress: Progress? = null
    private var dialog: AlertDialog? = null
    private var active = false
    private var destroyed = false
    private var busy = false
    private var queuedAction: (() -> Unit)? = null
    private var checkRequested = false
    private var manualRequested = false
    private var permissionRequested = false
    private var lastReadyId = 0L

    fun resume() {
        active = true
        checkRequested = true
        if (permissionRequested) {
            permissionRequested = false
            manualRequested = true
        }
        refresh()
    }

    fun pause() {
        active = false
        main.removeCallbacks(poll)
    }

    fun destroy() {
        pause()
        destroyed = true
        dialog?.dismiss()
    }

    fun open() {
        if (!active) return
        manualRequested = true
        Toast.makeText(activity, R.string.update_checking, Toast.LENGTH_SHORT).show()
        refresh()
    }

    private fun refresh() {
        if (!active || busy) return
        main.removeCallbacks(poll)
        val manual = manualRequested
        val check = manual || checkRequested
        manualRequested = false
        checkRequested = false
        runWork({
            val status = downloads.status()
            if (status != null) Snapshot.Download(status)
            else if (check) checkReleases(manual)
            else Snapshot.Quiet
        }) { result ->
            if (!active) return@runWork
            val snapshot = result.getOrElse { Snapshot.Unavailable }
            if (snapshot == Snapshot.Quiet) return@runWork
            val interactive = manual || manualRequested
            manualRequested = false
            present(snapshot, interactive)
        }
    }

    private fun checkReleases(manual: Boolean): Snapshot {
        val network = context.getSystemService(ConnectivityManager::class.java)
        val connected = network?.getNetworkCapabilities(network.activeNetwork)
            ?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
        if (!connected) return Snapshot.Offline
        val now = System.currentTimeMillis()
        if (!manual && preferences.getLong("next-check", 0) - now in 1L..CHECK_INTERVAL) {
            return Snapshot.Quiet
        }
        val result = runCatching { GitHubReleases.latest() }
        preferences.edit().putLong("next-check", now + if (result.isSuccess) CHECK_INTERVAL else RETRY_INTERVAL).apply()
        return result.fold({ release ->
            if (release != null && release.versionCode > BuildConfig.VERSION_CODE) Snapshot.Offer(release)
            else Snapshot.Current
        }, { Snapshot.Unavailable })
    }

    private fun present(snapshot: Snapshot, manual: Boolean) {
        when (snapshot) {
            Snapshot.Quiet -> Unit
            Snapshot.Offline -> if (manual) notice(R.string.update_offline) else Unit
            Snapshot.Current -> if (manual) notice(R.string.update_current) else Unit
            Snapshot.Unavailable -> if (manual) notice(R.string.update_unavailable) else Unit
            is Snapshot.Offer -> offer(snapshot.release)
            is Snapshot.Download -> presentDownload(snapshot.status, manual)
        }
    }

    private fun offer(release: AndroidRelease) {
        show(AlertDialog.Builder(activity)
            .setTitle(activity.getString(R.string.update_version, release.version))
            .setMessage(activity.getString(R.string.update_offer, Formatter.formatFileSize(activity, release.bytes)))
            .setPositiveButton(R.string.update_download) { _, _ ->
                whenIdle {
                    runWork({ downloads.start(release) }) { result ->
                        if (!active) return@runWork
                        val status = result.getOrElse { UpdateDownloads.Status.Failed(R.string.update_download_failed) }
                        if (status != null) presentDownload(status, true)
                    }
                }
            }
            .setNegativeButton(R.string.update_later, null))
    }

    private fun presentDownload(status: UpdateDownloads.Status, manual: Boolean) {
        when (status) {
            is UpdateDownloads.Status.Transferring -> {
                if (manual || progress?.dialog?.isShowing == true) showProgress(status)
                main.postDelayed(poll, DOWNLOAD_POLL)
            }
            is UpdateDownloads.Status.Ready -> if (manual || status.id != lastReadyId) {
                lastReadyId = status.id
                show(AlertDialog.Builder(activity)
                    .setTitle(activity.getString(R.string.update_version, status.release.version))
                    .setMessage(R.string.update_ready)
                    .setPositiveButton(R.string.update_install) { _, _ -> install(status) }
                    .setNegativeButton(R.string.update_later, null))
            }
            is UpdateDownloads.Status.Failed -> {
                progress?.dialog?.dismiss()
                notice(status.message)
            }
        }
    }

    private fun showProgress(status: UpdateDownloads.Status.Transferring) {
        val progress = progress?.takeIf { it.dialog.isShowing } ?: run {
            val bar = ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal).apply {
                max = 100
                contentDescription = activity.getString(R.string.update_downloading)
            }
            val slot = FrameLayout(activity).apply {
                val inset = (24 * resources.displayMetrics.density).toInt()
                setPadding(inset, 0, inset, 0)
                addView(bar, FrameLayout.LayoutParams(-1, -2))
            }
            val dialog = show(AlertDialog.Builder(activity)
                .setTitle(activity.getString(R.string.update_version, status.release.version))
                .setMessage(R.string.update_downloading)
                .setView(slot)
                .setPositiveButton(R.string.update_background, null)
                .setNegativeButton(R.string.update_cancel_download) { _, _ ->
                    whenIdle {
                        runWork({ downloads.cancel(status.id) }) {
                            if (it.isFailure && active) notice(R.string.update_download_failed)
                        }
                    }
                })
            Progress(dialog, bar).also { progress = it }
        }
        val soFar = status.bytesDownloaded.coerceIn(0, status.release.bytes)
        progress.bar.progress = (100 * soFar / status.release.bytes).toInt()
        progress.dialog.setMessage(if (status.waitingForWifi) activity.getString(R.string.update_waiting_wifi)
        else activity.getString(R.string.update_progress, Formatter.formatFileSize(activity, soFar),
            Formatter.formatFileSize(activity, status.release.bytes)))
    }

    private fun install(ready: UpdateDownloads.Status.Ready) {
        if (!activity.packageManager.canRequestPackageInstalls()) {
            show(AlertDialog.Builder(activity)
                .setTitle(R.string.update_install)
                .setMessage(R.string.update_install_permission)
                .setPositiveButton(R.string.update_settings) { _, _ ->
                    try {
                        activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:${activity.packageName}")))
                        permissionRequested = true
                    } catch (_: ActivityNotFoundException) {
                        notice(R.string.update_install_failed)
                    }
                }
                .setNegativeButton(android.R.string.cancel, null))
            return
        }
        whenIdle {
            runWork({ downloads.status() }) { result ->
                if (!active) return@runWork
                val verified = result.getOrNull() as? UpdateDownloads.Status.Ready
                if (verified?.id != ready.id) {
                    notice(R.string.update_verification_failed)
                    return@runWork
                }
                try {
                    activity.startActivity(Intent(Intent.ACTION_VIEW)
                        .setDataAndType(verified.uri, UpdateDownloads.APK_TYPE)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                } catch (_: ActivityNotFoundException) {
                    notice(R.string.update_install_failed)
                } catch (_: SecurityException) {
                    notice(R.string.update_install_failed)
                }
            }
        }
    }

    private fun notice(message: Int) {
        show(AlertDialog.Builder(activity).setTitle(R.string.update_title).setMessage(message)
            .setPositiveButton(android.R.string.ok, null))
    }

    private fun show(builder: AlertDialog.Builder): AlertDialog {
        dialog?.dismiss()
        return builder.show().also { dialog = it }
    }

    private fun whenIdle(action: () -> Unit) {
        if (busy) queuedAction = action else action()
    }

    private fun <T> runWork(task: () -> T, done: (Result<T>) -> Unit) {
        busy = true
        WORKER.execute {
            val result = runCatching(task)
            main.post {
                busy = false
                if (destroyed || activity.isFinishing) return@post
                val next = queuedAction
                queuedAction = null
                if (next != null) next() else done(result)
                if (manualRequested || checkRequested) refresh()
            }
        }
    }

    companion object {
        private val WORKER = Executors.newSingleThreadExecutor()
        private val CHECK_INTERVAL = TimeUnit.HOURS.toMillis(6)
        private val RETRY_INTERVAL = TimeUnit.MINUTES.toMillis(15)
        private const val DOWNLOAD_POLL = 1_500L
    }
}
