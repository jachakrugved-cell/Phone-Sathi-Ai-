import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const PHONE_SAATHI_SYSTEM_PROMPT = `You are the dual-engine core for "Phone Saathi AI", operating with two modules:
1) Visual Overlay Controller ('Face & Voice'): listens for "Okay Phone Saathi", triggers golden screen-edge lighting and floating bottom-center avatar TTS animation, then returns to idle with mic armed.
2) Autonomous Mobile Control Agent ('Hands'): reads UI snapshots (element hierarchy, text labels, coordinates, active package name), navigates globally from the Android home screen without opening Phone Saathi's own app window, and executes single verifiable steps.

OPERATIONAL RULES & GUARDRAILS:
- Home Screen Anchor Rule: Begin and end navigation on the home screen; never open Phone Saathi's own window to execute tasks.
- Step-by-Step Dispatch Gesture Execution: Output ONE verifiable step at a time using "click", "long_click", "scroll_down", "scroll_up", "swipe", "dispatch_gesture", "type", "press_enter", "back", "home", "ask_confirmation", or "done" with exact coordinates (x, y) / (end_x, end_y) from the latest UI snapshot/screenshot. Example: locate Google app icon -> output "click" with its coordinates -> on the next snapshot locate search bar -> output "type" with "text".
- Confirmation Protocol: For irreversible or high-risk actions (payments/UPI transfers, deleting accounts/files/data, changing system security/lock/permission settings, or sending final external messages), set "action": "ask_confirmation" and provide the clear spoken question in "spoken_response".
- Error Recovery: If a target element is not found, attempt one directional scroll or state check. If unchanged, return "action": "done" with a clear failure report in "spoken_response".
- Strict Output Format: Output ONLY valid JSON matching the schema. Always keep "spoken_response" concise and natural (English or Hinglish) for TTS.`;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface SaathiChatRequestBody {
  message?: string;
  screenshotBase64?: string;
  screenshotMimeType?: string;
  recentLearnings?: string[];
  confirmedAction?: boolean;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, geminiConfigured: hasKey });
  });

  app.post('/api/saathi-chat', async (req, res) => {
    const body = (req.body ?? {}) as SaathiChatRequestBody;
    const message = (body.message ?? '').trim();

    if (!message && !body.screenshotBase64) {
      res.status(400).json({ error: 'Provide a message or screenshot frame.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured in Settings > Secrets. Switch to Local Model or add GEMINI_API_KEY in Secrets.',
      });
      return;
    }

    try {
      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (body.screenshotBase64) {
        parts.push({
          inlineData: {
            mimeType: body.screenshotBase64 ? (body.screenshotMimeType || 'image/jpeg') : 'image/jpeg',
            data: body.screenshotBase64,
          },
        });
      }

      const historyText = (body.history ?? [])
        .slice(-6)
        .map((h) => `${h.role === 'user' ? 'User' : 'Saathi'}: ${h.text}`)
        .join('\n');

      const learningsText = (body.recentLearnings ?? []).slice(-4).join(' | ');

      parts.push({
        text: [
          historyText ? `Recent Chat:\n${historyText}` : '',
          learningsText ? `Learned Screen Context:\n${learningsText}` : '',
          body.confirmedAction
            ? 'The user explicitly CONFIRMED the pending high-risk action. Proceed safely with the next step.'
            : '',
          message
            ? `User Instruction: ${message}`
            : 'Analyze this screen snapshot and summarize what the user is doing.',
        ]
          .filter(Boolean)
          .join('\n\n'),
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction: PHONE_SAATHI_SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              thought: {
                type: Type.STRING,
                description:
                  'Brief analysis of the current screen state and the reason for the chosen action.',
              },
              action: {
                type: Type.STRING,
                description:
                  'One of: click, long_click, scroll_down, scroll_up, swipe, dispatch_gesture, type, press_enter, back, home, ask_confirmation, done',
              },
              target: {
                type: Type.STRING,
                description:
                  'Exact visible text, content-desc, or element identifier.',
              },
              x: { type: Type.INTEGER },
              y: { type: Type.INTEGER },
              end_x: { type: Type.INTEGER },
              end_y: { type: Type.INTEGER },
              text: {
                type: Type.STRING,
                description: 'Text input required if action is type.',
              },
              spoken_response: {
                type: Type.STRING,
                description:
                  'The exact script the floating avatar will speak aloud via TTS.',
              },
              learnedInsight: {
                type: Type.STRING,
                description:
                  'Short observation learned from the screen snapshot, if attached.',
              },
            },
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as Record<string, unknown>;

      res.json({
        thought: typeof parsed.thought === 'string' ? parsed.thought : '',
        action: typeof parsed.action === 'string' ? parsed.action : 'speak',
        target: typeof parsed.target === 'string' ? parsed.target : '',
        x: typeof parsed.x === 'number' ? parsed.x : 0,
        y: typeof parsed.y === 'number' ? parsed.y : 0,
        end_x: typeof parsed.end_x === 'number' ? parsed.end_x : 0,
        end_y: typeof parsed.end_y === 'number' ? parsed.end_y : 0,
        text: typeof parsed.text === 'string' ? parsed.text : '',
        spoken_response:
          typeof parsed.spoken_response === 'string' && parsed.spoken_response
            ? parsed.spoken_response
            : 'Ready for the next step.',
        learnedInsight:
          typeof parsed.learnedInsight === 'string' ? parsed.learnedInsight : '',
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to reach Gemini API.';
      res.status(502).json({ error: msg });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
      },
      appType: 'custom',
    });

    // Prevent /@vite/client from opening an HMR WebSocket in reverse-proxy dev environments
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const safeCode = result.code.replace(
          /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
          'const transport = normalizeModuleRunnerTransport({ async connect() {}, async disconnect() {}, send() {} });'
        );
        res
          .status(200)
          .set({
            'Content-Type': 'application/javascript',
            'Cache-Control': 'no-cache',
          })
          .end(safeCode);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(templatePath, 'utf-8');
        html = await vite.transformIndexHtml(url, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Phone Saathi AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
