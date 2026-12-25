# Tomodachi Desktop

Tiny chibi friends hang out along the bottom of your screen. Each one is a friend, and what
they're doing mirrors what that friend is doing right now:

| Your friend is…              | Their chibi…                                                    |
| ---------------------------- | --------------------------------------------------------------- |
| on a website (e.g. YouTube)  | sits at a laptop showing a tiny pretend version of that site (a YouTube video flashing through the rainbow), or its logo |
| using an app (VS Code, Slack, Bruno…) | sits at a laptop showing a tiny moving version of it (code being typed, messages popping in), or the app's icon |
| in incognito                 | spins the laptop away (🕶️ on the lid), eyes darting, sweating   |
| in a meeting (Zoom/Meet/Teams, or a calendar event) | laptop shows a fake Zoom grid of NPC chibis |
| idle for 3+ min / screen locked / laptop asleep | lies on its back and sleeps, breathing slowly, with a snore bubble |
| doing nothing in particular  | wanders around                                                  |

At the laptop, a dachi's arm only types while that friend is actually typing (and for a second after); otherwise
it holds still. Only "typing or not" is shared, never which keys.

Hover a chibi to see who it is, what they're up to and for how long. Click its body to poke it: it runs off a little way. On **your own** dachi, hover over
the face to change its head, or over the body to pick its color (+ to mix your own, or paste a hex code). A head is either **drawn**, with any
eyes you like for free (up to four lashes and a sparkle on any of them), or a **photo**. Switch whenever you like: it keeps your last one of each, and while the drawn one's on
friends don't get your photo. The camera is only on while you're taking one. Now and then a selfie head looks around, tilting as it does. The selfie's cropped to a circle and becomes your dachi's face on every friend's screen (sent as a ~5 KB image,
plus a small square one with a bit more around your head, for when it turns
alongside your activity, and saved on your computer so it survives restarts).

