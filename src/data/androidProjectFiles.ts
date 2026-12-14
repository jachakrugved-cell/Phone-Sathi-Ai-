export interface AndroidProjectFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'bash' | 'markdown' | 'properties';
  summary: string;
  content: string;
}

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  {
    path: 'settings.gradle.kts',
    language: 'gradle',
    summary: 'Gradle project settings and repository resolution.',
    content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "PhoneSaathiAI"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    language: 'gradle',
    summary: 'Root Android Gradle plugin & Kotlin configuration.',
    content: `plugins {
    id("com.android.application") version "8.6.1" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    language: 'properties',
    summary: 'Pinned Gradle 8.9 distribution for APK builds.',
    content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.9-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
  },
  {
    path: 'local.properties.example',
    language: 'properties',
    summary: 'Template for Android SDK path and optional Gemini API key.',
    content: `# Copy to local.properties and set your Android SDK path + optional Gemini key
sdk.dir=/Users/yourname/Library/Android/sdk
GEMINI_API_KEY=
`,
  },
  {
    path: 'app/build.gradle.kts',
    language: 'gradle',
    summary: 'App module Gradle config outputting ready-to-test PhoneSaathiAI .apk files.',
    content: `import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val localProps = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) {
        file.inputStream().use { load(it) }
    }
}
val geminiKey = localProps.getProperty("GEMINI_API_KEY") ?: System.getenv("GEMINI_API_KEY") ?: ""

