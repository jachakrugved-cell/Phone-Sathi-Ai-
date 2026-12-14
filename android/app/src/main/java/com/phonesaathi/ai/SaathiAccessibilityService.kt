package com.phonesaathi.ai

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.graphics.Rect
import android.os.Bundle
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import org.json.JSONObject

class SaathiAccessibilityService : AccessibilityService() {

    companion object {
        @Volatile
        var instance: SaathiAccessibilityService? = null
            private set
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // Active screen state captured on demand via captureUiSnapshotJson()
    }

    override fun onInterrupt() {
        // Required override
    }

    override fun onDestroy() {
        super.onDestroy()
        instance = null
    }

    fun captureUiSnapshotJson(): String {
        val root = rootInActiveWindow ?: return "{}"
        val elements = JSONArray()
        collectNodes(root, elements, 0)
        val payload = JSONObject()
        payload.put("packageName", root.packageName?.toString() ?: "")
        payload.put("elements", elements)
        return payload.toString()
    }

    private fun collectNodes(node: AccessibilityNodeInfo?, out: JSONArray, depth: Int) {
        if (node == null || depth > 14 || out.length() >= 80) return
        val rect = Rect()
        node.getBoundsInScreen(rect)
        val text = node.text?.toString()?.trim() ?: ""
        val desc = node.contentDescription?.toString()?.trim() ?: ""
        if (text.isNotEmpty() || desc.isNotEmpty() || node.isClickable || node.isEditable) {
            val obj = JSONObject()
            obj.put("text", text)
            obj.put("desc", desc)
            obj.put("resourceId", node.viewIdResourceName ?: "")
            obj.put("clickable", node.isClickable)
            obj.put("editable", node.isEditable)
            obj.put("cx", rect.centerX())
            obj.put("cy", rect.centerY())
            out.put(obj)
        }
        for (i in 0 until node.childCount) {
            collectNodes(node.getChild(i), out, depth + 1)
        }
    }

    fun executeJsonCommand(rawJson: String): Boolean {
        val cmd = try {
            JSONObject(rawJson)
        } catch (_: Exception) {
            return false
        }

        val action = cmd.optString("action", "")
        val x = cmd.optDouble("x", 0.0).toFloat()
        val y = cmd.optDouble("y", 0.0).toFloat()
        val endX = cmd.optDouble("end_x", x.toDouble()).toFloat()
        val endY = cmd.optDouble("end_y", y.toDouble()).toFloat()
        val text = cmd.optString("text", "")

        return when (action) {
            "click" -> dispatchTap(x, y, 80L)
            "long_click" -> dispatchTap(x, y, 650L)
            "swipe", "dispatch_gesture" -> dispatchSwipe(x, y, endX, endY, 320L)
            "scroll_down" -> dispatchSwipe(540f, 1600f, 540f, 700f, 340L)
            "scroll_up" -> dispatchSwipe(540f, 700f, 540f, 1600f, 340L)
            "type" -> inputFocusedText(text)
            "back" -> performGlobalAction(GLOBAL_ACTION_BACK)
            "home" -> performGlobalAction(GLOBAL_ACTION_HOME)
            else -> false
        }
    }

    private fun dispatchTap(x: Float, y: Float, durationMs: Long): Boolean {
        if (x <= 0f || y <= 0f) return false
        val path = Path().apply { moveTo(x, y) }
        val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs)
        val gesture = GestureDescription.Builder().addStroke(stroke).build()
        return dispatchGesture(gesture, null, null)
    }

    private fun dispatchSwipe(x1: Float, y1: Float, x2: Float, y2: Float, durationMs: Long): Boolean {
        val path = Path().apply {
            moveTo(x1, y1)
            lineTo(x2, y2)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs)
        val gesture = GestureDescription.Builder().addStroke(stroke).build()
        return dispatchGesture(gesture, null, null)
    }

    private fun inputFocusedText(text: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val target = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT) ?: return false
        val args = Bundle().apply {
            putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
        }
        return target.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }
}
