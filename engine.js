'use strict';
// Efektový engine: z 26 DMX kanálov (riadiaca fixture v Titane) počíta RGBW pre všetky pixely.

const FX = ['Chase', 'Vlna', 'Dúha', 'Iskry', 'Oheň', 'Meteor', 'Bloky', 'Plazma', 'Prelínanie'];
const SLOT = Math.floor(256 / FX.length); // 28 DMX hodnôt na efekt
const WSM = ['Vypnuté', 'Sync', 'Random pixely', 'Random segmenty', 'Random lišty'];
const DIRS = ['Zľava doprava', 'Sprava doľava', 'Od stredu von', 'Zvonku do stredu'];

// k: kľúč, n: názov, r: rozsah pre Personality Builder, d: predvolená hodnota v manuálnom režime
const CHANNELS = [
  { k: 'dim', n: 'Dimmer', r: '0–255', d: 255 },
  { k: 'mR', n: 'Master R', r: '0–255', d: 255 },
  { k: 'mG', n: 'Master G', r: '0–255', d: 255 },
  { k: 'mB', n: 'Master B', r: '0–255', d: 255 },
  { k: 'mW', n: 'Master W', r: '0–255', d: 255 },
  { k: 'strobe', n: 'Strobo celé', r: '0 vyp., 1–255 = 1–19 Hz', d: 0 },
  { k: 'fx', n: 'Efekt', r: FX.map((f, i) => `${i * SLOT}–${i === FX.length - 1 ? 255 : i * SLOT + SLOT - 1} ${f}`).join(', '), d: SLOT },
  { k: 'bpm', n: 'Tempo', r: '0–255 = 10–240 BPM (1 cyklus = 1 takt)', d: 122 },
  { k: 'size', n: 'Veľkosť', r: '0–255', d: 80 },
  { k: 'phase', n: 'Fáza medzi lištami', r: '0–255 = 0–360°', d: 40 },
  { k: 'dir', n: 'Smer', r: DIRS.map((d, i) => `${i * 64}–${i * 64 + 63} ${d}`).join(', '), d: 0 },
  { k: 'wings', n: 'Wings', r: '0–255 = 1–8 (po 32)', d: 0 },
  { k: 'blocks', n: 'Blocks', r: '0–255 = 1–32 px', d: 0 },
  { k: 'c1r', n: 'Farba 1 R', r: '0–255', d: 255 },
  { k: 'c1g', n: 'Farba 1 G', r: '0–255', d: 31 },
  { k: 'c1b', n: 'Farba 1 B', r: '0–255', d: 75 },
  { k: 'c2r', n: 'Farba 2 R', r: '0–255', d: 10 },
  { k: 'c2g', n: 'Farba 2 G', r: '0–255', d: 28 },
  { k: 'c2b', n: 'Farba 2 B', r: '0–255', d: 255 },
  { k: 'spark', n: 'Iskry navrch (W)', r: '0–255', d: 0 },
  { k: 'wx', n: 'W z farby', r: '0–255', d: 0 },
  { k: 'blind', n: 'Blinder', r: '0–255', d: 0 },
  { k: 'wsm', n: 'W strobo režim', r: WSM.map((m, i) => `${i * 51}–${i === 4 ? 255 : i * 51 + 50} ${m}`).join(', '), d: 0 },
  { k: 'wsr', n: 'W strobo rýchlosť', r: '0–255 = 1–25 Hz', d: 110 },
  { k: 'wsi', n: 'W strobo intenzita', r: '0–255', d: 255 },
  { k: 'wsd', n: 'W random hustota', r: '0–255', d: 50 },
];

const fract = x => x - Math.floor(x);
const hash = (a, b) => fract(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);
const noise = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hsv = (h, s, v) => { const f = n => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)]; };

// DMX hodnoty -> stav efektu
function decode(v) {
  const g = i => (v[i] || 0);
  return {
    dim: g(0) / 255, mR: g(1) / 255, mG: g(2) / 255, mB: g(3) / 255, mW: g(4) / 255,
    strobe: g(5),
    fx: Math.min(FX.length - 1, Math.floor(g(6) / SLOT)),
    bpm: 10 + g(7) * 230 / 255,
    size: Math.max(1, g(8)) / 255,
    phase: g(9) / 255,
    dir: Math.min(3, g(10) >> 6),
    wings: 1 + (g(11) >> 5),
    blocks: 1 + Math.floor(g(12) * 31 / 255),
    c1: [g(13) / 255, g(14) / 255, g(15) / 255],
    c2: [g(16) / 255, g(17) / 255, g(18) / 255],
    spark: g(19) / 255, wx: g(20) / 255, blind: g(21) / 255,
    wsm: Math.min(4, Math.floor(g(22) / 51)),
    wsr: g(23) / 255, wsi: g(24) / 255, wsd: g(25) / 255,
  };
}

