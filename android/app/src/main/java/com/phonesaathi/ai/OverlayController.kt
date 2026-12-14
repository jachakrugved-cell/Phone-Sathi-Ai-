package com.phonesaathi.ai

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RectF
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager

class OverlayController(private val context: Context) {

    enum class State {
        IDLE, LISTENING, SPEAKING
    }

    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val mainHandler = Handler(Looper.getMainLooper())
    private var borderView: GoldenBorderView? = null
    private var avatarView: AvatarBadgeView? = null
    private var state: State = State.IDLE

    fun show() {
        mainHandler.post {
            if (borderView == null) {
                borderView = GoldenBorderView(context)
                val borderParams = WindowManager.LayoutParams(
                    WindowManager.LayoutParams.MATCH_PARENT,
                    WindowManager.LayoutParams.MATCH_PARENT,
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                        WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT
                )
                windowManager.addView(borderView, borderParams)
            }

            if (avatarView == null) {
                avatarView = AvatarBadgeView(context)
                val density = context.resources.displayMetrics.density
                val sizePx = (74 * density).toInt()
                val avatarParams = WindowManager.LayoutParams(
                    sizePx,
                    sizePx,
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                        WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT
                ).apply {
                    gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
                    y = (28 * density).toInt()
                }
                windowManager.addView(avatarView, avatarParams)
            }
            updateState(state)
        }
    }

    fun updateState(newState: State) {
        state = newState
        mainHandler.post {
            borderView?.setOverlayState(newState)
            avatarView?.setOverlayState(newState)
        }
    }

    fun hide() {
        mainHandler.post {
            borderView?.let { windowManager.removeView(it) }
            avatarView?.let { windowManager.removeView(it) }
            borderView = null
            avatarView = null
        }
    }

    private class GoldenBorderView(context: Context) : View(context) {
        private var state = State.IDLE
        private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            color = Color.parseColor("#F5C451")
        }

        fun setOverlayState(newState: State) {
            state = newState
            visibility = if (newState == State.IDLE) GONE else VISIBLE
            invalidate()
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            if (state == State.IDLE) return
            val density = resources.displayMetrics.density
            strokePaint.strokeWidth = (if (state == State.SPEAKING) 8f else 5f) * density
            strokePaint.alpha = if (state == State.SPEAKING) 235 else 185
            val inset = strokePaint.strokeWidth / 2f
            canvas.drawRoundRect(
                RectF(inset, inset, width - inset, height - inset),
                24f * density,
                24f * density,
                strokePaint
            )
        }
    }

    private class AvatarBadgeView(context: Context) : View(context) {
        private var state = State.IDLE
        private val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            color = Color.parseColor("#F5C451")
        }
        private val corePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            color = Color.parseColor("#0A162B")
        }
        private val facePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            color = Color.parseColor("#38BDF8")
        }
        private val smilePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeCap = Paint.Cap.ROUND
            color = Color.parseColor("#38BDF8")
        }

        fun setOverlayState(newState: State) {
            state = newState
            invalidate()
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val cx = width / 2f
            val cy = height / 2f
            val radius = (minOf(width, height) / 2f) * 0.84f
            val density = resources.displayMetrics.density

            ringPaint.strokeWidth = (if (state == State.SPEAKING) 5f else 3f) * density
            ringPaint.alpha = if (state == State.IDLE) 140 else 255

            canvas.drawCircle(cx, cy, radius * 0.88f, corePaint)
            canvas.drawCircle(cx, cy, radius, ringPaint)

            val eyeR = radius * 0.11f
            canvas.drawCircle(cx - radius * 0.25f, cy - radius * 0.12f, eyeR, facePaint)
            canvas.drawCircle(cx + radius * 0.25f, cy - radius * 0.12f, eyeR, facePaint)

            smilePaint.strokeWidth = 2.6f * density
            val mouthH = if (state == State.SPEAKING) radius * 0.34f else radius * 0.22f
            canvas.drawArc(
                RectF(cx - radius * 0.28f, cy, cx + radius * 0.28f, cy + mouthH),
                10f,
                160f,
                false,
                smilePaint
            )
        }
    }
}
