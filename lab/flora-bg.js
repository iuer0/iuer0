/*!
 * flora.sys — fons animat de camp de lliris en ASCII (iuer0.com/lab)
 * Port a JavaScript de flora.py (versio kitty). Sense dependencies.
 * v2: cel·les mes fines, lliris amb mes detall (gola, nervis, pigues, estams)
 *     i text mes nitid (font carregada abans de pintar, glifs ajustats a la cel·la).
 *
 * Us:
 *   <script src="flora-bg.js" defer></script>
 *
 * Opcions (atributs data-* al <script>):
 *   data-cell="3.5"      amplada d'un caracter en px CSS (mes petit = mes detall). Alçada = 2x.
 *                        Per defecte: 3.5 (ordinador i tauleta), 3 (mobil).
 *   data-fps="30"        fotogrames per segon maxims (per defecte 30; 24 al mobil)
 *   data-opacity="1"     opacitat del fons (0-1); baixa-la si costa llegir el contingut
 *   data-seed="7"        llavor fixa (mateixa composicio sempre); sense = aleatoria
 *   data-z="0"           z-index del canvas (el contingut ha d'anar per sobre)
 *   data-target="#id"    element on posar el canvas (per defecte: <body>, posicio fixa)
 *   data-only-theme="night"  nomes es mostra (i nomes anima) quan <html data-theme="night">
 *
 * El contingut de la pagina ha de tenir position:relative i z-index:1 (o superior).
 * Amb "reduir el moviment" activat al sistema, es mostra un sol fotograma fix.
 * window.floraBg = { replant(), pause(), resume() }
 */
