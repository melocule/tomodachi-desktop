// What an agent's chibi should act out, from the last thing its hooks reported (scripts/claude-hook.sh).
// Most tools finish in a blink, so it goes on typing a little after each one. Otherwise it would flick
// between typing and thinking, or the app (which looks once a second) would miss the tool altogether.
const WORK_LINGER_MS = 3000;

// `at` is in seconds, as the hook writes it.
function agentState({ state, at }, now = Date.now()) {
  if (state !== 'worked') return state;
  return now - at * 1000 < WORK_LINGER_MS ? 'working' : 'thinking';
}

module.exports = { agentState, WORK_LINGER_MS };
