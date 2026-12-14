export type PhoneTab = 'home' | 'actions' | 'profile';

export type AvatarState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'gesturing'
  | 'speaking'
  | 'error';

export interface PermissionState {
  systemAlertWindow: boolean;
  accessibilityService: boolean;
  foregroundService: boolean;
  microphone: boolean;
}

export interface NodeBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

export interface AccessibilityNodeSnapshot {
  id: string;
  className: string;
  text: string;
  contentDesc?: string;
  bounds: NodeBounds;
  clickable: boolean;
  scrollable: boolean;
  editable: boolean;
  checked?: boolean;
  children?: AccessibilityNodeSnapshot[];
}

export interface UiSnapshotPayload {
  packageName: string;
  activityName: string;
  screenWidth: number;
  screenHeight: number;
  timestampIso: string;
  root: AccessibilityNodeSnapshot;
}

export type SaathiCommand =
  | {
      action: 'click';
      x: number;
      y: number;
      targetId?: string;
      reason?: string;
    }
  | {
      action: 'scroll';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      durationMs: number;
      reason?: string;
    }
  | {
      action: 'input_text';
      x: number;
      y: number;
      text: string;
      targetId?: string;
      reason?: string;
    }
  | {
      action: 'back' | 'home';
      reason?: string;
    }
  | {
      action: 'speak';
      message: string;
    }
  | {
      action: 'done';
      summary: string;
    };

export interface ParseResult {
  ok: boolean;
  commands: SaathiCommand[];
  error?: string;
}

export interface WakeWordMatch {
  matched: boolean;
  commandPart: string;
}

export interface TermuxConfig {
  endpointUrl: string;
  modelName: string;
  wakeWord: string;
  pollIntervalMs: number;
  useLiveTermuxEndpoint: boolean;
  ttsEnabled: boolean;
  ttsRate: number;
}

export const DEFAULT_TERMUX_CONFIG: TermuxConfig = {
  endpointUrl: 'http://127.0.0.1:8080/v1/chat/completions',
  modelName: 'qwen2.5-3b-instruct-q4_k_m',
  wakeWord: 'Hey Saathi',
  pollIntervalMs: 1200,
  useLiveTermuxEndpoint: false,
  ttsEnabled: true,
  ttsRate: 1.0,
};

export function detectWakeWord(
  transcript: string,
  wakeWord: string = 'Hey Saathi'
): WakeWordMatch {
  const normalizedInput = transcript.trim();
  if (!normalizedInput) {
    return { matched: false, commandPart: '' };
  }

  const normalizedWake = wakeWord.trim().toLowerCase();
  const lowerInput = normalizedInput.toLowerCase();

  // Match exact phrase or fallback "okay phone saathi" / "saathi" keyword
  const candidates = [
    normalizedWake,
    'okay phone saathi',
    'ok phone saathi',
    'saathi',
    'hey sathi',
  ].filter(Boolean);
  for (const phrase of candidates) {
    const idx = lowerInput.indexOf(phrase);
    if (idx !== -1) {
      const after = normalizedInput
        .slice(idx + phrase.length)
        .replace(/^[,.:;\s-]+/, '')
        .trim();
      return { matched: true, commandPart: after };
    }
  }

  return { matched: false, commandPart: normalizedInput };
}

export function flattenAccessibilityNodes(
  root: AccessibilityNodeSnapshot
): AccessibilityNodeSnapshot[] {
  const result: AccessibilityNodeSnapshot[] = [root];
  if (root.children) {
    for (const child of root.children) {
      result.push(...flattenAccessibilityNodes(child));
    }
  }
  return result;
}

export function findNodeByIdOrText(
  root: AccessibilityNodeSnapshot,
  query: string
): AccessibilityNodeSnapshot | undefined {
  const q = query.trim().toLowerCase();
  const nodes = flattenAccessibilityNodes(root);
  return (
    nodes.find((n) => n.id.toLowerCase() === q) ??
    nodes.find(
      (n) =>
        n.text.toLowerCase().includes(q) ||
        (n.contentDesc?.toLowerCase().includes(q) ?? false)
    )
  );
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function stripMarkdownJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  // Try locating first { or [
  const objIdx = trimmed.indexOf('{');
  const arrIdx = trimmed.indexOf('[');
  if (objIdx === -1 && arrIdx === -1) return trimmed;
  const start =
    objIdx === -1 ? arrIdx : arrIdx === -1 ? objIdx : Math.min(objIdx, arrIdx);
  return trimmed.slice(start).trim();
}

