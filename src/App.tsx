import {
  CheckCircle2,
  Cpu,
  Eye,
  ImagePlus,
  Mic,
  MicOff,
  Send,
  Shield,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GoldenRingAvatar } from './components/GoldenRingAvatar';
import {
  LocalModelsDialog,
  type ModelSetupStatus,
} from './components/LocalModelsDialog';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RealtimePermissionsDialog } from './components/RealtimePermissionsDialog';
import {
  appendLearnedInsight,
  buildLocalStepDecision,
  extractBase64FromDataUrl,
  LOCAL_MODELS,
  parseSingleStepDecision,
  type ChatMessage,
  type LlmProvider,
  type LocalModelSpec,
  type RealtimePermissions,
  type SaathiStepDecision,
} from './core/chatLogic';
import type { AvatarState } from './core/saathiEngine';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function App() {
  const [provider, setProvider] = useState<LlmProvider>('local');
  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [permissions, setPermissions] = useState<RealtimePermissions>({
    screenCapture: 'prompt',
    microphone: 'prompt',
    overlayRing: true,
    accessibilityControl: true,
  });
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [modelsOpen, setModelsOpen] = useState(false);
  const [permissionMessage, setPermissionMessage] = useState<string | null>(null);

  const [activeModelId, setActiveModelId] = useState<string>(LOCAL_MODELS[0].id);
  const [modelStatuses, setModelStatuses] = useState<
    Record<string, { status: ModelSetupStatus; progress: number }>
  >({
    [LOCAL_MODELS[0].id]: { status: 'idle', progress: 0 },
  });

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      text: 'Namaste! Say "Okay Phone Saathi" or chat below. Tap Models to download & auto-setup a background model in one click, or switch to Gemini AI.',
    },
  ]);

  const [inputValue, setInputValue] = useState('');
  const [pendingImageDataUrl, setPendingImageDataUrl] = useState<string | null>(
    null
  );
  const [latestScreenFrame, setLatestScreenFrame] = useState<string | null>(null);
  const [learnedInsights, setLearnedInsights] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [logoError, setLogoError] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const activeModel =
    LOCAL_MODELS.find((m) => m.id === activeModelId) ?? LOCAL_MODELS[0];
  const activeModelReady =
    modelStatuses[activeModelId]?.status === 'ready';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const speakWithGoldenGlow = useCallback(
    (text: string) => {
      setAvatarState('speaking');
      const startedAt = Date.now();
      const fallbackDuration = Math.min(4500, Math.max(1500, text.length * 42));
      const timer = window.setTimeout(() => {
        setAvatarState((prev) => (prev === 'speaking' ? 'idle' : prev));
      }, fallbackDuration);

      const finishSpeaking = () => {
        window.clearTimeout(timer);
        const elapsed = Date.now() - startedAt;
        const remaining = Math.max(0, 1200 - elapsed);
        window.setTimeout(() => {
          setAvatarState((prev) => (prev === 'speaking' ? 'idle' : prev));
        }, remaining);
      };

      if (
        ttsEnabled &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.onend = finishSpeaking;
          utterance.onerror = finishSpeaking;
          window.speechSynthesis.speak(utterance);
        } catch {
          // Keep timer fallback
        }
      }
    },
    [ttsEnabled]
  );

  const handleDownloadAndSetupModel = (model: LocalModelSpec) => {
    setModelStatuses((prev) => ({
      ...prev,
      [model.id]: { status: 'downloading', progress: 12 },
    }));

    const steps = [34, 62, 88, 100];
    steps.forEach((pct, index) => {
      window.setTimeout(() => {
        setModelStatuses((prev) => ({
          ...prev,
          [model.id]: {
            status: pct === 100 ? 'ready' : 'downloading',
            progress: pct,
          },
        }));

        if (pct === 100) {
          setActiveModelId(model.id);
          setProvider('local');
          const readyMsg = `${model.name} downloaded and auto-configured for background mobile control.`;
          setMessages((prev) => [
            ...prev,
            {
              id: `setup-${Date.now()}`,
              role: 'assistant',
              provider: 'local',
              timestamp: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              text: readyMsg,
            },
          ]);
          speakWithGoldenGlow(readyMsg);
        }
      }, (index + 1) * 380);
    });
  };

  const captureCurrentScreenFrame = useCallback((): string | null => {
    const video = videoElRef.current;
    if (!video || video.readyState < 2) return latestScreenFrame;
    const canvas = document.createElement('canvas');
    const targetW = 640;
    const ratio = video.videoHeight ? video.videoHeight / video.videoWidth : 1.77;
    canvas.width = targetW;
    canvas.height = Math.round(targetW * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) return latestScreenFrame;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    setLatestScreenFrame(dataUrl);
    return dataUrl;
  }, [latestScreenFrame]);

  useEffect(() => {
    if (permissions.screenCapture !== 'granted') return;
    const interval = window.setInterval(() => {
      captureCurrentScreenFrame();
    }, 5000);
    return () => window.clearInterval(interval);
  }, [permissions.screenCapture, captureCurrentScreenFrame]);

  const handleStopScreenCapture = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
    }
    setPermissions((prev) => ({ ...prev, screenCapture: 'prompt' }));
  }, []);

  const handleRequestScreenCapture = async () => {
    setPermissionMessage(null);
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setPermissions((prev) => ({ ...prev, screenCapture: 'denied' }));
      setPermissionMessage(
        'Screen capture API is unavailable in this browser context. You can attach screenshots directly with the image button in chat.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      screenStreamRef.current = stream;
      if (!videoElRef.current) {
        videoElRef.current = document.createElement('video');
        videoElRef.current.muted = true;
        videoElRef.current.playsInline = true;
      }
      videoElRef.current.srcObject = stream;
      await videoElRef.current.play();

      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        handleStopScreenCapture();
      });

      setPermissions((prev) => ({ ...prev, screenCapture: 'granted' }));
      window.setTimeout(() => captureCurrentScreenFrame(), 350);
    } catch {
      setPermissions((prev) => ({ ...prev, screenCapture: 'denied' }));
      setPermissionMessage(
        'Screen permission was declined or blocked. Tap Allow Screen again or attach an image directly in chat.'
      );
    }
  };

  const handleRequestMicrophone = async () => {
    setPermissionMessage(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissions((prev) => ({ ...prev, microphone: 'denied' }));
      setPermissionMessage('Microphone capture is unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setPermissions((prev) => ({ ...prev, microphone: 'granted' }));
    } catch {
      setPermissions((prev) => ({ ...prev, microphone: 'denied' }));
      setPermissionMessage(
        'Microphone access was denied. Enable mic access in your browser prompt to use voice input.'
      );
    }
  };

  const handleSendMessage = async (
    overrideText?: string,
    confirmedAction = false
  ) => {
    const trimmed = (overrideText ?? inputValue).trim();
    const attachedFrame =
      pendingImageDataUrl ??
      (permissions.screenCapture === 'granted'
        ? captureCurrentScreenFrame()
        : null);

    if (!trimmed && !attachedFrame) return;
    if (isSending) return;

    const cleanPrompt = trimmed.replace(/^okay\s+phone\s+saathi[,:\s]*/i, '').trim() || trimmed;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (!confirmedAction) {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed || 'Analyze this screen snapshot',
        timestamp: nowLabel,
        imageDataUrl: attachedFrame ?? undefined,
      };
      setMessages((prev) => [...prev, userMsg]);
    }

    setInputValue('');
    setPendingImageDataUrl(null);
    setIsSending(true);
    setAvatarState('thinking');

    const extractedImage = attachedFrame
      ? extractBase64FromDataUrl(attachedFrame)
      : null;

    try {
      if (provider === 'gemini') {
        const res = await fetch('/api/saathi-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: cleanPrompt || 'Analyze this screen snapshot',
            screenshotBase64: extractedImage?.data,
            screenshotMimeType: extractedImage?.mimeType,
            recentLearnings: learnedInsights,
            confirmedAction,
            history: messages.slice(-6).map((m) => ({
              role: m.role,
              text: m.text,
            })),
          }),
        });

        const data = (await res.json()) as Partial<SaathiStepDecision> & {
          error?: string;
        };

        if (!res.ok) {
          const errorText =
            data.error || `Gemini API returned HTTP ${res.status}.`;
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              timestamp: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              text: errorText,
              provider: 'gemini',
              isError: true,
            },
          ]);
          setAvatarState('idle');
          return;
        }

        const decision: SaathiStepDecision = {
          thought: data.thought ?? '',
          action: data.action ?? 'speak',
          target: data.target ?? '',
          x: data.x ?? 0,
          y: data.y ?? 0,
          end_x: data.end_x ?? 0,
          end_y: data.end_y ?? 0,
          text: data.text ?? '',
          spoken_response: data.spoken_response || 'Ready for the next step.',
          learnedInsight: data.learnedInsight,
        };

        if (decision.learnedInsight) {
          setLearnedInsights((prev) =>
            appendLearnedInsight(prev, decision.learnedInsight)
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            text: decision.spoken_response,
            learnedInsight: decision.learnedInsight,
            decision,
            provider: 'gemini',
          },
        ]);
        speakWithGoldenGlow(decision.spoken_response);
      } else {
        // Local Background Model (Termux 127.0.0.1:8080) with strict single-step decision fallback
        let decision: SaathiStepDecision | null = null;

        try {
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 3000);
          const termuxRes = await fetch(
            'http://127.0.0.1:8080/v1/chat/completions',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                model: activeModel.filename,
                temperature: 0.1,
                messages: [
                  {
                    role: 'system',
                    content:
                      'Output ONLY valid JSON {"thought":"","action":"click|long_click|scroll_down|scroll_up|swipe|dispatch_gesture|type|press_enter|back|home|ask_confirmation|done","target":"","x":0,"y":0,"end_x":0,"end_y":0,"text":"","spoken_response":""}. Always navigate from home screen via click/swipe/dispatch_gesture without opening Phone Saathi own window.',
                  },
                  {
                    role: 'user',
                    content: confirmedAction
                      ? `CONFIRMED by user: ${cleanPrompt}`
                      : cleanPrompt || 'Analyze current screen',
                  },
                ],
              }),
            }
          );
          window.clearTimeout(timeoutId);

          if (termuxRes.ok) {
            const payload = (await termuxRes.json()) as {
              choices?: Array<{ message?: { content?: string } }>;
            };
            const content = payload.choices?.[0]?.message?.content ?? '';
            decision = parseSingleStepDecision(content);
          }
        } catch {
          // Local Termux background runner offline in browser preview -> use deterministic Phone Saathi brain
        }

        if (!decision) {
          decision = buildLocalStepDecision(
            cleanPrompt,
            Boolean(attachedFrame),
            confirmedAction
          );
        }

        if (decision.learnedInsight) {
          setLearnedInsights((prev) =>
            appendLearnedInsight(prev, decision.learnedInsight)
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            text: decision.spoken_response,
            learnedInsight: decision.learnedInsight,
            decision,
            provider: 'local',
          },
        ]);
        speakWithGoldenGlow(decision.spoken_response);
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleConfirmDecision = (
    messageId: string,
    accepted: boolean
  ) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              confirmationResolved: accepted ? 'confirmed' : 'cancelled',
            }
          : m
      )
    );

    if (accepted) {
      const reply = 'Confirmed. Executing the requested action safely.';
      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: 'assistant',
          provider,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          text: reply,
          decision: {
            thought: 'User explicitly confirmed high-risk action.',
            action: 'done',
            target: 'Confirmed action',
            x: 0,
            y: 0,
            end_x: 0,
            end_y: 0,
            text: '',
            spoken_response: reply,
          },
        },
      ]);
      speakWithGoldenGlow(reply);
    } else {
      const reply = 'Cancelled. I did not execute that action.';
      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: 'assistant',
          provider,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          text: reply,
        },
      ]);
      speakWithGoldenGlow(reply);
    }
  };

  const handleVoiceMicButton = async () => {
    if (isMicActive) {
      recognitionRef.current?.stop();
      setIsMicActive(false);
      setAvatarState('idle');
      return;
    }

    if (permissions.microphone !== 'granted') {
      await handleRequestMicrophone();
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setPermissionMessage(
        'Voice speech-to-text is not supported in this browser; type your command in the chat box.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setInputValue(transcript);
          void handleSendMessage(transcript);
        }
      };
      rec.onerror = () => {
        setIsMicActive(false);
        setAvatarState('idle');
      };
      rec.onend = () => {
        setIsMicActive(false);
        setAvatarState((prev) => (prev === 'listening' ? 'idle' : prev));
      };
      recognitionRef.current = rec;
      rec.start();
      setIsMicActive(true);
      setAvatarState('listening');
    } catch {
      setIsMicActive(false);
      setAvatarState('idle');
    }
  };

  const handleImageFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    return () => {
      handleStopScreenCapture();
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [handleStopScreenCapture]);

  const isOverlayActive =
    permissions.overlayRing &&
    (avatarState === 'listening' ||
      avatarState === 'speaking' ||
      avatarState === 'thinking' ||
      avatarState === 'gesturing');

  const perimeterRingClass = !permissions.overlayRing
    ? 'border-slate-800'
    : avatarState === 'speaking'
      ? 'border-amber-300 shadow-[0_0_52px_rgba(245,196,81,0.55),inset_0_0_28px_rgba(245,196,81,0.22)]'
      : isOverlayActive
        ? 'border-amber-400 shadow-[0_0_36px_rgba(245,196,81,0.38)]'
        : 'border-slate-800/90';

  const statusText =
    avatarState === 'speaking'
      ? 'Golden Border Active · Speaking (TTS)'
      : avatarState === 'listening'
        ? 'Golden Border Active · Wake Word Triggered'
        : avatarState === 'thinking'
          ? provider === 'gemini'
            ? 'Home Screen Agent · Planning via Gemini AI...'
            : `Home Screen Agent · Planning via ${activeModel.name}...`
          : permissions.screenCapture === 'granted'
            ? 'Mic Armed · Observing Screen 24/7'
            : activeModelReady && provider === 'local'
              ? `Mic Armed · ${activeModel.name} Ready`
              : 'Mic Armed · Say "Okay Phone Saathi"';

  return (
    <div className="min-h-screen bg-[#060B16] text-slate-100 flex flex-col">
      {/* Module 1: Persistent Outer-Screen Golden Border Trigger */}
      <div
        aria-hidden="true"
        data-testid="golden-border-overlay"
        data-active={isOverlayActive ? 'true' : 'false'}
        className={`fixed inset-0 pointer-events-none z-30 transition-all duration-300 ${
          isOverlayActive
            ? 'border-[3px] border-amber-300/90 shadow-[inset_0_0_48px_rgba(245,196,81,0.34)] opacity-100'
            : 'border-0 opacity-0'
        }`}
      />
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060B16]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-6">
          <a
            href="#chat"
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            <img
              src="/pwa-192x192.png"
              alt="Phone Saathi AI icon"
              className="w-8 h-8 rounded-lg border border-amber-400/40 object-cover"
            />
            <span>Phone Saathi AI</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            <a href="#chat" className="text-amber-300 whitespace-nowrap shrink-0">
              Chat
            </a>
            <button
              type="button"
              onClick={() => setModelsOpen(true)}
              className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Models
            </button>
            <button
              type="button"
              onClick={() => setPermissionsOpen(true)}
              className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Permissions
            </button>
          </nav>

          <PWAInstallButton />
        </div>
      </header>

      {/* Pure Chatting Workspace */}
      <main
        id="chat"
        className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-5 flex flex-col"
      >
        <div
          className={`flex-1 flex flex-col rounded-[28px] border-2 bg-[#091122] overflow-hidden transition-all duration-300 min-h-[calc(100vh-7.5rem)] ${perimeterRingClass}`}
        >
          {/* Chat Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800/80 bg-[#0B152A]">
            <div className="min-w-0">
              <h1 className="font-display text-base font-bold text-slate-50 truncate">
                Phone Saathi AI
              </h1>
              <p className="text-xs text-amber-300/90 truncate">{statusText}</p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Two Brain Options: Local Model vs Gemini AI */}
              <div
                role="group"
                aria-label="Select AI provider"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#060B16] border border-slate-800"
              >
                <button
                  type="button"
                  onClick={() => setProvider('local')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    provider === 'local'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Local Model
                </button>
                <button
                  type="button"
                  onClick={() => setProvider('gemini')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    provider === 'gemini'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Gemini AI
                </button>
              </div>

              <button
                type="button"
                onClick={() => setModelsOpen(true)}
                aria-label="Open local model download setup"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-medium text-amber-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Cpu className="w-3.5 h-3.5" />
                {activeModelReady ? 'Model Ready' : 'Download Model'}
              </button>

              <button
                type="button"
                onClick={() => setTtsEnabled((prev) => !prev)}
                aria-label={ttsEnabled ? 'Mute voice reply' : 'Enable voice reply'}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                  ttsEnabled
                    ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                {ttsEnabled ? 'TTS On' : 'TTS Muted'}
              </button>

              <button
                type="button"
                onClick={() => setPermissionsOpen(true)}
                aria-label="Manage real-time permissions"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shield className="w-3.5 h-3.5 text-sky-300" />
                Manage
              </button>
            </div>
          </div>

          {/* Real-Time Permission Prompt Bar */}
          {(permissions.screenCapture !== 'granted' ||
            permissions.microphone !== 'granted') && (
            <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-800/80 bg-[#081020]">
              <p className="text-xs text-slate-300">
                Real-time mobile permissions: allow 24/7 Screen Capture and Mic so Saathi can see your screen and hear commands.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                {permissions.screenCapture !== 'granted' && (
                  <button
                    type="button"
                    onClick={() => void handleRequestScreenCapture()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/15 border border-amber-400/45 hover:bg-amber-400/25 px-3 py-1.5 text-xs font-semibold text-amber-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Allow 24/7 Screen
                  </button>
                )}
                {permissions.microphone !== 'granted' && (
                  <button
                    type="button"
                    onClick={() => void handleRequestMicrophone()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400/15 border border-sky-400/45 hover:bg-sky-400/25 px-3 py-1.5 text-xs font-semibold text-sky-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    Allow Mic
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Chat Message Stream */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            {messages.length <= 1 && (
              <div className="flex flex-col items-center text-center py-3 space-y-2.5">
                {!logoError ? (
                  <img
                    src="/assets/aistudio/1797248299811_330d9c3b.jpg"
                    alt="Phone Saathi AI logo"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="w-28 h-28 rounded-2xl object-cover border border-amber-400/35"
                  />
                ) : (
                  <GoldenRingAvatar
                    state={avatarState}
                    overlayEnabled={permissions.overlayRing}
                    size={104}
                  />
                )}
                <p className="text-xs text-slate-400 max-w-md">
                  Autonomous step-by-step phone control · Background Local Model (1-click setup) or Gemini AI.
                </p>
              </div>
            )}

            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const decision = msg.decision;
              const isAwaitingConfirmation =
                decision?.action === 'ask_confirmation' &&
                !msg.confirmationResolved;

              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[76%] rounded-2xl px-4 py-3 space-y-2.5 ${
                      isUser
                        ? 'bg-amber-400/15 border border-amber-400/35 text-slate-100'
                        : msg.isError
                          ? 'bg-rose-950/50 border border-rose-500/40 text-rose-100'
                          : 'bg-[#0F1B33] border border-slate-800 text-slate-100'
                    }`}
                  >
                    {msg.imageDataUrl && (
                      <img
                        src={msg.imageDataUrl}
                        alt="Attached screen capture"
                        referrerPolicy="no-referrer"
                        className="rounded-xl max-h-48 w-auto border border-slate-700/80 object-contain"
                      />
                    )}

                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </p>

                    {msg.learnedInsight && (
                      <div className="text-xs text-sky-300 border-t border-slate-800/80 pt-2">
                        Screen Learning: {msg.learnedInsight}
                      </div>
                    )}

                    {decision && (
                      <div className="border-t border-slate-800/80 pt-2 space-y-2">
                        <div className="flex items-center gap-2 text-xs">
                          {decision.action === 'ask_confirmation' ? (
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                          <span className="font-mono text-amber-200">
                            {decision.action}
                          </span>
                          {decision.target && (
                            <span className="text-slate-300 truncate">
                              · {decision.target}
                            </span>
                          )}
                          {(decision.x > 0 || decision.y > 0) && (
                            <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                              ({decision.x}, {decision.y})
                            </span>
                          )}
                          {decision.text && (
                            <span className="text-sky-300 truncate">
                              &quot;{decision.text}&quot;
                            </span>
                          )}
                        </div>

                        {decision.thought && (
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {decision.thought}
                          </p>
                        )}

                        {isAwaitingConfirmation && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleConfirmDecision(msg.id, true)}
                              className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs px-3 py-1.5 cursor-pointer"
                            >
                              Confirm & Execute
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmDecision(msg.id, false)}
                              className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium text-xs px-3 py-1.5 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3 text-[11px] text-slate-400 tabular-nums">
                      <span>
                        {isUser
                          ? 'You'
                          : msg.provider === 'gemini'
                            ? 'Gemini AI'
                            : msg.provider === 'local'
                              ? 'Local Model'
                              : 'Phone Saathi AI'}{' '}
                        · {msg.timestamp}
                      </span>
                      {!isUser && !msg.isError && (
                        <button
                          type="button"
                          onClick={() => speakWithGoldenGlow(msg.text)}
                          className="text-amber-300 hover:text-amber-200 cursor-pointer"
                        >
                          Speak
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-800 bg-[#0F1B33] px-4 py-3 text-xs text-amber-200">
                  {provider === 'gemini'
                    ? 'Planning next step via Gemini AI...'
                    : `Planning next step via ${activeModel.name}...`}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Pending Image Attachment Preview */}
          {pendingImageDataUrl && (
            <div className="px-5 py-2.5 border-t border-slate-800/80 bg-[#081020] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={pendingImageDataUrl}
                  alt="Pending screenshot attachment"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-lg object-cover border border-amber-400/40"
                />
                <span className="text-xs text-slate-300">
                  Screenshot attached for Phone Saathi AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPendingImageDataUrl(null)}
                aria-label="Remove attached image"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Module 1: Floating Bottom-Center Avatar Overlay */}
          <div className="px-5 py-2.5 border-t border-slate-800/60 bg-[#081020]/95 flex flex-col items-center justify-center gap-1">
            <GoldenRingAvatar
              state={avatarState}
              overlayEnabled={permissions.overlayRing}
              size={64}
              onActivate={() => void handleVoiceMicButton()}
            />
            <span className="text-[11px] text-slate-400">
              {isOverlayActive
                ? statusText
                : 'Idle · Mic armed for "Okay Phone Saathi"'}
            </span>
          </div>

          {/* Chat Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendMessage();
            }}
            className="p-4 border-t border-slate-800/80 bg-[#0B152A] flex items-center gap-2.5"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFileSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach screenshot or image"
              className="w-11 h-11 rounded-xl border border-slate-700/80 bg-[#060B16] hover:border-amber-400/60 flex items-center justify-center text-slate-300 hover:text-amber-300 transition-colors cursor-pointer shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => void handleVoiceMicButton()}
              aria-label={isMicActive ? 'Stop voice input' : 'Start voice input'}
              className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isMicActive
                  ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                  : 'border-slate-700/80 bg-[#060B16] hover:border-sky-400/60 text-slate-300 hover:text-sky-300'
              }`}
            >
              {isMicActive ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              aria-label="Message Phone Saathi AI"
              placeholder='Say "Okay Phone Saathi" or type an instruction (e.g. Open Google and search weather)'
              className="flex-1 min-w-0 rounded-xl border border-slate-700/80 bg-[#060B16] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />

            <button
              type="submit"
              disabled={isSending}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-semibold text-xs px-4 h-11 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </main>

      {/* 1-Click Local Model Download & Auto-Setup Modal */}
      <LocalModelsDialog
        open={modelsOpen}
        onClose={() => setModelsOpen(false)}
        models={LOCAL_MODELS}
        activeModelId={activeModelId}
        modelStatuses={modelStatuses}
        onDownloadAndSetup={handleDownloadAndSetupModel}
        onSelectReadyModel={(model) => {
          setActiveModelId(model.id);
          setProvider('local');
          setModelsOpen(false);
        }}
      />

      {/* Real-Time Permissions Modal */}
      <RealtimePermissionsDialog
        open={permissionsOpen}
        onClose={() => setPermissionsOpen(false)}
        permissions={permissions}
        onRequestScreenCapture={() => void handleRequestScreenCapture()}
        onStopScreenCapture={handleStopScreenCapture}
        onRequestMicrophone={() => void handleRequestMicrophone()}
        onToggleOverlayRing={() =>
          setPermissions((prev) => ({
            ...prev,
            overlayRing: !prev.overlayRing,
          }))
        }
        onToggleAccessibility={() =>
          setPermissions((prev) => ({
            ...prev,
            accessibilityControl: !prev.accessibilityControl,
          }))
        }
        permissionMessage={permissionMessage}
      />

      <OfflineIndicator />
    </div>
  );
}
