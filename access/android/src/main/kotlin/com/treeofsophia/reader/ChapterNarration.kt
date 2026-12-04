package com.treeofsophia.reader

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.res.AssetManager
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.webkit.JavaScriptReplyProxy
import org.json.JSONObject
import java.nio.FloatBuffer
import java.nio.LongBuffer
import java.nio.channels.FileChannel
import java.util.concurrent.Executors

internal class ChapterNarration(private val assets: AssetManager) {
    private val handler = Handler(Looper.getMainLooper())
    private val inference = Executors.newSingleThreadExecutor()
    private var session: OrtSession? = null
    private var buffered: Pair<Sentence, FloatArray>? = null
    private var track: AudioTrack? = null
    private var current: Request? = null
    @Volatile private var generation = 0

    private val voice by lazy {
        assets.open("voice/receipt.json").bufferedReader().use { JSONObject(it.readText()) }
    }
    private val environment by lazy { OrtEnvironment.getEnvironment() }

    private data class Sentence(val key: String, val rate: Float)
    private data class Request(val id: Int, val reply: JavaScriptReplyProxy)
    private data class Playback(val player: AudioTrack, val completionDelay: Long)

    fun play(message: JSONObject, reply: JavaScriptReplyProxy) {
        cancel()
        val request = Request(message.optInt("id"), reply)
        val sentence = sentence(message)
        if (request.id < 1 || sentence == null) {
            report(request, false)
            return
        }
        current = request
        val token = generation
        inference.execute {
            if (token != generation) return@execute
            val playback = runCatching {
                val samples = buffered?.takeIf { it.first == sentence }?.second ?: synthesize(sentence, token)
                if (token == generation) prepareAudio(samples) else null
            }.onFailure { Log.e(TAG, "Could not prepare chapter audio", it) }.getOrNull()
            buffered = null
            handler.post {
                when {
                    current !== request -> playback?.player?.release()
                    playback == null -> complete(request, false)
                    else -> startAudio(playback, request)
                }
            }
        }
    }

    fun prepare(message: JSONObject) {
        val sentence = sentence(message) ?: return
        val token = generation
        inference.execute {
            if (token != generation || buffered?.first == sentence) return@execute
            runCatching { synthesize(sentence, token) }.getOrNull()?.let { samples ->
                if (token == generation) buffered = sentence to samples
            }
        }
    }

    private fun sentence(message: JSONObject): Sentence? {
        val key = message.optString("key").takeIf { it.matches(Regex("[a-f0-9]{16}")) } ?: return null
        val rate = message.optDouble("rate", 1.0).toFloat().takeIf(Float::isFinite) ?: return null
        return Sentence(key, rate.coerceIn(.5f, 2f))
    }

    private fun model(): OrtSession {
        session?.let { return it }
        val bytes = assets.openFd("voice/thorsten.onnx").use { asset ->
            asset.createInputStream().use {
                it.channel.map(FileChannel.MapMode.READ_ONLY, asset.startOffset, asset.length)
            }
        }
        return OrtSession.SessionOptions().use { options ->
            options.setIntraOpNumThreads(Runtime.getRuntime().availableProcessors().coerceIn(1, 4))
            options.setInterOpNumThreads(1)
            environment.createSession(bytes, options)
        }.also { session = it }
    }

    private fun synthesize(sentence: Sentence, token: Int): FloatArray {
        val inputs = assets.open("voice/keys/${sentence.key.take(2)}.json").bufferedReader().use {
            JSONObject(it.readText()).getJSONArray(sentence.key)
        }
        if (inputs.length() == 0) return FloatArray(2)
        val scales = voice.getJSONArray("scales")
        val parameters = floatArrayOf(scales.getDouble(0).toFloat(),
            scales.getDouble(1).toFloat() / sentence.rate, scales.getDouble(2).toFloat())
        val pieces = ArrayList<FloatArray>(inputs.length())
        for (index in 0 until inputs.length()) {
            if (generation != token) return FloatArray(0)
            val part = inputs.getJSONArray(index)
            val ids = LongArray(part.length()) { part.getLong(it) }
            OnnxTensor.createTensor(environment, LongBuffer.wrap(ids), longArrayOf(1, ids.size.toLong())).use { text ->
                OnnxTensor.createTensor(environment, LongBuffer.wrap(longArrayOf(ids.size.toLong())), longArrayOf(1)).use { size ->
                    OnnxTensor.createTensor(environment, FloatBuffer.wrap(parameters), longArrayOf(3)).use { scale ->
                        model().run(mapOf("input" to text, "input_lengths" to size, "scales" to scale)).use { outputs ->
                            val audio = (outputs[0] as OnnxTensor).floatBuffer
                            pieces.add(FloatArray(audio.remaining()).also { audio.get(it) })
                        }
                    }
                }
            }
        }
        val audio = FloatArray(pieces.sumOf { it.size })
        var offset = 0
        var peak = .01f
        for (piece in pieces) {
            piece.copyInto(audio, offset)
            offset += piece.size
            for (sample in piece) peak = maxOf(peak, kotlin.math.abs(sample))
        }
        val gain = .85f / peak
        for (index in audio.indices) audio[index] *= gain
        return audio
    }

    private fun prepareAudio(samples: FloatArray): Playback {
        val sampleRate = voice.getInt("sampleRate")
        val player = AudioTrack.Builder()
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setAudioFormat(AudioFormat.Builder().setSampleRate(sampleRate)
                .setEncoding(AudioFormat.ENCODING_PCM_FLOAT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
            .setTransferMode(AudioTrack.MODE_STATIC)
            .setBufferSizeInBytes(samples.size * Float.SIZE_BYTES).build()
        try {
            check(player.state == AudioTrack.STATE_NO_STATIC_DATA)
            check(player.write(samples, 0, samples.size, AudioTrack.WRITE_BLOCKING) == samples.size)
            player.notificationMarkerPosition = samples.size
            return Playback(player, 750L + (samples.size * 1000L / sampleRate))
        } catch (error: Exception) {
            player.release()
            throw error
        }
    }

    private fun startAudio(playback: Playback, request: Request) {
        val player = playback.player
        track = player
        try {
            player.setPlaybackPositionUpdateListener(object : AudioTrack.OnPlaybackPositionUpdateListener {
                override fun onMarkerReached(track: AudioTrack) = complete(request, true)
                override fun onPeriodicNotification(track: AudioTrack) = Unit
            }, handler)
            player.play()
            handler.postDelayed({ complete(request, true) }, playback.completionDelay)
        } catch (error: Exception) {
            Log.e(TAG, "Could not play the chapter", error)
            complete(request, false)
        }
    }

    private fun complete(request: Request, ok: Boolean) {
        if (current !== request) return
        current = null
        track?.release()
        track = null
        report(request, ok)
    }

    private fun report(request: Request, ok: Boolean) {
        runCatching { request.reply.postMessage(JSONObject().put("id", request.id).put("ok", ok).toString()) }
    }

    fun cancel() {
        generation++
        current?.let { complete(it, false) }
    }

    fun destroy() {
        cancel()
        inference.execute {
            buffered = null
            session?.close()
        }
        inference.shutdown()
    }

    private companion object {
        const val TAG = "TreeOfSophiaVoice"
    }
}
