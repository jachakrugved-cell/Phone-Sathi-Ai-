import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUiSnapshot,
  detectWakeWord,
  findNodeByIdOrText,
  parseTermuxLlmResponse,
  planLocalTermuxResponse,
} from './saathiEngine';

test('detectWakeWord matches configured wake phrase and extracts trailing command', () => {
  const match1 = detectWakeWord('Hey Saathi, analyze my meeting notes', 'Hey Saathi');
  assert.equal(match1.matched, true);
  assert.equal(match1.commandPart, 'analyze my meeting notes');

  const match2 = detectWakeWord('saathi scroll down please', 'Hey Saathi');
  assert.equal(match2.matched, true);
  assert.equal(match2.commandPart, 'scroll down please');

  const miss = detectWakeWord('open calculator', 'Hey Saathi');
  assert.equal(miss.matched, false);
});

test('parseTermuxLlmResponse parses fenced JSON commands with click, scroll, input_text, and speak', () => {
  const raw = `\`\`\`json
  {
    "commands": [
      { "action": "click", "x": 540.4, "y": 555.2, "targetId": "card_recent_task" },
      { "action": "scroll", "x1": 540, "y1": 1400, "x2": 540, "y2": 700, "durationMs": 400 },
      { "action": "input_text", "x": 540, "y": 440, "text": "Termux setup" },
      { "action": "speak", "message": "Done!" }
    ]
  }
  \`\`\``;

  const result = parseTermuxLlmResponse(raw);
  assert.equal(result.ok, true);
  assert.equal(result.commands.length, 4);
  assert.deepEqual(result.commands[0], {
    action: 'click',
    x: 540,
    y: 555,
    targetId: 'card_recent_task',
    reason: undefined,
  });
  assert.equal(result.commands[2].action, 'input_text');
  if (result.commands[2].action === 'input_text') {
    assert.equal(result.commands[2].text, 'Termux setup');
  }
});

test('parseTermuxLlmResponse rejects malformed JSON or missing coordinates', () => {
  const badJson = parseTermuxLlmResponse('not json at all');
  assert.equal(badJson.ok, false);

  const missingCoords = parseTermuxLlmResponse(
    JSON.stringify({ commands: [{ action: 'click', x: 100 }] })
  );
  assert.equal(missingCoords.ok, false);

  const unknownAction = parseTermuxLlmResponse(
    JSON.stringify({ commands: [{ action: 'reboot_phone' }] })
  );
  assert.equal(unknownAction.ok, false);
});

test('buildUiSnapshot and planLocalTermuxResponse produce grounded gesture coordinates', () => {
  const snapshot = buildUiSnapshot('home', {
    searchQuery: '',
    dndEnabled: false,
    meetingExpanded: false,
    lunchReminderArmed: false,
    scrollOffset: 0,
  });

  const meetingNode = findNodeByIdOrText(snapshot.root, 'card_recent_task');
  assert.ok(meetingNode);
  assert.equal(meetingNode.bounds.centerX, 540);

  const plan = planLocalTermuxResponse('Analyze my meeting notes', snapshot);
  assert.equal(plan.commands[0].action, 'click');
  if (plan.commands[0].action === 'click') {
    assert.equal(plan.commands[0].x, meetingNode.bounds.centerX);
    assert.equal(plan.commands[0].y, meetingNode.bounds.centerY);
  }
  assert.equal(plan.commands.some((c) => c.action === 'speak'), true);

  const parsedRoundTrip = parseTermuxLlmResponse(plan.rawJson);
  assert.equal(parsedRoundTrip.ok, true);

  const searchPlan = planLocalTermuxResponse(
    'open Actions and search Termux',
    snapshot
  );
  const inputCmd = searchPlan.commands.find((c) => c.action === 'input_text');
  assert.ok(inputCmd && inputCmd.action === 'input_text');
  assert.equal(inputCmd.text, 'Termux');
});
