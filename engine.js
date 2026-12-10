'use strict';
// Efektový engine: z 27 DMX kanálov (riadiaca fixture v Titane) počíta RGBW pre všetky lišty podľa rozloženia.

const FX = ['Chase', 'Vlna', 'Dúha', 'Iskry', 'Oheň', 'Meteor', 'Bloky', 'Plazma', 'Prelínanie',
  'Padajúca hviezda', 'Hviezdny dážď', 'Pulz', 'Náhodné farby', 'Kométa', 'Sneženie', 'Girlanda',
  // sada 2 (kanál 28 Efekt sada 128–255): rovnaké hodnoty kanála Efekt, iné efekty
  'Trblietanie', 'Prechod', 'Napĺňanie', 'Adventné sviece', 'Napĺňanie v pohybe', 'Po častiach'];
const SLOT = 16; // 16 DMX hodnôt na efekt, 16 efektov v sade; sada 2 cez kanál Efekt sada
const range = i => `${i * SLOT}–${i === 15 ? 255 : i * SLOT + SLOT - 1}`;
const WSM = ['Vypnuté', 'Sync', 'Random pixely', 'Random segmenty', 'Random lišty'];
const DIRS = ['Zľava doprava', 'Sprava doľava', 'Od stredu von', 'Zvonku do stredu'];
const MAPPINGS = { groups: 'Po skupinách líšt', x: 'Priestor vodorovne', y: 'Priestor zvislo', radial: 'Priestor od stredu' };

const CHANNELS = [
  { k: 'dim', n: 'Dimmer', r: '0–255', d: 255 },
  { k: 'mR', n: 'Master R', r: '0–255', d: 255 },
  { k: 'mG', n: 'Master G', r: '0–255', d: 255 },
  { k: 'mB', n: 'Master B', r: '0–255', d: 255 },
  { k: 'mW', n: 'Master W', r: '0–255', d: 255 },
  { k: 'strobe', n: 'Strobo celé', r: '0 vyp., 1–255 = 1–19 Hz', d: 0 },
  { k: 'fx', n: 'Efekt', r: FX.slice(0, 16).map((f, i) => `${range(i)} ${f}${FX[i + 16] ? ' / ' + FX[i + 16] : ''}`).join(', ') + ' (sada 1 / sada 2)', d: SLOT },
  { k: 'bpm', n: 'Tempo', r: '0–255 = 10–240 BPM (1 cyklus = 1 takt)', d: 122 },
  { k: 'size', n: 'Veľkosť', r: '0–255', d: 80 },
  { k: 'phase', n: 'Fáza medzi skupinami', r: '0–255 = 0–360°', d: 40 },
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
  { k: 'src', n: 'Zdroj', r: '0–63 podľa Patchu, 64–127 všetko Efekt, 128–191 všetko Titan, 192–255 všetko Mix', d: 0 },
  { k: 'bank', n: 'Efekt sada', r: '0–127 sada 1, 128–255 sada 2 (' + FX.slice(16).map((f, i) => `${range(i)} ${f}`).join(', ') + ')', d: 0 },
  { k: 'cn', n: 'Sviece popri efekte', r: '0 vyp., 1–63 1 svieca, 64–127 2, 128–191 3, 192–255 4 (adventné sviece cez akýkoľvek efekt)', d: 0 },
  { k: 'cj', n: 'Sviece jas', r: '0–255 (10–20 % je asi 25–50)', d: 40 },
];
const SRC = ['', 'fx', 'titan', 'mix']; // kanál Zdroj (po 64): '' = podľa stĺpca Zdroj v Patchi
const KEY = Object.fromEntries(CHANNELS.map((c, i) => [c.k, i]));

const fract = x => x - Math.floor(x);
const hash = (a, b) => fract(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);
const noise = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hsv = (h, s, v) => { const f = n => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)]; };

function decode(v) {
  const g = i => (v[i] || 0);
  return {
    dim: g(0) / 255, mR: g(1) / 255, mG: g(2) / 255, mB: g(3) / 255, mW: g(4) / 255,
    strobe: g(5),
    fx: Math.min(FX.length - 1, Math.floor(g(6) / SLOT) + (g(27) >= 128 ? 16 : 0)),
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
    src: SRC[g(26) >> 6],
    cn: g(28) ? 1 + (g(28) >> 6) : 0, cj: g(29) / 255,
  };
}

