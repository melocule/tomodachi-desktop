// One dachi per person. Someone can be in the group twice: on their laptop, and on the phone page. This works out who's
// who, and what the one dachi they get should be doing.
//
// A phone and a laptop are the same person's if they're linked (features/link.js: `person` is the same), or, when they
// aren't both linked to something, if they go by the same name. Two laptops are never one person, nor are two phones
// unless they belong to the same laptop.
//
// The laptop comes first: it knows what they're really doing. With nobody at it (afk, asleep, locked, or the app's not
// running), it's whatever the phone says: focused while the page is open, distracted once they've left it.
const PERSON_MOST = 64; // characters

const atLaptop = (friend) => !friend.dropped && !['away', 'afk'].includes(friend.activity.kind);
const calledTheSame = (a, b) => {
  const plain = (name) => String(name ?? '').trim().toLowerCase();
  return plain(a.name) !== '' && plain(a.name) === plain(b.name);
};
const samePerson = (a, b) => (a.person && b.person ? a.person === b.person : calledTheSame(a, b));

// What friends see of someone, from their laptop and their phones (either may be missing). null: nothing, they've gone.
function asOne(laptop, all) {
  const phones = all.filter(({ activity }) => activity.kind !== 'gone');
  const gone = all.find(({ activity }) => activity.kind === 'gone');
  if (gone && !phones.length) {
    // Ditched on the phone. Their laptop only counts if they're at it, or have been since.
    if (!laptop || (!atLaptop(laptop) && laptop.since <= gone.since)) return null;
    return laptop;
  }
  const here = phones.find(({ activity }) => activity.kind === 'phone');
  if (!laptop) return here ?? phones[0];
  const phone = here ?? phones[0];
  const extras = phone && typeof mixExtras === 'function' ? mixExtras(laptop.extras, phone.extras) : laptop.extras;
  const one = { ...laptop, ...(extras && { extras }) };
  if (!phone || atLaptop(laptop)) return one;
  return { ...one, activity: phone.activity, since: phone.since, typing: false, dropped: false };
}

// everyone: [id, friend] for all who are in the group, you too (your id is `self`).
// known: phone's id -> their laptop's, from before. A dachi goes by the laptop's id, so it stays the same dachi (and
// keeps its friends) when only the phone's there.
// Returns { people: id -> what to show, owner: id -> the id it's shown under, known, laptop: yours, if you're on a phone and it's in the group }.
function onePerPerson(everyone, known, self) {
  const all = [...everyone];
  const laptops = all.filter(([, friend]) => !friend.phone);
  const sides = new Map(laptops.map(([id, laptop]) => [id, { laptop, phones: [], ids: [id] }]));
  const now = { ...known };
  let laptop = null;
  for (const [id, phone] of all) {
    if (!phone.phone) continue;
    const linked = laptops.find(([, l]) => l.person && l.person === phone.person);
    const theirs = linked ?? laptops.find(([, l]) => samePerson(l, phone));
    if (theirs) {
      if (id === self) laptop = theirs[1];
      else now[id] = theirs[0];
    } else if (sides.get(now[id])?.laptop) delete now[id]; // that's someone else after all
    const key = theirs?.[0] ?? now[id] ?? id;
    const side = sides.get(key) ?? { laptop: null, phones: [], ids: [] };
    side.phones.push(phone);
    side.ids.push(id);
    sides.set(key, side);
  }
  const people = new Map();
  const owner = new Map();
  for (const [key, { laptop: theirs, phones, ids }] of sides) {
    const shown = ids.includes(self) ? self : key;
    const one = asOne(theirs, phones) ?? (shown === self ? theirs : null); // you're always there to yourself
    for (const id of ids) owner.set(id, shown);
    if (one) people.set(shown, one);
  }
  return { people, owner, known: now, laptop };
}

// ---------- keeping what we've learned ----------
const PEOPLE_KEY = 'people';
function loadPeople() {
  try {
    const saved = JSON.parse(localStorage.getItem(PEOPLE_KEY));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}
// Put what's new into effect: the phone's dachi, if it's on screen, becomes the laptop's, friendships and all.
function learnPeople(before, now, guys, kept) {
  if (JSON.stringify(before) === JSON.stringify(now)) return;
  if (kept) localStorage.setItem(PEOPLE_KEY, JSON.stringify(now));
  for (const [phone, laptop] of Object.entries(now)) {
    if (before[phone] === laptop) continue;
    becameOne(phone, laptop); // friendship.js
    const guy = guys.get(phone);
    if (!guy || guys.has(laptop)) continue;
    guys.delete(phone);
    guy.id = laptop;
    guys.set(laptop, guy);
  }
}

if (typeof module !== 'undefined') module.exports = { onePerPerson, samePerson, asOne, PERSON_MOST };
