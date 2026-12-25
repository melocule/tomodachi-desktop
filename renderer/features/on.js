// The personality features, each with its own switch. false turns one off. To remove one for good, delete
// its files in this folder, its line here, its lines in renderer/index.html and phone/index.html, and its test.
const FEATURES_ON = {
  unlocks: true, // traits unlock over time; the menu above its head, and friends' votes
  card: true, // right-click, "personality": everything it has picked so far
  temperament: true, // zippy, shy, dreamy...
  quirks: true, // how it stands, walks, greets, sleeps and celebrates
  topics: true, // what it likes to talk about
  thoughts: true, // thought bubbles when it's alone
  smalltalk: true, // they walk up to each other and chat by themselves
  influence: true, // it picks up topics and quirks from friends
  pastimes: true, // dancing, reading, playing catch...
  dreams: true, // asleep, it dreams, and you can look inside
  snacks: true, // right-click, "snack"
  outfits: true, // hats, glasses and things around the neck
  catchphrases: true, // something it always says
  squabbles: true, // they fall out over something silly, and make up
  news: true, // once a day, a tiny newsflash of what they got up to
  games: true, // right-click, "game"
  band: true, // now and then, three or more play a concert
  holidays: true, // festive hats on a few days a year
  shop: true, // the flower shop: hats, ears and wings, paid for in flowers
  link: true, // your phone and computer can share a purse, with a code
  settings: true, // right-click, "features": turn any of these off, just for you
  music: true, // hover over one to see the song it's listening to; they only dance to music
  reading: true, // it reads when you do, with your book's own cover
  glance: true, // a selfie head looks around now and then, tilting as it does
  eyes: true, // a choice of eyes for a drawn head, free
  work: true, // click a laptop to call what's on it distracting, or to give props; only work grows flowers
  stickers: true, // a sticker for a word you typed
  words: true, // words you type go on a list, without your name, so they can get an icon
};

if (typeof module !== 'undefined') module.exports = { FEATURES_ON };