**Drop a dachi right by another** (touching it, or up to a body's width in front of it) and it walks up, waves, and
they chat in picture bubbles: about what they're each up to, or the weather, or lunch. The more a pair chats, the
better friends they become. It's only on your screen; your friends don't see it. One in a meeting is soon left in
peace, and one that needs you doesn't chat at all. One that's asleep doesn't wave back, so the other trudges off,
let down. After a chat comes the awkward goodbye: the two hang around each other, and only slowly drift apart.

**Dachi make friends.** The ones you bring together often grow close, and choose to work side by side. They also
take breaks from each other, look out for whoever's been alone longest, and go over once to say hello to anyone
new. This is only on your screen, and never sent to anyone.

**The AI agents are the little ones**, about three quarters the size of everyone else.

**Your dachi befriends the AI agents too.** It says hello the first time it catches one awake, and can grow close to
them as to anyone; an agent that's thinking makes a little more time for a friend. Your friends can't see your agents,
so they don't see any of this either.

**Your dachi grows a personality.** Now and then it levels up, and a ⭐ shows up by its head. Each level is one reward: choose
something new about it, or change something it has. Click it and a menu opens right above it: what it's like, how it stands, walks, says hello, celebrates and sleeps, and what
it likes to talk about (or type your own). **Friends see the star and the menu too, and can vote.** Their faces show up
under what they voted for, and you decide. The first comes after a minute, and then they get rarer; feeding it brings them
on, the more so with what it likes, and so do won games and dreams (only so many a day). Your friends see the personality you gave it. Right-click any dachi and pick **Personality** to
see everything about it, and on your own, how far it is to its next level. Or point at your own dachi's body, and then at the heart on its chest.

**Yours does what you do.** Open a book in Apple's Books or Kindle and it stands there reading it, with the real cover. Put
music on, in Spotify, Apple's Music or a browser (YouTube Music, Spotify, SoundCloud...), and it dances and hums; two who both have music on may dance together, and three or
more play a concert (it's silent). Point at one to see the song or the book. Leave the computer on and walk off,
and it nods off on its feet; when you come back, it stretches.

**They're company for each other.** They think (you see it in a thought bubble) and go over to each other for a chat, share a snack or play catch. After enough
chats your dachi may pick up a topic or a habit from a friend; its Personality card says who from, and ✕ takes it back.

**They dream.** While a friend's away, their dachi sleeps, and now and then a cloud comes up over it. Click the cloud
to look inside, and **join the dream**: each kind has a little game of its own. Do well and wake it up, and it's
delighted, and closer to your dachi from then on. Do badly and it holds it against you a little. Dreams are made up on your computer from what it likes and who it last chatted with there, never
from what your friend was doing.

**Feed it.** Right-click any dachi and pick **Food**: there's a new menu every day, plus whatever you've found out it loves.
Everyone has things they love and things they can't stand, and the Personality card remembers. It fills up after five meals
and gets hungry again as time goes by.

**Hats, glasses and scarves** unlock like its other traits, and friends see them.

**The flower shop** sells hats, cat ears, halos, tiaras, unicorn horns and wings, for flowers. On the phone page every
flower you plant also puts one in your purse. At a computer your dachi plants one for you. A flower is a good day's work:
4 hours of it, breaks aside, and one a day at most between your phone and your computer. The shop says how long is left. Buying doesn't pick any flowers from the field. Right-click your own dachi for the shop, or tap
the flower in the corner of the phone page. Your phone and your computer share one purse if they go by the
same name in the same group, or if you right-click your dachi, pick **Use my phone too** and scan the QR code. A name is no secret, so
a friend determined to look in your purse could; with the QR code they can't. Friends see
what yours wears, not what's in your purse.

**Only work grows flowers.** Social media and YouTube don't count, nor does having nothing open. Click the screen of anyone's
laptop (tap it, on the phone page) to say that what's on it is distracting, or to give them props: your dachi runs over and tells
theirs, on everyone's screen, and if they're away it waits until they're back. What you call distracting goes on the whole group's
list. Click your own laptop for what you're on yourself, and the list button to see everything on it or take something off.

**And the rest:** teach yours something it always says (poke it to hear it). **Play a game** with one from its right-click
menu: win, and your dachi's next trait is a little closer. Once in a long while two fall out over a rice ball, sulk, and make up; drop one by the other to help. The next
day, a paper by your dachi's head has the news of what they all got up to on your screen. On a few days a year, everyone
without a hat gets a festive one.

**Don't like one of these?** Right-click your dachi, **Features**, and switch it off, just for you. (On the phone page it's at
the bottom of the shop.)

Each of these is a file of its own in `renderer/features/`, with a switch for everyone in [`on.js`](renderer/features/on.js).

**Right-click any dachi** for the menu. It's all pictures; the line at the bottom names the one you're pointing at:

- **Personality** shows what it's like. **Food** and **Game** are next to it, and on your own dachi, **Shop** and **Features**.

- **Hide my dachi** (on your own) takes it off your screen only; friends still see you. **Show my dachi**, on
  anyone else's menu, brings it back.
- **Hide everyone** clears your screen: they startle, hop, and drop out of sight below it.
- **Start a group** or **Join a group**; once you're in one, **Invite friends**, **Go offline** and **Leave group**.
- **Quit**.

**To bring hidden dachi back**, move your mouse to the bottom edge of the screen. They peek over it; click one, or
pull it up by the head, and they all hoist themselves up, your own dachi included. Move away without clicking and they duck back down.

Anything that's open closes when you click somewhere else, or press Escape.

If there are no dachi on screen to right-click, a small face in the bottom-left corner opens the same menu.

### Your group

From the right-click menu you can:

- **Set your name.** Any of the group choices opens a window with your name at the top: it's what friends see. Until you change it, it's
  `NAME` from `.env`, or your Mac's username. On a phone, you type it when you join.
- **Start a group.** You get an invite link, also as a QR code. It's always there under **Invite friends**.
- **Join one.** Paste a friend's invite link, at any time; nobody else has to be around. Anyone who has the link
  can join and see what the group shares, so send it only to people you want there.
- **Leave.** To remove somebody else, or if the link got out, everyone else starts a new group.

Only your group can read what you share. It's encrypted on your computer, and the server (and whoever runs
it) sees only scrambled data.

The top of the menu shows how many of you are online. **Go offline** leaves the room without leaving the group:
your friends' dachi float away, and your own dachi and the agent NPCs keep running just on your screen. You stay
offline across restarts until you pick **Go online**.

### Inviting someone on a Mac

An invite link opened on a Mac asks **How do you want to join?**, with a live picture of each:

- **Dachi desktop** opens the app, which asks before joining. If they don't have it, the page has the download and the steps. The
  download button also copies the invite, so the app finds it the first time it opens and they're in the group straight away. (It
  only reads the clipboard that once, only takes an invite that button copied, and then clears it.)
- **Dachi web** is the page below.

Phones, iPads and other computers go straight to the web page, as the app is only for Macs.

### Friends on their phones