export function parseTermuxLlmResponse(rawText: string): ParseResult {
  if (!rawText || !rawText.trim()) {
    return { ok: false, commands: [], error: 'Empty response from Termux LLM.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripMarkdownJsonFences(rawText));
  } catch (err) {
    return {
      ok: false,
      commands: [],
      error: `Invalid JSON payload: ${
        err instanceof Error ? err.message : 'Syntax error'
      }`,
    };
  }

  const rawList: unknown[] = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' &&
        parsed !== null &&
        Array.isArray((parsed as { commands?: unknown[] }).commands)
      ? (parsed as { commands: unknown[] }).commands
      : typeof parsed === 'object' &&
          parsed !== null &&
          typeof (parsed as { action?: unknown }).action === 'string'
        ? [parsed]
        : [];

  if (rawList.length === 0) {
    return {
      ok: false,
      commands: [],
      error: 'Expected a command object or { "commands": [...] } array.',
    };
  }

  const commands: SaathiCommand[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i] as Record<string, unknown>;
    if (!item || typeof item.action !== 'string') {
      return {
        ok: false,
        commands: [],
        error: `Command #${i + 1} is missing an "action" string.`,
      };
    }

    switch (item.action) {
      case 'click': {
        if (!isFiniteNumber(item.x) || !isFiniteNumber(item.y)) {
          return {
            ok: false,
            commands: [],
            error: `Click command #${i + 1} requires numeric x and y coordinates.`,
          };
        }
        commands.push({
          action: 'click',
          x: Math.round(item.x),
          y: Math.round(item.y),
          targetId: typeof item.targetId === 'string' ? item.targetId : undefined,
          reason: typeof item.reason === 'string' ? item.reason : undefined,
        });
        break;
      }
      case 'scroll': {
        if (
          !isFiniteNumber(item.x1) ||
          !isFiniteNumber(item.y1) ||
          !isFiniteNumber(item.x2) ||
          !isFiniteNumber(item.y2)
        ) {
          return {
            ok: false,
            commands: [],
            error: `Scroll command #${i + 1} requires numeric x1, y1, x2, y2.`,
          };
        }
        commands.push({
          action: 'scroll',
          x1: Math.round(item.x1),
          y1: Math.round(item.y1),
          x2: Math.round(item.x2),
          y2: Math.round(item.y2),
          durationMs: isFiniteNumber(item.durationMs)
            ? Math.max(120, Math.min(2000, Math.round(item.durationMs)))
            : 380,
          reason: typeof item.reason === 'string' ? item.reason : undefined,
        });
        break;
      }
      case 'input_text': {
        if (
          !isFiniteNumber(item.x) ||
          !isFiniteNumber(item.y) ||
          typeof item.text !== 'string'
        ) {
          return {
            ok: false,
            commands: [],
            error: `input_text command #${i + 1} requires x, y, and text.`,
          };
        }
        commands.push({
          action: 'input_text',
          x: Math.round(item.x),
          y: Math.round(item.y),
          text: item.text,
          targetId: typeof item.targetId === 'string' ? item.targetId : undefined,
          reason: typeof item.reason === 'string' ? item.reason : undefined,
        });
        break;
      }
      case 'back':
      case 'home': {
        commands.push({
          action: item.action,
          reason: typeof item.reason === 'string' ? item.reason : undefined,
        });
        break;
      }
      case 'speak': {
        if (typeof item.message !== 'string' || !item.message.trim()) {
          return {
            ok: false,
            commands: [],
            error: `speak command #${i + 1} requires a non-empty message.`,
          };
        }
        commands.push({
          action: 'speak',
          message: item.message.trim(),
        });
        break;
      }
      case 'done': {
        commands.push({
          action: 'done',
          summary:
            typeof item.summary === 'string' ? item.summary : 'Task completed.',
        });
        break;
      }
      default:
        return {
          ok: false,
          commands: [],
          error: `Unsupported action "${item.action}" in command #${i + 1}.`,
        };
    }
  }

  return { ok: true, commands };
}

