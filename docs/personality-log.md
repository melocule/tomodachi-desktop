# Personalities: progress

All nine features are built, with tests (`test/features.test.js`).

Checked: every test but one; three copies of the app in one pretend room, voting and picking; each feature switched
off by itself, and all of them; voting on the phone page's demo; four minutes left alone, with no errors.

Not checked: in Electron on a Mac (typing your own word, clicks passing through around the menu), over the real
Supabase, and `test/outline.test.js`, which needs Electron.

Easy to tune: how fast traits unlock (`GROW_AT` in `unlocks.js`, in minutes awake), how often they chat
(`TALK_LOOK`, `TALK_OFTEN` in `smalltalk.js`), think (`THOUGHT_GAP`) and play (`PASTIME_CHANCE`, `PAIR_CHANCE`).
