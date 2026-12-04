package com.treeofsophia.reader

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.webkit.JavaScriptReplyProxy
import org.json.JSONObject
import java.io.File
import java.io.Writer
import java.util.concurrent.Executors

internal class DocumentExport(
    private val activity: Activity,
    state: Bundle?,
    private val openDocument: (Intent) -> Boolean,
    private val notify: (Int) -> Unit
) {
    private val io = Executors.newSingleThreadExecutor()
    private var active: Transfer? = null
    private val folder = File(activity.cacheDir, "exports")
    private var pending: File? = state?.getString("export")
        ?.takeIf { it.matches(Regex("tos-[A-Za-z0-9_-]+\\.tmp")) }
        ?.let { File(folder, it) }
    private var busy = pending != null

    private data class Transfer(val file: File, val writer: Writer, val name: String, val type: String)

    fun onMessage(message: JSONObject, reply: JavaScriptReplyProxy) {
        val id = message.optInt("id")
        if (id < 1) return
        io.execute {
            try {
                when (message.optString("type")) {
                    "export.begin" -> begin(message)
                    "export.chunk" -> {
                        val chunk = message.getString("chunk")
                        check(chunk.length <= 65536)
                        checkNotNull(active).writer.write(chunk)
                    }
                    "export.end" -> {
                        val transfer = checkNotNull(active)
                        transfer.writer.close()
                        active = null
                        activity.runOnUiThread {
                            pending = transfer.file
                            val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
                                .addCategory(Intent.CATEGORY_OPENABLE)
                                .setType(transfer.type)
                                .putExtra(Intent.EXTRA_TITLE, transfer.name)
                            if (!openDocument(intent)) {
                                finish(null)
                                acknowledge(reply, id, false)
                            } else acknowledge(reply, id, true)
                        }
                        return@execute
                    }
                    "export.cancel" -> discard()
                    else -> error("Unsupported export message")
                }
                acknowledge(reply, id, true)
            } catch (_: Exception) {
                discard()
                acknowledge(reply, id, false)
            }
        }
    }

    private fun begin(message: JSONObject) {
        check(!busy)
        val name = message.getString("name")
        val type = message.getString("mime")
        check(name.matches(Regex("[A-Za-z0-9_.-]{1,190}")) && !name.startsWith('.'))
        check(type in setOf("application/json", "application/x-ndjson", "text/plain"))
        folder.mkdirs()
        val file = File.createTempFile("tos-", ".tmp", folder)
        active = Transfer(file, file.bufferedWriter(), name, type)
        busy = true
    }

    private fun discard() {
        active?.let {
            runCatching { it.writer.close() }
            it.file.delete()
            active = null
            busy = false
        }
    }

    private fun acknowledge(reply: JavaScriptReplyProxy, id: Int, ok: Boolean) {
        activity.runOnUiThread {
            runCatching { reply.postMessage(JSONObject().put("id", id).put("ok", ok).toString()) }
        }
    }

    fun finish(target: Uri?) {
        val file = pending ?: return
        pending = null
        io.execute {
            try {
                if (target?.scheme == "content") {
                    checkNotNull(activity.contentResolver.openOutputStream(target, "wt")).use { output ->
                        file.inputStream().use { it.copyTo(output) }
                    }
                    activity.runOnUiThread { notify(R.string.export_saved) }
                }
            } catch (_: Exception) {
                activity.runOnUiThread { notify(R.string.export_failed) }
            } finally {
                file.delete()
                busy = false
            }
        }
    }

    fun saveState(outState: Bundle) {
        pending?.let { outState.putString("export", it.name) }
    }

    fun destroy() {
        io.execute { discard() }
        io.shutdown()
    }
}