export function planLocalTermuxResponse(
  utterance: string,
  snapshot: UiSnapshotPayload
): { commands: SaathiCommand[]; rawJson: string } {
  const q = utterance.trim().toLowerCase();
  const root = snapshot.root;
  const commands: SaathiCommand[] = [];

  const actionsTab = findNodeByIdOrText(root, 'nav_actions');
  const homeTab = findNodeByIdOrText(root, 'nav_home');
  const profileTab = findNodeByIdOrText(root, 'nav_profile');
  const meetingCard = findNodeByIdOrText(root, 'card_recent_task');
  const lunchCard = findNodeByIdOrText(root, 'card_upcoming_event');
  const searchInput = findNodeByIdOrText(root, 'input_action_search');
  const dndRow = findNodeByIdOrText(root, 'action_toggle_dnd');
  const syncRow = findNodeByIdOrText(root, 'action_sync_termux');
  const scrollList = findNodeByIdOrText(root, 'actions_scroll_list');

  if (q.includes('meeting') || q.includes('notes') || q.includes('analyz')) {
    if (meetingCard) {
      commands.push({
        action: 'click',
        x: meetingCard.bounds.centerX,
        y: meetingCard.bounds.centerY,
        targetId: meetingCard.id,
        reason: 'Open Meeting Notes card via Accessibility coordinates',
      });
    }
    commands.push({
      action: 'speak',
      message:
        'Meeting notes analyzed. Three action items were extracted, including the 1 PM team lunch sync.',
    });
    commands.push({ action: 'done', summary: 'Analyzed meeting notes.' });
  } else if (q.includes('lunch') || q.includes('event') || q.includes('calendar')) {
    if (lunchCard) {
      commands.push({
        action: 'click',
        x: lunchCard.bounds.centerX,
        y: lunchCard.bounds.centerY,
        targetId: lunchCard.id,
        reason: 'Tap Upcoming Event card',
      });
    }
    commands.push({
      action: 'speak',
      message: 'Your Team Lunch event is scheduled at 1 PM today. Reminder armed.',
    });
    commands.push({ action: 'done', summary: 'Inspected upcoming event.' });
  } else if (q.includes('search') || q.includes('type') || q.includes('find')) {
    const queryText =
      utterance
        .replace(/^(hey\s+saathi[,:\s]*)/i, '')
        .replace(/^.*?\b(?:search(?:\s+for)?|type|find)\s+/i, '')
        .trim() || 'Termux LLM';

    if (searchInput) {
      commands.push({
        action: 'input_text',
        x: searchInput.bounds.centerX,
        y: searchInput.bounds.centerY,
        targetId: searchInput.id,
        text: queryText,
        reason: 'Focus search input and inject text via DispatchGesture',
      });
    } else if (actionsTab) {
      commands.push({
        action: 'click',
        x: actionsTab.bounds.centerX,
        y: actionsTab.bounds.centerY,
        targetId: actionsTab.id,
        reason: 'Navigate to Actions screen to access search field',
      });
      commands.push({
        action: 'input_text',
        x: 540,
        y: 440,
        targetId: 'input_action_search',
        text: queryText,
        reason: 'Enter search query after opening Actions tab',
      });
    }
    commands.push({
      action: 'speak',
      message: `Searching Actions for ${queryText}.`,
    });
    commands.push({ action: 'done', summary: `Typed "${queryText}"` });
  } else if (q.includes('dnd') || q.includes('do not disturb') || q.includes('silent')) {
    if (dndRow) {
      commands.push({
        action: 'click',
        x: dndRow.bounds.centerX,
        y: dndRow.bounds.centerY,
        targetId: dndRow.id,
        reason: 'Toggle Do Not Disturb switch',
      });
    } else if (actionsTab) {
      commands.push({
        action: 'click',
        x: actionsTab.bounds.centerX,
        y: actionsTab.bounds.centerY,
        targetId: actionsTab.id,
        reason: 'Open Actions tab',
      });
      commands.push({
        action: 'click',
        x: 540,
        y: 660,
        targetId: 'action_toggle_dnd',
        reason: 'Toggle Do Not Disturb row',
      });
    }
    commands.push({
      action: 'speak',
      message: 'Toggled Do Not Disturb mode on your device.',
    });
    commands.push({ action: 'done', summary: 'Toggled Do Not Disturb.' });
  } else if (q.includes('scroll')) {
    const down = !q.includes('up');
    const centerX = scrollList ? scrollList.bounds.centerX : 540;
    commands.push({
      action: 'scroll',
      x1: centerX,
      y1: down ? 1480 : 760,
      x2: centerX,
      y2: down ? 720 : 1480,
      durationMs: 420,
      reason: down
        ? 'Dispatch swipe-up gesture to scroll down'
        : 'Dispatch swipe-down gesture to scroll up',
    });
    commands.push({
      action: 'speak',
      message: down ? 'Scrolled down the active list.' : 'Scrolled back up.',
    });
    commands.push({ action: 'done', summary: 'Executed scroll gesture.' });
  } else if (q.includes('action')) {
    if (actionsTab) {
      commands.push({
        action: 'click',
        x: actionsTab.bounds.centerX,
        y: actionsTab.bounds.centerY,
        targetId: actionsTab.id,
        reason: 'Navigate to Actions tab',
      });
    }
    commands.push({
      action: 'speak',
      message: 'Opened the Actions console. Ready for tap or scroll commands.',
    });
    commands.push({ action: 'done', summary: 'Opened Actions.' });
  } else if (q.includes('profile') || q.includes('setting')) {
    if (profileTab) {
      commands.push({
        action: 'click',
        x: profileTab.bounds.centerX,
        y: profileTab.bounds.centerY,
        targetId: profileTab.id,
        reason: 'Navigate to Profile tab',
      });
    }
    commands.push({
      action: 'speak',
      message: 'Showing your Termux endpoint and overlay service profile.',
    });
    commands.push({ action: 'done', summary: 'Opened Profile.' });
  } else if (q.includes('home')) {
    if (homeTab) {
      commands.push({
        action: 'click',
        x: homeTab.bounds.centerX,
        y: homeTab.bounds.centerY,
        targetId: homeTab.id,
        reason: 'Return to Phone Saathi Home tab',
      });
    }
    commands.push({
      action: 'speak',
      message: 'Back on the Phone Saathi home dashboard.',
    });
    commands.push({ action: 'done', summary: 'Returned Home.' });
  } else if (q.includes('sync') || q.includes('termux') || q.includes('ping')) {
    if (syncRow) {
      commands.push({
        action: 'click',
        x: syncRow.bounds.centerX,
        y: syncRow.bounds.centerY,
        targetId: syncRow.id,
        reason: 'Trigger Termux LLM health ping',
      });
    }
    commands.push({
      action: 'speak',
      message:
        'Local Termux LLM server is connected on loopback port 8080 and ready for UI snapshots.',
    });
    commands.push({ action: 'done', summary: 'Verified Termux bridge.' });
  } else {
    commands.push({
      action: 'speak',
      message:
        'Hello, I am Saathi. Ask me to analyze meeting notes, open Actions, search, scroll, or toggle Do Not Disturb.',
    });
    commands.push({ action: 'done', summary: 'Prompted user for command.' });
  }

  return {
    commands,
    rawJson: JSON.stringify({ commands }, null, 2),
  };
}