// Padajúca hviezda: biela hlava (W), za ňou chvost farebných trblietavých častíc (farba 1 a 2)
const WHITE = [1, 1, 1];
const ADVENT = [[.55, 0, 1], [0, .9, .75], [1, .42, 0], [1, 0, 0]]; // nádej, pokoj, radosť, láska
function star(xx, hid, li, cyc, len, du, time, C1, C2, out) {
  const n = Math.floor(cyc);
  const pos = fract(cyc) * (1 + len + du * 4) - du * 2;
  const d = pos - xx; // > 0 = za hlavou
  if (d < -du * 2.5) return;
  if (d < 0) { const g = Math.max(0, 1 + d / (du * 2.5)) * .35; if (g > out[3]) out[3] = g; return; }
  if (d < du * 1.6) { out[3] = 1; out[0] = Math.max(out[0], .55); out[1] = Math.max(out[1], .55); out[2] = Math.max(out[2], .55); return; }
  if (d > len) return;
  const f = d / len;
  // jadro chvosta: krátky plynulý prechod bielej do farby 1
  if (f < .12) { const k = 1 - f / .12; const c = mix(C1, WHITE, k * .7); out[0] = Math.max(out[0], c[0]); out[1] = Math.max(out[1], c[1]); out[2] = Math.max(out[2], c[2]); out[3] = Math.max(out[3], k * .5); }
  // častice: náhodne rozhodené, blikajú a dohasínajú s odstupom od hlavy
  const s = hash(hid * 1.37 + 3, li * 31 + n * 7.1);
  if (s < .2 + .55 * (1 - f)) {
    const tw = .5 + .5 * Math.sin(time * (9 + s * 23) + s * 60);
    const b = Math.pow(1 - f, 1.4) * (.35 + .65 * tw);
    const c = mix(C1, C2, hash(hid * 2.1, li + n * 3.3));
    out[0] = Math.max(out[0], c[0] * b); out[1] = Math.max(out[1], c[1] * b); out[2] = Math.max(out[2], c[2] * b);
  }
}

// Kométa: hlava vo farbe 1 (napr. oranžová), chvost plynulo prechádza do farby 2 (napr. červená)
// a ďalej sa rozpadá na blikajúce segmenty, ktoré dohasínajú
function comet(xx, hid, li, cyc, len, du, time, C1, C2, out) {
  const n = Math.floor(cyc);
  const pos = fract(cyc) * (1 + len + du * 4) - du * 2;
  const d = pos - xx; // > 0 = za hlavou
  if (d < -du * 2 || d > len) return;
  let c, b;
  if (d < 0) { c = C1; b = (1 + d / (du * 2)) * .45; } // jemná žiara pred hlavou
  else if (d < du * 2.5) { c = C1; b = 1; } // hlava
  else {
    const f = d / len;
    c = mix(C1, C2, Math.min(1, f * 2.2));
    b = Math.pow(1 - f, 1.15);
    if (f > .22) { // segmenty v chvoste
      const sg = Math.floor(d / Math.max(du * 3, .012));
      const on = hash(sg * 1.91 + li * 17.3, n * 3.7) < .3 + .6 * (1 - f);
      const fl = hash(sg * 4.3 + li, Math.floor(time * 14 + hash(sg, li) * 9));
      b *= on ? .55 + .45 * fl : .06;
    }
  }
  for (let i = 0; i < 3; i++) out[i] = Math.max(out[i], c[i] * b);
}