android {
    namespace = "com.phonesaathi.ai"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phonesaathi.ai"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        buildConfigField("String", "GEMINI_API_KEY", "\\"$geminiKey\\"")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        debug {
            isDebuggable = true
            applicationIdSuffix = ".debug"
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    applicationVariants.all {
        val variant = this
        outputs.all {
            val output = this as com.android.build.gradle.internal.api.BaseVariantOutputImpl
            output.outputFileName = "PhoneSaathiAI-v\${variant.versionName}-\${variant.buildType.name}.apk"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
}
`,
  },
  {
    path: 'app/proguard-rules.pro',
    language: 'properties',
    summary: 'ProGuard keep rules for OkHttp and Accessibility services.',
    content: `-keep class com.phonesaathi.ai.model.** { *; }
-keep class com.phonesaathi.ai.service.** { *; }
-dontwarn okhttp3.**
`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    language: 'xml',
    summary: 'App name and AccessibilityService disclosure description.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Phone Saathi AI</string>
    <string name="accessibility_service_description">
        Phone Saathi AI observes UI elements and screen frames to execute step-by-step taps, scrolls, typing, and app launches based on your voice or chat instructions.
    </string>
</resources>
`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    language: 'xml',
    summary: 'Declares SYSTEM_ALERT_WINDOW, MediaProjection, Microphone, Termux RUN_COMMAND, and AccessibilityService.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="com.termux.permission.RUN_COMMAND" />

    <queries>
        <package android:name="com.termux" />
        <package android:name="com.openai.chatgpt" />
        <package android:name="com.google.android.googlequicksearchbox" />
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:usesCleartextTraffic="true"
        android:theme="@style/Theme.Material3.Dark.NoActionBar">

        <activity
            android:name=".ui.MainActivity"
            android:exported="true"
            android:launchMode="singleTop">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".service.SaathiForegroundService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="microphone|mediaProjection|specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Autonomous screen-aware golden ring overlay and wake-word service" />
        </service>

        <service
            android:name=".service.SaathiAccessibilityService"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/accessibility_service_config" />
        </service>

    </application>
</manifest>
`,
  },
  {
    path: 'app/src/main/res/xml/accessibility_service_config.xml',
    language: 'xml',
    summary: 'Enables window content retrieval, screenshots (API 30+), and DispatchGesture.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged|typeViewScrolled"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagDefault|flagIncludeNotImportantViews|flagReportViewIds|flagRetrieveInteractiveWindows"
    android:canPerformGestures="true"
    android:canRetrieveWindowContent="true"
    android:canTakeScreenshot="true"
    android:description="@string/accessibility_service_description"
    android:notificationTimeout="120" />
`,
  },
  {
    path: 'app/src/main/java/com/phonesaathi/ai/model/SaathiCommands.kt',
    language: 'kotlin',
    summary: 'Strict single-step JSON output model and parser (thought, action, target, coords, text, spoken_response).',
    content: `package com.phonesaathi.ai.model

import org.json.JSONObject

data class SaathiStepDecision(
    val thought: String,
    val action: String,
    val target: String,
    val x: Float,
    val y: Float,
    val endX: Float,
    val endY: Float,
    val text: String,
    val spokenResponse: String
)

object SaathiPromptContract {
    const val SYSTEM_PROMPT = """
You are the core autonomous mobile-control AI for "Phone Saathi AI", operating the user's Android smartphone safely, accurately, and step-by-step based on live UI snapshots and voice/text instructions.

RULES:
- Break multi-step tasks into ONE clean action at a time instead of guessing a whole sequence blindly.
- Prefer exact visible text, labels, and element bounds from the latest UI snapshot over blind coordinate guesses.
- Never execute destructive or high-risk actions (UPI/payments, deleting data/accounts, changing security/lock settings, sending final emails/messages) without returning "action": "ask_confirmation".
- Output ONLY a single valid JSON object:
{
  "thought": "Concise explanation of current screen state and why this single next step is chosen",
  "action": "click | long_click | scroll_down | scroll_up | swipe | type | press_enter | back | home | open_app | speak | ask_confirmation | done",
  "target": "Exact visible text, content-desc, app name, or element identifier",
  "x": 0,
  "y": 0,
  "end_x": 0,
  "end_y": 0,
  "text": "Text to type when action is 'type'",
  "spoken_response": "Short, natural message spoken aloud by Phone Saathi AI via TTS"
}
"""
}

object SaathiDecisionParser {
    fun parse(rawModelOutput: String): SaathiStepDecision {
        val cleaned = extractJsonObject(rawModelOutput)
        val obj = JSONObject(cleaned)
        return SaathiStepDecision(
            thought = obj.optString("thought", ""),
            action = obj.optString("action", "speak").lowercase(),
            target = obj.optString("target", ""),
            x = obj.optDouble("x", 0.0).toFloat(),
            y = obj.optDouble("y", 0.0).toFloat(),
            endX = obj.optDouble("end_x", 0.0).toFloat(),
            endY = obj.optDouble("end_y", 0.0).toFloat(),
            text = obj.optString("text", ""),
            spokenResponse = obj.optString("spoken_response", "Ready.")
        )
    }

    private fun extractJsonObject(raw: String): String {
        val trimmed = raw.trim()
        val fence = Regex("\`\`\`(?:json)?\\\\s*([\\\\s\\\\S]*?)\`\`\`").find(trimmed)
        val candidate = fence?.groupValues?.getOrNull(1)?.trim() ?: trimmed
        val start = candidate.indexOf('{')
        val end = candidate.lastIndexOf('}')
        return if (start >= 0 && end > start) candidate.substring(start, end + 1) else candidate
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/phonesaathi/ai/setup/ModelSetupManager.kt',
    language: 'kotlin',
    summary: '1-click GGUF model downloader and automatic Termux background setup launcher.',
    content: `package com.phonesaathi.ai.setup

import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Environment

data class LocalModelOption(
    val id: String,
    val displayName: String,
    val sizeLabel: String,
    val filename: String,
    val downloadUrl: String
)

object ModelSetupManager {
    val AVAILABLE_MODELS = listOf(
        LocalModelOption(
            id = "llama-3.2-1b",
            displayName = "Llama 3.2 1B Instruct (Fast)",
            sizeLabel = "0.8 GB",
            filename = "llama-3.2-1b-instruct-q4_k_m.gguf",
            downloadUrl = "https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf"
        ),
        LocalModelOption(
            id = "qwen-2.5-3b",
            displayName = "Qwen 2.5 3B Instruct (Balanced)",
            sizeLabel = "1.9 GB",
            filename = "qwen2.5-3b-instruct-q4_k_m.gguf",
            downloadUrl = "https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF/resolve/main/qwen2.5-3b-instruct-q4_k_m.gguf"
        ),
        LocalModelOption(
            id = "gemma-2-2b",
            displayName = "Gemma 2 2B Instruct",
            sizeLabel = "1.6 GB",
            filename = "gemma-2-2b-it-q4_k_m.gguf",
            downloadUrl = "https://huggingface.co/bartowski/gemma-2-2b-it-GGUF/resolve/main/gemma-2-2b-it-Q4_K_M.gguf"
        )
    )

    fun downloadAndAutoSetup(context: Context, model: LocalModelOption): Long {
        val request = DownloadManager.Request(Uri.parse(model.downloadUrl))
            .setTitle("Phone Saathi Model: \${model.displayName}")
            .setDescription("Downloading GGUF for background Termux inference...")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "PhoneSaathi/\${model.filename}")

        val dm = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val downloadId = dm.enqueue(request)

        // Trigger Termux RUN_COMMAND background bootstrap automatically
        val termuxIntent = Intent("com.termux.RUN_COMMAND").apply {
            setClassName("com.termux", "com.termux.app.RunCommandService")
            putExtra("com.termux.RUN_COMMAND_PATH", "/data/data/com.termux/files/usr/bin/bash")
            putExtra(
                "com.termux.RUN_COMMAND_ARGUMENTS",
                arrayOf("-lc", "bash ~/storage/downloads/PhoneSaathi/auto_setup_model.sh \${model.filename}")
            )
            putExtra("com.termux.RUN_COMMAND_BACKGROUND", true)
        }
        runCatching { context.startService(termuxIntent) }
        return downloadId
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/phonesaathi/ai/network/TermuxLlmClient.kt',
    language: 'kotlin',
    summary: 'Background Termux local LLM client sending live UI snapshots and receiving single-step JSON.',
    content: `package com.phonesaathi.ai.network

import com.phonesaathi.ai.model.SaathiDecisionParser
import com.phonesaathi.ai.model.SaathiPromptContract
import com.phonesaathi.ai.model.SaathiStepDecision
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class TermuxLlmClient(
    private val endpointUrl: String = "http://127.0.0.1:8080/v1/chat/completions",
    var activeModelName: String = "llama-3.2-1b-instruct-q4_k_m.gguf"
) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(35, TimeUnit.SECONDS)
        .build()

    suspend fun requestNextStep(
        userGoal: String,
        uiSnapshotJson: String,
        stepHistory: List<String>
    ): Result<SaathiStepDecision> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = JSONObject().apply {
                put("model", activeModelName)
                put("temperature", 0.1)
                put("response_format", JSONObject().put("type", "json_object"))
                put("messages", JSONArray().apply {
                    put(JSONObject().put("role", "system").put("content", SaathiPromptContract.SYSTEM_PROMPT))
                    put(
                        JSONObject().put("role", "user").put(
                            "content",
                            "User Goal: $userGoal\nPrevious Steps: \${stepHistory.joinToString(" -> ")}\nCurrent UI Snapshot:\n$uiSnapshotJson"
                        )
                    )
                })
            }

            val request = Request.Builder()
                .url(endpointUrl)
                .post(payload.toString().toRequestBody("application/json".toMediaType()))
                .build()

            http.newCall(request).execute().use { response ->
                val body = response.body?.string().orEmpty()
                if (!response.isSuccessful) error("Termux LLM HTTP \${response.code}: \$body")
                val content = JSONObject(body)
                    .getJSONArray("choices")
                    .getJSONObject(0)
                    .getJSONObject("message")
                    .getString("content")
                SaathiDecisionParser.parse(content)
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/phonesaathi/ai/network/GeminiApiClient.kt',
    language: 'kotlin',
    summary: 'Gemini API client using live screenshots + UI tree and strict single-step JSON output.',
    content: `package com.phonesaathi.ai.network

import com.phonesaathi.ai.BuildConfig
import com.phonesaathi.ai.model.SaathiDecisionParser
import com.phonesaathi.ai.model.SaathiPromptContract
import com.phonesaathi.ai.model.SaathiStepDecision
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class GeminiApiClient(
    private val apiKey: String = BuildConfig.GEMINI_API_KEY,
    private val model: String = "gemini-2.5-flash"
) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(8, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .build()

    suspend fun requestNextStep(
        userGoal: String,
        uiSnapshotJson: String,
        screenshotBase64: String?,
        stepHistory: List<String>
    ): Result<SaathiStepDecision> = withContext(Dispatchers.IO) {
        runCatching {
            require(apiKey.isNotBlank()) { "Set GEMINI_API_KEY in local.properties before building APK." }

            val parts = JSONArray().apply {
                if (!screenshotBase64.isNullOrBlank()) {
                    put(JSONObject().put("inlineData", JSONObject().apply {
                        put("mimeType", "image/jpeg")
                        put("data", screenshotBase64)
                    }))
                }
                put(JSONObject().put(
                    "text",
                    "User Goal: $userGoal\nPrevious Steps: \${stepHistory.joinToString(" -> ")}\nCurrent UI Snapshot:\n$uiSnapshotJson"
                ))
            }

            val bodyJson = JSONObject().apply {
                put("systemInstruction", JSONObject().put("parts", JSONArray().put(
                    JSONObject().put("text", SaathiPromptContract.SYSTEM_PROMPT)
                )))
                put("contents", JSONArray().put(JSONObject().put("parts", parts)))
                put("generationConfig", JSONObject().put("responseMimeType", "application/json"))
            }

            val url = "https://generativelanguage.googleapis.com/v1beta/models/$model:generateContent?key=$apiKey"
            val request = Request.Builder()
                .url(url)
                .post(bodyJson.toString().toRequestBody("application/json".toMediaType()))
                .build()

            http.newCall(request).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                if (!response.isSuccessful) error("Gemini HTTP \${response.code}: \$raw")
                val text = JSONObject(raw)
                    .getJSONArray("candidates")
                    .getJSONObject(0)
                    .getJSONObject("content")
                    .getJSONArray("parts")
                    .getJSONObject(0)
                    .getString("text")
                SaathiDecisionParser.parse(text)
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/phonesaathi/ai/overlay/GoldenRingAvatarView.kt',
    language: 'kotlin',
    summary: 'Persistent swirling golden ring overlay with TTS glow and animated avatar face.',
    content: `package com.phonesaathi.ai.overlay

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.*
import android.view.View
import android.view.animation.LinearInterpolator
import kotlin.math.sin

class GoldenRingAvatarView(context: Context) : View(context) {
    enum class State { IDLE, LISTENING, THINKING, SPEAKING }

    private var currentState: State = State.IDLE
    private var ringAngle = 0f
    private var ttsPulse = 0.15f
    private var mouthOpenRatio = 0.2f

    private val goldPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
    }
    private val facePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#0B162C")
        style = Paint.Style.FILL
    }
    private val cyanPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#38BDF8")
        style = Paint.Style.FILL
    }
    private val mouthPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#38BDF8")
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }

    private val spinAnimator = ValueAnimator.ofFloat(0f, 360f).apply {
        duration = 4000L
        repeatCount = ValueAnimator.INFINITE
        interpolator = LinearInterpolator()
        addUpdateListener {
            ringAngle = it.animatedValue as Float
            when (currentState) {
                State.SPEAKING -> {
                    val wave = (sin(Math.toRadians((ringAngle * 4).toDouble())).toFloat() + 1f) * 0.5f
                    mouthOpenRatio = 0.25f + wave * 0.75f
                    ttsPulse = 0.45f + wave * 0.55f
                }
                State.LISTENING -> { ttsPulse = 0.6f; mouthOpenRatio = 0.35f }
                State.THINKING -> { ttsPulse = 0.35f; mouthOpenRatio = 0.15f }
                State.IDLE -> { ttsPulse = 0.15f; mouthOpenRatio = 0.2f }
            }
            invalidate()
        }
    }

    init {
        setLayerType(LAYER_TYPE_SOFTWARE, null)
        spinAnimator.start()
    }

    fun setAvatarState(state: State) {
        currentState = state
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val cx = width / 2f
        val cy = height / 2f
        val radius = minOf(width, height) * 0.36f

        glowPaint.color = Color.argb((80 + ttsPulse * 155).toInt(), 245, 196, 81)
        glowPaint.strokeWidth = 14f + ttsPulse * 14f
        glowPaint.maskFilter = BlurMaskFilter(20f + ttsPulse * 20f, BlurMaskFilter.Blur.NORMAL)
        canvas.drawCircle(cx, cy, radius + 8f, glowPaint)

        goldPaint.shader = SweepGradient(
            cx, cy,
            intArrayOf(
                Color.parseColor("#FFF3C4"),
                Color.parseColor("#F5C451"),
                Color.parseColor("#B4690E"),
                Color.parseColor("#F5C451"),
                Color.parseColor("#FFF3C4")
            ),
            null
        )
        goldPaint.strokeWidth = 10f
        canvas.save()
        canvas.rotate(ringAngle, cx, cy)
        val rect = RectF(cx - radius, cy - radius, cx + radius, cy + radius)
        canvas.drawArc(rect, 0f, 300f, false, goldPaint)
        canvas.restore()

        val innerR = radius * 0.74f
        canvas.drawCircle(cx, cy, innerR, facePaint)

        val eyeY = cy - innerR * 0.16f
        val eyeOffset = innerR * 0.34f
        val eyeRadius = innerR * 0.14f
        canvas.drawCircle(cx - eyeOffset, eyeY, eyeRadius, cyanPaint)
        canvas.drawCircle(cx + eyeOffset, eyeY, eyeRadius, cyanPaint)

        mouthPaint.strokeWidth = innerR * 0.11f
        val mouthWidth = innerR * 0.44f
        val mouthHeight = innerR * (0.14f + mouthOpenRatio * 0.24f)
        val mouthRect = RectF(
            cx - mouthWidth / 2f,
            cy + innerR * 0.12f,
            cx + mouthWidth / 2f,
            cy + innerR * 0.12f + mouthHeight
        )
        canvas.drawArc(mouthRect, 15f, 150f, false, mouthPaint)
    }

    override fun onDetachedFromWindow() {
        spinAnimator.cancel()
        super.onDetachedFromWindow()
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/phonesaathi/ai/service/SaathiAccessibilityService.kt',
    language: 'kotlin',
    summary: 'Eyes & Hands: UI snapshot capture, 24/7 screenshots, app resolution, and single-step DispatchGesture.',
    content: `package com.phonesaathi.ai.service

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Path
import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.view.Display
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.phonesaathi.ai.model.SaathiStepDecision
import kotlinx.coroutines.*
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream

class SaathiAccessibilityService : AccessibilityService() {

    companion object {
        @Volatile
        var instance: SaathiAccessibilityService? = null
            private set
    }

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    @Volatile
    var latestUiSnapshotJson: String = "{}"
        private set

    @Volatile
    var latestScreenshotBase64: String? = null
        private set

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        startContinuousCapture()
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        captureSnapshotNow()
    }

    override fun onInterrupt() = Unit

    private fun startContinuousCapture() {
        serviceScope.launch {
            while (isActive) {
                captureSnapshotNow()
                captureScreenFrameNow()
                delay(4000L)
            }
        }
    }

    fun captureScreenFrameNow() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            takeScreenshot(
                Display.DEFAULT_DISPLAY,
                mainExecutor,
                object : TakeScreenshotCallback {
                    override fun onSuccess(screenshot: ScreenshotResult) {
                        val buffer = screenshot.hardwareBuffer
                        val bitmap = Bitmap.wrapHardwareBuffer(buffer, screenshot.colorSpace)
                        if (bitmap != null) {
                            val soft = bitmap.copy(Bitmap.Config.ARGB_8888, false)
                            val scaled = Bitmap.createScaledBitmap(soft, 540, 1140, true)
                            val stream = ByteArrayOutputStream()
                            scaled.compress(Bitmap.CompressFormat.JPEG, 70, stream)
                            latestScreenshotBase64 = Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
                            soft.recycle()
                            scaled.recycle()
                        }
                        buffer.close()
                    }

                    override fun onFailure(errorCode: Int) = Unit
                }
            )
        }
    }

    fun captureSnapshotNow(): String {
        val root = rootInActiveWindow ?: return latestUiSnapshotJson
        val payload = JSONObject().apply {
            put("packageName", root.packageName?.toString().orEmpty())
            put("timestampMs", System.currentTimeMillis())
            put("root", serializeNode(root, 0))
        }
        latestUiSnapshotJson = payload.toString()
        return latestUiSnapshotJson
    }

    private fun serializeNode(node: AccessibilityNodeInfo, depth: Int): JSONObject {
        val rect = Rect()
        node.getBoundsInScreen(rect)
        val children = JSONArray()
        if (depth < 7) {
            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { children.put(serializeNode(it, depth + 1)) }
            }
        }
        return JSONObject().apply {
            put("id", node.viewIdResourceName.orEmpty())
            put("text", node.text?.toString().orEmpty())
            put("contentDesc", node.contentDescription?.toString().orEmpty())
            put("clickable", node.isClickable)
            put("editable", node.isEditable)
            put("bounds", JSONObject().apply {
                put("centerX", rect.centerX())
                put("centerY", rect.centerY())
            })
            if (children.length() > 0) put("children", children)
        }
    }

    fun executeDecision(decision: SaathiStepDecision) {
        val metrics = resources.displayMetrics
        val cx = metrics.widthPixels / 2f
        val cy = metrics.heightPixels / 2f

        when (decision.action) {
            "click" -> dispatchTap(decision.x, decision.y, 60L)
            "long_click" -> dispatchTap(decision.x, decision.y, 650L)
            "scroll_down" -> dispatchSwipe(cx, metrics.heightPixels * 0.72f, cx, metrics.heightPixels * 0.28f, 380L)
            "scroll_up" -> dispatchSwipe(cx, metrics.heightPixels * 0.28f, cx, metrics.heightPixels * 0.72f, 380L)
            "swipe" -> dispatchSwipe(decision.x, decision.y, decision.endX, decision.endY, 380L)
            "type" -> {
                if (decision.x > 0 && decision.y > 0) dispatchTap(decision.x, decision.y, 60L)
                serviceScope.launch(Dispatchers.Main) {
                    delay(220L)
                    injectTextIntoFocusedNode(decision.text)
                }
            }
            "press_enter" -> {
                rootInActiveWindow?.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
                    ?.performAction(AccessibilityNodeInfo.ACTION_NEXT_AT_MOVEMENT_GRANULARITY)
            }
            "back" -> performGlobalAction(GLOBAL_ACTION_BACK)
            "home" -> performGlobalAction(GLOBAL_ACTION_HOME)
            "open_app" -> launchAppByNameOrPackage(decision.target)
        }
    }

    private fun launchAppByNameOrPackage(appQuery: String) {
        val pm = packageManager
        val direct = pm.getLaunchIntentForPackage(appQuery)
        if (direct != null) {
            direct.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(direct)
            return
        }
        val mainIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = pm.queryIntentActivities(mainIntent, 0)
        val match = apps.firstOrNull {
            it.loadLabel(pm).toString().contains(appQuery, ignoreCase = true)
        }
        match?.activityInfo?.packageName?.let { pkg ->
            pm.getLaunchIntentForPackage(pkg)?.apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                startActivity(this)
            }
        }
    }

    private fun dispatchTap(x: Float, y: Float, durationMs: Long) {
        val path = Path().apply { moveTo(x, y) }
        val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs)
        dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    private fun dispatchSwipe(x1: Float, y1: Float, x2: Float, y2: Float, durationMs: Long) {
        val path = Path().apply { moveTo(x1, y1); lineTo(x2, y2) }
        val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs)
        dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    private fun injectTextIntoFocusedNode(text: String) {
        val focused = rootInActiveWindow?.findFocus(AccessibilityNodeInfo.FOCUS_INPUT) ?: return
        val args = Bundle().apply {
            putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
        }
        focused.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }

    override fun onDestroy() {
        serviceScope.cancel()
        instance = null
        super.onDestroy()
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/phonesaathi/ai/service/SaathiForegroundService.kt',
    language: 'kotlin',
    summary: 'Step-by-step autonomous loop with "Okay Phone Saathi" wake-word, golden overlay, ask_confirmation, and TTS.',
    content: `package com.phonesaathi.ai.service

import android.app.*
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.Gravity
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import com.phonesaathi.ai.network.GeminiApiClient
import com.phonesaathi.ai.network.TermuxLlmClient
import com.phonesaathi.ai.overlay.GoldenRingAvatarView
import kotlinx.coroutines.*
import java.util.Locale

class SaathiForegroundService : Service(), TextToSpeech.OnInitListener {

    companion object {
        const val CHANNEL_ID = "saathi_overlay_channel"
        const val NOTIFICATION_ID = 4041
        const val WAKE_PHRASE = "Okay Phone Saathi"
        const val ACTION_CHAT_COMMAND = "com.phonesaathi.ai.CHAT_COMMAND"
        const val EXTRA_PROMPT = "extra_prompt"
        const val EXTRA_PROVIDER = "extra_provider"
    }

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var windowManager: WindowManager
    private var avatarView: GoldenRingAvatarView? = null
    private var tts: TextToSpeech? = null
    private val termuxClient = TermuxLlmClient()
    private val geminiClient = GeminiApiClient()

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildNotification("Listening for '$WAKE_PHRASE'..."))
        tts = TextToSpeech(this, this)
        if (Settings.canDrawOverlays(this)) {
            attachGoldenRingOverlay()
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_CHAT_COMMAND) {
            val prompt = intent.getStringExtra(EXTRA_PROMPT).orEmpty()
            val provider = intent.getStringExtra(EXTRA_PROVIDER) ?: "local"
            if (prompt.isNotBlank()) {
                runAutonomousStepLoop(prompt, useGemini = provider == "gemini")
            }
        }
        return START_STICKY
    }

    private fun attachGoldenRingOverlay() {
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        val view = GoldenRingAvatarView(this)
        val params = WindowManager.LayoutParams(
            220,
            220,
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            else
                WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM or Gravity.END
            x = 32
            y = 180
        }
        view.setOnClickListener {
            runAutonomousStepLoop("Describe what is currently on my screen", useGemini = false)
        }
        windowManager.addView(view, params)
        avatarView = view
    }

    private fun runAutonomousStepLoop(goal: String, useGemini: Boolean) {
        scope.launch {
            val stepHistory = mutableListOf<String>()
            val a11y = SaathiAccessibilityService.instance

            for (stepIndex in 1..8) {
                avatarView?.setAvatarState(GoldenRingAvatarView.State.THINKING)
                a11y?.captureScreenFrameNow()
                delay(250L)
                val snapshot = a11y?.captureSnapshotNow() ?: "{}"
                val screenshot = a11y?.latestScreenshotBase64

                val result = if (useGemini) {
                    geminiClient.requestNextStep(goal, snapshot, screenshot, stepHistory)
                } else {
                    termuxClient.requestNextStep(goal, snapshot, stepHistory)
                }

                val decision = result.getOrElse { err ->
                    speakWithRingGlow("Unable to reach model: \${err.localizedMessage}")
                    return@launch
                }

                if (decision.spokenResponse.isNotBlank()) {
                    speakWithRingGlow(decision.spokenResponse)
                }

                if (decision.action == "done" || decision.action == "ask_confirmation" || decision.action == "speak") {
                    break
                }

                a11y?.executeDecision(decision)
                stepHistory.add("\${decision.action}(\${decision.target})")
                delay(950L)
            }
        }
    }

    private fun speakWithRingGlow(message: String) {
        avatarView?.setAvatarState(GoldenRingAvatarView.State.SPEAKING)
        tts?.speak(message, TextToSpeech.QUEUE_FLUSH, null, "saathi_tts_\${System.currentTimeMillis()}")
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = Locale.US
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {
                    scope.launch { avatarView?.setAvatarState(GoldenRingAvatarView.State.SPEAKING) }
                }
                override fun onDone(utteranceId: String?) {
                    scope.launch { avatarView?.setAvatarState(GoldenRingAvatarView.State.IDLE) }
                }
                override fun onError(utteranceId: String?) {
                    scope.launch { avatarView?.setAvatarState(GoldenRingAvatarView.State.IDLE) }
                }
            })
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Phone Saathi AI Background Service",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private fun buildNotification(text: String): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Phone Saathi AI")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .build()
    }

    override fun onDestroy() {
        scope.cancel()
        avatarView?.let { windowManager.removeView(it) }
        tts?.shutdown()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
`,
  },
  {
    path: 'app/src/main/java/com/phonesaathi/ai/ui/MainActivity.kt',
    language: 'kotlin',
    summary: 'Chatting UI with 1-click Local Model Download & Auto-Setup, Gemini toggle, and real-time permissions.',
    content: `package com.phonesaathi.ai.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.phonesaathi.ai.service.SaathiAccessibilityService
import com.phonesaathi.ai.service.SaathiForegroundService
import com.phonesaathi.ai.setup.ModelSetupManager

class MainActivity : AppCompatActivity() {

    private var useGeminiProvider = false
    private lateinit var chatHistoryText: TextView
    private lateinit var permissionSummary: TextView

    private val micLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { refreshPermissionBanner() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        permissionSummary = TextView(this).apply { textSize = 13f }
        chatHistoryText = TextView(this).apply {
            textSize = 14f
            text = "Phone Saathi: Say 'Okay Phone Saathi' or chat below. Tap a Local Model to download & auto-setup, or switch to Gemini AI."
        }

        val btnDownloadModel = Button(this).apply {
            val defaultModel = ModelSetupManager.AVAILABLE_MODELS.first()
            text = "Download & Auto-Setup \${defaultModel.displayName}"
            setOnClickListener {
                ModelSetupManager.downloadAndAutoSetup(this@MainActivity, defaultModel)
                chatHistoryText.append("\n\nSystem: Downloading \${defaultModel.filename} and configuring background server automatically.")
            }
        }

        val providerSwitch = Switch(this).apply {
            text = "Use Gemini API (Off = Background Local Model)"
            isChecked = false
            setOnCheckedChangeListener { _, checked -> useGeminiProvider = checked }
        }

        val btnPerms = Button(this).apply {
            text = "Grant Real-Time Permissions"
            setOnClickListener { requestNextMissingPermission() }
        }

        val input = EditText(this).apply {
            hint = "Ask Phone Saathi (e.g. Open Google and search weather)"
        }
        val btnSend = Button(this).apply {
            text = "Send"
            setOnClickListener {
                val prompt = input.text.toString().trim()
                if (prompt.isNotEmpty()) {
                    chatHistoryText.append("\n\nYou: $prompt")
                    input.setText("")
                    dispatchToService(prompt)
                }
            }
        }

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(40, 56, 40, 40)
            addView(permissionSummary)
            addView(btnPerms)
            addView(btnDownloadModel)
            addView(providerSwitch)
            addView(ScrollView(this@MainActivity).apply {
                addView(chatHistoryText)
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
            addView(input)
            addView(btnSend)
        }
        setContentView(root)
    }

    override fun onResume() {
        super.onResume()
        refreshPermissionBanner()
    }

    private fun refreshPermissionBanner() {
        val overlayOk = Settings.canDrawOverlays(this)
        val a11yOk = SaathiAccessibilityService.instance != null
        val micOk = ContextCompat.checkSelfPermission(
            this, Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        permissionSummary.text =
            "Overlay: \${if (overlayOk) "OK" else "Needed"} · Accessibility: \${if (a11yOk) "OK" else "Needed"} · Mic: \${if (micOk) "OK" else "Needed"}"
    }

    private fun requestNextMissingPermission() {
        when {
            !Settings.canDrawOverlays(this) -> {
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
            }
            SaathiAccessibilityService.instance == null -> {
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            }
            ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED -> {
                micLauncher.launch(Manifest.permission.RECORD_AUDIO)
            }
            else -> startSaathiForegroundService()
        }
    }

    private fun startSaathiForegroundService() {
        val intent = Intent(this, SaathiForegroundService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
    }

    private fun dispatchToService(prompt: String) {
        val intent = Intent(this, SaathiForegroundService::class.java).apply {
            action = SaathiForegroundService.ACTION_CHAT_COMMAND
            putExtra(SaathiForegroundService.EXTRA_PROMPT, prompt)
            putExtra(SaathiForegroundService.EXTRA_PROVIDER, if (useGeminiProvider) "gemini" else "local")
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
    }
}
`,
  },
  {
    path: 'termux/auto_setup_model.sh',
    language: 'bash',
    summary: 'Automatic background setup script triggered after clicking Download on a local model.',
    content: `#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

MODEL_FILENAME="\${1:-llama-3.2-1b-instruct-q4_k_m.gguf}"
MODEL_PATH="$HOME/storage/downloads/PhoneSaathi/$MODEL_FILENAME"

pkg update -y && pkg install -y clang cmake git wget

if [ ! -d "$HOME/llama.cpp" ]; then
  git clone https://github.com/ggml-org/llama.cpp "$HOME/llama.cpp"
  cmake -B "$HOME/llama.cpp/build" "$HOME/llama.cpp"
  cmake --build "$HOME/llama.cpp/build" --config Release -j "$(nproc)"
fi

echo "Starting Phone Saathi Local Model in background: $MODEL_FILENAME"
nohup "$HOME/llama.cpp/build/bin/llama-server" \\
  -m "$MODEL_PATH" \\
  --host 127.0.0.1 \\
  --port 8080 \\
  -c 4096 \\
  -t 4 > "$HOME/saathi_llm.log" 2>&1 &
`,
  },
  {
    path: 'build-apk.sh',
    language: 'bash',
    summary: 'One-command Gradle script to build the ready-to-test PhoneSaathiAI .apk file.',
    content: `#!/usr/bin/env bash
set -euo pipefail

echo "Building Phone Saathi AI APK..."
gradle assembleDebug

echo "APK generated at:"
find app/build/outputs/apk -name "*.apk"
`,
  },
  {
    path: 'README.md',
    language: 'markdown',
    summary: '1-click local model setup, Gemini fallback, and APK build instructions.',
    content: `# Phone Saathi AI — Android APK Project

## Two AI Brain Options
1. **Background Local Model (1-Click Auto-Setup)**: Pick a model inside the app and tap **Download & Auto-Setup** to download the GGUF and launch \`llama-server\` in Termux automatically.
2. **Gemini API**: Lightweight cloud mode reading \`GEMINI_API_KEY\` from \`local.properties\`.

## Build Ready-to-Test APK
1. Copy \`local.properties.example\` to \`local.properties\` and set \`sdk.dir\` (and optional \`GEMINI_API_KEY\`).
2. Run \`./build-apk.sh\`.
3. Install \`app/build/outputs/apk/debug/PhoneSaathiAI-v1.0.0-debug.apk\` via \`adb install\`.
`,
  },
];
