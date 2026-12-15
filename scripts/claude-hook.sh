#!/bin/sh
# Agent hook (Claude Code, Snowflake CoCo): records what the agent is doing, for its chibi.
# Usage: claude-hook.sh thinking|working|worked|done [claude|coco]   (agent defaults to claude)
#   thinking: it got your message      working: it's about to use a tool
#   worked:   that tool finished       done:    it finished, or needs you
#
# It runs before and after every tool, so it must never get in the way: it prints nothing and always
# exits 0 (before a tool, exit code 2 would block the tool).
agent="${2:-claude}"
# CoCo's CLI also runs the hooks in ~/.claude/settings.json; it sets CORTEX_PROJECT_DIR, so credit CoCo.
[ -n "$CORTEX_PROJECT_DIR" ] && agent=coco
# The agent sends event details on stdin. All we want from them is whether a subagent used the tool:
# one working in the background can outlast the reply, and would leave a finished agent "working".
# (Inside a tool's text, the quotes would be escaped, so this only matches the real field.)
from_subagent=$(LC_ALL=C grep -c '"agent_id" *:')
case "$1" in
  working|worked) [ "$from_subagent" = 0 ] || exit 0 ;;
esac
case "$agent" in claude|coco) ;; *) exit 0 ;; esac
file="$HOME/.tomodachi/$agent.json"
{
  mkdir -p "$HOME/.tomodachi"
  # Written aside, then moved into place, so the app never reads half a file.
  printf '{"state":"%s","at":%s}\n' "$1" "$(date +%s)" > "$file.$$" && mv -f "$file.$$" "$file"
} 2> /dev/null
exit 0