// x: pozícia 0..1 (už kvantovaná blokmi), hid: identita pixelu pre náhodu, li: index skupiny, du: veľkosť pixelu v x
function pixel(S, x, hid, li, du, T, t, time) {
  const sz = S.size, C1 = S.c1, C2 = S.c2;
  const wg = S.wings; const seg = Math.min(wg - 1, Math.floor(x * wg)); let xx = x * wg - seg; if (seg % 2) xx = 1 - xx;
  if (S.dir === 1) xx = 1 - xx; else if (S.dir === 2) xx = Math.abs(xx - .5) * 2; else if (S.dir === 3) xx = 1 - Math.abs(xx - .5) * 2;
  const dux = du * wg * (S.dir >= 2 ? 2 : 1);
  t += li * S.phase;
  let c, v, w = 0;
  switch (S.fx) {
    case 0: { const d = fract(xx - t); v = d < sz * .5 ? 1 - d / (sz * .5) : 0; c = mix(C2, C1, v); break; }
    case 1: { v = .5 + .5 * Math.sin(2 * Math.PI * (xx / (sz * 1.2 + .05) - t)); c = mix(C2, C1, v); break; }
    case 2: { c = hsv(fract(xx / (sz * 1.5 + .05) - t), 1, 1); break; }
    case 3: {
      const cyc = T * (.5 + sz * 2) + hash(hid, li + 1); const nn = Math.floor(cyc), f = cyc - nn;
      v = hash(hid * 7.13 + nn, li * 3.7) < .35 ? Math.pow(1 - f, 3) : 0; c = mix(C2, C1, v); if (v > .85) c = mix(c, WHITE, (v - .85) * 6); break;
    }
    case 4: {
      let h = noise(xx * (6 + sz * 10) - time * 2.2, li * 11) * .6 + noise(xx * 28 - time * 5.5, li * 11 + 5) * .4;
      h = Math.min(1, Math.pow(h, 1.6) * 1.7 * (.55 + .45 * noise(time * 1.3, li)));
      c = h < .5 ? mix(C2, C1, h * 2) : mix(C1, [1, .85, .35], (h - .5) * 2); break;
    }
    case 5: {
      const ph = fract(t * .5), pos = 1 - Math.abs(ph * 2 - 1), go = ph < .5; const d = go ? pos - xx : xx - pos;
      v = d < 0 ? Math.max(0, 1 + d / (dux * 1.5)) : Math.exp(-d / (sz * .35 + .01)); c = mix(C2, C1, v); if (d >= 0 && d < dux * 1.5) c = mix(c, WHITE, .7); break;
    }
    case 6: { const b = Math.floor(xx / (sz * .5 + .02)); v = (b + Math.floor(t * 4)) % 2 ? 1 : 0; c = mix(C2, C1, v); break; }
    case 7: { v = noise(xx / (sz * .6 + .04) + t * 2, li * 5) * .65 + noise(xx * 3 - t * 3, li * 5 + 9) * .35; v = .5 + .5 * Math.sin(v * 9); c = mix(C2, C1, v); break; }
    case 8: { v = 1 - Math.abs(2 * fract(xx - t) - 1); c = mix(C2, C1, v); break; }
    case 9: case 10: {
      const o = [0, 0, 0, 0], len = .08 + sz * .9;
      if (S.fx === 9) star(xx, hid, li, t, len, dux, time, C1, C2, o);
      else for (let s = 0; s < 3; s++) star(xx, hid, li * 3 + s, t * (.8 + hash(s, li) * .7) + hash(li, s + 1), len * .6, dux, time, C1, C2, o);
      c = [o[0], o[1], o[2]]; w = o[3]; break;
    }
    case 11: { v = Math.exp(-fract(t * 4) * (2 + (1 - sz) * 10)); c = mix(C2, C1, v); break; }
    case 13: { const o = [0, 0, 0, 0]; comet(xx, hid, li, t, .1 + sz * .85, dux, time, C1, C2, o); c = [o[0], o[1], o[2]]; break; }
    case 14: { // Sneženie: vločky (farba 1 + W) padajú v smere a trblietajú sa na pozadí farby 2
      const cw = .03 + sz * .12, y = xx - t * (1 + sz), cell = Math.floor(y / cw), f = y / cw - cell;
      const d = Math.abs(f - (.2 + .6 * hash(cell, li + 3))) * cw / Math.max(dux, .002);
      v = hash(cell, li + 7) < .45 ? Math.max(0, 1 - d / 1.5) * (.65 + .35 * Math.sin(time * 5 + cell * 2.3)) : 0;
      c = mix(C2, C1, v); w = v * .6; break;
    }
    case 15: { // Girlanda: žiarovky každých pár pixelov vo farbách 1, zlatá, 2, modrá; pomaly blikajú
      const sp = 2 + Math.floor(sz * 10), px = Math.round(xx / Math.max(dux, 1e-4)), bulb = Math.floor(px / sp);
      if (px % sp) { c = [0, 0, 0]; break; }
      const pal = [C1, [1, .55, .05], C2, [.1, .3, 1]], k = .35 + .65 * (.5 + .5 * Math.sin(2 * Math.PI * (T * .25 + hash(bulb, li))));
      const b = pal[(bulb + li) % 4]; c = [b[0] * k, b[1] * k, b[2] * k]; break;
    }
    case 16: { // Trblietanie: body (farba 1) sa pomaly rozsvietia a zhasnú na podklade farby 2; veľkosť = hustota
      const cyc = t + hash(hid, li + 2), n = Math.floor(cyc), f = cyc - n;
      v = hash(hid * 1.37 + n * 7.1, li + 9) < .04 + sz * .55 ? Math.pow(Math.sin(Math.PI * f), 2) : 0;
      c = mix(C2, C1, v); break;
    }
    case 17: { // Prechod: stojaci prechod farby 1 do farby 2 po dĺžke; veľkosť = šírka prechodu
      v = Math.max(0, Math.min(1, (xx - .5) / (sz + .02) + .5)); c = mix(C1, C2, v); break;
    }
    case 18: { // Napĺňanie: farba 1 svieti od začiatku po úroveň danú veľkosťou, zvyšok farba 2
      v = Math.max(0, Math.min(1, (sz * 1.0001 - xx) / Math.max(dux, .002) + .5)); c = mix(C2, C1, v); break;
    }
    case 19: { // Adventné sviece: 4 časti fialová, tyrkysová, oranžová, červená; veľkosť = počet horiacich, fáza = chvenie plameňa
      const p = Math.min(3, Math.floor(x * 4)), q = x * 4 - p, lit = Math.min(4, 1 + Math.floor(sz * 3.999));
      if (q < .06 || q > .94 || p >= lit) { c = C2; break; }
      const k = 1 - S.phase * .4 * noise(time * 7 + p * 13, p * 3.3) - S.phase * .15 * noise(time * 17, p + 7);
      const cl = ADVENT[p]; c = [cl[0] * k, cl[1] * k, cl[2] * k]; break;
    }
    case 20: { // Napĺňanie v pohybe: farba 1 sa plynulo naplní až po úroveň danú veľkosťou a zase stiahne (1 cyklus = 1 takt)
      const ph = fract(t), lvl = (sz || 1) * (.5 - .5 * Math.cos(2 * Math.PI * ph));
      v = Math.max(0, Math.min(1, (lvl * 1.0001 - xx) / Math.max(dux, .002) + .5)); c = mix(C2, C1, v); break;
    }
    case 21: { // Po častiach: dĺžka sa rozdelí na časti (veľkosť = koľko), časti preblikujú jedna po druhej (so smerom od stredu = od stredu po kraj)
      const n = 2 + Math.round(sz * 10), ph = fract(t) * n, step = Math.floor(ph), part = Math.min(n - 1, Math.floor(xx * n * .9999));
      v = part === step ? 1 - (ph - step) * .7 : 0; c = mix(C2, C1, v); break;
    }
    default: { // náhodné farby po segmentoch, zmena každú dobu
      const sg = Math.floor(xx / (sz * .5 + .02)), sl = Math.floor(t * 4);
      c = hsv(hash(sg + li * 17.3, sl * 1.71), .9 + .1 * hash(sg, sl), 1);
    }
  }
  if (S.cn && S.fx !== 19) { // adventné sviece popri efekte: svetlejšie z efektu a sviečky (HTP)
    const p = Math.min(3, Math.floor(x * 4)), q = x * 4 - p;
    if (p < S.cn && q >= .06 && q <= .94) {
      const k = S.cj * (1 - .2 * noise(time * 6 + p * 13, p * 3.3)), cl = ADVENT[p];
      c = [Math.max(c[0], cl[0] * k), Math.max(c[1], cl[1] * k), Math.max(c[2], cl[2] * k)];
    }
  }
  let r = c[0], g = c[1], b = c[2];
  if (S.wx > 0) { const m = Math.min(r, g, b) * S.wx; r -= m; g -= m; b -= m; w = Math.max(w, m); }
  if (S.spark > 0) {
    const cyc = time * 6 + hash(hid, li * 13); const nn = Math.floor(cyc);
    if (hash(hid * 3.1 + nn, li + .5) < S.spark * .18) w = Math.max(w, Math.pow(1 - (cyc - nn), 2));
  }
  w = Math.max(w, S.blind);
  if (S.wsm > 0) {
    const rate = 1 + S.wsr * 24, ph = time * rate, slot = Math.floor(ph), on = ph - slot < .3;
    if (S.wsm === 1) { if (on) w = Math.max(w, S.wsi); }
    else {
      const unit = S.wsm === 2 ? hid : S.wsm === 3 ? Math.floor(hid / 8) : 0;
      if (on && hash(unit * 1.7 + li * 311 + .3, slot * .913) < .03 + S.wsd * .6) w = Math.max(w, S.wsi);
    }
  }
  return [r, g, b, w];
}

