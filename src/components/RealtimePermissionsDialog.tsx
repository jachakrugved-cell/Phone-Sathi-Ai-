import { Eye, Mic, ShieldCheck, Smartphone, X } from 'lucide-react';
import type { RealtimePermissions } from '../core/chatLogic';

interface RealtimePermissionsDialogProps {
  open: boolean;
  onClose: () => void;
  permissions: RealtimePermissions;
  onRequestScreenCapture: () => void;
  onStopScreenCapture: () => void;
  onRequestMicrophone: () => void;
  onToggleOverlayRing: () => void;
  onToggleAccessibility: () => void;
  permissionMessage: string | null;
}

export function RealtimePermissionsDialog({
  open,
  onClose,
  permissions,
  onRequestScreenCapture,
  onStopScreenCapture,
  onRequestMicrophone,
  onToggleOverlayRing,
  onToggleAccessibility,
  permissionMessage,
}: RealtimePermissionsDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Real-time mobile permissions"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-3xl border border-amber-400/35 bg-[#0A1222] p-6 space-y-5 shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Real-Time Mobile & Browser Permissions
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Grant live screen observation and mic access here, or inspect the Android APK permissions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permissions dialog"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {/* 24/7 Screen Capture */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#060B16] p-4">
            <div className="flex items-start gap-3 min-w-0">
              <Eye className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-100">
                  24/7 Screen Capture
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Uses live screen sharing (Android MediaProjection / Accessibility takeScreenshot) so Saathi learns continuously.
                </p>
              </div>
            </div>
            {permissions.screenCapture === 'granted' ? (
              <button
                type="button"
                onClick={onStopScreenCapture}
                className="px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-xs font-semibold text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                Active · Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={onRequestScreenCapture}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-semibold text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
              >
                Allow Screen
              </button>
            )}
          </div>

          {/* Microphone */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#060B16] p-4">
            <div className="flex items-start gap-3 min-w-0">
              <Mic className="w-4 h-4 text-sky-300 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-100">
                  Microphone Wake-Word & Voice
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Requests live audio permission (Android RECORD_AUDIO) for voice commands.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRequestMicrophone}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                permissions.microphone === 'granted'
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
              }`}
            >
              {permissions.microphone === 'granted' ? 'Granted' : 'Allow Mic'}
            </button>
          </div>

          {/* Android Overlay Ring */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#060B16] p-4">
            <div className="flex items-start gap-3 min-w-0">
              <Smartphone className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-100">
                  Golden Ring Overlay (SYSTEM_ALERT_WINDOW)
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Draws persistent golden ring & TTS avatar above all Android apps.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleOverlayRing}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                permissions.overlayRing
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {permissions.overlayRing ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          {/* Android Accessibility */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#060B16] p-4">
            <div className="flex items-start gap-3 min-w-0">
              <ShieldCheck className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-100">
                  Accessibility & DispatchGesture
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Allows Phone Saathi APK to open ChatGPT, tap, type prompts, and download images.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleAccessibility}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                permissions.accessibilityControl
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {permissions.accessibilityControl ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>

        {permissionMessage && (
          <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-xl px-3.5 py-2.5">
            {permissionMessage}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-slate-100 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
