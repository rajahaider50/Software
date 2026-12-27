package com.example.util

import android.content.Context
import android.media.AudioAttributes
import android.media.SoundPool
import com.example.R

class SoundManager(context: Context) {
    private val appContext = context.applicationContext
    private var enabled = true

    private val soundPool = SoundPool.Builder()
        .setMaxStreams(3)
        .setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        )
        .build()

    private val clickId = runCatching { soundPool.load(appContext, R.raw.hc_click, 1) }.getOrDefault(0)
    private val successId = runCatching { soundPool.load(appContext, R.raw.hc_success, 1) }.getOrDefault(0)
    private val errorId = runCatching { soundPool.load(appContext, R.raw.hc_error, 1) }.getOrDefault(0)
    private val notifyId = runCatching { soundPool.load(appContext, R.raw.hc_notify, 1) }.getOrDefault(0)
    private val startupId = runCatching { soundPool.load(appContext, R.raw.hc_startup, 1) }.getOrDefault(0)

    fun setEnabled(value: Boolean) {
        enabled = value
    }

    fun playClick() = play(clickId, 0.25f)
    fun playSuccess() = play(successId, 0.35f)
    fun playError() = play(errorId, 0.35f)
    fun playNotify() = play(notifyId, 0.30f)
    fun playStartup() = play(startupId, 0.26f)

    private fun play(id: Int, volume: Float) {
        if (!enabled || id == 0) return
        runCatching { soundPool.play(id, volume, volume, 1, 0, 1f) }
    }

    fun release() {
        runCatching { soundPool.release() }
    }
}