// Jeden pixel -> [r,g,b,w] 0..1 (pred mastrami a dimmerom)
function pixel(S, i, n, li, T, t, time) {
  const sz = S.size, C1 = S.c1, C2 = S.c2;
  const k = Math.floor(i / S.blocks) * S.blocks;
  const x = n > 1 ? k / (n - 1) : 0;
  const wg = S.wings; const seg = Math.min(wg - 1, Math.floor(x * wg)); let xx = x * wg - seg; if (seg % 2) xx = 1 - xx;
  if (S.dir === 1) xx = 1 - xx; else if (S.dir === 2) xx = Math.abs(xx - .5) * 2; else if (S.dir === 3) xx = 1 - Math.abs(xx - .5) * 2;
  t += li * S.phase;
  let c, v;
  switch (S.fx) {
    case 0: { const d = fract(xx - t); v = d < sz * .5 ? 1 - d / (sz * .5) : 0; c = mix(C2, C1, v); break; }
    case 1: { v = .5 + .5 * Math.sin(2 * Math.PI * (xx / (sz * 1.2 + .05) - t)); c = mix(C2, C1, v); break; }
    case 2: { c = hsv(fract(xx / (sz * 1.5 + .05) - t), 1, 1); break; }
    case 3: {
      const cyc = T * (.5 + sz * 2) + hash(k, li + 1); const nn = Math.floor(cyc), f = cyc - nn;
      v = hash(k * 7.13 + nn, li * 3.7) < .35 ? Math.pow(1 - f, 3) : 0; c = mix(C2, C1, v); if (v > .85) c = mix(c, [1, 1, 1], (v - .85) * 6); break;
    }
    case 4: {
      let h = noise(xx * (6 + sz * 10) - time * 2.2, li * 11) * .6 + noise(xx * 28 - time * 5.5, li * 11 + 5) * .4;
      h = Math.min(1, Math.pow(h, 1.6) * 1.7 * (.55 + .45 * noise(time * 1.3, li)));
      c = h < .5 ? mix(C2, C1, h * 2) : mix(C1, [1, .85, .35], (h - .5) * 2); break;
    }
    case 5: {
      const ph = fract(t * .5), pos = 1 - Math.abs(ph * 2 - 1), go = ph < .5; const d = go ? pos - xx : xx - pos;
      v = d < 0 ? Math.max(0, 1 + d * 80) : Math.exp(-d / (sz * .35 + .01)); c = mix(C2, C1, v); if (d >= 0 && d < .012) c = mix(c, [1, 1, 1], .7); break;
    }
    case 6: { const b = Math.floor(xx / (sz * .5 + .02)); v = (b + Math.floor(t * 4)) % 2 ? 1 : 0; c = mix(C2, C1, v); break; }
    case 7: { v = noise(xx / (sz * .6 + .04) + t * 2, li * 5) * .65 + noise(xx * 3 - t * 3, li * 5 + 9) * .35; v = .5 + .5 * Math.sin(v * 9); c = mix(C2, C1, v); break; }
    default: { v = 1 - Math.abs(2 * fract(xx - t) - 1); c = mix(C2, C1, v); }
  }
  let r = c[0], g = c[1], b = c[2], w = 0;
  if (S.wx > 0) { const m = Math.min(r, g, b) * S.wx; r -= m; g -= m; b -= m; w = m; }
  if (S.spark > 0) {
    const cyc = time * 6 + hash(i, li * 13); const nn = Math.floor(cyc);
    if (hash(i * 3.1 + nn, li + .5) < S.spark * .18) w = Math.max(w, Math.pow(1 - (cyc - nn), 2));
  }
  w = Math.max(w, S.blind);
  if (S.wsm > 0) {
    const rate = 1 + S.wsr * 24, ph = time * rate, slot = Math.floor(ph), on = ph - slot < .3;
    if (S.wsm === 1) { if (on) w = Math.max(w, S.wsi); }
    else {
      const unit = S.wsm === 2 ? i : S.wsm === 3 ? Math.floor(i / 8) : 0;
      if (on && hash(unit * 1.7 + li * 311 + .3, slot * .913) < .03 + S.wsd * .6) w = Math.max(w, S.wsi);
    }
  }
  return [r, g, b, w];
}

// cfg: { lines, pixels, mode:'RGB'|'RGBW', order:'RGBW'|'GRBW'|..., gamma }
// Vracia render(values, time) -> { universes: Buffer[], preview: Uint8Array (RGBW kanonicky) }
function makeRenderer(cfg) {
  const ch = cfg.mode === 'RGB' ? 3 : 4;
  const order = [...cfg.order.slice(0, ch)].map(c => 'RGBW'.indexOf(c));
  const lut = new Uint8Array(1024);
  for (let i = 0; i < 1024; i++) lut[i] = Math.round(Math.pow(i / 1023, cfg.gamma || 1) * 255);
  const q = x => lut[Math.max(0, Math.min(1023, Math.round(x * 1023)))];
  const universes = Array.from({ length: cfg.lines }, () => Buffer.alloc(Math.min(512, cfg.pixels * ch)));
  const preview = new Uint8Array(cfg.lines * cfg.pixels * 4);
  const px = new Array(4);
  return function render(values, time) {
    const S = decode(values);
    const T = time * S.bpm / 60, t = T / 4;
    const gate = S.strobe > 0 ? (fract(time * (1 + S.strobe / 255 * 18)) < .35 ? 1 : 0) : 1;
    const dim = S.dim * gate;
    const n = cfg.pixels;
    for (let li = 0; li < cfg.lines; li++) {
      const buf = universes[li];
      for (let i = 0; i < n; i++) {
        const c = pixel(S, i, n, li, T, t, time);
        let r = c[0] * S.mR * dim, g = c[1] * S.mG * dim, b = c[2] * S.mB * dim, w = c[3] * S.mW * dim;
        if (ch === 3) { r = Math.min(1, r + w); g = Math.min(1, g + w); b = Math.min(1, b + w); w = 0; }
        px[0] = q(r); px[1] = q(g); px[2] = q(b); px[3] = q(w);
        const o = i * ch;
        for (let j = 0; j < ch; j++) buf[o + j] = px[order[j]];
        const p = (li * n + i) * 4;
        preview[p] = px[0]; preview[p + 1] = px[1]; preview[p + 2] = px[2]; preview[p + 3] = px[3];
      }
    }
    return { universes, preview };
  };
}

module.exports = { FX, SLOT, WSM, DIRS, CHANNELS, decode, makeRenderer };