// Typy fixtures. strip = obyčajná lišta (RGB/RGBW podľa nastavení), pxe480 = Ding Yang PXE 480 v režime 256 DMX:
// kanály 1–192 = RGB 1–64 (R,G,B), 193–256 = White 1–64. Biele segmenty sú v strede zľava doprava,
// nad a pod nimi 32 RGB buniek (každá cez 2 segmenty).
// Číslovanie RGB ako v Titane: spodný rad zľava RGB 1–32, horný rad zľava RGB 64–33.
const TYPES = {
  strip: { label: 'Lišta' },
  pxe480: { label: 'PXE 480 (256 DMX)', layout: 'pxe', pixels: 64, channels: 256, rgbBase: 0, wBase: 192 },
  // Light4Me Wash Aura RGB v režime 94 DMX: Cell 1–30 = kanály 1–90 (R,G,B), jeden rad. 91–94 nie sú v Titan personality,
  // Titan tam posiela 0, takže aj tu ostávajú 0.
  aura94: { label: 'Wash Aura RGB (94 DMX)', layout: 'rgb', pixels: 30, channels: 94 },
  // Clay Paky A.leda B-EYE K10 (podľa User Guide): 19 LED, LED 1 = stred, 2–7 vnútorný kruh, 8–19 vonkajší.
  // head = riadiace kanály na začiatku (pan, tilt, zoom…): tie posiela Titan, Pixel Engine robí len pixely.
  // Strobe (11) 255 = open a Dimmer (12) 255 = plný jas drží Pixel Engine, jas riadi jeho dimmer.
  k10x: { label: 'Clay Paky B-EYE K10 Extended (78 DMX)', layout: 'custom', pixels: 19, channels: 78, colors: 'RGB', start: 22, head: 21, ring: 1, fixed: [{ ch: 11, val: 255 }, { ch: 12, val: 255 }] },
  k10w: { label: 'Clay Paky B-EYE K10 Extended RGBW (97 DMX)', layout: 'custom', pixels: 19, channels: 97, colors: 'RGBW', start: 22, head: 21, ring: 1, fixed: [{ ch: 11, val: 255 }, { ch: 12, val: 255 }] },
  k10ex: { label: 'Clay Paky B-EYE K10 Easy Extended (77 DMX)', layout: 'custom', pixels: 19, channels: 77, colors: 'RGB', start: 21, head: 20, ring: 1, fixed: [{ ch: 11, val: 255 }, { ch: 12, val: 255 }] },
  // 960 LED Moving Head Strobe v režime 52 DMX: 1–3 tilt (z Titanu), 4–39 RGB 12 polí, 40–51 biely pás 12 segmentov, 52 reset.
  // Polia: mriežka 6 × 2 (1–6 horný rad, 7–12 dolný, zľava), biely pás v strede. Pole i a segment W i sú jeden pixel.
  strobe960: { label: '960 LED Moving Head Strobe (52 DMX)', layout: 'custom', pixels: 12, channels: 52, colors: 'RGB', start: 4, wStart: 40, head: 3, grid: [6, 2], fixed: [] },
  k10ew: { label: 'Clay Paky B-EYE K10 Easy Extended RGBW (96 DMX)', layout: 'custom', pixels: 19, channels: 96, colors: 'RGBW', start: 21, head: 20, ring: 1, fixed: [{ ch: 11, val: 255 }, { ch: 12, val: 255 }] },
};
// Vlastné typy z nastavení: { id, name, pixels, colors:'RGB'|'GRBW'…, start, channels, fixed:[{ch,val}] }
const BUILTIN = Object.keys(TYPES);
function setCustomTypes(list) {
  for (const k of Object.keys(TYPES)) if (!BUILTIN.includes(k)) delete TYPES[k];
  for (const t of list || []) TYPES[t.id] = { label: `${t.name} (${t.channels} DMX)`, layout: 'custom', pixels: t.pixels, channels: t.channels, colors: t.colors, start: t.start, fixed: t.fixed || [] };
}
const barChannels = (b, ch) => (TYPES[b.type] && TYPES[b.type].channels) || b.pixels * ch;

