// A head that's a selfie looks around now and then: it leans over, and the photo turns a little, as if it were on a ball.
// Drawn heads have eyes to do that with (quirks.js).
//
// A selfie is cropped to the head, so turning it would run out of photo. New ones come with a bit more around them
// (takePhoto in look.js), which is shared here. For older ones the edge just goes on, blurred.
const GLANCE_GAP = [9_000, 22_000]; // ms from one to the next
const GLANCE_KEEN = 0.45; // times that, if looking around is what it does (quirks.js)
const GLANCE_MOST = 3; // at once
const GLANCE_LEAN = 0.36; // how far it leans over, of how far it turns
const GLANCE_SHIFT = 2.3; // body units sideways
const GLANCE_STOP = 260; // ms to straighten up when something else comes up
const GLANCE_SIZE = 112; // px: the head, on a sharp screen
const GLANCE_WIDE = 1.3; // the wide photo is this many heads across, as in look.js
const WIDE_MOST = 9000; // characters

const isPhoto = (text, type, most) => typeof text === 'string' && text.length <= most && new RegExp(`^data:image/${type};base64,[A-Za-z0-9+/]+=*$`).test(text);
const sumOf = (face) => `${face.length}:${face.slice(-16)}`; // enough to tell one selfie from the next
const cleanWide = (raw, face) => (raw && face && raw.of === sumOf(face) && isPhoto(raw.wide, 'jpeg', WIDE_MOST) ? raw.wide : '');

// Where it looks: [{ at: ms, yaw, pitch }], in radians. One way, and mostly the other way after that.
function glancePlan(random = Math.random) {
  const side = random() < 0.5 ? -1 : 1;
  const plan = [{ at: 0, yaw: 0, pitch: 0 }];
  const go = (ms, yaw, pitch) => plan.push({ at: plan.at(-1).at + ms, yaw, pitch });
  const look = (way) => {
    const [yaw, pitch] = [way * (0.46 + random() * 0.12), random() * 0.24 - 0.15];
    go(700, yaw, pitch);
    go(700 + random() * 700, yaw, pitch);
  };
  look(side);
  if (random() < 0.7) {
    go(700, 0, 0.03);
    go(350, 0, 0.03);
    look(-side);
  }
  go(700, 0, 0);
  return plan;
}
function glanceAt(plan, ms) {
  const next = plan.findIndex(({ at }) => at >= ms);
  if (next < 0) return { yaw: 0, pitch: 0 };
  if (!next) return { yaw: plan[0].yaw, pitch: plan[0].pitch };
  const [from, to] = [plan[next - 1], plan[next]];
  const part = (ms - from.at) / (to.at - from.at);
  const eased = part * part * (3 - 2 * part);
  const dip = from.yaw === to.yaw ? 0 : Math.sin(eased * Math.PI) * 0.09; // it nods a little on the way over
  return { yaw: from.yaw + (to.yaw - from.yaw) * eased, pitch: from.pitch + (to.pitch - from.pitch) * eased + dip };
}

// Which spot of the photo shows at (x, y) of the head, both from its middle, 1 at its edge.
const BALL_EDGE = Math.PI / 3; // from here to the back of the ball, the photo goes on evenly instead of ending
function turned(x, y, yaw, pitch) {
  const [a, b] = [yaw * 0.45, pitch * 0.6]; // the lean does the rest
  const much = Math.min(1, Math.hypot(a, b) / 0.08);
  if (!much) return [x, y];
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  const down = y * Math.cos(b) - z * Math.sin(b);
  const deep = y * Math.sin(b) + z * Math.cos(b);
  const across = x * Math.cos(a) - deep * Math.sin(a);
  const round = Math.acos(Math.max(-1, Math.min(1, x * Math.sin(a) + deep * Math.cos(a))));
  const far = Math.hypot(across, down) || 1e-6;
  const out = round < BALL_EDGE ? Math.sin(round) : Math.sin(BALL_EDGE) + (round - BALL_EDGE) * 0.5;
  // From flat into the ball bit by bit, so nothing jumps as it starts.
  return [x + ((across / far) * out - x) * much, y + ((down / far) * out - y) * much];
}

