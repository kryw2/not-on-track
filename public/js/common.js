'use strict';
// Shared helpers: DOM, server connection, sound effects, narration, QR codes.

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let clockOffset = 0;
const serverNow = () => Date.now() + clockOffset;

async function api(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong');
  return j;
}

// Server-sent events with automatic reconnect. onGone fires if the room no longer exists.
function connect(params, onState, onGone) {
  let es = null;
  let stopped = false;
  const open = () => {
    if (stopped) return;
    if (es) es.close();
    es = new EventSource('/api/events?' + new URLSearchParams(params));
    es.onmessage = e => {
      const s = JSON.parse(e.data);
      clockOffset = s.now - Date.now();
      onState(s);
    };
    es.onerror = async () => {
      if (es.readyState !== EventSource.CLOSED) return; // the browser is retrying by itself
      const r = await fetch('/api/room/' + params.code).catch(() => null);
      if (r && r.status === 404) { stopped = true; if (onGone) onGone(); return; }
      setTimeout(open, 2000);
    };
  };
  open();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && es && es.readyState === EventSource.CLOSED) open();
  });
  return { close() { stopped = true; if (es) es.close(); } };
}

const byId = (s, id) => s.players.find(p => p.id === id);
const avatarUrl = (s, p) => `/avatar/${s.code}/${p.id}?v=${p.av}`;
const headHTML = (s, p, size = 44, cls = '') => p
  ? `<span class="head ${cls} ${p.on ? '' : 'off'}" style="--sz:${size}px"><img src="${avatarUrl(s, p)}" alt=""></span>`
  : '';
const sideOf = (s, id) => !s.cur ? null : s.cur.judge === id ? 'judge' : s.cur.teams.a.includes(id) ? 'a' : s.cur.teams.b.includes(id) ? 'b' : null;
const secsLeft = s => Math.max(0, Math.ceil((s.endsAt - serverNow()) / 1000));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
let toastTimer = 0;
function toast(msg) {
  let el = $('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg;
  el.style.display = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2600);
}

// ------------------------------------------------------------------ sound (all synthesised)
const SFX = (() => {
  let ctx = null;
  let muted = false;
  const ac = () => {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) ctx = new C();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const tone = (freq, dur, { type = 'sine', vol = 0.2, slide = 0, delay = 0 } = {}) => {
    const c = ac();
    if (!c || muted) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  const noise = (dur, { vol = 0.2, freq = 1000, sweep = 0, delay = 0, q = 1 } = {}) => {
    const c = ac();
    if (!c || muted) return;
    const t = c.currentTime + delay;
    const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  };
  return {
    unlock: ac,
    get muted() { return muted; },
    set muted(v) { muted = v; },
    ding() { [0, 0.28].forEach(d => { tone(1568, 0.6, { vol: 0.14, delay: d }); tone(2093, 0.5, { vol: 0.08, delay: d }); }); },
    clunk() { tone(160, 0.14, { type: 'square', vol: 0.12, slide: -90 }); noise(0.07, { vol: 0.25, freq: 2500 }); },
    bonk() { tone(320, 0.28, { type: 'triangle', vol: 0.35, slide: -250 }); noise(0.18, { vol: 0.3, freq: 700 }); },
    whoosh() { noise(0.6, { vol: 0.18, freq: 400, sweep: 3500, q: 2 }); },
    rumble(d) { noise(d, { vol: 0.1, freq: 120, q: 0.7 }); },
    tick() { tone(1000, 0.05, { type: 'square', vol: 0.05 }); },
    pop() { tone(500, 0.09, { vol: 0.1, slide: 500 }); },
    drum() { noise(0.06, { vol: 0.25, freq: 260, q: 2 }); },
    gavel() { tone(110, 0.25, { type: 'square', vol: 0.15, slide: -40 }); noise(0.1, { vol: 0.4, freq: 500 }); },
    angels() { [523, 659, 784].forEach((f, i) => tone(f, 1.4, { vol: 0.05, delay: i * 0.04 })); },
    sad() { [392, 370, 349, 294].forEach((f, i) => tone(f, i === 3 ? 0.9 : 0.35, { type: 'triangle', vol: 0.12, delay: i * 0.32, slide: i === 3 ? -40 : 0 })); },
    yay() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.12, delay: i * 0.09 })); },
    fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.9 : 0.22, { type: 'triangle', vol: 0.13, delay: i * 0.14 })); },
  };
})();

