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

| Feature | What you see |
| ------- | ------------ |
| `unlocks` | A star by its head when there's something new to choose, the menu above it, and friends' votes |
| `card` | Right-click, **Personality**: everything chosen so far, and choosing again |
| `temperament` | Zippy, steady or lazy; chatty, warm-hearted, shy or a loner; silly, dreamy, serious or curious |
| `quirks` | An animation each for standing, walking, saying hello, celebrating and sleeping |
| `topics` | Up to three things it likes to talk about, or a word of your own, which come up in chats |
| `thoughts` | Thought bubbles when it's alone |
| `smalltalk` | They go over to each other and chat by themselves |
| `influence` | It picks up topics and habits from friends, and you can take them back |
| `pastimes` | Dancing, stretching, reading, humming, nodding off; in twos, dancing, snacks and catch |

`features.js` holds the hooks, and `features/kit.js` what the features share: that one stays while any do.

## Decided for now (easy to change)

- **Friends see it.** What you choose for your dachi goes to your group, encrypted like the rest, as `extras` in
  `newsOf` (`renderer/friends.js`). Friendships, thoughts and pastimes stay on each screen.
- **Traits unlock**, one at a time, in a menu above its head. Friends see that menu and vote; the owner picks.
- Status always wins. A dachi at its laptop, in a meeting, asleep or waiting for you acts as it does today;
  personality shows when it's idle, in chats, and in its choice of animation.
- Chats stay picture bubbles. A word you typed shows as text (escaped, 20 characters at most).
- The AI agents have a personality of their own, with no menu.
- No AI-written dialogue, no new packages, no server changes.
- The phone page has it all too, except the Personality card (there's no right-click).
- Calm by default: never more than one self-started chat or pair pastime at once.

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
