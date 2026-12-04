package com.treeofsophia.reader

import android.app.DownloadManager
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.security.MessageDigest

internal class UpdateFileProvider : FileProvider()

internal class UpdateDownloads(private val context: Context) {
    sealed interface Status {
        data class Transferring(
            val id: Long,
            val release: AndroidRelease,
            val bytesDownloaded: Long,
            val waitingForWifi: Boolean,
        ) : Status

        data class Ready(val id: Long, val release: AndroidRelease, val uri: Uri) : Status
        data class Failed(val message: Int) : Status
    }

    private data class Pending(val release: AndroidRelease, val id: Long = 0)
    private data class Row(val status: Int, val bytes: Long, val reason: Int)
    private data class VerifiedFile(val id: Long, val size: Long, val modified: Long)

    private val manager get() = context.getSystemService(DownloadManager::class.java)
        ?: throw IOException("The system download manager is unavailable")
    private val preferences = context.getSharedPreferences("android-updates", Context.MODE_PRIVATE)
    private var verified: VerifiedFile? = null

    fun status(): Status? {
        val pending = recover() ?: return null
        if (pending.release.versionCode <= BuildConfig.VERSION_CODE) {
            discard(pending)
            return null
        }
        val row = manager.query(DownloadManager.Query().setFilterById(pending.id))?.use {
            if (it.moveToFirst()) Row(
                it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)),
                it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)),
                it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)),
            ) else null
        }
        return when (row?.status) {
            DownloadManager.STATUS_PENDING, DownloadManager.STATUS_RUNNING, DownloadManager.STATUS_PAUSED ->
                Status.Transferring(pending.id, pending.release, row.bytes,
                    row.status == DownloadManager.STATUS_PAUSED && row.reason == DownloadManager.PAUSED_QUEUED_FOR_WIFI)
            DownloadManager.STATUS_SUCCESSFUL -> verifyCompleted(pending)
            else -> {
                discard(pending)
                Status.Failed(if (row?.reason == DownloadManager.ERROR_INSUFFICIENT_SPACE) {
                    R.string.update_storage
                } else R.string.update_download_failed)
            }
        }
    }

    fun start(release: AndroidRelease): Status? {
        status()?.let { if (it !is Status.Failed) return it }
        if (release.versionCode <= BuildConfig.VERSION_CODE) return null
        val apk = fileFor(release)
        val directory = checkNotNull(apk.parentFile)
        if ((!directory.isDirectory && !directory.mkdirs()) || directory.usableSpace < release.bytes) {
            return Status.Failed(R.string.update_storage)
        }
        if (apk.exists() && !apk.delete()) return Status.Failed(R.string.update_download_failed)

        val pending = Pending(release)
        save(pending)
        var id = 0L
        try {
            id = manager.enqueue(DownloadManager.Request(Uri.parse(release.downloadUrl))
                .setTitle(context.getString(R.string.update_version, release.version))
                .setMimeType(APK_TYPE)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
                .setDestinationInExternalFilesDir(context, null, "updates/${release.apkName}"))
            check(id > 0)
            save(pending.copy(id = id))
            return Status.Transferring(id, release, 0, false)
        } catch (error: Exception) {
            discard(pending.copy(id = id))
            throw error
        }
    }

    fun cancel(id: Long) {
        recover()?.takeIf { it.id == id }?.let(::discard)
    }

    private fun recover(): Pending? {
        val pending = preferences.getString(PENDING_KEY, null)?.let { source ->
            runCatching {
                val data = JSONObject(source)
                AndroidRelease.fromAsset(data.getString("version"), data.getLong("size"), data.getString("sha256"))
                    ?.let { Pending(it, data.optLong("id")) }
            }.getOrNull()
        } ?: return null
        if (pending.id > 0) return pending

        // A process can stop after enqueue succeeds but before its ID is saved.
        val id = manager.query(DownloadManager.Query())?.use { cursor ->
            val uriColumn = cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_URI)
            val idColumn = cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_ID)
            var found = 0L
            while (cursor.moveToNext() && found == 0L) {
                if (cursor.getString(uriColumn) == pending.release.downloadUrl) found = cursor.getLong(idColumn)
            }
            found
        } ?: 0L
        if (id == 0L) {
            discard(pending)
            return null
        }
        return pending.copy(id = id).also(::save)
    }

    private fun save(pending: Pending) {
        val release = pending.release
        val data = JSONObject().put("id", pending.id).put("version", release.version)
            .put("size", release.bytes).put("sha256", release.sha256)
        if (!preferences.edit().putString(PENDING_KEY, data.toString()).commit()) {
            throw IOException("Could not record the download")
        }
    }

    private fun discard(pending: Pending) {
        if (pending.id > 0) manager.remove(pending.id)
        fileFor(pending.release).delete()
        preferences.edit().remove(PENDING_KEY).commit()
        verified = null
    }

    private fun verifyCompleted(pending: Pending): Status {
        val apk = fileFor(pending.release)
        val stamp = VerifiedFile(pending.id, apk.length(), apk.lastModified())
        if (stamp != verified) {
            val valid = apk.isFile && stamp.size == pending.release.bytes &&
                runCatching {
                    checksum(apk) == pending.release.sha256 && matchesInstalledApp(apk, pending.release)
                }.getOrDefault(false)
            if (!valid) {
                discard(pending)
                return Status.Failed(R.string.update_verification_failed)
            }
            verified = stamp
        }
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.updates", apk)
        return Status.Ready(pending.id, pending.release, uri)
    }

    private fun fileFor(release: AndroidRelease): File {
        val root = context.getExternalFilesDir(null) ?: throw IOException("Update storage is unavailable")
        return File(root, "updates/${release.apkName}")
    }

    private fun checksum(apk: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        apk.inputStream().use {
            val buffer = ByteArray(128 * 1024)
            var count = it.read(buffer)
            while (count >= 0) {
                digest.update(buffer, 0, count)
                count = it.read(buffer)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }

    @Suppress("DEPRECATION")
    private fun matchesInstalledApp(apk: File, release: AndroidRelease): Boolean {
        val packages = context.packageManager
        val signing = PackageManager.GET_SIGNING_CERTIFICATES
        val archive = packages.getPackageArchiveInfo(apk.path, signing) ?: return false
        if (archive.packageName != context.packageName || archive.longVersionCode != release.versionCode ||
            archive.versionName != release.version) return false
        val installed = packages.getPackageInfo(context.packageName, signing)
        val originalSigners = installed.signingInfo?.apkContentsSigners?.toSet().orEmpty()
        return archive.longVersionCode > installed.longVersionCode && originalSigners.isNotEmpty() &&
            archive.signingInfo?.apkContentsSigners?.toSet() == originalSigners
    }

    companion object {
        const val APK_TYPE = "application/vnd.android.package-archive"
        private const val PENDING_KEY = "pending-download"
    }
}
