import { useEffect, useState } from 'react';
import type { AvatarState } from '../core/saathiEngine';

interface GoldenRingAvatarProps {
  state: AvatarState;
  overlayEnabled: boolean;
  size?: number;
  onActivate?: () => void;
}

export function GoldenRingAvatar({
  state,
  overlayEnabled,
  size = 148,
  onActivate,
}: GoldenRingAvatarProps) {
  const [speechPhase, setSpeechPhase] = useState(0);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (state !== 'speaking') {
      setSpeechPhase(0);
      return;
    }
    const interval = window.setInterval(() => {
      setSpeechPhase((prev) => (prev + 1) % 6);
    }, 110);
    return () => window.clearInterval(interval);
  }, [state]);

  useEffect(() => {
    const blinkInterval = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 140);
    }, 3800);
    return () => window.clearInterval(blinkInterval);
  }, []);

  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';
  const isThinking = state === 'thinking' || state === 'gesturing';

  const glowIntensity = !overlayEnabled
    ? 'shadow-none opacity-45'
    : isSpeaking
      ? 'shadow-[0_0_46px_rgba(245,196,81,0.72)]'
      : isListening
        ? 'shadow-[0_0_34px_rgba(245,196,81,0.52)]'
        : isThinking
          ? 'shadow-[0_0_28px_rgba(56,189,248,0.42)]'
          : 'shadow-[0_0_18px_rgba(245,196,81,0.28)]';

  const mouthHeights = [8, 16, 22, 14, 24, 11];
  const mouthOpen = isSpeaking ? mouthHeights[speechPhase] : isListening ? 11 : 8;

  return (
    <button
      type="button"
      onClick={onActivate}
      aria-label="Activate Phone Saathi AI voice overlay"
      data-testid="golden-ring-avatar"
      data-avatar-state={state}
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 cursor-pointer select-none ${glowIntensity}`}
    >
      {/* Swirling outer golden arcs */}
      <svg
        viewBox="0 0 200 200"
        className={`absolute inset-0 w-full h-full ${
          !overlayEnabled
            ? ''
            : isSpeaking || isListening
              ? 'animate-saathi-spin-fast'
              : 'animate-saathi-spin'
        }`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="saathiGoldA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF3C4" />
            <stop offset="45%" stopColor="#F5C451" />
            <stop offset="100%" stopColor="#B87314" />
          </linearGradient>
          <linearGradient id="saathiGoldB" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="60%" stopColor="#D99B26" />
            <stop offset="100%" stopColor="#7C4D0B" />
          </linearGradient>
        </defs>
        <circle
          cx="100"
          cy="100"
          r="88"
          fill="none"
          stroke={overlayEnabled ? 'url(#saathiGoldA)' : '#475569'}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray="195 45 110 45"
        />
        <circle
          cx="100"
          cy="100"
          r="78"
          fill="none"
          stroke={overlayEnabled ? 'url(#saathiGoldB)' : '#334155'}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="130 65 90 60"
        />
      </svg>

      {/* Counter-rotating highlight arc when speaking or listening */}
      {overlayEnabled && (isSpeaking || isListening) && (
        <svg
          viewBox="0 0 200 200"
          className="absolute inset-0 w-full h-full animate-saathi-spin-reverse opacity-85"
          aria-hidden="true"
        >
          <circle
            cx="100"
            cy="100"
            r="93"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="60 140 40 160"
          />
        </svg>
      )}

      {/* Robot head casing + glowing cyan screen face */}
      <svg viewBox="0 0 200 200" className="relative w-[72%] h-[72%]" aria-hidden="true">
        <defs>
          <radialGradient id="saathiFaceGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#0C1B36" />
            <stop offset="100%" stopColor="#070E1F" />
          </radialGradient>
        </defs>

        {/* Ear pods */}
        <rect
          x="16"
          y="78"
          width="16"
          height="44"
          rx="8"
          fill={overlayEnabled ? '#E5A93C' : '#475569'}
        />
        <rect
          x="168"
          y="78"
          width="16"
          height="44"
          rx="8"
          fill={overlayEnabled ? '#E5A93C' : '#475569'}
        />

        {/* Golden helmet ring */}
        <circle
          cx="100"
          cy="100"
          r="72"
          fill="url(#saathiFaceGlow)"
          stroke={overlayEnabled ? '#F5C451' : '#64748B'}
          strokeWidth="9"
        />

        {/* Top crown highlight */}
        <path
          d="M 68 38 Q 100 24 132 38 L 124 52 Q 100 44 76 52 Z"
          fill={overlayEnabled ? '#FDE68A' : '#64748B'}
          opacity="0.9"
        />

        {/* Glowing cyan eyes */}
        <ellipse
          cx="76"
          cy="90"
          rx="10"
          ry={blink ? 2 : isListening ? 12 : 10}
          fill="#38BDF8"
        />
        <ellipse
          cx="124"
          cy="90"
          rx="10"
          ry={blink ? 2 : isListening ? 12 : 10}
          fill="#38BDF8"
        />

        {/* Animated mouth */}
        {isSpeaking ? (
          <rect
            x="78"
            y={114 - mouthOpen * 0.25}
            width="44"
            height={mouthOpen}
            rx={mouthOpen / 2}
            fill="#38BDF8"
          />
        ) : (
          <path
            d={
              isThinking
                ? 'M 80 118 Q 100 118 120 118'
                : 'M 77 114 Q 100 132 123 114'
            }
            fill="none"
            stroke="#38BDF8"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  );
}
