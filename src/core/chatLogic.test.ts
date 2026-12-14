import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendLearnedInsight,
  buildLocalStepDecision,
  extractBase64FromDataUrl,
  isHighRiskInstruction,
  LOCAL_MODELS,
  parseSingleStepDecision,
} from './chatLogic';

test('LOCAL_MODELS provides ready-to-download background GGUF models', () => {
  assert.equal(LOCAL_MODELS.length >= 3, true);
  assert.equal(LOCAL_MODELS.some((m) => m.recommended), true);
  assert.ok(LOCAL_MODELS[0].downloadUrl.startsWith('https://'));
});

test('parseSingleStepDecision parses strict single-step JSON including dispatch_gesture and rejects invalid payloads', () => {
  const raw = `\`\`\`json
  {
    "thought": "Tap Google icon on home screen",
    "action": "click",
    "target": "Google app icon",
    "x": 240,
    "y": 620,
    "end_x": 0,
    "end_y": 0,
    "text": "",
    "spoken_response": "Tapping Google on your home screen."
  }
  \`\`\``;
  const parsed = parseSingleStepDecision(raw);
  assert.ok(parsed);
  assert.equal(parsed.action, 'click');
  assert.equal(parsed.x, 240);
  assert.equal(parsed.y, 620);
  assert.equal(parsed.target, 'Google app icon');
  assert.equal(parsed.spoken_response, 'Tapping Google on your home screen.');

  const gesture = parseSingleStepDecision(
    '{"thought":"Swipe","action":"dispatch_gesture","target":"Feed","x":540,"y":1500,"end_x":540,"end_y":500,"text":"","spoken_response":"Swiping."}'
  );
  assert.equal(gesture?.action, 'dispatch_gesture');

  assert.equal(parseSingleStepDecision('not-json'), null);
});

test('isHighRiskInstruction triggers ask_confirmation guardrail and error recovery works', () => {
  assert.equal(isHighRiskInstruction('Send ₹500 via UPI to Rahul'), true);
  assert.equal(isHighRiskInstruction('Delete all photos in downloads'), true);
  assert.equal(isHighRiskInstruction('Change security lock PIN'), true);
  assert.equal(isHighRiskInstruction('Open Google and search weather'), false);

  const guarded = buildLocalStepDecision('Send ₹500 via UPI', true, false);
  assert.equal(guarded.action, 'ask_confirmation');

  const afterConfirm = buildLocalStepDecision('Open Google', false, true);
  assert.equal(afterConfirm.action, 'click');
  assert.equal(afterConfirm.x > 0 && afterConfirm.y > 0, true);

  const recovery = buildLocalStepDecision('Element not found on screen', true, false);
  assert.equal(recovery.action, 'done');
});

test('appendLearnedInsight and extractBase64FromDataUrl work deterministically', () => {
  const insights = appendLearnedInsight(['A', 'B'], 'B', 3);
  assert.deepEqual(insights, ['A', 'B']);
  assert.deepEqual(extractBase64FromDataUrl('data:image/png;base64,QUJD'), {
    mimeType: 'image/png',
    data: 'QUJD',
  });
});
