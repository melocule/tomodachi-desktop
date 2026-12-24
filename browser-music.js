// Music in a browser: YouTube Music, Spotify's web player and so on, in any tab, not just the one you're looking at.
//
// A tab's address alone doesn't say whether it's playing. So first macOS is asked which apps are making sound, and only if
// a browser is, that browser is asked for its tabs on music sites: just those ever leave it, and none from incognito
// windows (Safari doesn't say which of its windows are private). A plain YouTube video only counts if it's a song, going by who put it up and what it's called. It isn't perfect: with
// a music tab paused and sound coming from another, it takes the music tab's word for it.
const { execFile } = require('node:child_process');

const run = (cmd, args) => new Promise((resolve) => execFile(cmd, args, { timeout: 4000 }, (error, out) => resolve(error ? '' : String(out))));

// name: as AppleScript knows it. sound: what the part of it that plays sound is called, in its path.
const BROWSERS = [
  ...['Google Chrome', 'Google Chrome Canary', 'Arc', 'Brave Browser', 'Microsoft Edge', 'Chromium'].map((name) => ({ name, sound: `/${name}.app/` })),
  { name: 'Safari', sound: 'com.apple.WebKit.GPU' },
];
const SITES = ['music.youtube.com', 'open.spotify.com', 'soundcloud.com', 'music.apple.com', 'bandcamp.com', 'tidal.com', 'www.deezer.com', 'www.youtube.com/watch'];
const APART = '\u001f';

// Who's making sound, from `pmset -g assertions`: macOS stays awake for them, and says for which process.
const soundPids = (text) => [...new Set([...text.matchAll(/named: "com\.apple\.audio\.[^\n]*\n\s*Created for PID: (\d+)/g)].map(([, pid]) => pid))];
const browsersIn = (paths) => BROWSERS.filter(({ sound }) => paths.includes(sound)).map(({ name }) => name);

function tabScript(browser) {
  const safari = browser === 'Safari';
  const wanted = SITES.map((site) => `(u contains "://${site}")`).join(' or ');
  // One window that won't answer (settings, say) mustn't spoil the rest.
  return `set found to ""
set apart to character id 31
set nextLine to character id 10
tell application "${browser}"
  repeat with w in windows
    try
      set m to "normal"
      ${safari ? '' : 'try\nset m to mode of w\nend try'}
      if m is not "incognito" then
        repeat with t in tabs of w
          try
            set u to URL of t
            if ${wanted.replace('(u contains "://bandcamp.com")', '(u contains ".bandcamp.com/")')} then set found to found & u & apart & (${safari ? 'name' : 'title'} of t) & nextLine
          end try
        end repeat
      end if
    end try
  end repeat
end tell
return found`;
}

const tidy = (text) => String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/^\(\d+\)\s*/, '').replace(/\s+/g, ' ').trim();
// What a tab's title says is playing, by site: { title, artist }, or null if it doesn't name a song.
function songInTitle(url, raw) {
  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    return null;
  }
  const text = tidy(raw);
  const song = (title, artist = '') => (tidy(title) ? { title: tidy(title), artist: tidy(artist) } : null);
  if (host === 'music.youtube.com') {
    const title = text.replace(/\s*[|\-–—]\s*YouTube Music$/i, '');
    return /^YouTube Music$/i.test(title) ? null : song(title);
  }
  if (host === 'open.spotify.com') {
    // "Song • Artist" while it plays. Pages end in "| Spotify".
    const parts = text.split(' • ');
    return parts.length === 2 && !/Spotify$/i.test(text) ? song(...parts) : null;
  }
  if (host === 'soundcloud.com') {
    const [, title, artist] = /^(?:Stream )?(.+) by ([^|]+?)(?:\s*\|.*)?$/.exec(text) ?? [];
    return title ? song(title, artist) : null;
  }
  if (host.endsWith('.bandcamp.com')) {
    const [, title, artist] = /^▶?\s*(.+?) \| (.+)$/.exec(text) ?? [];
    return title ? song(title, artist) : null;
  }
  if (host === 'www.youtube.com') return song(text.replace(/\s*-\s*YouTube$/i, ''));
  // The rest say what page it is, not always what's playing.
  const [, title, artist] = /^(.+?) (?:by|[-–—]) (.+?)(?: (?:on|\|) .*)?$/.exec(text) ?? [];
  return title ? song(title, artist) : null;
}

const videoIn = (url) => /[?&]v=([\w-]{11})/.exec(url ?? '')?.[1] ?? '';
// Is this YouTube video a song? info: what YouTube says about it ({ title, author_name }).
function isSong(info) {
  if (!info) return false;
  return / - Topic$/.test(info.author_name ?? '') || /VEVO$/.test(info.author_name ?? '') ||
    /\b(official\s+(music\s+)?(video|audio|visuali[sz]er|lyric)|music video|lyrics?( video)?|full album|M\/?V)\b/i.test(info.title ?? '');
}
const byline = (name) => tidy(name).replace(/ - Topic$/, '').replace(/VEVO$/, '');

const videos = new Map(); // id -> what YouTube says about it. You're on the page anyway, so it learns nothing new
async function aboutVideo(id) {
  if (!id) return null;
  if (!videos.has(id)) {
    let info = null;
    try {
      const page = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
      const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${page}`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) info = await res.json();
    } catch {
      return null; // no answer: ask again next time
    }
    if (videos.size > 200) videos.clear();
    videos.set(id, info);
  }
  return videos.get(id);
}

// tabs: [[url, title]]. The first with a song in it, music sites before plain YouTube.
async function songOf(tabs, about = aboutVideo) {
  const plain = ([url]) => url.includes('://www.youtube.com/');
  for (const [url, title] of [...tabs.filter((tab) => !plain(tab)), ...tabs.filter(plain)]) {
    const song = songInTitle(url, title);
    if (!song) continue;
    if (plain([url])) {
      const info = await about(videoIn(url));
      if (isSong(info)) return { title: song.title, artist: byline(info.author_name) };
      continue;
    }
    if (!song.artist && url.includes('://music.youtube.com/')) {
      // The address can lag behind the player: only if it's about the same song.
      const info = await about(videoIn(url));
      if (info && tidy(info.title).toLowerCase() === song.title.toLowerCase()) song.artist = byline(info.author_name);
    }
    return song;
  }
  return null;
}

async function browserSong() {
  const pids = soundPids(await run('pmset', ['-g', 'assertions']));
  if (!pids.length) return null;
  for (const browser of browsersIn(await run('ps', ['-ww', '-o', 'args=', '-p', pids.join(',')]))) {
    const tabs = (await run('osascript', ['-e', tabScript(browser)])).split('\n').map((line) => line.split(APART)).filter(([url, title]) => url && title);
    const song = await songOf(tabs);
    if (song) return song;
  }
  return null;
}

module.exports = { browserSong, soundPids, browsersIn, songInTitle, isSong, songOf, tabScript };