export function buildUiSnapshot(
  activeTab: PhoneTab,
  options: {
    searchQuery: string;
    dndEnabled: boolean;
    meetingExpanded: boolean;
    lunchReminderArmed: boolean;
    scrollOffset: number;
  }
): UiSnapshotPayload {
  const sharedNav: AccessibilityNodeSnapshot[] = [
    {
      id: 'nav_home',
      className: 'android.widget.Button',
      text: 'Home',
      bounds: { left: 48, top: 1980, right: 348, bottom: 2130, centerX: 198, centerY: 2055 },
      clickable: true,
      scrollable: false,
      editable: false,
    },
    {
      id: 'nav_actions',
      className: 'android.widget.Button',
      text: 'Actions',
      bounds: { left: 390, top: 1980, right: 690, bottom: 2130, centerX: 540, centerY: 2055 },
      clickable: true,
      scrollable: false,
      editable: false,
    },
    {
      id: 'nav_profile',
      className: 'android.widget.Button',
      text: 'Profile',
      bounds: { left: 732, top: 1980, right: 1032, bottom: 2130, centerX: 882, centerY: 2055 },
      clickable: true,
      scrollable: false,
      editable: false,
    },
  ];

  let screenChildren: AccessibilityNodeSnapshot[] = [];
  if (activeTab === 'home') {
    screenChildren = [
      {
        id: 'card_recent_task',
        className: 'android.widget.LinearLayout',
        text: options.meetingExpanded
          ? 'Meeting notes analyzed — 3 action items ready'
          : 'Recent Task: Meeting notes analyzed.',
        bounds: { left: 64, top: 430, right: 1016, bottom: 680, centerX: 540, centerY: 555 },
        clickable: true,
        scrollable: false,
        editable: false,
      },
      {
        id: 'card_upcoming_event',
        className: 'android.widget.LinearLayout',
        text: options.lunchReminderArmed
          ? 'Upcoming Event: Team Lunch at 1 PM (Reminder Set)'
          : 'Upcoming Event: Team Lunch at 1 PM.',
        bounds: { left: 64, top: 710, right: 1016, bottom: 900, centerX: 540, centerY: 805 },
        clickable: true,
        scrollable: false,
        editable: false,
      },
      {
        id: 'btn_avatar_orb',
        className: 'com.phonesaathi.ai.overlay.GoldenRingAvatarView',
        text: 'Phone Saathi AI Avatar',
        contentDesc: 'Activate voice listening',
        bounds: { left: 360, top: 1320, right: 720, bottom: 1680, centerX: 540, centerY: 1500 },
        clickable: true,
        scrollable: false,
        editable: false,
      },
    ];
  } else if (activeTab === 'actions') {
    screenChildren = [
      {
        id: 'input_action_search',
        className: 'android.widget.EditText',
        text: options.searchQuery || 'Search device actions...',
        bounds: { left: 64, top: 370, right: 1016, bottom: 510, centerX: 540, centerY: 440 },
        clickable: true,
        scrollable: false,
        editable: true,
      },
      {
        id: 'actions_scroll_list',
        className: 'androidx.recyclerview.widget.RecyclerView',
        text: `Scrollable Action Feed (offset=${options.scrollOffset}px)`,
        bounds: { left: 48, top: 540, right: 1032, bottom: 1920, centerX: 540, centerY: 1230 },
        clickable: false,
        scrollable: true,
        editable: false,
        children: [
          {
            id: 'action_toggle_dnd',
            className: 'android.widget.Switch',
            text: `Do Not Disturb (${options.dndEnabled ? 'ON' : 'OFF'})`,
            bounds: { left: 64, top: 570, right: 1016, bottom: 750, centerX: 540, centerY: 660 },
            clickable: true,
            scrollable: false,
            editable: false,
            checked: options.dndEnabled,
          },
          {
            id: 'action_sync_termux',
            className: 'android.widget.Button',
            text: 'Ping Local Termux LLM Server',
            bounds: { left: 64, top: 780, right: 1016, bottom: 960, centerX: 540, centerY: 870 },
            clickable: true,
            scrollable: false,
            editable: false,
          },
        ],
      },
    ];
  } else {
    screenChildren = [
      {
        id: 'profile_termux_card',
        className: 'android.widget.LinearLayout',
        text: 'Termux Bridge Configuration',
        bounds: { left: 64, top: 410, right: 1016, bottom: 760, centerX: 540, centerY: 585 },
        clickable: true,
        scrollable: false,
        editable: false,
      },
    ];
  }

  return {
    packageName: 'com.phonesaathi.ai',
    activityName: `.ui.MainActivity/${activeTab}`,
    screenWidth: 1080,
    screenHeight: 2280,
    timestampIso: new Date().toISOString(),
    root: {
      id: 'root_frame',
      className: 'android.widget.FrameLayout',
      text: `Phone Saathi AI (${activeTab})`,
      bounds: { left: 0, top: 0, right: 1080, bottom: 2280, centerX: 540, centerY: 1140 },
      clickable: false,
      scrollable: false,
      editable: false,
      children: [...screenChildren, ...sharedNav],
    },
  };
}
