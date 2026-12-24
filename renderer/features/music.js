// What you're listening to: in Spotify or Apple's Music, or on a music site in your browser (browser-music.js). Friends see it when they point at your dachi, and that's when it
// dances (pastimes.js). Turn this off and nothing's asked of either app, and nothing's shared.
//
// The phone page can't know what a phone is playing, so it only comes from a computer.
const SONG_MOST = 60; // characters, for the title and for the artist

function cleanSong(raw) {
  const text = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, SONG_MOST).trim() : '');
  const title = text(raw?.title);
  return title ? { title, artist: text(raw.artist) } : null;
}

features.add('music', {
  live: true,
  mine: null,

  start() {
    window.tomodachi?.onMusic?.((song) => {
      const next = cleanSong(song);
      if (JSON.stringify(next) === JSON.stringify(this.mine)) return;
      this.mine = next;
      features.world.changed();
    });
    window.tomodachi?.watchMusic?.(true);
  },
  share() {
    return this.mine ?? undefined;
  },
  pretend: (before, i) => [undefined, { title: 'paper boats', artist: 'the moon club' }][i % 4],
  // Not while it's asleep: they've left it playing.
  of: (guy) => (guy.npc || guy.activity.kind === 'away' ? null : cleanSong(guy.extras?.music)),
  listening(guy) {
    return Boolean(this.of(guy));
  },
  tag(guy) {
    const song = this.of(guy);
    return song ? `♪ ${song.title}${song.artist ? ` by ${song.artist}` : ''}` : '';
  },
  dress(guy) {
    if (this.of(guy)) guy.el.dataset.music = '';
    else delete guy.el.dataset.music;
  },
});

if (typeof module !== 'undefined') module.exports = { cleanSong };