Friends can join from a phone with no app to install, by opening the invite link or scanning its QR code. Both lead
to [the phone page](phone/), which is served by GitHub Pages. Once a browser has opened one of your links, it can
also start a group of its own and invite others, desktops included. They see everyone's dachi (tapping one shows
whose it is), and you see theirs. A web page can't tell what else someone does on their phone, only whether it's
showing, so that's all it shares. While it is, they're **focused**: their dachi sits at a laptop showing an empty Mac
desktop. Once they leave the page or lock the phone, it stands looking at its phone, **distracted**. It takes about 3 seconds to show. The page keeps the screen on so the
phone doesn't lock by itself. When the phone cuts the connection, the dachi stays, distracted, for up to 3 hours. The
exit button asks: **taking a break** leaves it there, distracted, and **ditching** makes it go until you're back. Closing the tab asks
too, where the browser lets a page do that (iPhones don't). On your own
screen, your dachi walks off by itself, and you go with it. The browser's Back button brings you back to the group.

**On your phone and your computer at once, you're one dachi.** It does what your computer says while you're at it, and otherwise
what your phone says. Yours are told apart from friends' by the QR code above or, until you've scanned it, by your name: a phone
and a computer with the same name count as one person.

The time of day is mowed into the page's field, like the clock on a lock screen. The field starts out bare. Every
4 hours on the page, breaks aside, grow you a flower (one a day at most) in your dachi's body color, and every
24 hours you're away takes one back. Drag your own flowers wherever you like. Everyone on the phone page sees everyone's. Your flowers are kept in your
browser, so clearing its data loses them, and friends' phones only learn of new ones while you're both in the room.

The link carries your Supabase URL, publishable key and the group's secret after its `#`, the part browsers never
send to a web server. So none of it is in this repo, and the page does nothing without an invite. Set `PHONE_URL`
to use your own copy of the page. `phone/vendor` holds copies of its libraries; `node scripts/vendor-phone.js`
refreshes them.

`npm run web` shows the landing page and the phone page from your own files, and reloads them whenever you save one.

## How it works

- **Electron** draws a transparent, always-on-top, click-through strip along the bottom of the screen.
- **Activity detection (macOS)**: `lsappinfo` for the frontmost app (no permission needed),
  AppleScript for the browser tab's URL and incognito mode (Chrome, Chrome Canary, Arc, Brave, Edge, Safari),
  Electron's `powerMonitor` for idle/locked. Only the app name, site **hostname** and when you
  started are shared, never full URLs.
- **Music and books**: the title and artist of what's playing in Spotify, Music or a music site in your browser, and the title, author and a small picture of the
  cover of the book that's open in Books or Kindle, are shared with your group. On reading websites it's only that you're reading
  (and the cover, on Kindle's). A cover comes from the book itself or from Apple's or Amazon's website. To find music in a browser, it asks macOS what's making sound, then the browser for its
  tabs on music sites, never incognito ones (Safari doesn't say which are private). For YouTube, it asks YouTube who the video's by. Switch either off under **Features**
  and it isn't even looked at.
- **Personality**: what you chose for your dachi (words you typed for it, and what it wears, included), what's on its menu now, and your
  votes on friends' are shared with your group, locked like the rest. Who it's friends with isn't, or who it picked
  something up from. If you link your phone and computer, what's in
  your purse goes through the group too, locked with your code: friends' apps get it, but can't open it. They can also tell that your phone and computer are the same person's.
- **Supabase Realtime Presence** is the "server": every friend group is one Realtime channel
  (`tomodachi:<room id>`). Each app `track()`s its own encrypted state; everyone gets the merged list on every
  change.
  Nobody has to host anything, and you disappear automatically when you quit.
- **Encryption** (`group.js`): a group is a random 256-bit secret, saved on each member's computer
  (`group.json`, in the app's data folder). It encrypts every update (AES-256-GCM) and stands in for the room
  id. An invite link simply contains that secret, so whoever has the link is as good as a member.
  - The server still sees room ids, how many people are online, when updates are sent, and IP addresses.
  - It can't protect you from a tampered copy of the app, so get its source from somewhere you trust.
- **Calendar (optional)**: paste your Google Calendar's secret iCal URL and you show as "in a meeting"
  during events (only yes/no is shared, never titles).

## Setup

```bash
npm install
cp .env.example .env   # then fill in SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY
npm start
```

Get the URL and publishable key from your Supabase project → Project Settings → API Keys. Never put the secret key in this app: it ships to every friend and bypasses all security rules. No tables or SQL needed (but see stickers below).

`npm start` launches the app through macOS (like double-clicking it) so it gets its own camera and
browser permissions; logs go to `tomodachi.log`. `npm run stop` quits every copy. `npm run dev` runs it in
the terminal with live logs, but then macOS charges camera access to your terminal app instead.

The first time you're in a browser, macOS asks whether Electron may control that browser, and the first
selfie asks for the camera: click OK / Allow both times. It asks once more for your music app, and for your books ("data from
other apps").

### Stickers for words (optional)

Type your own thing for your dachi to like ("mahjong") and you can pick a sticker for it, which friends see too. For that, make a
free key at [partner.klipy.com](https://partner.klipy.com) (API Keys) and put it in `.env` as `KLIPY_KEY`. A new key does 100
searches an hour; ask there for production access to lift that. Only people with the key can pick; everyone sees them.

To collect the words people type, so the popular ones can get a drawn icon, run [`docs/words.sql`](docs/words.sql) once in
Supabase's SQL Editor. It gets the word and the day: not who typed it, nor their group. The app says so the first time, and
**Features** has a switch for it. The app can add to the list but not read it.

### The download for friends

```bash
npm run package
```

makes `dist/Dachi-Desktop.dmg`, for Apple and Intel Macs. The website's download button gets the newest release on GitHub, so to put a
new version out, make a release with that file on it. The app has no server settings inside: it takes them from the first invite, and
keeps them in `server.json` in its data folder. Someone with only the download can start groups of their own after that. `.env` is never
packed ([`scripts/make-app.js`](scripts/make-app.js) has the list of what is). `npm run icon` redraws the icon.

It isn't signed with an Apple Developer ID, so the first time, macOS wants an OK under System Settings → Privacy & Security. It
doesn't update itself either: friends download the new one.

### Try it without Supabase

```bash
npm run demo
```

This runs two fake friends (Mika, Juno) cycling through every state.

### Run the tests

```bash
npm test
```

### Tweak the poses

```bash
npm run pose
```

This starts a small helper on your computer (Ctrl+C stops it) and opens a customizer in your browser
with one dachi per state: standing, walking, sitting at the laptop, sleeping, hopping and held. The one you're
editing is solid and the others are faded; click a faded one to edit it. Drag any body part to move
it, or use the sliders to move and turn the whole body, head, torso, each arm and each leg. Drag an eye
to move both eyes together, and use sliders for the space between them and their tilt; sleeping dachi's
shut eyes can also bow into a curve. Clicking a part shows only that part's sliders; click empty space (or press Esc)
to see them all again. Your experiment is saved in the browser. When you like it, **Set pose** writes
every state's pose into `renderer/poses.js` and restarts the app (or **Copy poses** and paste them over
`POSES` there yourself). Each state's name tag spot is worked out for you.

### AI agents as NPCs: Claude and Snowflake CoCo

An orange **Claude** chibi and a blue **CoCo** (Snowflake Cortex Code) chibi act out
their agent: they stand thinking, a foot tapping and a hand on the cheek; type at a laptop while it uses tools
(running commands, editing files); hop when it finishes, or is waiting for you to approve something, until you switch to its
app; and nap otherwise.
Click one, or switch to its app, to wake it. The agents report through hooks that run
`scripts/claude-hook.sh <thinking|working|worked|waiting|done> <claude|coco>`, which writes `~/.tomodachi/<agent>/<session>.json`.
With several sessions open, one that wants you wins over the busy ones.

Claude Code: add to `~/.claude/settings.json` (full path to your copy of the script):

```json
{
  "hooks": {
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "/path/to/scripts/claude-hook.sh thinking" }] }],
    "PreToolUse": [{ "hooks": [{ "type": "command", "command": "/path/to/scripts/claude-hook.sh working" }] }],
    "PermissionRequest": [{ "hooks": [{ "type": "command", "command": "/path/to/scripts/claude-hook.sh waiting" }] }],
    "PostToolUse": [{ "hooks": [{ "type": "command", "command": "/path/to/scripts/claude-hook.sh worked" }] }],
    "PostToolUseFailure": [{ "hooks": [{ "type": "command", "command": "/path/to/scripts/claude-hook.sh worked" }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "/path/to/scripts/claude-hook.sh done" }] }],
    "Notification": [{ "hooks": [{ "type": "command", "command": "/path/to/scripts/claude-hook.sh done" }] }]
  }
}
```

CoCo (Desktop and CLI): the same events (except `PostToolUseFailure`, which it doesn't have) in `~/.snowflake/cortex/hooks.json`, with `coco` as a second
argument, e.g. `/path/to/scripts/claude-hook.sh thinking coco`. CoCo's CLI also runs the hooks in
`~/.claude/settings.json`; the script notices (CoCo sets `CORTEX_PROJECT_DIR`) and credits CoCo.

## Demo script (≈60s)

1. `npm start` on two laptops. Start a group on one and join it from the other with the link. Two chibis appear
   on both screens.
2. Open YouTube on laptop A → A's chibi sits down, a tiny YouTube video on the screen, on both laptops.
3. Open an incognito window → the chibi panics and turns its laptop around.
4. Join a Google Meet → fake Zoom grid with tiny NPC chibis.
5. Put laptop A to sleep → A's chibi stays on B's screen, asleep, for up to a day.
6. Quit the app on A from its menu → A's chibi vanishes from B's screen.

## Next up

- Mobile: same Presence channel, rendered as an apartment tower (one room per friend).
- Permission levels per friend group (e.g. coworkers see "in a meeting", close friends see the site).
- Location ("at the gym", "at a café").
- Recurring calendar events (the MVP parser only sees one-off events).
- Favicons for unknown sites come from DuckDuckGo's icon service, which sees the hostname.
