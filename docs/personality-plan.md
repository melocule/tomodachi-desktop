# Personalities: the plan

Dachi get personalities, inspired by how the newest Tomodachi Life works. We borrow its ideas, not its
content: every name, line, icon and pose here is our own.

## The rule that matters most: every feature comes off cleanly

- Each feature is one file, `renderer/features/<name>.js`, with its styles in `renderer/features/<name>.css`.
- To turn one off: set it to `false` in `renderer/features/on.js`.
- To remove one for good: delete its files, its lines in the HTML pages, its line in `on.js` and its test.
- The existing files never name a feature. They only call a few general hooks in `renderer/features.js`
  (a chat's lines, a dachi with nothing to do, a dachi changing pose, a chat ending, the right-click menu).
- A feature may use another only by asking the registry for it, and must work if it isn't there.
- With everything off, the app behaves exactly as it did before. A test checks this, and checks each
  feature switched off by itself.
- Pages that don't load the features (the pose editor) keep working.

## Features, in the order they get built

| # | Feature | What you see |
| - | ------- | ------------ |
| 0 | `features.js` | Nothing new: the hooks and the on/off list |
| 1 | `temperament` | Right-click a dachi → **Personality**. A few sliders (slow–quick, quiet–chatty, serious–silly, homebody–explorer) give it one of our own named types, and change how fast it walks, how often it rests, how often it seeks company |
| 2 | `quirks` | In the same panel, pick an animation for each state: how it stands, walks, greets, sleeps and celebrates. Each has a live preview, and "goes with its personality" as the default |
| 3 | `topics` | Now and then your dachi has a "?" bubble. Click it and pick something it likes to talk about, or type a word of your own. It then comes up in its chats. All of them can be seen and removed in the panel |
| 4 | `thoughts` | Alone, it has thought bubbles: its topics, a friend it misses, what it's up to |
| 5 | `smalltalk` | Idle dachi walk up to each other and chat without being dropped together. Who, how often and how it goes depends on temperament and how close they are |
| 6 | `influence` | Friends rub off on each other: after enough chats, one picks up a friend's topic or, more rarely, a quirk. It shows who it came from, and you can undo it |
| 7 | `pastimes` | Things to do while idle, alone (sit and look about, stretch, read, dance, doze sitting up) and in pairs (dance together, share a snack, play catch) |

## Decided for now (easy to change)

- **Only on your screen.** You set any dachi's personality on your own screen, friends' too. Nothing about it is
  sent: `newsOf` in `renderer/friends.js` must not change.
- Status always wins. A dachi at its laptop, in a meeting, asleep or waiting for you acts as it does today;
  personality shows when it's idle, in chats, and in its choice of animation.
- Chats stay picture bubbles. A word you typed shows as text (escaped, 20 characters at most).
- The AI agents get a temperament and quirks, but no "?" bubbles.
- No AI-written dialogue, no new packages, no server changes.
- The desktop app first. On the phone page nothing changes.
- Calm by default: at most one "?" an hour, and never more than one self-started chat or pair pastime at once.

## How to work

1. Work on the branch `claude/personalities`, never `main`. One feature at a time, in order, one commit each.
2. Match the code's style: small plain scripts, no build step, rules first (pure, tested in node) and acting-out
   second, comments that say why, lowercase friendly wording in the interface, colors from `ui.css`.
3. A feature is done when its own tests pass, the old tests still pass, turning it off works, and
   screenshots of it have been looked at. `test/outline.test.js` needs Electron; if it can't be installed, say so.
4. New poses go through the existing pose system, and must keep the outline unbroken.
5. Stuck on something for three tries? Note it, leave that feature switched off or out, and go on to the next.
6. Don't ask questions. Take the simpler choice and write it down.
7. Keep `docs/personality-log.md` up to date after each feature: done, not done, choices made, and what the
   next session should start with.
