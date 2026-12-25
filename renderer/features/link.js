// One purse for your phone and your computer. One shows a code, and you type it into the other's flower shop. From then on,
// whenever both are in the group at the same time, they tell each other what they've earned, spent and bought.
//
// With the same name on both, there's nothing to do: they find each other in the group, and the code comes from the name. That's
// no secret, so a friend who wanted to could look in your purse, but it's only flowers. A code of your own is one.
//
// For joining on your phone in the first place, "use my phone too" in the right-click menu shows a picture to scan, which joins the group and links in one go.
//
// There's no server that knows they're both you, so it goes through the group, locked with a key made from the code:
// friends' apps get a box they can't open. They do get to know that the two are one person (`person`), to show one dachi. Each device keeps what it last heard, so the other
// one's flowers are there to spend while it's off. If you spend the same ones on both before they've met again, the purse
// is just empty until you've earned it back.
const CODE_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'; // none that look alike
const CODE_LONG = 8;
const LINK_LOOK = 1000; // ms

// Whatever was typed, as a code, or '' if it can't be one.
function cleanCode(text) {
  const code = String(text).toLowerCase().replace(/[^a-z0-9]/g, '');
  return code.length === CODE_LONG && [...code].every((ch) => CODE_LETTERS.includes(ch)) ? code : '';
}
// The code that goes with a name: always the same one.
async function codeFor(name) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tomodachi name ${plainName(name)}`)));
  return [...bytes.slice(0, CODE_LONG)].map((n) => CODE_LETTERS[n % CODE_LETTERS.length]).join('');
}
const plainName = (name) => String(name ?? '').trim().toLowerCase();
// Is the one other device by this name in the group your phone, if this is a computer, or the other way round? With any more by that
// name, who's whose is anyone's guess. others: [{ name, phone }].
function twin(name, phone, others) {
  const same = plainName(name) ? others.filter((other) => plainName(other.name) === plainName(name)) : [];
  return same.length === 1 && Boolean(same[0].phone) !== phone;
}
const showCode = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;
function newCode() {
  // 248 is the last multiple of 31 in a byte, so every letter's as likely.
  const letters = [];
  while (letters.length < CODE_LONG) for (const n of crypto.getRandomValues(new Uint8Array(16))) if (n < 248) letters.push(CODE_LETTERS[n % 31]);
  return letters.slice(0, CODE_LONG).join('');
}

// What the other device said, if it makes sense, is really the other's, and isn't older than what we know.
function readLedger(raw, me, known) {
  const count = (n) => Number.isSafeInteger(n) && Math.abs(n) < 1e6;
  if (!raw || typeof raw.id !== 'string' || raw.id === me || !count(raw.purse) || !Number.isFinite(raw.at) || !Array.isArray(raw.owned)) return null;
  if (known && raw.at <= known.at) return null;
  return { id: raw.id, at: raw.at, purse: raw.purse, owned: raw.owned.filter((id) => typeof id === 'string'), worn: raw.worn ?? {}, wornAt: Number.isFinite(raw.wornAt) ? raw.wornAt : 0, day: typeof raw.day === 'string' ? raw.day : '' };
}

const toText = (bytes) => btoa(String.fromCharCode(...bytes));
const toBytes = (text) => Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0));
async function linkKey(code) {
  const text = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', text.encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode('tomodachi purse'), iterations: 300_000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
// As slow to work back to the code as the key is.
async function personTag(code) {
  const text = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', text.encode(code), 'PBKDF2', false, ['deriveBits']);
  return toText(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode('tomodachi person'), iterations: 300_000 }, base, 128)));
}
async function lockLedger(key, ledger) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const locked = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(ledger)));
  return toText(new Uint8Array([...iv, ...new Uint8Array(locked)]));
}
async function openLedger(key, box) {
  try {
    const bytes = toBytes(box);
    const opened = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
    return JSON.parse(new TextDecoder().decode(opened));
  } catch {
    return null; // not ours
  }
}

features.add('link', {
  mine: { code: '', id: '', other: null, apart: false }, // apart: you unlinked them, so their names don't link them again; other: the last we heard from the other device
  key: null, // from the code: { code, made: a promise of the key }
  box: undefined, // our side, locked
  tag: '', // the same on both devices, and says nothing about the code
  said: '', // what's in it
  tried: new Map(), // friend -> the last box of theirs we tried
  looked: 0,

  start() {
    const saved = features.load('link');
    const code = cleanCode(saved?.code ?? '');
    const id = typeof saved?.id === 'string' && saved.id ? saved.id : crypto.randomUUID();
    this.mine = { code, id, other: code ? readLedger(saved?.other, id, null) : null, apart: saved?.apart === true };
  },
  keep() {
    features.save('link', this.mine);
  },
  share() {
    return this.mine.code && this.box ? { box: this.box } : undefined;
  },
  person() {
    return this.mine.code && this.tag ? this.tag : undefined;
  },
  purse(n) {
    return n + (this.mine.other?.purse ?? 0);
  },

  getKey() {
    if (this.key?.code !== this.mine.code) this.key = { code: this.mine.code, made: linkKey(this.mine.code) };
    return this.key.made;
  },
  tick(now) {
    this.findTwin(now);
    if (!this.mine.code || now - this.looked < LINK_LOOK || !features.get('shop')) return;
    this.looked = now;
    this.tell();
    for (const [id, { extras }] of features.world.everyone()) {
      const box = extras?.link?.box;
      if (typeof box !== 'string' || this.tried.get(id) === box) continue;
      this.tried.set(id, box);
      this.hear(box);
    }
  },
  async findTwin(now) {
    const { name } = features.me() ?? {};
    if (this.mine.code || this.mine.apart || !features.get('shop') || now - this.looked < LINK_LOOK) return;
    this.looked = now;
    if (!twin(name, Boolean(features.world.planted), features.world.everyone().map(([, friend]) => friend))) return;
    const code = await codeFor(name);
    if (!this.mine.code && !this.mine.apart) this.use(code);
  },
  async tell() {
    const { code, id } = this.mine;
    const ledger = features.get('shop').ledger();
    const said = JSON.stringify([code, ledger]);
    if (said === this.said) return;
    this.said = said;
    const box = await lockLedger(await this.getKey(), { ...ledger, id, at: Date.now() });
    const tag = await personTag(code);
    if (this.said !== said) return; // it changed meanwhile
    this.box = box;
    this.tag = tag;
    features.world.changed();
  },
  async hear(box) {
    const { code, id } = this.mine;
    const raw = await openLedger(await this.getKey(), box);
    if (this.mine.code !== code) return;
    const other = raw && readLedger(raw, id, this.mine.other);
    if (!other) return;
    this.mine.other = other;
    this.keep();
    features.get('shop')?.heard(other);
    if (openedBubble?.el.matches('.link-bubble')) openedBubble.refresh();
  },
  use(code) {
    if (code === this.mine.code) return;
    Object.assign(this.mine, { code, other: null, apart: !code });
    this.box = undefined;
    this.tag = '';
    this.said = '';
    this.tried.clear();
    this.keep();
    features.world.changed();
    features.get('shop')?.addButton();
  },

  // A picture to scan with your own phone. It has the invite and the code in it, so the group window draws it: this page
  // never gets to see the invite (main.js).
  showPicture() {
    if (!this.mine.code) this.use(newCode());
    window.tomodachi.openGroup(`phone:${this.mine.code}`);
  },
  canShow: () => Boolean(window.tomodachi && features.world.myId() !== features.world.self),
  menu(items, asked) {
    const me = features.me();
    if (!this.canShow() || !me || (asked && asked !== me) || this.mine.other) return items;
    ICONS.phone = '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>';
    const at = items.findIndex((item) => item?.icon === 'group');
    return items.toSpliced(at + 1, 0, { label: 'Use my phone too', icon: 'phone', color: 'blue', run: () => this.showPicture() });
  },
  // From a link: a code, if it is one.
  link(text) {
    const code = cleanCode(text);
    if (code) this.use(code);
  },
  shopFooter(me) {
    const there = features.world.planted ? 'computer' : 'phone';
    const button = pictureButton(there, this.mine.other ? `linked with your ${there}` : `share flowers with your ${there}`);
    button.classList.toggle('linked', Boolean(this.mine.other));
    button.addEventListener('click', () => {
      if (!this.canShow() || this.mine.other) return this.open(me);
      openedBubble?.close();
      this.showPicture();
    });
    return button;
  },
  open(me) {
    const there = features.world.planted ? 'computer' : 'phone';
    if (!this.mine.code) this.use(newCode());
    let wrong = false;
    openBubble(me, 'link-bubble', (el, bubble) => {
      const { code, other } = this.mine;
      el.innerHTML = `<h2></h2><b class="link-code">${showCode(code)}</b><p></p>`;
      el.querySelector('h2').textContent = other ? 'one purse for both' : `share flowers with your ${there}`;
      const note = el.querySelector('p');
      if (other) {
        note.textContent = `linked with your ${there}. they catch up whenever both are in the group`;
        const stop = document.createElement('button');
        stop.className = 'red';
        stop.textContent = 'unlink';
        stop.addEventListener('click', () => {
          this.use('');
          bubble.close();
        });
        el.append(stop);
        return;
      }
      note.textContent = wrong ? 'that’s not a code. it’s 8 letters and numbers' : `type this in the flower shop on your ${there}. both have to be in the same group`;
      el.append(
        typeBox(bubble, { hint: 'or type its code here', most: 12 }, (text) => {
          const typed = cleanCode(text);
          wrong = !typed;
          if (typed) this.use(typed);
          bubble.el.querySelector('input').blur();
          bubble.busy = false;
          bubble.refresh();
          if (typed) bubble.el.querySelector('p').textContent = 'looking for it…';
        }),
      );
    });
  },
});

if (typeof module !== 'undefined') module.exports = { codeFor, twin, personTag, cleanCode, showCode, newCode, readLedger, linkKey, lockLedger, openLedger };
