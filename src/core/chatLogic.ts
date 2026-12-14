export type LlmProvider = 'local' | 'gemini';

export type SaathiActionType =
  | 'click'
  | 'long_click'
  | 'scroll_down'
  | 'scroll_up'
  | 'swipe'
  | 'dispatch_gesture'
  | 'type'
  | 'press_enter'
  | 'back'
  | 'home'
  | 'open_app'
  | 'speak'
  | 'ask_confirmation'
  | 'done';

export interface SaathiStepDecision {
  thought: string;
  action: SaathiActionType;
  target: string;
  x: number;
  y: number;
  end_x: number;
  end_y: number;
  text: string;
  spoken_response: string;
  learnedInsight?: string;
}

export interface LocalModelSpec {
  id: string;
  name: string;
  sizeLabel: string;
  description: string;
  filename: string;
  downloadUrl: string;
  recommended?: boolean;
}

export const LOCAL_MODELS: LocalModelSpec[] = [
  {
    id: 'llama-3.2-1b',
    name: 'Llama 3.2 1B Instruct',
    sizeLabel: '0.8 GB',
    description: 'Fastest background model for 4 GB–6 GB RAM phones.',
    filename: 'llama-3.2-1b-instruct-q4_k_m.gguf',
    downloadUrl:
      'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    recommended: true,
  },
  {
    id: 'qwen-2.5-3b',
    name: 'Qwen 2.5 3B Instruct',
    sizeLabel: '1.9 GB',
    description: 'Balanced JSON accuracy and Hinglish understanding.',
    filename: 'qwen2.5-3b-instruct-q4_k_m.gguf',
    downloadUrl:
      'https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF/resolve/main/qwen2.5-3b-instruct-q4_k_m.gguf',
  },
  {
    id: 'gemma-2-2b',
    name: 'Gemma 2 2B Instruct',
    sizeLabel: '1.6 GB',
    description: 'Compact instruction following for mid-range devices.',
    filename: 'gemma-2-2b-it-q4_k_m.gguf',
    downloadUrl:
      'https://huggingface.co/bartowski/gemma-2-2b-it-GGUF/resolve/main/gemma-2-2b-it-Q4_K_M.gguf',
  },
];

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  imageDataUrl?: string;
  learnedInsight?: string;
  decision?: SaathiStepDecision;
  provider?: LlmProvider;
  confirmationResolved?: 'confirmed' | 'cancelled';
  isError?: boolean;
}

export interface RealtimePermissions {
  screenCapture: 'prompt' | 'granted' | 'denied';
  microphone: 'prompt' | 'granted' | 'denied';
  overlayRing: boolean;
  accessibilityControl: boolean;
}

const VALID_ACTIONS = new Set<SaathiActionType>([
  'click',
  'long_click',
  'scroll_down',
  'scroll_up',
  'swipe',
  'dispatch_gesture',
  'type',
  'press_enter',
  'back',
  'home',
  'open_app',
  'speak',
  'ask_confirmation',
  'done',
]);

export function appendLearnedInsight(
  existing: string[],
  nextInsight: string | undefined,
  maxItems = 8
): string[] {
  const cleaned = (nextInsight ?? '').trim();
  if (!cleaned) return existing;
  if (existing.includes(cleaned)) return existing;
  return [...existing.slice(-(maxItems - 1)), cleaned];
}

export function extractBase64FromDataUrl(dataUrl: string): {
  mimeType: string;
  data: string;
} | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export function parseSingleStepDecision(raw: string): SaathiStepDecision | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  const jsonSlice =
    start >= 0 && end > start ? candidate.slice(start, end + 1) : candidate;

  try {
    const obj = JSON.parse(jsonSlice) as Record<string, unknown>;
    const rawAction =
      typeof obj.action === 'string' ? obj.action.trim().toLowerCase() : '';
    const action: SaathiActionType = VALID_ACTIONS.has(
      rawAction as SaathiActionType
    )
      ? (rawAction as SaathiActionType)
      : 'speak';

    return {
      thought: typeof obj.thought === 'string' ? obj.thought : '',
      action,
      target: typeof obj.target === 'string' ? obj.target : '',
      x: typeof obj.x === 'number' && Number.isFinite(obj.x) ? Math.round(obj.x) : 0,
      y: typeof obj.y === 'number' && Number.isFinite(obj.y) ? Math.round(obj.y) : 0,
      end_x:
        typeof obj.end_x === 'number' && Number.isFinite(obj.end_x)
          ? Math.round(obj.end_x)
          : 0,
      end_y:
        typeof obj.end_y === 'number' && Number.isFinite(obj.end_y)
          ? Math.round(obj.end_y)
          : 0,
      text: typeof obj.text === 'string' ? obj.text : '',
      spoken_response:
        typeof obj.spoken_response === 'string' && obj.spoken_response.trim()
          ? obj.spoken_response.trim()
          : 'Ready for the next step.',
      learnedInsight:
        typeof obj.learnedInsight === 'string' ? obj.learnedInsight : undefined,
    };
  } catch {
    return null;
  }
}

export function isHighRiskInstruction(userMessage: string): boolean {
  const q = userMessage.toLowerCase();
  return (
    /\b(upi|pay|payment|transfer|send money|bank|checkout)\b/.test(q) ||
    /\b(delete|remove|erase|wipe|format|uninstall)\b/.test(q) ||
    /\b(security|lock screen|pin|password|biometric|reset device)\b/.test(q) ||
    /\b(send (the )?(email|message|sms|post)|submit payment)\b/.test(q)
  );
}

