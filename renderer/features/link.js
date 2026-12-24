// One purse for your phone and your computer. One shows a code, and you type it into the other's flower shop. From then on,
// whenever both are in the group at the same time, they tell each other what they've earned, spent and bought.
//
// There's no server that knows they're both you, so it goes through the group, locked with a key made from the code:
// friends' apps get a box they can't open, and can't tell what it's for. Each device keeps what it last heard, so the other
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
  return { id: raw.id, at: raw.at, purse: raw.purse, owned: raw.owned.filter((id) => typeof id === 'string'), worn: raw.worn ?? {}, wornAt: Number.isFinite(raw.wornAt) ? raw.wornAt : 0 };
}

const toText = (bytes) => btoa(String.fromCharCode(...bytes));
const toBytes = (text) => Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0));
async function linkKey(code) {
  const text = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', text.encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode('tomodachi purse'), iterations: 300_000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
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
  mine: { code: '', id: '', other: null }, // other: the last we heard from the other device
  key: null, // from the code: { code, made: a promise of the key }
  box: undefined, // our side, locked
  said: '', // what's in it
  tried: new Map(), // friend -> the last box of theirs we tried
  looked: 0,

  start() {
    const saved = features.load('link');
    const code = cleanCode(saved?.code ?? '');
    const id = typeof saved?.id === 'string' && saved.id ? saved.id : crypto.randomUUID();
    this.mine = { code, id, other: code ? readLedger(saved?.other, id, null) : null };
  },
  keep() {
    features.save('link', this.mine);
  },
  share() {
    return this.mine.code && this.box ? { box: this.box } : undefined;
  },
  purse(n) {
    return n + (this.mine.other?.purse ?? 0);
  },

  getKey() {
    if (this.key?.code !== this.mine.code) this.key = { code: this.mine.code, made: linkKey(this.mine.code) };
    return this.key.made;
  },
  tick(now, guys) {
    if (!this.mine.code || now - this.looked < LINK_LOOK || !features.get('shop')) return;
    this.looked = now;
    this.tell();
    for (const guy of guys) {
      const box = guy.extras?.link?.box;
      if (guy.npc || guy.id === features.world.self || typeof box !== 'string' || this.tried.get(guy.id) === box) continue;
      this.tried.set(guy.id, box);
      this.hear(box);
    }
  },
  async tell() {
    const { code, id } = this.mine;
    const ledger = features.get('shop').ledger();
    const said = JSON.stringify([code, ledger]);
    if (said === this.said) return;
    this.said = said;
    const box = await lockLedger(await this.getKey(), { ...ledger, id, at: Date.now() });
    if (this.said !== said) return; // it changed meanwhile
    this.box = box;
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
    Object.assign(this.mine, { code, other: null });
    this.box = undefined;
    this.said = '';
    this.tried.clear();
    this.keep();
    features.world.changed();
    features.get('shop')?.addButton();
  },

  shopFooter(me) {
    const button = document.createElement('button');
    const there = features.world.planted ? 'computer' : 'phone';
    button.textContent = this.mine.other ? `linked with your ${there}` : `share flowers with your ${there}`;
    button.addEventListener('click', () => this.open(me));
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

if (typeof module !== 'undefined') module.exports = { cleanCode, showCode, newCode, readLedger, linkKey, lockLedger, openLedger };
