# Overnight: more features

Branch `claude/more-features`, on top of `claude/personalities`. Never push to `main`, never touch the other branch
except to fix a bug in it. Same rules as personality-plan.md: one feature, one file in `renderer/features/`, one
switch in `on.js`, one commit. Push after each one, so nothing is lost if a run is cut short.

## The list, best first

1. `dreams`: asleep, it dreams. A dream cloud plays a little scene made of what it likes, who it's close to and what it
   did that day. Click a sleeper to look inside, big, for a few seconds. It's never told what a friend did on their computer.
2. `snacks`: give any dachi something to eat from a small tray. It turns out to love some things and make a face at
   others, and the Personality card remembers what you've found out.
3. `outfits`: hats, glasses and scarves, unlocked like traits, with friends' votes. Friends see what it wears.
4. `catchphrases`: teach yours a short phrase it says at hellos and when it's happy.
5. `squabbles`: now and then two fall out over something silly (the last riceball), sulk apart, and make up. You can
   help by dropping one by the other. Always light, always over within minutes.
6. `news`: once a day, a tiny silly newsflash of what the dachi got up to on your screen. Never what people did.
7. `games`: it asks you for a quick game (which hand, guess the shadow). Winning brings its next trait closer.
8. `props`: a bench, a campfire, a plant to put along the bottom of the screen, which they use by themselves.
9. `band`: three or more together start a little concert. Notes only, no sound.
10. `photo`: a group picture of everyone on screen, saved where you choose.

## Is it good for this app?

Before building anything, from the list or a new idea, it has to be a yes to all of these:
- It's fun at a glance, at the bottom of a screen someone is working on. It doesn't interrupt, cover things or make noise.
- It works with two friends as well as ten, and with nobody else online.
- What a friend is doing still shows clearly.
- It tells friends nothing new about what someone does on their computer. Only what they chose for their dachi.
- No new packages, servers, permissions or costs.
- The dachi stand for real people. So no romance, marriages, babies, or anything mean between them.
- It's ours: no names, art, music or text from Nintendo's games.

## Each run

1. Read this, `personality-log.md`, the git log, and what the user last said in the chat, which wins.
2. If nothing is half done, take the next on the list. Build, test (alone, off, and with the rest), look at pictures, commit,
   push, and add a line below.
3. After every third feature, spend one turn on the whole: watch it for some minutes, and fix what's crowded, slow or buggy.
4. List finished: think of the next best ideas, write them down with why, and build those that pass. If none do, polish
   instead. Better a few good ones than many.
5. There's no closing time: go on until the usage limit, or until more would make the app worse. That's when any of these
   is true: the last idea only just passed the questions above; something moves or pops up so often that it's
   distracting; the right-click menu has more than 3 things from features; or fixing bugs takes longer than building. Then
   stop adding, tidy up, and send the summary.

## Done

- `dreams`, `snacks`, `outfits`. Tastes in snacks come from the name, so they're the same on every screen with nothing
  sent. Snacks and dreams aren't told to friends; outfits are, like the other choices. The right-click menu now has 2
  things from features.
- `catchphrases`, `squabbles`, `news`, `games`, `band`, and a new one, `holidays` (festive hats: seen at a glance, asks
  for nothing). Only catchphrases are told to friends. The menu now has its 3 things.

Left out for now: `props`, which would stand in front of someone's work all day and need a fourth thing in the menu; and
`photo`, which needs a new permission to save files or see the screen.

## Where it stands (1 AM, December 24)

Stopped adding at 18 features. The menu has its 3 things, and the ideas left are weaker than what's there. Checked: every
switch off by itself and all of them; the same work for the computer with everything on as with it off (19% of one core
here, both ways); five minutes untouched with no errors; the outline check, run in Chromium on every old pose and the new
animations. Later runs: only fix bugs, or what the user asks for.

Still to try on a Mac: typing your own word, and clicks passing through around the bubbles.

Added since, because the user asked: `shop`, paid for in flowers. That's a fourth thing in the menu, on your own dachi only.

Added December 24, before friends try it: `settings` (switches in the app, for one person), `link` (one purse for phone and
computer), hints on the first stars, and the menu's extras as a row of small buttons.

Added December 24, afternoon, all asked for: one dachi per person across phone and computer; a break or ditching; `music` and
`reading`, and with them the rule that **a dachi only does what its person is doing**. Pastimes that nothing on a computer goes with
(nodding off standing, sharing a snack, catch) are off: `UNMATCHED` in `pastimes.js`. Games inside dreams (`dreamplay.js`). The heart
on your own dachi's chest. Faces turn around the head like a ball (`--yaw`, `--pitch`). Everything closes on a click outside or Escape.
