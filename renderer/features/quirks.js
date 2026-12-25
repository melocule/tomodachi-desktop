// How it does things: an animation for standing, walking, greeting, sleeping and celebrating. Each is a
// data attribute on the dachi, which quirks.css animates.
const quirk = (slot, classes) => (id, label) => ({ id, label, pose: { classes, data: { [slot]: id } } });
const stands = quirk('stand', '');
const walks = quirk('walk', 'walk');
const greets = quirk('greet', 'wave');
const joys = quirk('joy', 'glee');
const sleeps = quirk('sleep', 'sleep');
const QUIRKS = [
  { slot: 'stand', order: 3, ask: (name) => `how does ${name} stand?`,
    options: [stands('sway', 'sways'), stands('bounce', 'bounces'), stands('slouch', 'slouches'), stands('proud', 'stands proud'), stands('look', 'looks around'), stands('hips', 'hands on hips'), stands('shy', 'fidgets'), stands('flex', 'shows off'), stands('hum', 'taps along')] },
  { slot: 'walk', order: 5, ask: (name) => `how does ${name} walk?`,
    options: [walks('waddle', 'waddles'), walks('skip', 'skips'), walks('march', 'marches'), walks('tiptoe', 'tiptoes'), walks('float', 'floats'), walks('zombie', 'walks like a zombie'), walks('gallop', 'gallops'), walks('stagger', 'wobbles about')] },
  { slot: 'greet', order: 7, ask: (name) => `how does ${name} say hello?`,
    options: [greets('bow', 'bows'), greets('both', 'both arms up'), greets('hop', 'hops'), greets('small', 'a tiny wave'), greets('twirl', 'twirls'), greets('salute', 'salutes')] },
  { slot: 'joy', order: 9, ask: (name) => `what does ${name} do when it’s happy?`,
    options: [joys('spin', 'spins'), joys('flap', 'flaps its arms'), joys('wiggle', 'wiggles'), joys('leap', 'leaps'), joys('flip', 'does a flip'), joys('jelly', 'turns to jelly'), joys('cheer', 'cheers')] },
  { slot: 'sleep', order: 11, ask: (name) => `how does ${name} sleep?`,
    options: [sleeps('snore', 'snores a lot'), sleeps('twitch', 'twitches'), sleeps('rock', 'rocks gently'), sleeps('dream', 'dreams of stars'), sleeps('kick', 'kicks'), sleeps('puff', 'breathes deep')] },
];

const quirks = makePicks('quirks', {
  slots: QUIRKS,
  agents: { 'npc-claude': { stand: 'look', greet: 'both' }, 'npc-coco': { stand: 'bounce', walk: 'tiptoe', greet: 'bow' } },
  pretend: [{ stand: 'bounce', walk: 'skip', greet: 'both', joy: 'spin' }, { stand: 'sway', walk: 'waddle', greet: 'bow', sleep: 'dream' }, { walk: 'march', stand: 'proud' }],
});
features.add('quirks', {
  ...quirks,
  dress(guy) {
    // Other features may have changed it: see influence.js.
    const picks = features.change('quirksOf', quirks.of(guy), guy);
    for (const { slot } of QUIRKS) {
      if (picks[slot] === guy.el.dataset[slot]) continue;
      if (picks[slot]) guy.el.dataset[slot] = picks[slot];
      else delete guy.el.dataset[slot];
    }
  },
});

if (typeof module !== 'undefined') module.exports = { QUIRKS };