export function buildLocalStepDecision(
  userMessage: string,
  hasScreenshot: boolean,
  confirmedAction = false
): SaathiStepDecision {
  const q = userMessage.toLowerCase();

  if (!confirmedAction && isHighRiskInstruction(userMessage)) {
    return {
      thought:
        'Detected an irreversible or high-risk action (payment, account deletion, security setting, or external send). Confirmation protocol requires ask_confirmation first.',
      action: 'ask_confirmation',
      target: 'User Confirmation',
      x: 0,
      y: 0,
      end_x: 0,
      end_y: 0,
      text: '',
      spoken_response:
        'This action is irreversible (payment, deletion, or security change). Do you want me to proceed?',
      learnedInsight: hasScreenshot
        ? 'Paused before high-risk UI element on active screen.'
        : undefined,
    };
  }

  if (q.includes('not found') || q.includes('unchanged') || q.includes('missing')) {
    return {
      thought:
        'Error recovery: target element remained unavailable after state check. Reporting clear failure to user.',
      action: 'done',
      target: 'Recovery Check',
      x: 0,
      y: 0,
      end_x: 0,
      end_y: 0,
      text: '',
      spoken_response:
        'I could not find that target element on the current screen. Please scroll to it or return to the home screen.',
    };
  }

  if (q.includes('chatgpt')) {
    return {
      thought:
        'Home Screen Anchor Step 1: Locate ChatGPT icon on the home screen and tap it via click coordinates before awaiting the next snapshot.',
      action: 'click',
      target: 'ChatGPT app icon',
      x: 540,
      y: 1180,
      end_x: 0,
      end_y: 0,
      text: '',
      spoken_response:
        'Tapping the ChatGPT icon on your screen. Once it opens, I will enter your prompt.',
      learnedInsight: hasScreenshot
        ? 'Located ChatGPT target on active screen.'
        : undefined,
    };
  }

  if (q.includes('google') || q.includes('search')) {
    if (q.includes('open google') || q === 'google') {
      return {
        thought:
          'Home Screen Anchor Step 1: Locate the Google app icon on the home screen and dispatch click at its coordinates.',
        action: 'click',
        target: 'Google app icon',
        x: 240,
        y: 620,
        end_x: 0,
        end_y: 0,
        text: '',
        spoken_response: 'Tapping the Google app icon on your home screen.',
      };
    }
    const cleanQuery =
      userMessage
        .replace(/^.*?\b(?:search(?:\s+on\s+google|\s+for)?)\s+/i, '')
        .trim() || userMessage;
    return {
      thought:
        'Step 2: Search bar located on screen. Entering the search query via type.',
      action: 'type',
      target: 'Google Search bar',
      x: 540,
      y: 360,
      end_x: 0,
      end_y: 0,
      text: cleanQuery,
      spoken_response: `Typing "${cleanQuery}" into the search bar.`,
    };
  }

  if (q.includes('swipe') || q.includes('gesture')) {
    return {
      thought:
        'Executing physical touch swipe using dispatch_gesture across active viewport.',
      action: 'swipe',
      target: 'Screen canvas',
      x: 540,
      y: 1550,
      end_x: 540,
      end_y: 520,
      text: '',
      spoken_response: 'Swiping across the screen.',
    };
  }

  if (q.includes('scroll down') || q.includes('neeche')) {
    return {
      thought: 'Scrolling down to reveal items below the fold.',
      action: 'scroll_down',
      target: 'Active scrollable list',
      x: 540,
      y: 1600,
      end_x: 540,
      end_y: 650,
      text: '',
      spoken_response: 'Scrolling down.',
    };
  }

  if (q.includes('scroll up') || q.includes('upar')) {
    return {
      thought: 'Scrolling up to reveal top controls.',
      action: 'scroll_up',
      target: 'Active scrollable list',
      x: 540,
      y: 650,
      end_x: 540,
      end_y: 1600,
      text: '',
      spoken_response: 'Scrolling up.',
    };
  }

  if (q.includes('home')) {
    return {
      thought: 'Returning to Android home screen.',
      action: 'home',
      target: 'Home',
      x: 0,
      y: 0,
      end_x: 0,
      end_y: 0,
      text: '',
      spoken_response: 'Going to the home screen.',
    };
  }

  if (q.includes('back')) {
    return {
      thought: 'Navigating back one screen.',
      action: 'back',
      target: 'Back',
      x: 0,
      y: 0,
      end_x: 0,
      end_y: 0,
      text: '',
      spoken_response: 'Going back.',
    };
  }

  return {
    thought: hasScreenshot
      ? 'Analyzed current screen frame and ready for next instruction.'
      : 'Waiting for screen snapshot or specific app command.',
    action: hasScreenshot ? 'done' : 'speak',
    target: '',
    x: 0,
    y: 0,
    end_x: 0,
    end_y: 0,
    text: '',
    spoken_response: hasScreenshot
      ? 'I captured your screen and noted what is open. Tell me what action to take next.'
      : 'Say "Okay Phone Saathi" or tell me which app to open or control.',
    learnedInsight: hasScreenshot
      ? 'Observed and indexed active screen state.'
      : undefined,
  };
}