// Text-to-speech narration for the big screen (if the browser supports it).
const Narrator = {
  on: true,
  say(text) {
    if (!this.on || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.02;
    u.pitch = 1.15;
    const v = speechSynthesis.getVoices().find(x => /^en(-|_)GB/i.test(x.lang)) || speechSynthesis.getVoices().find(x => /^en/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  },
  stop() { if (window.speechSynthesis) speechSynthesis.cancel(); },
};

// ------------------------------------------------------------------ QR codes (byte mode, versions 1-10)
const QR = (() => {
  const ECC = {
    L: [1, [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18], [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4]],
    M: [0, [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5]],
  };
  const rawModules = v => {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  };
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  const rsDivisor = deg => {
    const r = new Array(deg).fill(0);
    r[deg - 1] = 1;
    let root = 1;
    for (let i = 0; i < deg; i++) {
      for (let j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; }
      root = mul(root, 2);
    }
    return r;
  };
  const rsRemainder = (data, div) => {
    const r = div.map(() => 0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }
    return r;
  };
  const MASKS = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
  ];

  function encode(text, level = 'M') {
    const bytes = [...new TextEncoder().encode(text)];
    const [fmt, eccPer, blocksPer] = ECC[level];
    let ver = 1;
    for (; ver <= 10; ver++) {
      const cap = Math.floor(rawModules(ver) / 8) - eccPer[ver] * blocksPer[ver];
      if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break;
    }
    if (ver > 10) throw new Error('Text too long for QR');
    const raw = Math.floor(rawModules(ver) / 8);
    const nb = blocksPer[ver];
    const el = eccPer[ver];
    const dataCap = raw - el * nb;
    const bits = [];
    const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4);
    put(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, dataCap * 8 - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xec; bits.length < dataCap * 8; pad ^= 0xec ^ 0x11) put(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

    const numShort = nb - (raw % nb);
    const shortLen = Math.floor(raw / nb);
    const div = rsDivisor(el);
    const blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const dat = data.slice(k, k + shortLen - el + (i < numShort ? 0 : 1));
      k += dat.length;
      const ecc = rsRemainder(dat, div);
      if (i < numShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    const all = [];
    for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - el || j >= numShort) all.push(b[i]); });

    const size = ver * 4 + 17;
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    if (ver > 1) {
      const n = Math.floor(ver / 7) + 2;
      const step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
      const pos = [6];
      for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
      pos.forEach((y, i) => pos.forEach((x, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }));
    }
    const formatBits = mask => {
      const d = (fmt << 3) | mask;
      let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      const g = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i));
      set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i));
      set(8, size - 8, true);
    };
    formatBits(0);
    if (ver >= 7) {
      let r = ver;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (ver << 12) | r;
      for (let i = 0; i < 18; i++) {
        const d = ((b >>> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const c = Math.floor(i / 3);
        set(a, c, d); set(c, a, d);
      }
    }
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
          if (!fn[y][x] && bi < all.length * 8) { mod[y][x] = ((all[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1; bi++; }
        }
      }
    }
    const applyMask = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]; };
    const penalty = () => {
      let p = 0;
      const line = get => {
        let run = 1;
        for (let i = 1; i < size; i++) {
          if (get(i) === get(i - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
        }
        const pat = [1, 0, 1, 1, 1, 0, 1];
        for (let i = 0; i + 7 <= size; i++) {
          if (!pat.every((v, k) => get(i + k) === Boolean(v))) continue;
          const lightBefore = [1, 2, 3, 4].every(k => i - k < 0 || !get(i - k));
          const lightAfter = [0, 1, 2, 3].every(k => i + 7 + k >= size || !get(i + 7 + k));
          if (lightBefore || lightAfter) p += 40;
        }
      };
      for (let y = 0; y < size; y++) line(x => mod[y][x]);
      for (let x = 0; x < size; x++) line(y => mod[y][x]);
      let dark = 0;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (mod[y][x]) dark++;
        if (x < size - 1 && y < size - 1) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
      }
      const total = size * size;
      p += Math.max(0, Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
      return p;
    };
    let best = 0;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      applyMask(m); formatBits(m);
      const sc = penalty();
      if (sc < bestScore) { bestScore = sc; best = m; }
      applyMask(m);
    }
    applyMask(best);
    formatBits(best);
    return mod;
  }

  function svg(text, { level = 'M', margin = 3 } = {}) {
    const m = encode(text, level);
    const n = m.length;
    const s = n + margin * 2;
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) d += `M${x + margin} ${y + margin}h1v1h-1z`;
    return `<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#1a1a1a"/></svg>`;
  }
  return { encode, svg };
})();

// The address phones should open. If this page was opened on localhost, ask the server for its Wi-Fi address.
async function joinBase() {
  if (!/^(localhost|127\.|\[?::1)/.test(location.hostname)) return location.origin;
  try {
    const r = await fetch('/api/info').then(x => x.json());
    if (r.urls && r.urls.length) return r.urls[0];
  } catch { /* fall through */ }
  return location.origin;
}
