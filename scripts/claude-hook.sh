#!/bin/sh
# Agent hook (Claude Code, Snowflake CoCo): records what the agent is doing, for its chibi.
# Usage: claude-hook.sh thinking|working|worked|waiting|done [claude|coco]   (agent defaults to claude)
#   thinking: it got your message      working: it's about to use a tool
#   worked:   that tool finished       waiting: it needs you to approve or answer something
#   done:     it finished
#
# It runs before and after every tool, so it must never get in the way: it prints nothing and always
# exits 0 (before a tool, exit code 2 would block the tool).
agent="${2:-claude}"
# CoCo's CLI also runs the hooks in ~/.claude/settings.json; it sets CORTEX_PROJECT_DIR, so credit CoCo.
[ -n "$CORTEX_PROJECT_DIR" ] && agent=coco
case "$agent" in claude|coco) ;; *) exit 0 ;; esac
state="$1"
# The agent sends event details on stdin. All we want from them is three fields. (Inside a tool's text,
# the quotes would be escaped, so these only match the real fields.)
details=$(LC_ALL=C grep -oE '"session_id" *: *"[A-Za-z0-9_-]+"|"agent_id" *:|"notification_type" *: *"permission_prompt"')
# Each session has its own file, so a busy one can't cover up one that's waiting for you. The details
# start with the session's id; a later one would be a tool's.
session=$(printf '%s\n' "$details" | sed -n 's/^"session_id" *: *"\(.*\)"$/\1/p' | head -n 1)
dir="$HOME/.tomodachi/$agent"
file="$dir/${session:-unknown}.json"
# A notification that you still haven't approved something isn't "done".
case "$details" in *permission_prompt*) state=waiting ;; esac
# Skip the tools a subagent uses: one working in the background can outlast the reply, and would leave
# a finished agent "working". Except that when its tool finishes, it's no longer waiting for you.
case "$state $details" in
  working*agent_id*) exit 0 ;;
  worked*agent_id*) grep -q '"waiting"' "$file" 2> /dev/null || exit 0 ;;
esac
{
  mkdir -p "$dir"
  # Written aside, then moved into place, so the app never reads half a file.
  printf '{"state":"%s","at":%s}\n' "$state" "$(date +%s)" > "$file.$$" && mv -f "$file.$$" "$file"
} 2> /dev/null
exit 0
