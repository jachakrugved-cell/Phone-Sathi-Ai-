package com.phonesaathi.ai

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale
import java.util.concurrent.Executors

class SaathiForegroundService : Service(), TextToSpeech.OnInitListener {

    companion object {
        const val CHANNEL_ID = "phone_saathi_service_channel"
        const val NOTIFICATION_ID = 4041
        const val ACTION_SPEAK = "com.phonesaathi.ai.ACTION_SPEAK"
        const val EXTRA_TEXT = "extra_text"
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private val networkExecutor = Executors.newSingleThreadExecutor()
    private var overlayController: OverlayController? = null
    private var tts: TextToSpeech? = null
    private var speechRecognizer: SpeechRecognizer? = null
    private var isTtsReady = false

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        if (Settings.canDrawOverlays(this)) {
            overlayController = OverlayController(this).also { it.show() }
        }

        tts = TextToSpeech(this, this)
        startWakeWordListener()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_SPEAK) {
            val text = intent.getStringExtra(EXTRA_TEXT).orEmpty()
            if (text.isNotBlank()) {
                speakWithGoldenRing(text)
            }
        }
        return START_STICKY
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = Locale.getDefault()
            isTtsReady = true
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {
                    overlayController?.updateState(OverlayController.State.SPEAKING)
                }

                override fun onDone(utteranceId: String?) {
                    overlayController?.updateState(OverlayController.State.IDLE)
                }

                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) {
                    overlayController?.updateState(OverlayController.State.IDLE)
                }
            })
        }
    }

    private fun speakWithGoldenRing(text: String) {
        overlayController?.updateState(OverlayController.State.SPEAKING)
        if (isTtsReady) {
            tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "saathi-${System.currentTimeMillis()}")
        } else {
            mainHandler.postDelayed({
                overlayController?.updateState(OverlayController.State.IDLE)
            }, 1500L)
        }
    }

    private fun startWakeWordListener() {
        if (!SpeechRecognizer.isRecognitionAvailable(this)) return
        mainHandler.post {
            speechRecognizer?.destroy()
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this).apply {
                setRecognitionListener(object : RecognitionListener {
                    override fun onReadyForSpeech(params: Bundle?) {}
                    override fun onBeginningOfSpeech() {}
                    override fun onRmsChanged(rmsdB: Float) {}
                    override fun onBufferReceived(buffer: ByteArray?) {}
                    override fun onEndOfSpeech() {}
                    override fun onPartialResults(partialResults: Bundle?) {}
                    override fun onEvent(eventType: Int, params: Bundle?) {}

                    override fun onError(error: Int) {
                        mainHandler.postDelayed({ restartRecognition() }, 900L)
                    }

                    override fun onResults(results: Bundle?) {
                        val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        val heard = matches?.firstOrNull()?.lowercase(Locale.getDefault()).orEmpty()
                        if (heard.contains("okay phone saathi") || heard.contains("phone saathi")) {
                            overlayController?.updateState(OverlayController.State.LISTENING)
                            val command = heard
                                .replace("okay phone saathi", "")
                                .replace("phone saathi", "")
                                .trim()
                            if (command.isNotEmpty()) {
                                dispatchToTermuxLlm(command)
                            } else {
                                speakWithGoldenRing("Ji, batayein kya karna hai?")
                            }
                        }
                        mainHandler.postDelayed({ restartRecognition() }, 500L)
                    }
                })
            }
            restartRecognition()
        }
    }

    private fun restartRecognition() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
        }
        try {
            speechRecognizer?.startListening(intent)
        } catch (_: Exception) {
            // Ignored when recognizer is temporarily busy
        }
    }

    private fun dispatchToTermuxLlm(userCommand: String) {
        networkExecutor.execute {
            val snapshot = SaathiAccessibilityService.instance?.captureUiSnapshotJson() ?: "{}"
            try {
                val url = URL("http://127.0.0.1:8080/v1/chat/completions")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 3000
                    readTimeout = 8000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json")
                }
                val body = JSONObject().apply {
                    put("temperature", 0.1)
                    put(
                        "messages",
                        JSONArray().apply {
                            put(
                                JSONObject().apply {
                                    put("role", "system")
                                    put(
                                        "content",
                                        "Return ONLY valid JSON: {\"action\":\"click|long_click|swipe|dispatch_gesture|scroll_down|scroll_up|type|back|home|done\",\"x\":0,\"y\":0,\"end_x\":0,\"end_y\":0,\"text\":\"\",\"spoken_response\":\"\"}."
                                    )
                                }
                            )
                            put(
                                JSONObject().apply {
                                    put("role", "user")
                                    put("content", "Snapshot: $snapshot\nInstruction: $userCommand")
                                }
                            )
                        }
                    )
                }
                OutputStreamWriter(conn.outputStream).use { it.write(body.toString()) }
                val responseText = conn.inputStream.bufferedReader().readText()
                val content = JSONObject(responseText)
                    .getJSONArray("choices")
                    .getJSONObject(0)
                    .getJSONObject("message")
                    .getString("content")

                SaathiAccessibilityService.instance?.executeJsonCommand(content)
                val spoken = JSONObject(content).optString("spoken_response", "Done.")
                mainHandler.post { speakWithGoldenRing(spoken) }
            } catch (_: Exception) {
                mainHandler.post {
                    speakWithGoldenRing("Local Termux server offline. Please start llama server on port 8080.")
                }
            }
        }
    }

    private fun createNotificationChannel() {
        val channel = NotificationChannel(
            CHANNEL_ID,
            getString(R.string.notification_channel_name),
            NotificationManager.IMPORTANCE_LOW
        )
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(channel)
    }

    private fun buildNotification(): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(getString(R.string.app_name))
            .setContentText("Listening for \"Okay Phone Saathi\" with golden overlay armed")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setOngoing(true)
            .build()
    }

    override fun onDestroy() {
        super.onDestroy()
        speechRecognizer?.destroy()
        tts?.shutdown()
        overlayController?.hide()
        networkExecutor.shutdown()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
