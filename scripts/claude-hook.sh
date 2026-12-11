#!/bin/sh
# Agent hook (Claude Code, Snowflake CoCo): records what the agent is doing, for its chibi.
# Usage: claude-hook.sh thinking|done [claude|coco]   (agent defaults to claude)
cat > /dev/null # the agent sends event details on stdin; we only need the state.
agent="${2:-claude}"
# CoCo's CLI also runs the hooks in ~/.claude/settings.json; it sets CORTEX_PROJECT_DIR, so credit CoCo.
[ -n "$CORTEX_PROJECT_DIR" ] && agent=coco
case "$agent" in claude|coco) ;; *) exit 0 ;; esac
mkdir -p "$HOME/.tomodachi"
printf '{"state":"%s","at":%s}\n' "$1" "$(date +%s)" > "$HOME/.tomodachi/$agent.json"
