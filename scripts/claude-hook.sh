#!/bin/sh
# Claude Code hook: records what Claude is doing, for the Claude chibi.
# Usage: claude-hook.sh thinking|done
cat > /dev/null # Claude Code sends event details on stdin; we only need the state.
mkdir -p "$HOME/.tomodachi"
printf '{"state":"%s","at":%s}\n' "$1" "$(date +%s)" > "$HOME/.tomodachi/claude.json"