features.add('glance', {
  mine: null, // { wide, of }
  going: new Map(), // guy -> { plan, start, stopping, canvas, photo }
  next: new WeakMap(), // guy -> when it'll look around again
  photos: new Map(), // face, and wide if there is one -> its pixels
  // Safari on a phone draws a canvas in the wrong place in there: heads only lean.
  flat: typeof CSS !== 'undefined' && CSS.supports('-webkit-touch-callout', 'none'),

  start() {
    const saved = features.load('glance');
    this.mine = typeof saved?.of === 'string' && isPhoto(saved.wide, 'jpeg', WIDE_MOST) ? { wide: saved.wide, of: saved.of } : null;
  },
  photo(face, wide) {
    this.mine = isPhoto(wide, 'jpeg', WIDE_MOST) ? { wide, of: sumOf(face) } : null;
    features.save('glance', this.mine);
  },
  share() {
    // Only with the selfie it goes with: with a drawn head on, nobody gets either.
    return this.mine && features.me()?.face && sumOf(features.me().face) === this.mine.of ? this.mine : undefined;
  },

  gap(guy) {
    const [least, most] = GLANCE_GAP;
    return (least + Math.random() * (most - least)) * (guy.el.dataset.stand === 'look' ? GLANCE_KEEN : 1);
  },
  free: (guy) =>
    guy.face && !guy.hidden && !guy.paused && !guy.chat && ['walk', 'sit'].includes(guy.mode) && !guy.el.classList.contains('walk') && guy.lift === 0 &&
    !guy.el.matches('.nodding, .jump, .sad, .glee, .wave, .editing, .ghost, [data-busy]'),
  tick(now, guys) {
    if (document.hidden) return;
    for (const guy of guys) {
      if (!guy.face || this.going.has(guy)) continue;
      if (!this.next.has(guy)) this.next.set(guy, now + this.gap(guy) * 0.5);
      if (now < this.next.get(guy) || this.going.size >= GLANCE_MOST || !this.free(guy)) continue;
      this.begin(guy);
    }
  },

  async begin(guy) {
    const one = { plan: glancePlan(), start: null, stopping: null, canvas: null, photo: null, face: guy.face };
    this.going.set(guy, one);
    if (!this.flat) {
      one.photo = await this.pixels(guy.face, cleanWide(guy.extras?.glance, guy.face));
      if (!guy.el.isConnected || guy.face !== one.face || !this.free(guy)) return this.end(guy);
      if (one.photo) one.canvas = this.canvasFor(guy);
    }
    guy.el.classList.add('glancing');
    guy.el.classList.toggle('turning', Boolean(one.canvas));
    if (!this.running) {
      this.running = true;
      requestAnimationFrame((at) => this.frame(at));
    }
  },
  frame(at) {
    for (const [guy, one] of this.going) {
      if (!guy.el.classList.contains('glancing')) continue; // its photo isn't ready yet
      one.start ??= at;
      if (!guy.el.isConnected || guy.face !== one.face) {
        this.end(guy);
        continue;
      }
      if (one.stopping === null && !this.free(guy)) one.stopping = at;
      const left = one.stopping === null ? 1 : 1 - (at - one.stopping) / GLANCE_STOP;
      const ms = (one.stopping ?? at) - one.start;
      if (left <= 0 || ms >= one.plan.at(-1).at) {
        this.end(guy);
        continue;
      }
      const { yaw, pitch } = glanceAt(one.plan, ms);
      this.show(guy, one, yaw * left, pitch * left);
    }
    this.running = [...this.going.keys()].some((guy) => guy.el.classList.contains('glancing'));
    if (this.running) requestAnimationFrame((next) => this.frame(next));
  },
  show(guy, { canvas, photo }, yaw, pitch) {
    guy.el.style.setProperty('--lean', `${(yaw * GLANCE_LEAN).toFixed(4)}rad`);
    guy.el.style.setProperty('--shift', `${(Math.sin(yaw) * GLANCE_SHIFT).toFixed(3)}px`);
    if (canvas) this.draw(canvas, photo, yaw, pitch);
  },
  end(guy) {
    this.going.delete(guy);
    guy.el.classList.remove('glancing', 'turning');
    guy.el.style.removeProperty('--lean');
    guy.el.style.removeProperty('--shift');
    this.next.set(guy, performance.now() + this.gap(guy));
  },

  // Over the photo, and only there while it turns.
  canvasFor(guy) {
    const photo = guy.el.querySelector('.photo');
    let box = guy.el.querySelector('.photo-turn');
    if (!box) {
      box = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
      box.setAttribute('class', 'photo-turn');
      for (const name of ['x', 'y', 'width', 'height']) box.setAttribute(name, photo.getAttribute(name));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = GLANCE_SIZE;
      box.append(canvas);
      photo.after(box);
    }
    return box.firstChild;
  },
  draw(canvas, { data, size }, yaw, pitch) {
    const ctx = canvas.getContext('2d');
    const image = (canvas.image ??= ctx.createImageData(GLANCE_SIZE, GLANCE_SIZE));
    const out = image.data;
    const scale = size / 2 / GLANCE_WIDE;
    for (let j = 0, to = 0; j < GLANCE_SIZE; j++) {
      for (let i = 0; i < GLANCE_SIZE; i++, to += 4) {
        const x = ((i + 0.5) / GLANCE_SIZE) * 2 - 1;
        const y = ((j + 0.5) / GLANCE_SIZE) * 2 - 1;
        if (x * x + y * y > 1) continue; // see-through, as it was
        const [u, v] = turned(x, y, yaw, pitch);
        const sx = Math.max(0, Math.min(size - 1.01, size / 2 + u * scale - 0.5));
        const sy = Math.max(0, Math.min(size - 1.01, size / 2 + v * scale - 0.5));
        const [fx, fy] = [sx % 1, sy % 1];
        const a = ((sy | 0) * size + (sx | 0)) * 4;
        const b = a + size * 4;
        for (let c = 0; c < 3; c++) {
          out[to + c] = (data[a + c] * (1 - fx) + data[a + 4 + c] * fx) * (1 - fy) + (data[b + c] * (1 - fx) + data[b + 4 + c] * fx) * fy;
        }
        out[to + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  },

  // A photo's pixels, a square GLANCE_WIDE heads across: { data, size }, or null if it can't be read.
  pixels(face, wide) {
    const key = wide || face;
    if (!this.photos.has(key)) {
      if (this.photos.size > 30) this.photos.clear();
      this.photos.set(key, this.read(face, wide).catch(() => null));
    }
    return this.photos.get(key);
  },
  async read(face, wide) {
    const load = async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    };
    const size = 146;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (wide) ctx.drawImage(await load(wide), 0, 0, size, size);
    // The head itself always from the selfie, which is sharper.
    const head = size / GLANCE_WIDE;
    ctx.drawImage(await load(face), (size - head) / 2, (size - head) / 2, head, head);
    const { data } = ctx.getImageData(0, 0, size, size);
    if (!wide) goOn(data, size, head / 2);
    return { data, size };
  },
});

// Past the edge of a round photo: the color at the edge that way, from ever more of the edge.
function goOn(data, size, radius) {
  const was = data.slice();
  const middle = size / 2;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const [x, y] = [i + 0.5 - middle, j + 0.5 - middle];
      const far = Math.hypot(x, y);
      if (far < radius - 1.5) continue;
      const angle = Math.atan2(y, x);
      const spread = 0.05 + (far / radius - 1) * 0.9;
      const sum = [0, 0, 0];
      for (let n = -4; n <= 4; n++) {
        const turn = angle + (n / 4) * spread;
        const from = radius - 2.5 - Math.abs(n) * 0.8;
        const at = (Math.floor(middle + Math.sin(turn) * from) * size + Math.floor(middle + Math.cos(turn) * from)) * 4;
        for (let c = 0; c < 3; c++) sum[c] += was[at + c];
      }
      const to = (j * size + i) * 4;
      for (let c = 0; c < 3; c++) data[to + c] = sum[c] / 9;
      data[to + 3] = 255;
    }
  }
}

if (typeof module !== 'undefined') module.exports = { glancePlan, glanceAt, turned, cleanWide, sumOf };
