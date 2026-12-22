const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { agentState, untilSeen, sessionsState, readSessions, seenMemory, WORK_LINGER_MS, MIN_HOP_MS } = require('../agent-state.js');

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
const reported = (home, agent, session = 'unknown') =>
  JSON.parse(fs.readFileSync(path.join(home, '.tomodachi', agent, `${session}.json`), 'utf8')).state;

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
  assert.deepEqual(fs.readdirSync(path.join(home, '.tomodachi')).sort(), ['claude', 'coco']);
  assert.deepEqual(fs.readdirSync(path.join(home, '.tomodachi', 'claude')), ['unknown.json']);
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

test('a session that wants you wins over busy ones; otherwise the latest news does', () => {
  const now = 2_000_000;
  const away = { front: false, seenAt: 0 };
  const show = (sessions, how = away) => sessionsState(sessions.map(([state, at]) => ({ state, at })), how, now).state;
  assert.equal(show([['waiting', 1900], ['working', 1999]]), 'waiting');
  assert.equal(show([['working', 1999], ['done', 1900]]), 'done');
  assert.equal(show([['done', 1950], ['waiting', 1900], ['thinking', 1999]]), 'waiting');
  assert.equal(show([['working', 1900], ['thinking', 1999]]), 'thinking');
  assert.equal(show([]), 'idle');
  // Once you've looked, back to whoever is busy.
  assert.equal(show([['waiting', 1900], ['done', 1950], ['thinking', 1999]], { front: true, seenAt: 0 }), 'thinking');
});

test('what you have seen survives restarting the app, so old news never makes it hop again', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dachi-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const file = path.join(dir, 'agents-seen.json');
  // One look at the agent, by an app started at `started` (seconds).
  const look = (seen, at, front) => {
    const { state, seenAt } = sessionsState([{ state: 'done', at }], { front, seenAt: seen.get('coco') }, (at + 60) * 1000);
    seen.set('coco', seenAt);
    return state;
  };
  const first = seenMemory(file, 1000 * 1000);
  assert.equal(look(first, 900, false), 'idle', 'finished before the very first start: old news');
  assert.equal(look(first, 1100, false), 'done', 'finished since: hops');
  assert.equal(look(first, 1100, true), 'idle', 'you looked');
  const restarted = seenMemory(file, 5000 * 1000);
  assert.equal(look(restarted, 1100, false), 'idle', 'still seen after a restart');
  // Finished while the app was closed: that you haven't seen.
  assert.equal(look(seenMemory(file, 9000 * 1000), 6000, false), 'done');
  // One agent's news doesn't count as the other's, and a broken file is like a first start.
  assert.equal(seenMemory(file, 9000 * 1000).get('claude'), 1000);
  fs.writeFileSync(file, '{oops');
  assert.equal(seenMemory(file, 9000 * 1000).get('coco'), 9000);
});

test("a busy session doesn't cover up one that's waiting, all the way from the hook", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dachi-'));
  t.after(() => fs.rmSync(home, { recursive: true }));
  const show = (now) => sessionsState(readSessions(path.join(home, '.tomodachi', 'claude'), now), { front: false, seenAt: 0 }, now).state;
  hook(home, ['waiting'], { session_id: 'a-1', tool_name: 'Bash' });
  hook(home, ['working'], { session_id: 'b-2', tool_input: { session_id: 'a-1' } }); // a tool's own field isn't it
  assert.equal(reported(home, 'claude', 'a-1'), 'waiting');
  assert.equal(show(), 'waiting');
  hook(home, ['worked'], { session_id: 'a-1', tool_name: 'Bash' }); // approved, and it ran
  assert.equal(show(), 'working');
  assert.equal(show(Date.now() + 25 * 60 * 60 * 1000), 'idle'); // a day later
  assert.deepEqual(fs.readdirSync(path.join(home, '.tomodachi', 'claude')), [], 'old reports are cleared away');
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
