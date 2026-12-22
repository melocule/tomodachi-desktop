const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { agentState, untilSeen, WORK_LINGER_MS, MIN_HOP_MS } = require('../agent-state.js');

test('an agent types during a tool and a moment after, then goes back to thinking', () => {
  const at = 1000;
  assert.equal(agentState({ state: 'working', at }, at * 1000 + 600_000), 'working'); // a long tool
  assert.equal(agentState({ state: 'worked', at }, at * 1000 + WORK_LINGER_MS - 1), 'working');
  assert.equal(agentState({ state: 'worked', at }, at * 1000 + WORK_LINGER_MS), 'thinking');
  for (const state of ['thinking', 'done', 'idle']) assert.equal(agentState({ state, at }), state);
});

// Runs the hook as an agent would, with a home folder of its own.
function hook(home, args, details, env = {}) {
  return spawnSync('/bin/sh', [path.join(__dirname, '../scripts/claude-hook.sh'), ...args], {
    input: JSON.stringify(details),
    env: { PATH: process.env.PATH, HOME: home, ...env },
    encoding: 'utf8',
  });
}
const reported = (home, agent) => JSON.parse(fs.readFileSync(path.join(home, '.tomodachi', `${agent}.json`), 'utf8')).state;

test('the hook reports each state, for the right agent, and leaves nothing else behind', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dachi-'));
  t.after(() => fs.rmSync(home, { recursive: true }));
  for (const state of ['thinking', 'working', 'worked', 'waiting', 'done']) {
    const { status, stdout, stderr } = hook(home, [state], { tool_name: 'Bash' });
    assert.deepEqual([status, stdout, stderr], [0, '', '']);
    assert.equal(reported(home, 'claude'), state);
  }
  hook(home, ['working', 'coco'], {});
  assert.equal(reported(home, 'coco'), 'working');
  hook(home, ['worked'], {}, { CORTEX_PROJECT_DIR: '/x' }); // CoCo running Claude's hooks
  assert.equal(reported(home, 'coco'), 'worked');
  assert.equal(reported(home, 'claude'), 'done');
  assert.deepEqual(fs.readdirSync(path.join(home, '.tomodachi')).sort(), ['claude.json', 'coco.json']);
});

test("a background subagent's tools don't put a finished agent back to work", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dachi-'));
  t.after(() => fs.rmSync(home, { recursive: true }));
  hook(home, ['done'], {});
  hook(home, ['working'], { agent_id: 'a1', tool_name: 'Bash' });
  hook(home, ['worked'], { agent_id: 'a1', tool_name: 'Bash' });
  assert.equal(reported(home, 'claude'), 'done');
  // A tool whose text merely mentions agent_id still counts.
  hook(home, ['working'], { tool_input: { content: '{"agent_id": 1}' } });
  assert.equal(reported(home, 'claude'), 'working');
});

test('an agent waiting for your OK hops until you look, then carries on; a finished one rests', () => {
  const at = 1000;
  const later = at * 1000 + 60_000;
  const away = { front: false, seenAt: 0 };
  const here = { front: true, seenAt: 0 };
  for (const [state, after] of [['waiting', 'working'], ['done', 'idle']]) {
    assert.equal(untilSeen({ state, at }, away, later).state, state, 'hops for as long as you are away');
    assert.equal(untilSeen({ state, at }, here, at * 1000 + MIN_HOP_MS).state, state, 'hops a moment even if you are there');
    const seen = untilSeen({ state, at }, here, later);
    assert.deepEqual(seen, { state: after, seenAt: at });
    assert.equal(untilSeen({ state, at }, { front: false, seenAt: at }, later).state, after, 'stays seen once you leave');
    assert.equal(untilSeen({ state, at: at + 6 }, { front: false, seenAt: at }, later).state, state, 'a new one hops again');
  }
});

test("a reminder that you haven't approved something counts as waiting, other notifications as done", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dachi-'));
  t.after(() => fs.rmSync(home, { recursive: true }));
  hook(home, ['done'], { notification_type: 'permission_prompt' });
  assert.equal(reported(home, 'claude'), 'waiting');
  hook(home, ['done'], { notification_type: 'idle_prompt' });
  assert.equal(reported(home, 'claude'), 'done');
});

test("a subagent can wait for your OK too, and stops waiting once its tool has run", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dachi-'));
  t.after(() => fs.rmSync(home, { recursive: true }));
  hook(home, ['waiting'], { agent_id: 'a1', tool_name: 'Bash' });
  assert.equal(reported(home, 'claude'), 'waiting');
  hook(home, ['working'], { agent_id: 'a2', tool_name: 'Read' }); // another one carrying on
  assert.equal(reported(home, 'claude'), 'waiting');
  hook(home, ['worked'], { agent_id: 'a1', tool_name: 'Bash' });
  assert.equal(reported(home, 'claude'), 'worked');
});

test('the hook never blocks a tool, even when it cannot write', () => {
  const { status, stdout, stderr } = hook('/dev/null', ['waiting'], {});
  assert.deepEqual([status, stdout, stderr], [0, '', '']);
});