// Geometria: kde leží každý pixel každej lišty (jednotka = rozstup pixelov)
// Kruhové svetlo (K10): LED 1 v strede, 2–7 vnútorný kruh, 8–19 vonkajší; stred na (RING_R, 0), priemer 2×RING_R
const RING_R = 2.4;
function ringPt(i) {
  if (i === 0) return [RING_R, 0];
  const inner = i <= 6, k = inner ? i - 1 : i - 7, r = inner ? RING_R / 2 : RING_R, a = (k * (inner ? 60 : 30) - 90) * Math.PI / 180;
  return [RING_R + Math.cos(a) * r, Math.sin(a) * r];
}
// Mriežka (960 LED strobe): polia GS od seba, riadky nad a pod bielym pásom
const GS = 1.6;
const TT_ = b => TYPES[b.type] || {};
const isRing = b => !!(TT_(b).ring || TT_(b).grid); // svetlo s vlastným tvarom (kruh alebo mriežka)
function shapePt(b, i) {
  const g = TT_(b).grid; if (!g) return ringPt(i);
  const col = i % g[0], row = Math.floor(i / g[0]);
  return [col * GS, (row - (g[1] - 1) / 2) * GS * 1.3];
}
const shapeH = b => { const g = TT_(b).grid; return g ? (g[1] - 1) * GS * 1.3 + GS : RING_R * 2; }; // výška v rozložení
// Pre efekty: kruh = 3 bunky (stred, vnútorný, vonkajší kruh), mriežka = stĺpce (oba rady rovnako)
const ringCell = i => (i === 0 ? 0 : i <= 6 ? 1 : 2);
const fxLen = b => (TT_(b).grid ? TT_(b).grid[0] : TT_(b).ring ? 3 : b.pixels);
const fxCell = (b, i) => { const g = TT_(b).grid, n = fxLen(b), c = g ? i % g[0] : ringCell(i); return b.reverse ? n - 1 - c : c; };
const barLen = b => (TT_(b).grid ? (TT_(b).grid[0] - 1) * GS + 1 : TT_(b).ring ? RING_R * 2 + 1 : b.pixels); // dĺžka v rozložení
function barPoints(b) {
  const a = b.angle * Math.PI / 180, cx = Math.cos(a), cy = Math.sin(a);
  if (isRing(b)) return i => { const [u, v] = shapePt(b, i); return [b.x + cx * u - cy * v, b.y + cy * u + cx * v]; };
  return i => [b.x + cx * i, b.y + cy * i];
}