(function () {
  'use strict';

  const SCRIPT = document.currentScript;
  const opt = (k, d) => (SCRIPT && SCRIPT.dataset[k] !== undefined ? SCRIPT.dataset[k] : d);

  // ------------------------------------------------------------------ utilitats

  const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  const easeBack = p => { const c = 1.3; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  function grad(stops, q) {
    q = q < 0 ? 0 : q > 1 ? 1 : q;
    const n = stops.length - 1, f = q * n, i = Math.min(Math.floor(f), n - 1), t = f - i;
    const a = stops[i], b = stops[i + 1];
    return [(a[0] + (b[0] - a[0]) * t) | 0, (a[1] + (b[1] - a[1]) * t) | 0, (a[2] + (b[2] - a[2]) * t) | 0];
  }
  const shade = (c, k) => [Math.min(255, (c[0] * k) | 0), Math.min(255, (c[1] * k) | 0), Math.min(255, (c[2] * k) | 0)];
  const pack = c => ((c[0] & 255) << 16) | ((c[1] & 255) << 8) | (c[2] & 255);
  const h32 = (x, y) => ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) & 0xffff) >>> 0;
  const mod = (a, n) => ((a % n) + n) % n;
  function dirChar(dx, dy) { // caracter que segueix una direccio visual (dy cap amunt)
    const d = mod(Math.atan2(dy, dx) * 180 / Math.PI, 180);
    if (d < 20 || d >= 160) return '-';
    if (d < 70) return '/';
    if (d < 110) return '|';
    return '\\';
  }

  // generador aleatori amb llavor (mulberry32)
  function RNG(seed) {
    let s = seed >>> 0;
    const random = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      random,
      uniform: (a, b) => a + (b - a) * random(),
      randint: (a, b) => a + Math.floor(random() * (b - a + 1)),
      choice: arr => arr[Math.floor(random() * arr.length)],
    };
  }

  class Noise { // soroll de valor suavitzat 2D
    constructor(rng, cell) { this.cell = Math.max(1e-3, cell); this.rng = rng; this.g = new Map(); }
    v(i, j) {
      const k = i * 100003 + j;
      let v = this.g.get(k);
      if (v === undefined) { v = this.rng.random(); this.g.set(k, v); }
      return v;
    }
    at(x, y) {
      const fx = x / this.cell, fy = y / this.cell, i = Math.floor(fx), j = Math.floor(fy);
      let u = fx - i, v = fy - j;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const a = this.v(i, j), b = this.v(i + 1, j), c = this.v(i, j + 1), d = this.v(i + 1, j + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
  }

  // ------------------------------------------------------------------ paleta (iuer0.com, tema fosc)

  const BG = hx('#060a14'), WHITE = [255, 255, 255];
  const VARIANTS = {
    navy: [hx('#0a1a40'), hx('#1f4fb0'), hx('#5b9bff')],
    royal: [hx('#0b2a70'), hx('#2f7cf6'), hx('#9cc2ff')],
    sky: [hx('#123a8a'), hx('#4f8ff7'), hx('#cfe2ff')],
    ice: [hx('#1c4596'), hx('#8fbcff'), hx('#f0f6ff')],
    white: [hx('#2a4f96'), hx('#a9c8ff'), hx('#eef5ff')],
  };
  const VNAMES = Object.keys(VARIANTS);
  const LEAF = [hx('#0d1d3a'), hx('#2a5aa0'), hx('#7aa6e6')];
  const STEM = [hx('#10224a'), hx('#2b58a6')];
  const GRASS = [hx('#101d3c'), hx('#1a3260'), hx('#25498c'), hx('#3a6cc0')];
  const STAMEN = hx('#9cc2ff');
  const SPARK = [hx('#e2e9f4'), hx('#5b9bff'), hx('#1c3a6e')];
  const SKY = [hx('#0a1430'), hx('#060a14')];
  const MOON = [hx('#0a1736'), hx('#17357a'), hx('#3f78d8'), hx('#8fb8f5'), hx('#d6e6ff'), hx('#ffffff')];
  const MOON_RAMP = ' .·:;-=+*x#%@';
  const HALO = hx('#12275a');
  const MOONLIT = hx('#e6f0ff');
  const BANDS = '@%#*+=-:';
  let LIGHT = Math.PI / 3; // la llum ve de la lluna (es recalcula)

  // ------------------------------------------------------------------ formes

  function renderMoon(R, rng) {
    const Lx = -0.42, Ly = 0.22, Lz = 0.88;
    const n1 = new Noise(rng, 0.42), n2 = new Noise(rng, 0.16), n3 = new Noise(rng, 0.06);
    const craters = [];
    for (let i = 0; i < Math.floor(18 + R * 1.2); i++) {
      const cx = rng.uniform(-0.95, 0.95), cy = rng.uniform(-0.95, 0.95);
      if (cx * cx + cy * cy < 0.85) craters.push([cx, cy, rng.uniform(0.035, rng.random() < 0.8 ? 0.07 : 0.15)]);
    }
    const tx = rng.uniform(-0.35, 0.1), ty = rng.uniform(-0.65, -0.35);
    craters.push([tx, ty, 0.08]);
    const out = [], Ri = Math.floor(R) + 1;
    for (let ry = -Ri; ry <= Ri; ry++) {
      for (let rx = -2 * Ri; rx <= 2 * Ri; rx++) {
        const u = rx / (2 * R), v = -ry / R, r2 = u * u + v * v;
        if (r2 > 1) continue;
        const z = Math.sqrt(1 - r2), lam = Math.max(0, u * Lx + v * Ly + z * Lz);
        const m = 0.6 * n1.at(u + 3, v + 3) + 0.4 * n2.at(u + 7, v + 1);
        let alb = 0.96 - 0.48 * clamp((m - 0.45) * 3.2) + 0.08 * (n3.at(u, v) - 0.5);
        for (const [cx, cy, cr] of craters) {
          const dx = u - cx, dy = v - cy, hd = Math.hypot(dx, dy), d = hd / cr;
          if (d < 1.25) {
            const proj = (dx * Lx + dy * Ly) / Math.max(1e-3, hd);
            alb *= d < 0.85 ? 0.78 + 0.3 * proj : 1 - 0.25 * proj;
          }
        }
        const dt = Math.hypot(u - tx, v - ty);
        if (dt > 0.09 && dt < 0.75) {
          const a = Math.atan2(v - ty, u - tx);
          if (Math.abs(Math.sin(a * 7 + 1.3)) > 0.93 || Math.abs(Math.sin(a * 11)) > 0.97) alb += 0.12 * (1 - dt / 0.75);
        }
        let lum = alb * (0.1 + Math.pow(lam, 0.65)) * (0.8 + 0.2 * z);
        if (lam < 0.04) { // cara fosca, en semitons
          if (mod(rx + ry, 2)) continue;
          lum = 0.05 + 0.04 * alb;
        }
        const i = Math.min(MOON_RAMP.length - 1, Math.floor(lum * 1.08 * MOON_RAMP.length));
        out.push([rx, ry, MOON_RAMP[i], grad(MOON, lum * 1.15)]);
      }
    }
    return out;
  }

  class Wind {
    constructor() { this.strength = 1; }
    at(x, t) {
      const gust = 0.55 + 0.45 * Math.sin(t * 0.21);
      return (0.65 * Math.sin(t * 0.8 - x * 0.018) + 0.35 * Math.sin(t * 1.9 - x * 0.045 + 1.3) * gust) * this.strength;
    }
  }

  // el punt (px,py) es dins d'un petal/fulla? -> [t, s] o null
  function blade(px, py, ang, L, wf, curl, wave) {
    const ca = Math.cos(ang), sa = Math.sin(ang), along = px * ca + py * sa;
    if (along <= 0 || along >= L) return null;
    const t = along / L;
    let across = -px * sa + py * ca - curl * L * t * t;
    let hw = wf * L * 3.0 * Math.pow(t, 0.6) * Math.pow(1 - t, 1.15);
    if (wave) { // marge ondulat i punta recargolada
      hw *= 1 + wave * Math.sin(t * 19 + ang * 5) * Math.min(1, t * 3);
      across -= curl * L * 0.6 * Math.pow(t, 4);
    }
    if (hw <= 0 || Math.abs(across) >= hw) return null;
    return [t, across / hw];
  }

  function petalCell(t, s, stops, depth, light, back, rx, ry, dch, vf, rim) {
    const a = Math.abs(s), hh = h32(rx, ry);
    let b = (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.12)), 0.55)) * (1 - 0.6 * Math.pow(a, 2.1));
    b *= light * (back ? 0.58 : 1);
    const col = grad(stops, 0.08 + 0.92 * t), k = (0.42 + 1.12 * b) * depth;
    // vora: linia continua i ben definida, il·luminada pel costat de la lluna
    if (a > 0.9 || t > 0.968) {
      if (rim && (s > 0) === (rim > 0) && t < 0.968 && !back) return [s > 0 ? "'" : '.', shade(lerp(col, MOONLIT, 0.7), depth * 1.05)];
      return [s > 0 ? "'" : '.', shade(col, 0.62 * depth)];
    }
    // gola: base clara i verdosa-blanca que s'apaga cap a la punta
    if (t < 0.2) {
      const q = t / 0.2;
      if (t < 0.07) return [':', shade(lerp(STAMEN, WHITE, 0.5), (1.15 - 0.2 * q) * depth)];
      return [hh % 5 ? '+' : '*', shade(lerp(lerp(stops[2], WHITE, 0.45), col, q), (1.0 - 0.15 * q) * depth)];
    }
    // pigues de la gola (papil·les), fosques i ben marcades
    if (t > 0.18 && t < 0.52 && a < 0.7 && hh % 6 === 0)
      return [hh % 2 ? 'o' : '°', shade(stops[0], (0.7 + 0.5 * (1 - t)) * depth)];
    // nervi central
    if (a < 0.04 + 0.12 / vf) return [dch, shade(lerp(col, MOONLIT, 0.25), 0.78 * k)];
    // brillantor de la llum a la cara
    if (!back && a > 0.08 && a < 0.22 && t > 0.25 && t < 0.78 && light > 0.95)
      return [hh % 3 ? '*' : '+', shade(lerp(col, MOONLIT, 0.5), depth)];
    // nervis secundaris, paral·lels a la fulla
    if (Math.abs(mod(a * vf, 1) - 0.5) < 0.07 * vf / 3) return [dch, shade(col, k * 0.72)];
    return [BANDS[Math.max(0, Math.min(BANDS.length - 1, Math.trunc((1 - b) * BANDS.length)))], shade(col, k)];
  }

  function renderLily(L, rot, squash, stops, depth, curls, lens, p, jit) {
    const Le = L * Math.max(0.15, p < 1 ? easeBack(p) : 1);
    const wmul = 0.5 + 0.5 * easeOut(p), c = Math.cos(rot), s = Math.sin(rot);
    const toScreen = (px, py) => { py *= squash; return [(px * c - py * s) * 2, -(px * s + py * c)]; };
    const petals = [];
    for (let k = 0; k < 6; k++) {
      const ang = k * Math.PI / 3 + Math.PI / 2 + jit[k], front = k % 2 === 0;
      const light = 0.78 + 0.32 * Math.max(0, Math.cos(ang + rot - LIGHT));
      const [px_, py_] = toScreen(-Math.sin(ang), Math.cos(ang));
      const rim = (px_ / 2) * Math.cos(LIGHT) - py_ * Math.sin(LIGHT) > 0 ? 1 : -1;
      petals.push([front, ang, Le * lens[k] * (front ? 0.92 : 1), (front ? 0.185 : 0.155) * wmul, curls[k], light, rim]);
    }
    petals.sort((a, b) => (b[0] ? 1 : 0) - (a[0] ? 1 : 0));
    const vf = Math.max(3, L / 4), wave = L > 12 ? 0.09 : 0;
    const R = Math.floor(Le * 1.06) + 1, lim = Math.pow(Le * 1.06, 2);
    const cells = new Map(); // clau (rx+4096)*8192+(ry+4096)
    const key = (x, y) => (x + 4096) * 8192 + (y + 4096);
    for (let ry = -R; ry <= R; ry++) {
      for (let rx = -2 * R; rx <= 2 * R; rx++) {
        const vx = rx / 2, vy = -ry;
        const px = vx * c + vy * s, py = (-vx * s + vy * c) / squash;
        if (px * px + py * py > lim) continue;
        for (const [front, ang, pl, wf, curl, light, rim] of petals) {
          const hit = blade(px, py, ang, pl, wf, curl, wave);
          if (hit) {
            const g = 2 * curl * hit[0], ca = Math.cos(ang), sa = Math.sin(ang);
            const [dx, dy] = toScreen(ca - sa * g, sa + ca * g);
            const [ch, col] = petalCell(hit[0], hit[1], stops, depth, light, !front, rx, ry, dirChar(dx, -dy), vf, rim);
            cells.set(key(rx, ry), [rx, ry, ch, col]);
            break;
          }
        }
      }
    }
    // silueta: caracter que segueix el contorn
    const lx = Math.cos(LIGHT), ly = Math.sin(LIGHT);
    for (const cell of cells.values()) {
      const rx = cell[0], ry = cell[1];
      let nx = 0, ny = 0;
      if (!cells.has(key(rx + 1, ry))) nx += 0.5;
      if (!cells.has(key(rx - 1, ry))) nx -= 0.5;
      if (!cells.has(key(rx, ry + 1))) ny -= 1;
      if (!cells.has(key(rx, ry - 1))) ny += 1;
      if (nx === 0 && ny === 0) continue;
      const tx = -ny, ty = nx;
      cell[2] = Math.abs(ty) < 0.35 * Math.abs(tx) ? (ny < 0 ? '_' : '-') : dirChar(tx, ty);
      const lit = (nx * lx + ny * ly) / Math.hypot(nx, ny);
      cell[3] = lit > 0.3 ? shade(lerp(cell[3], MOONLIT, 0.62), depth * 1.05) : shade(cell[3], 0.92);
    }
    const out = [...cells.values()];
    if (p > 0.55) { // estams i pistil
      const k = easeOut((p - 0.55) / 0.45);
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3 + 0.3, ln = Le * 0.32 * k, steps = Math.floor(ln * 2) + 1;
        const [ex, ey] = toScreen(Math.cos(a), Math.sin(a));
        const dch = dirChar(ex, -ey), bend = 0.35 * (j % 2 ? 1 : -1);
        let prev = [0, 0];
        for (let i = 1; i <= steps; i++) {
          const u = i / steps, aa = a + bend * u * u;
          const [sx, sy] = toScreen(Math.cos(aa) * ln * u, Math.sin(aa) * ln * u);
          const ch = i > 1 ? dirChar(sx - prev[0], -(sy - prev[1])) : dch;
          prev = [sx, sy];
          if (i < steps) out.push([Math.round(sx), Math.round(sy), ch, shade(STAMEN, (0.6 + 0.35 * u) * depth)]);
        }
        const ax = Math.round(prev[0]), ay = Math.round(prev[1]);
        out.push([ax, ay, '@', shade(WHITE, depth)], [ax - 1, ay, '(', shade(STAMEN, depth)], [ax + 1, ay, ')', shade(STAMEN, depth)]);
      }
      const pl = Le * 0.4 * k;
      for (let i = 1; i < Math.floor(pl * 2); i++) {
        const [sx, sy] = toScreen(0.15 * i / 2, 0.25 * i / 2);
        out.push([Math.round(sx), Math.round(sy), ':', shade(STAMEN, 0.7 * depth)]);
      }
      const [sx, sy] = toScreen(0.15 * pl, 0.25 * pl);
      out.push([Math.round(sx), Math.round(sy), '%', shade(MOONLIT, depth)], [0, 0, 'o', shade(WHITE, depth)]);
    }
    return compile(out);
  }

  function renderLeaf(L, ang, wf, curl, stops, depth) {
    const out = [], R = Math.floor(L) + 2, dch = dirChar(Math.cos(ang), Math.sin(ang));
    for (let ry = -R; ry <= R; ry++) {
      for (let rx = -2 * R; rx <= 2 * R; rx++) {
        const hit = blade(rx / 2, -ry, ang, L, wf, curl, 0);
        if (!hit) continue;
        const [t, s] = hit, a = Math.abs(s), col = grad(stops, 0.1 + 0.9 * t);
        const b = (0.55 + 0.45 * Math.sin(Math.PI * t)) * (1 - 0.4 * a * a);
        if (a > 0.85) out.push([rx, ry, '.', shade(col, 0.45 * depth)]);
        else if (a < 0.08) out.push([rx, ry, dch, shade(col, 0.6 * b * depth)]);
        else {
          const vein = Math.abs(mod(s * Math.max(2, L / 8), 1) - 0.5) < 0.1;
          out.push([rx, ry, BANDS[Math.max(0, Math.min(7, Math.trunc((1 - b) * 8)))], shade(col, b * depth * (vein ? 0.75 : 1))]);
        }
      }
    }
    return compile(out);
  }

  // ------------------------------------------------------------------ caracters i sprites compactes

  const CHARS = [' '];
  const CHIDX = new Map([[' ', 0]]);
  const ci = ch => { if (typeof ch !== 'string' || !ch) ch = ' '; let i = CHIDX.get(ch); if (i === undefined) { i = CHARS.length; CHARS.push(ch); CHIDX.set(ch, i); } return i; };
  // sprite = Int32Array [rx, ry, char, color, ...]
  function compile(cells) {
    const a = new Int32Array(cells.length * 4);
    cells.forEach((c, i) => { a[i * 4] = c[0]; a[i * 4 + 1] = c[1]; a[i * 4 + 2] = ci(c[2]); a[i * 4 + 3] = pack(c[3]); });
    return a;
  }

  const ROT_STEPS = 10, ROT_MAX = 0.10;

  class Lily {
    constructor(bx, by, hx_, hy, L, rng, depth, start, dur, thick = 1, pal = VNAMES) {
      Object.assign(this, { bx, by, hx: hx_, hy, L, depth, start, dur, thick });
      this.stops = VARIANTS[rng.choice(pal)];
      this.rot = rng.uniform(-0.5, 0.5);
      this.squash = rng.uniform(0.75, 1);
      this.curls = Array.from({ length: 6 }, () => rng.uniform(-0.34, 0.34));
      this.lens = Array.from({ length: 6 }, () => rng.uniform(0.9, 1.05));
      this.jit = Array.from({ length: 6 }, () => rng.uniform(-0.12, 0.12));
      this.flex = rng.uniform(0.8, 1.2);
      this.cache = new Map();
      this.stemCols = Array.from({ length: 33 }, (_, i) => pack(shade(grad(STEM, i / 32), depth)));
    }
    p(t) { return clamp((t - this.start) / this.dur); }
    head(wind, t) {
      const w = wind.at(this.hx, t) * this.flex, reach = Math.max(1, (this.by - this.hy) * 0.12);
      return [this.hx + w * reach * 2, this.hy + Math.abs(w) * reach * 0.25, w];
    }
    sprite(p, w) {
      if (p < 1) {
        const ps = Math.floor(p * 16) / 16, key = 'b' + ps;
        let spr = this.cache.get(key);
        if (!spr) { spr = renderLily(this.L, this.rot, this.squash, this.stops, this.depth, this.curls, this.lens, Math.max(ps, 0.03), this.jit); this.cache.set(key, spr); }
        return spr;
      }
      const idx = Math.max(-ROT_STEPS, Math.min(ROT_STEPS, Math.round(-w * ROT_STEPS)));
      let spr = this.cache.get(idx);
      if (!spr) {
        spr = renderLily(this.L, this.rot + idx * ROT_MAX / ROT_STEPS, this.squash, this.stops, this.depth, this.curls, this.lens, 1, this.jit);
        this.cache.set(idx, spr);
      }
      return spr;
    }
    warm() {
      for (let idx = -ROT_STEPS; idx <= ROT_STEPS; idx++) if (!this.cache.has(idx)) { this.sprite(1, -idx / ROT_STEPS); return true; }
      return false;
    }
    draw(cv, wind, t) {
      const g = easeOut(clamp((t - this.start + 1.2) / 1.4));
      if (g <= 0) return;
      const [hxp, hyp, w] = this.head(wind, t), bx = this.bx, by = this.by;
      const cx = bx + (hxp - bx) * 0.1, cy = hyp + (by - hyp) * 0.45;
      const n = Math.floor(Math.abs(by - hyp) * 2 + Math.abs(hxp - bx)) + 4;
      let px = null, py = null;
      for (let i = 0; i <= Math.floor(n * g); i++) {
        const u = i / n;
        const x = (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * cx + u * u * hxp;
        const y = (1 - u) * (1 - u) * by + 2 * (1 - u) * u * cy + u * u * hyp;
        if (px !== null) {
          const ch = ci(dirChar((x - px) / 2, -(y - py))), col = this.stemCols[Math.min(32, Math.floor(u * 32))];
          for (let k = 0; k < this.thick; k++) cv.put(Math.round(x) + k, Math.round(y), ch, col);
        }
        px = x; py = y;
      }
      const p = this.p(t);
      if (p > 0) cv.blit(Math.round(hxp), Math.round(hyp), this.sprite(p, w));
    }
  }

  class BigLeaf {
    constructor(bx, by, ang, L, wf, curl, depth, rng) {
      Object.assign(this, { bx, by, ang, L, wf, curl, depth });
      this.flex = rng.uniform(0.7, 1.2);
      this.cache = new Map();
    }
    warm() {
      for (let idx = -ROT_STEPS; idx <= ROT_STEPS; idx++) {
        const key = idx * 100 + 10;
        if (!this.cache.has(key)) { this.cache.set(key, renderLeaf(this.L, this.ang + idx * 0.12 / ROT_STEPS, this.wf, this.curl, LEAF, this.depth)); return true; }
      }
      return false;
    }
    draw(cv, wind, t, grow) {
      if (grow <= 0) return;
      const w = wind.at(this.bx, t) * this.flex;
      const idx = Math.max(-ROT_STEPS, Math.min(ROT_STEPS, Math.round(-w * ROT_STEPS)));
      const key = idx * 100 + Math.round(grow * 10);
      let spr = this.cache.get(key);
      if (!spr) {
        spr = renderLeaf(this.L * easeOut(grow), this.ang + idx * 0.12 / ROT_STEPS, this.wf, this.curl, LEAF, this.depth);
        if (grow >= 1) this.cache.set(key, spr);
      }
      cv.blit(this.bx, this.by, spr);
    }
  }

  function drawDaisy(cv, cx, cy, R, rot, stops, depth) {
    for (let y = Math.floor(cy - R) - 1; y <= Math.floor(cy + R) + 1; y++) {
      for (let x = Math.floor(cx - 2 * R) - 2; x <= Math.floor(cx + 2 * R) + 2; x++) {
        const dx = (x - cx) / 2, dy = cy - y, r = Math.hypot(dx, dy);
        if (r > R) continue;
        const a = Math.atan2(dy, dx), b = R * (0.3 + 0.7 * Math.pow(Math.abs(Math.cos(4 * (a + rot))), 0.6));
        if (r > b) continue;
        if (r < R * 0.28) cv.put(x, y, ci(r < R * 0.16 ? '@' : 'o'), pack(shade(WHITE, depth)));
        else {
          const q = r / b;
          cv.put(x, y, ci(dirChar(Math.cos(a), Math.sin(a))), pack(shade(grad(stops, q), depth * (1.1 - 0.4 * q))));
        }
      }
    }
  }

  // ------------------------------------------------------------------ graella

  const NONE = -1;
  class Grid {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.ch = new Uint16Array(w * h);
      this.fg = new Int32Array(w * h).fill(NONE);
      this.bg = new Int32Array(w * h).fill(NONE);
    }
    put(x, y, c, fg, bg) {
      if (x >= 0 && x < this.w && y >= 0 && y < this.h) {
        const i = y * this.w + x;
        this.ch[i] = c; this.fg[i] = fg;
        if (bg !== undefined) this.bg[i] = bg;
      }
    }
    blit(ox, oy, spr) {
      const w = this.w, h = this.h, CH = this.ch, FG = this.fg;
      for (let k = 0; k < spr.length; k += 4) {
        const x = ox + spr[k], y = oy + spr[k + 1];
        if (x >= 0 && x < w && y >= 0 && y < h) { const i = y * w + x; CH[i] = spr[k + 2]; FG[i] = spr[k + 3]; }
      }
    }
  }

  // ------------------------------------------------------------------ camp

  class Field {
    constructor(W, H, rng) {
      Object.assign(this, { W, H, rng });
      this.top = 0; this.bot = H;
      this.hz = Math.floor(H * 0.40);
      const hz = this.hz, bot = this.bot, S = Math.min(bot, W / 2.2), skyH = hz;
      // lluna emergent per la vora dreta
      const mr = Math.max(5, Math.min(skyH * 0.42, W / 7));
      const mx = Math.floor(W - 1 - mr * rng.uniform(0.25, 0.55)), my = Math.floor(1 + skyH * 0.49);
      this.moon = [mx, my, mr];
      this.moonCells = renderMoon(mr, rng);
      LIGHT = Math.atan2(bot - my, (mx - W / 2) / 2);
      // halo
      this.halo = [];
      const Rh = mr * 2.6;
      for (let y = Math.max(0, Math.floor(my - Rh)); y < Math.min(hz, Math.floor(my + Rh) + 1); y++) {
        for (let x = Math.max(1, Math.floor(mx - 2 * Rh)); x < Math.min(W - 1, Math.floor(mx + 2 * Rh) + 1); x++) {
          const d = Math.hypot((x - mx) / 2, y - my) / mr;
          if (d >= 1 && d < 2.6) {
            const k = Math.exp(-(d - 1) * 2.2), bgc = lerp(BG, HALO, k).map(v => v | 0);
            const step = d < 1.35 ? 2 : d < 1.8 ? 4 : 6;
            let ch = ' ', fg = null;
            if (x % step === 0 && y % 2 === 0 && h32(x, y) % 3) { ch = d < 1.5 ? '·' : '.'; fg = grad([hx('#0c1a3a'), hx('#5b8fe0')], k); }
            this.halo.push([x, y, ch, fg, bgc]);
          }
        }
      }
      // nuvols
      this.clouds = [];
      for (let c = 0; c < 3; c++) {
        const rows = [];
        for (let j = 0, nr = rng.randint(2, 4); j < nr; j++) rows.push([j, rng.uniform(-8, 8), rng.uniform(mr * 2, mr * 4.5)]);
        this.clouds.push([rng.uniform(0, W), my + rng.uniform(-mr * 0.8, mr * 0.9), rng.uniform(0.6, 1.6), rows]);
      }
      this.cloudCols = Array.from({ length: 33 }, (_, i) => pack(grad([hx('#0f1d3d'), hx('#28467f'), hx('#7f9fd6')], 0.25 + 0.75 * i / 32)));
      // estrelles
      this.stars = [];
      for (let i = 0, n = Math.floor(W * skyH / 45); i < n; i++) {
        const x = rng.randint(2, W - 3), y = rng.randint(0, Math.max(0, hz - 3));
        if (Math.hypot((x - mx) / 2, y - my) < mr * 2) continue;
        const r = rng.random();
        this.stars.push([x, y, rng.uniform(0, 6.28), rng.uniform(0.4, 1.6), r < 0.025 ? 2 : r < 0.25 ? 1 : 0]);
      }
      // turons i pinets
      this.hills = Array.from({ length: W }, (_, x) => hz - Math.floor(1.6 + 1.4 * Math.sin(x * 0.035 + 1) + 0.9 * Math.sin(x * 0.11)));
      this.pines = [];
      for (let x = rng.randint(1, 6); x < W - 2; x += rng.random() < 0.7 ? rng.randint(2, 9) : rng.randint(12, 30))
        this.pines.push([x, rng.randint(2, 3 + Math.floor(S / 40))]);
      // cuques de llum
      this.flies = Array.from({ length: Math.max(10, Math.floor(W / 10)) }, () =>
        [rng.uniform(2, W - 3), rng.uniform(hz + 1, bot - 3), rng.uniform(0, 6.28), rng.uniform(0.6, 1.4)]);
      // flors llunyanes
      this.dots = [];
      for (let i = 0, n = Math.floor(W * (bot - hz) / 14); i < n; i++) {
        const y = rng.randint(hz, bot - 1), f = (y - hz) / Math.max(1, bot - hz);
        if (f < 0.55) this.dots.push([rng.randint(1, W - 2), y, ci(rng.choice(['.', ',', '*', 'o'])),
          pack(shade(VARIANTS[rng.choice(VNAMES)][1], 0.25 + 0.45 * f)), f]);
      }
      // herba
      this.grass = [];
      for (let i = 0, n = Math.floor(W * (bot - hz) * 0.24); i < n; i++) {
        const y = rng.randint(hz, bot - 1), f = (y - hz) / Math.max(1, bot - hz), col = shade(grad(GRASS, f), 0.8);
        this.grass.push([rng.randint(1, W - 2), y, 1 + Math.floor(f * 3.5 * Math.max(1, S / 60) * rng.random()), f,
          pack(col), pack(shade(lerp(col, MOONLIT, 0.35), 1))]);
      }
      this.grass.sort((a, b) => a[1] - b[1]);
      // margarides
      this.daisies = [];
      for (let i = 0, n = Math.max(6, Math.floor(W / 9)); i < n; i++) {
        const f = rng.uniform(0.15, 0.6), y = Math.floor(hz + f * (bot - hz)), h = Math.floor(1 + f * 6);
        this.daisies.push([rng.randint(3, W - 4), y, h, 0.8 + f * 2.2, rng.choice(VNAMES), 0.3 + f * 0.45, rng.uniform(0, 6)]);
      }
      this.daisies.sort((a, b) => a[1] - b[1]);
      // lliris del pla mitja
      this.mids = [];
      const nMid = Math.max(5, Math.floor(W / 22));
      for (let i = 0; i < nMid; i++) {
        const f = rng.uniform(0.35, 0.7), by = Math.floor(hz + f * (bot - hz));
        const x = Math.floor((i + 0.5) * W / nMid + rng.uniform(-6, 6)), h = Math.floor(S * (0.10 + 0.08 * f));
        this.mids.push(new Lily(x, by, x + rng.randint(-3, 3), by - h, S * (0.04 + 0.03 * f), rng, 0.32 + 0.22 * f, 0.6 + rng.uniform(0, 2.5), 1.8));
      }
      this.mids.sort((a, b) => a.by - b.by);
      // primer pla: un protagonista gran i sencer, dos acompanyants i un quart a la vora
      this.fronts = [];
      const span = bot, portrait = W / 2 < H;   // una columna fa mitja fila d'ample
      let Lmain, layout;
      if (portrait) {   // mobil: el protagonista al mig, els acompanyants per sota a banda i banda
        Lmain = Math.min(span * 0.24, W * 0.22);
        layout = [
          [0.5 + rng.uniform(-0.04, 0.04), 1.0, 0.44, 1.28, ['ice', 'white', 'sky']],
          [0.16, 0.74, 0.24, 1.16, ['sky', 'royal', 'ice']],
          [0.84, 0.70, 0.30, 1.12, ['royal', 'sky', 'white']],
          [rng.choice([0.1, 0.9]), 0.55, 0.58, 0.95, ['navy', 'royal', 'sky']],
        ];
      } else {
        Lmain = Math.min(span * 0.36, W * 0.13);
        const cxMain = mx / W > 0.6 ? rng.uniform(0.38, 0.5) : rng.uniform(0.5, 0.62);
        layout = [
          [cxMain, 1.0, 0.50, 1.28, ['ice', 'white', 'sky']],
          [cxMain - rng.uniform(0.27, 0.32), 0.78, 0.40, 1.16, ['sky', 'royal', 'ice']],
          [cxMain + rng.uniform(0.27, 0.33), 0.74, 0.36, 1.12, ['royal', 'sky', 'white']],
          [rng.choice([0.05, 0.95]), 0.62, 0.22, 1.02, ['navy', 'royal', 'sky']],
        ];
      }
      layout.forEach(([fx, fl, fh, dp, pal], i) => {
        const L = Lmain * fl, x = Math.floor(W * fx + rng.uniform(-3, 3)), hy = Math.floor(bot - span * fh);
        const lily = new Lily(x + rng.randint(-10, 10), bot + 6, x, hy, L, rng, dp, 2.2 + i * 0.9, 3.0, Math.max(2, Math.floor(L / 14)), pal);
        lily.squash = rng.uniform(0.85, 1);
        this.fronts.push(lily);
      });
      this.fronts.reverse();
      // fulles grans (darrere de les flors)
      this.leaves = [];
      for (let i = 0, n = Math.max(4, Math.floor(W / 30)); i < n; i++) {
        const ang = rng.uniform(55, 125) * Math.PI / 180;
        this.leaves.push(new BigLeaf(rng.randint(2, W - 3), bot + 1, ang, S * rng.uniform(0.25, 0.42), rng.uniform(0.07, 0.1),
          rng.uniform(-0.12, 0.12), rng.uniform(0.38, 0.52), rng));
      }
      this.parts = [];
      this.wind = new Wind();
      this.static = null;
      this.wcol = new Float32Array(W + 5);
      this.stemCol = this.daisies.map(d => pack(shade(STEM[1], d[5])));
    }

    update(t, dt) {
      const rng = this.rng, W = this.W, w = this.wind.at(W / 2, t);
      if (rng.random() < (0.8 + 1.5 * Math.abs(w)) * dt * (W / 100) && this.parts.length < 90)
        this.parts.push([w > 0 ? rng.uniform(-5, W * 0.3) : rng.uniform(W * 0.7, W + 5), rng.uniform(2, this.bot - 2),
          rng.uniform(0.5, 1.5), rng.uniform(-0.4, 0.3), rng.uniform(4, 9), 0, rng.random() < 0.3]);
      this.parts = this.parts.filter(q => {
        q[0] += this.wind.at(q[0], t) * 14 * q[2] * dt;
        q[1] += (q[3] + 0.4 * Math.sin(t * 2 + q[2] * 5)) * dt;
        q[5] += dt;
        return q[5] < q[4] && q[0] > -6 && q[0] < W + 6 && q[1] >= 0 && q[1] < this.bot;
      });
      for (const f of this.flies) {
        f[0] += Math.sin(t * 0.7 * f[3] + f[2]) * dt * 2.2 + this.wind.at(f[0], t) * dt * 1.5;
        f[1] += Math.cos(t * 0.5 * f[3] + f[2] * 2) * dt * 0.9;
        f[0] = Math.min(W - 3, Math.max(2, f[0]));
        f[1] = Math.min(this.bot - 3, Math.max(this.hz + 1, f[1]));
      }
      // una sola feina pesada per fotograma: precalcular posicions de gir
      let done = false;
      for (const l of [...this.fronts, ...this.mids]) if (l.p(t) >= 1 && l.warm()) { done = true; break; }
      if (!done && t > 4) for (const lf of this.leaves) if (lf.warm()) break;
    }

    drawStatic(g) {
      const W = this.W, hz = this.hz;
      for (let y = 0; y < hz; y++) if (y % 3 === 0) {
        const col = pack(shade(grad(SKY, y / Math.max(1, hz)), 1.9));
        for (let x = 3; x < W - 1; x += 6) g.put(x, y, ci('·'), col);
      }
      const [mx, my] = this.moon;
      for (const [x, y, ch, fg, bgc] of this.halo) g.put(x, y, ci(ch), fg ? pack(fg) : NONE, pack(bgc));
      for (const [rx, ry, ch, col] of this.moonCells) g.put(mx + rx, my + ry, ci(ch), pack(col));
      const hillC = pack(hx('#162a52'));
      for (let x = 1; x < W - 1; x++)
        for (let y = this.hills[x]; y <= hz; y++) g.put(x, y, ci(y === this.hills[x] ? '_' : h32(x, y) % 5 === 0 ? '.' : ' '), hillC);
      const pine = hx('#1b3263'), pc = pack(pine), pd = pack(shade(pine, 0.8));
      for (const [x, h] of this.pines) {
        const base = this.hills[x];
        for (let k = 0; k < h; k++) {
          const y = base - h + k;
          if (k === 0) { g.put(x, y, ci('^'), pc); continue; }
          const w = (k + 1) >> 1;
          g.put(x - w, y, ci('/'), pc);
          for (let i = -w + 1; i < w; i++) g.put(x + i, y, ci(i === 0 ? '#' : '^'), pd);
          g.put(x + w, y, ci('\\'), pc);
        }
      }
    }

    draw(g, t) {
      const W = this.W, hz = this.hz, wind = this.wind, wcol = this.wcol;
      for (let x = -2; x < W + 3; x++) wcol[x + 2] = wind.at(x, t);
      if (!this.static) {
        const s = new Grid(W, this.H);
        this.drawStatic(s);
        this.static = s;
      }
      const n = W * (hz + 1);
      g.ch.set(this.static.ch.subarray(0, n)); g.fg.set(this.static.fg.subarray(0, n)); g.bg.set(this.static.bg.subarray(0, n));
      const [mx, my, mr] = this.moon;
      // estrelles
      const dotC = hx('#3a5488'), s0 = hx('#2a3a5c'), s1 = hx('#9cc2ff'), b0 = hx('#5b8fe0');
      for (const [x, y, ph, sp, kind] of this.stars) {
        const v = 0.5 + 0.5 * Math.sin(t * sp + ph);
        if (kind === 0) { if (v > 0.35) g.put(x, y, ci('.'), pack(shade(dotC, 0.6 + 0.5 * v))); }
        else if (kind === 1) g.put(x, y, ci(v < 0.8 ? '·' : '+'), pack(grad([s0, s1], v)));
        else {
          const col = grad([b0, WHITE], v);
          g.put(x, y, ci(v > 0.5 ? '*' : '+'), pack(col));
          if (v > 0.55) {
            const dim = pack(shade(col, 0.55));
            g.put(x - 1, y, ci('-'), dim); g.put(x + 1, y, ci('-'), dim);
            if (v > 0.8) {
              const far = pack(shade(col, 0.3));
              g.put(x - 2, y, ci('-'), far); g.put(x + 2, y, ci('-'), far);
              g.put(x, y - 1, ci('|'), dim); g.put(x, y + 1, ci('|'), dim);
            }
          }
        }
      }
      // nuvols davant la lluna
      const tilde = ci('~'), dash = ci('-');
      for (const [cx0, cy, sp, rows] of this.clouds) {
        const spanW = W + mr * 8, cx = mod(cx0 + t * sp, spanW) - mr * 4;
        for (const [j, off, ln] of rows) {
          const y = Math.floor(cy + j);
          for (let i = 0; i < Math.floor(ln); i++) {
            const x = Math.floor(cx + off + i);
            if (x < 1 || x >= W - 1 || y < 0 || y >= hz) continue;
            const e = Math.min(i, ln - i) / Math.max(1, ln * 0.5);
            if (h32(x, y) % 5 > 3 * e + 1) continue;
            const d = Math.hypot((x - mx) / 2, y - my) / mr;
            if (d < 1 && h32(x, y) % 3 === 0) continue;
            g.put(x, y, e > 0.5 ? tilde : dash, this.cloudCols[Math.floor(clamp(1.6 - d) * 32)]);
          }
        }
      }
      // ratxes de vent
      const streak = pack(hx('#16274a'));
      for (let k = 0; k < 3; k++) {
        const y = 2 + mod(k * 7 + Math.floor(t * 0.5), Math.max(3, hz - 3));
        let x0 = Math.floor(mod(t * 18 * (1 + k * 0.4) + k * 53, W + 40)) - 20;
        if (wind.at(x0, t) < 0) x0 = W - x0;
        for (let i = 0, len = Math.floor(8 + 6 * Math.abs(wind.at(x0, t))); i < len; i++) g.put(x0 + i, y, i % 4 === 0 ? tilde : dash, streak);
      }
      // flors llunyanes
      for (const [x, y, ch, col, f] of this.dots) g.put(x + Math.round(wcol[x + 2] * f * 1.2), y, ch, col);
      // herba inclinada pel vent
      const CH = g.ch, FG = g.fg, cSl = ci('/'), cBs = ci('\\'), cBar = ci('|'), cCom = ci(',');
      for (const [x, y, h, , col, tip] of this.grass) {
        const w = wcol[x + 2];
        for (let k = 0; k < h; k++) {
          const lean = w * (k + 1) / h;
          const xx = x + Math.floor(lean * k * 0.8 + 0.5), yy = y - k;
          if (xx >= 0 && xx < W && yy >= 0 && yy < this.H) {
            const i = yy * W + xx;
            CH[i] = lean > 0.35 ? cSl : lean < -0.35 ? cBs : k ? cBar : cCom;
            FG[i] = k === h - 1 && h > 2 ? tip : col;
          }
        }
      }
      // margarides
      this.daisies.forEach(([x, y, h, R, v, d, ph], i) => {
        const w = wcol[x + 2], tx = x + Math.round(w * h * 0.5);
        for (let k = 1; k <= h; k++) g.put(x + Math.round(w * k * 0.5 * k / h), y - k, cBar, this.stemCol[i]);
        const gr = easeOut(clamp((t - 0.5 - ph * 0.3) / 1.5));
        if (gr > 0) drawDaisy(g, tx, y - h, R * gr, ph + w * 0.3, VARIANTS[v], d);
      });
      // cuques de llum
      const fA = hx('#2f7cf6'), fB = hx('#e2f0ff');
      for (const [fx, fy, ph, sp] of this.flies) {
        const v = 0.5 + 0.5 * Math.sin(t * 2.2 * sp + ph);
        if (v < 0.35) continue;
        const x = Math.floor(fx), y = Math.floor(fy), core = grad([fA, fB], v);
        g.put(x, y, ci(v > 0.75 ? '*' : '+'), pack(core));
        if (v > 0.6) { const hc = pack(shade(core, 0.4)); g.put(x - 1, y, ci('.'), hc); g.put(x + 1, y, ci('.'), hc); }
      }
      for (const l of this.mids) l.draw(g, wind, t);
      const grow = easeOut(clamp((t - 1.5) / 2));
      for (const lf of this.leaves) lf.draw(g, wind, t, grow);
      for (const l of this.fronts) l.draw(g, wind, t);
      // petals i pol·len que vola el vent
      for (const q of this.parts) {
        const k = q[5] / q[4];
        if (q[6]) g.put(Math.floor(q[0]), Math.floor(q[1]), Math.floor(t * 4 + q[2] * 9) % 2 ? tilde : dash, pack(grad(VARIANTS.ice, 0.6 - 0.4 * k)));
        else g.put(Math.floor(q[0]), Math.floor(q[1]), ci(k < 0.3 ? '*' : k < 0.6 ? '+' : '.'), pack(grad(SPARK, k)));
      }
    }
  }

  // ------------------------------------------------------------------ pintor (canvas)

  const CELL_OPT = opt('cell', null);
  const cellFor = w => (CELL_OPT ? parseFloat(CELL_OPT) : w < 700 ? 3 : 3.5);
  const FPS = parseFloat(opt('fps', window.innerWidth < 700 ? '24' : '30'));   // al mobil, menys bateria
  const SEED = opt('seed', null);
  const FONT = '"JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
  const FONT_NAME = 'JetBrains Mono';
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'flora-bg';
  const target = opt('target', null) ? document.querySelector(opt('target', null)) : null;
  Object.assign(canvas.style, target
    ? { position: 'absolute', inset: '0', width: '100%', height: '100%' }
    : { position: 'fixed', inset: '0', width: '100vw', height: '100vh' });
  Object.assign(canvas.style, { zIndex: opt('z', '0'), pointerEvents: 'none', opacity: opt('opacity', '1'), background: '#060a14' });
  const ONLY = opt('onlyTheme', null);
  const themeOk = () => !ONLY || document.documentElement.dataset.theme === ONLY;
  const ctx = canvas.getContext('2d', { alpha: false });

  const styleCache = new Map();
  const css = c => { let s = styleCache.get(c); if (!s) { s = '#' + (c >>> 0).toString(16).padStart(6, '0'); styleCache.set(c, s); } return s; };
  const BGP = pack(BG);

  let W = 0, H = 0, cw = 0, chh = 0, field = null, grid = null, prevCh = null, prevFg = null, prevBg = null;
  let t = 0, last = 0, running = false, raf = 0, seedN = SEED !== null ? parseInt(SEED, 10) : (Math.random() * 1e9) | 0;

  function setup() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = target ? target.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    // cel·les alineades a pixels de dispositiu: res de costures entre caracters
    cw = Math.max(2, Math.round(cellFor(rect.width) * dpr));
    chh = cw * 2;
    canvas.width = Math.ceil(rect.width * dpr);
    canvas.height = Math.ceil(rect.height * dpr);
    W = Math.max(40, Math.ceil(canvas.width / cw));
    H = Math.max(20, Math.ceil(canvas.height / chh));
    // l'avanc de JetBrains Mono es 0.6em: amb 0.83*alçada el glif omple la cel·la sense solapar-se
    ctx.font = `${Math.round(chh * 0.83)}px ${FONT}`;
    if ('fontKerning' in ctx) ctx.fontKerning = 'none';
    if ('textRendering' in ctx) ctx.textRendering = 'geometricPrecision';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = css(BGP);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    field = new Field(W, H, RNG(seedN));
    grid = new Grid(W, H);
    prevCh = null;
    t = reduceMotion ? 9 : 0;
    if (reduceMotion) for (let k = 0; k < 9 * 20; k++) field.update(k / 20, 1 / 20);
  }

  function paint() {
    const N = W * H, ch = grid.ch, fg = grid.fg, bg = grid.bg;
    const first = prevCh === null;
    // 1) fons de les cel·les que han canviat
    const byFg = new Map();
    ctx.fillStyle = css(BGP);
    let curBg = BGP;
    for (let i = 0; i < N; i++) {
      const c = ch[i], f = c ? fg[i] : NONE, b = bg[i] === NONE ? BGP : bg[i];
      if (!first && prevCh[i] === c && prevFg[i] === f && prevBg[i] === b) continue;
      const x = (i % W) * cw, y = ((i / W) | 0) * chh;
      if (b !== curBg) { ctx.fillStyle = css(b); curBg = b; }
      ctx.fillRect(x, y, cw, chh);
      if (c && f !== NONE) { let a = byFg.get(f); if (!a) byFg.set(f, a = []); a.push(i); }
    }
    // 2) caracters agrupats per color (molts menys canvis d'estil)
    for (const [f, list] of byFg) {
      ctx.fillStyle = css(f);
      for (const i of list) ctx.fillText(CHARS[ch[i]], (i % W) * cw + cw / 2, ((i / W) | 0) * chh + chh / 2);
    }
    if (first) { prevCh = new Uint16Array(N); prevFg = new Int32Array(N); prevBg = new Int32Array(N); }
    for (let i = 0; i < N; i++) {
      const c = ch[i];
      prevCh[i] = c; prevFg[i] = c ? fg[i] : NONE; prevBg[i] = bg[i] === NONE ? BGP : bg[i];
    }
  }

  function frame() {
    grid.ch.fill(0); grid.fg.fill(NONE); grid.bg.fill(NONE);
    field.draw(grid, t);
    paint();
  }

  function loop(now) {
    raf = 0;
    if (!running) return;
    const minDt = 1000 / FPS;
    if (now - last >= minDt - 1) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      const a = performance.now();
      field.update(t, dt);
      frame();
      stats.frames++; stats.ms += performance.now() - a; stats.max = Math.max(stats.max, performance.now() - a);
    }
    raf = requestAnimationFrame(loop);
  }

  let started = false;
  function show() {
    const on = themeOk();
    canvas.style.display = on ? 'block' : 'none';
    if (!on) { running = false; return; }
    if (!started) { started = true; setup(); frame(); }
    if (reduceMotion || document.hidden) return;
    if (!running || !raf) { running = true; last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  }
  function start() {
    (target || document.body).prepend(canvas);
    show();
    if (ONLY) new MutationObserver(show).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  const stats = { frames: 0, ms: 0, max: 0 };
  let rt = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (started) { setup(); frame(); } }, 200);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; }
    else show();
  });

  window.floraBg = {
    stats,
    get size() { return { cols: W, rows: H }; },
    replant() { seedN = (Math.random() * 1e9) | 0; if (started) { setup(); frame(); } },
    pause() { running = false; },
    resume() { show(); },
  };

  // espera la font real abans de pintar (si no, el canvas faria servir una font de reserva)
  const go = () => {
    if (!document.fonts || !document.fonts.load) return start();
    const f = Promise.all([document.fonts.load('12px "' + FONT_NAME + '"'), document.fonts.load('12px "' + FONT_NAME + '"', '·')]);
    const guard = new Promise(r => setTimeout(r, 2500));   // sense xarxa: no bloquejar
    Promise.race([f, guard]).catch(() => {}).then(() => document.fonts.ready).then(start, start);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