// cfg: { mode, order, gamma, target, mapping, bars:[{pixels,target,universe,address,reverse,group,x,y,angle}] }
// render(values, time) -> { packets:[{target, universe, data}], preview: Uint8Array RGBW v poradí líšt }
function makeRenderer(cfg) {
  const ch = cfg.mode === 'RGB' ? 3 : 4;
  const order = [...cfg.order.slice(0, ch)].map(c => 'RGBW'.indexOf(c));
  const lut = new Uint8Array(1024);
  for (let i = 0; i < 1024; i++) lut[i] = Math.round(Math.pow(i / 1023, cfg.gamma || 1) * 255);
  const q = x => lut[Math.max(0, Math.min(1023, Math.round(x * 1023)))];
  const bars = cfg.bars;
  const P = bars.reduce((s, b) => s + b.pixels, 0);

  // skupiny (spojené lišty) v poradí čísla skupiny, lišty v skupine v poradí zoznamu
  const gnums = [...new Set(bars.map(b => b.group))].sort((a, b) => a - b);
  const gIndex = new Map(gnums.map((g, i) => [g, i]));
  const gLen = new Map(gnums.map(g => [g, bars.filter(b => b.group === g).reduce((s, b) => s + fxLen(b), 0)]));

  // priestorové súradnice
  const pts = []; let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const b of bars) { const f = barPoints(b); for (let i = 0; i < b.pixels; i++) { const p = f(i); pts.push(p); minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); } }
  const cxm = (minX + maxX) / 2, cym = (minY + maxY) / 2;
  let maxR = 0; for (const p of pts) maxR = Math.max(maxR, Math.hypot(p[0] - cxm, p[1] - cym));

  const RID = new Int32Array(P); // kruhové svetlo: číslo LED + 1 (pre náhodné efekty po LED), inak 0
  const LI = new Int32Array(P), K = new Int32Array(P), N = new Int32Array(P), U = new Float32Array(P);
  const BI = new Int32Array(P), SL = new Int32Array(P), BN = new Int32Array(P); // lišta, poradie v dátach, počet pixelov
  const BUF = new Int32Array(P), OFF = new Int32Array(P), WOFF = new Int32Array(P).fill(-1), CELL = new Int32Array(P).fill(-1);
  const PCH = new Uint8Array(P), ORD = new Uint8Array(P), orders = [order, [0, 1, 2]]; // kanály na pixel a poradie farieb
  const cells = []; // PXE: RGB bunka = priemer 2 susedných segmentov, zapisuje sa do horného aj spodného radu
  const bufs = [], bufKey = new Map();
  const mapping = MAPPINGS[cfg.mapping] ? cfg.mapping : 'groups';
  const spatialR = mapping === 'x' ? Math.ceil(maxX - minX) + 1 : mapping === 'y' ? Math.ceil(maxY - minY) + 1 : mapping === 'radial' ? Math.ceil(maxR) + 1 : 0;
  const run = new Map(gnums.map(g => [g, 0]));
  let pi = 0;
  for (const b of bars) {
    const target = b.target || cfg.target || '';
    const key = target + '|' + b.universe;
    if (!bufKey.has(key)) { bufKey.set(key, bufs.length); bufs.push({ target, universe: b.universe, data: Buffer.alloc(512), len: 0 }); }
    const bi = bufKey.get(key), bo = bufs[bi];
    bo.len = Math.max(bo.len, Math.min(512, b.address - 1 + barChannels(b, ch)));
    const TT = TYPES[b.type] || {}, T = TT.layout === 'pxe' ? TT : null, rgbOnly = TT.layout === 'rgb', c0 = cells.length;
    const cu = TT.layout === 'custom' ? TT : null, cuOrd = cu ? orders.push([...cu.colors].map(c => 'RGBW'.indexOf(c))) - 1 : 0;
    if (cu) for (const f of cu.fixed) { const o = b.address - 2 + f.ch; if (o < 512) bo.data[o] = f.val; }
    if (T) for (let j = 0; j < 32; j++) cells.push({ buf: bi, bot: b.address - 1 + T.rgbBase + j * 3, top: b.address - 1 + T.rgbBase + (63 - j) * 3 });
    const k0 = run.get(b.group), rg = isRing(b); run.set(b.group, k0 + fxLen(b));
    for (let i = 0; i < b.pixels; i++, pi++) {
      LI[pi] = gIndex.get(b.group); N[pi] = gLen.get(b.group);
      K[pi] = rg ? k0 + fxCell(b, i) : k0 + i; RID[pi] = rg ? i + 1 : 0;
      const p = pts[pi];
      U[pi] = mapping === 'x' ? (maxX > minX ? (p[0] - minX) / (maxX - minX) : 0)
        : mapping === 'y' ? (maxY > minY ? (p[1] - minY) / (maxY - minY) : 0)
          : mapping === 'radial' ? (maxR > 0 ? Math.hypot(p[0] - cxm, p[1] - cym) / maxR : 0) : 0;
      BUF[pi] = bi;
      const slot = b.reverse && !rg ? b.pixels - 1 - i : i; // kruh: Otočiť dáta otočí poradie kruhov, nie LED
      BI[pi] = bars.indexOf(b); SL[pi] = slot; BN[pi] = b.pixels;
      if (T) { OFF[pi] = -1; WOFF[pi] = b.address - 1 + T.wBase + slot; CELL[pi] = c0 + (slot >> 1); }
      else if (cu) { OFF[pi] = b.address - 2 + cu.start + slot * cu.colors.length; PCH[pi] = cu.colors.length; ORD[pi] = cuOrd; if (cu.wStart) WOFF[pi] = b.address - 2 + cu.wStart + slot; }
      else if (rgbOnly) { OFF[pi] = b.address - 1 + slot * 3; PCH[pi] = 3; ORD[pi] = 1; }
      else { OFF[pi] = b.address - 1 + slot * ch; PCH[pi] = ch; }
    }
  }
  for (const b of bufs) if (b.len % 2) b.len++;
  const packets = bufs.map(b => ({ target: b.target, universe: b.universe, data: b.data.subarray(0, Math.min(512, b.len)) }));
  const preview = new Uint8Array(P * 4);
  const px = new Array(4);
  const spatial = mapping !== 'groups';
  const acc = new Float32Array(cells.length * 3);

  // ov = { bar, mode: 'find' | 'test' }: všetko zhasne okrem jednej lišty, ktorá bliká alebo ukáže testovací vzor
  // (pixel 1 v dátach červený, posledný modrý, zelený bod beží v smere dát)
  // alt: pole hodnôt pre jednotlivé lišty (vlastný efekt), null = hlavný efekt
  // beat: počítadlo dôb z jadra (plynulá fáza pri zmene tempa); bez neho sa počíta z času
  const ctx = (values, time, beat) => {
    const S = decode(values), T = beat === undefined ? time * S.bpm / 60 : beat;
    const gate = S.strobe > 0 ? (fract(time * (1 + S.strobe / 255 * 18)) < .35 ? 1 : 0) : 1;
    return { S, T, t: T / 4, dim: S.dim * gate };
  };
  function render(values, time, ov, alt, beat) {
    const M = ctx(values, time, beat), AC = alt ? alt.map(v => v && ctx(v, time, beat)) : [];
    acc.fill(0);
    for (let i = 0; i < P; i++) {
      const X = AC[BI[i]] || M, S = X.S, T = X.T, t = X.t, dim = X.dim;
      let x, hid, du;
      if (spatial) {
        const R = spatialR, idx = Math.round(U[i] * (R - 1)), qq = Math.floor(idx / S.blocks) * S.blocks;
        x = R > 1 ? qq / (R - 1) : 0; hid = S.blocks > 1 ? qq : i; du = R > 1 ? 1 / (R - 1) : 1;
      } else {
        const n = N[i], qq = Math.floor(K[i] / S.blocks) * S.blocks;
        x = n > 1 ? qq / (n - 1) : 0; hid = RID[i] ? qq * 41 + RID[i] : qq; du = n > 1 ? 1 / (n - 1) : 1;
      }
      const c = pixel(S, x, hid, LI[i], du * S.blocks, T, t, time);
      let r = c[0] * S.mR * dim, g = c[1] * S.mG * dim, b = c[2] * S.mB * dim, w = c[3] * S.mW * dim;
      if (ov) {
        r = g = b = w = 0;
        if (BI[i] === ov.bar) {
          if (ov.mode === 'find') { if (fract(time * 2) < .5) r = g = b = w = 1; }
          else {
            const sl = SL[i], n = BN[i], dot = Math.floor(fract(time / 3) * n);
            if (sl === 0) r = 1; else if (sl === n - 1) b = 1; else if (Math.abs(sl - dot) < Math.max(1, n / 40)) g = 1; else w = .04;
          }
        }
      }
      if (CELL[i] >= 0) {
        const k = CELL[i] * 3; acc[k] += r / 2; acc[k + 1] += g / 2; acc[k + 2] += b / 2;
        px[0] = q(r); px[1] = q(g); px[2] = q(b); px[3] = q(w);
        const o = WOFF[i]; if (o < 512) bufs[BUF[i]].data[o] = px[3];
        const p = i * 4; preview[p] = px[0]; preview[p + 1] = px[1]; preview[p + 2] = px[2]; preview[p + 3] = px[3];
        continue;
      }
      const pc = PCH[i], wo = WOFF[i];
      if (pc === 3 && wo < 0) { r = Math.min(1, r + w); g = Math.min(1, g + w); b = Math.min(1, b + w); w = 0; }
      px[0] = q(r); px[1] = q(g); px[2] = q(b); px[3] = q(w);
      const buf = bufs[BUF[i]].data, o = OFF[i];
      if (wo >= 0 && wo < 512) buf[wo] = px[3]; // biela na samostatnom kanáli (960 LED strobe)
      const od = orders[ORD[i]];
      if (o + pc <= 512) for (let j = 0; j < pc; j++) buf[o + j] = px[od[j]];
      const p = i * 4; preview[p] = px[0]; preview[p + 1] = px[1]; preview[p + 2] = px[2]; preview[p + 3] = px[3];
    }
    for (let j = 0; j < cells.length; j++) {
      const C = cells[j], d = bufs[C.buf].data, k = j * 3;
      for (let m = 0; m < 3; m++) { const v = q(acc[k + m]); if (C.bot + m < 512) d[C.bot + m] = v; if (C.top + m < 512) d[C.top + m] = v; }
    }
    return { packets, preview };
  }
  // náhľad späť z hotových DMX dát (svetlá so zdrojom Titan / Mix): bars = Set indexov líšt
  render.readBack = bars => {
    for (let i = 0; i < P; i++) {
      if (!bars.has(BI[i])) continue;
      const d = bufs[BUF[i]].data, p = i * 4;
      if (CELL[i] >= 0) { const C = cells[CELL[i]]; for (let m = 0; m < 3; m++) preview[p + m] = C.bot + m < 512 ? d[C.bot + m] : 0; preview[p + 3] = WOFF[i] < 512 ? d[WOFF[i]] : 0; continue; }
      const pc = PCH[i], o = OFF[i], od = orders[ORD[i]];
      preview[p + 3] = WOFF[i] >= 0 && WOFF[i] < 512 ? d[WOFF[i]] : 0;
      if (o + pc <= 512) for (let j = 0; j < pc; j++) preview[p + od[j]] = d[o + j];
    }
  };
  return render;
}

module.exports = { ringPt, shapePt, shapeH, isRing, barLen, SRC, TYPES, setCustomTypes, barChannels, FX, SLOT, WSM, DIRS, MAPPINGS, CHANNELS, KEY, decode, makeRenderer };
