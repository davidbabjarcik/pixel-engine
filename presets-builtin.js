'use strict';
// Vstavané predvoľby (bez závislostí, používa ich aj webový náhľad)
const { SLOT, KEY } = require('./engine');

const FX = i => i * SLOT + (i >= 16 ? 256 - 16 * SLOT : 0); // sada 2: hodnota nad 255 = kanál Efekt sada
const BPM = b => Math.round((b - 10) * 255 / 230);
const WING = n => (n - 1) * 32;
const DIR = { lr: 0, rl: 64, out: 128, in: 192 };
const WS = { off: 0, sync: 51, px: 102, seg: 153, bar: 204 };
const col = (k, hex) => ({ [k + 'r']: parseInt(hex.slice(1, 3), 16), [k + 'g']: parseInt(hex.slice(3, 5), 16), [k + 'b']: parseInt(hex.slice(5, 7), 16) });
const base = { bank: 0, strobe: 0, size: 80, phase: 0, dir: 0, wings: 0, blocks: 0, spark: 0, wx: 0, wsm: 0, wsr: 110, wsi: 255, wsd: 50, bpm: BPM(120) };
const P = (name, o, c1, c2) => {
  const v = { ...base, ...o, ...col('c1', c1), ...col('c2', c2) };
  if (v.fx >= 256) { v.fx -= 256; v.bank = 255; }
  return { name, values: v };
};

const BUILTIN = [
  P('Padajúca hviezda', { fx: FX(9), size: 110, phase: 40, bpm: BPM(60) }, '#2a6bff', '#c000ff'),
  P('Hviezda od stredu', { fx: FX(9), size: 90, phase: 0, dir: DIR.out, bpm: BPM(64) }, '#00e5ff', '#0030ff'),
  P('Hviezdny dážď', { fx: FX(10), size: 70, phase: 60, bpm: BPM(50) }, '#ff2fa8', '#5a00ff'),
  P('Zlatý dážď', { fx: FX(10), size: 90, phase: 90, bpm: BPM(40) }, '#ff9a00', '#ff3c00'),
  P('Dúhová vlna', { fx: FX(2), size: 140, phase: 21, bpm: BPM(60) }, '#ffffff', '#000000'),
  P('Dúha od stredu', { fx: FX(2), size: 100, phase: 0, dir: DIR.out, bpm: BPM(80) }, '#ffffff', '#000000'),
  P('Chase od stredu biely', { fx: FX(0), size: 45, dir: DIR.out, wx: 255, bpm: BPM(128) }, '#ffffff', '#000000'),
  P('Chase 4 krídla', { fx: FX(0), size: 60, wings: WING(4), phase: 32, bpm: BPM(128) }, '#ff1f4b', '#000000'),
  P('Zrkadlové krídla', { fx: FX(1), size: 60, phase: 45, wings: WING(4), bpm: BPM(100) }, '#ff1f4b', '#0a1cff'),
  P('Vlna tyrkys', { fx: FX(1), size: 110, phase: 64, bpm: BPM(70) }, '#00ffc8', '#001a40'),
  P('Oheň', { fx: FX(4), size: 120, phase: 64, bpm: BPM(90) }, '#ff2a00', '#000000'),
  P('Meteor odraz', { fx: FX(5), size: 70, phase: 20, bpm: BPM(110) }, '#22e6ff', '#000000'),
  P('Iskry na modrej', { fx: FX(3), size: 40 }, '#ffffff', '#001060'),
  P('Plazma s iskrami', { fx: FX(7), size: 90, phase: 50, wings: WING(2), spark: 70, bpm: BPM(70) }, '#ff2fa8', '#3b00b8'),
  P('Blokový step', { fx: FX(6), size: 60, phase: 128, wx: 255, bpm: BPM(128) }, '#ffffff', '#000000'),
  P('Policajné bloky', { fx: FX(6), size: 120, phase: 128, bpm: BPM(140) }, '#ff0000', '#0000ff'),
  P('Pulz na dobu', { fx: FX(11), size: 120, phase: 0, bpm: BPM(128) }, '#ff0030', '#000000'),
  P('Pulz vlnou', { fx: FX(11), size: 160, phase: 32, bpm: BPM(120) }, '#7a00ff', '#000000'),
  P('Náhodné farby', { fx: FX(12), size: 70, phase: 0, bpm: BPM(120) }, '#ffffff', '#000000'),
  P('Teplé prelínanie', { fx: FX(8), size: 120, phase: 40, wx: 120, bpm: BPM(40) }, '#ffb347', '#ff5a00'),
  P('Farba + random W strobo', { fx: FX(1), size: 110, phase: 28, wsm: WS.seg, wsr: 150, wsd: 40 }, '#ff1f4b', '#8a0018'),
  P('Biela vlna len vo W', { fx: FX(1), size: 70, phase: 21, wings: WING(2), wx: 255, bpm: BPM(90) }, '#ffffff', '#000000'),
  P('W strobo random lišty', { fx: FX(8), size: 255, wsm: WS.bar, wsr: 120, wsd: 60 }, '#000000', '#000000'),
  P('W strobo random pixely', { fx: FX(1), size: 120, wsm: WS.px, wsr: 200, wsd: 30 }, '#001aff', '#000033'),
  P('Kométa oranžová', { fx: FX(13), size: 120, phase: 36, bpm: BPM(70) }, '#ff7a00', '#ff0800'),
  P('Kométa vejár', { fx: FX(13), size: 90, phase: 20, dir: DIR.rl, bpm: BPM(90) }, '#ffa200', '#ff1a00'),
  P('Kométa ľad', { fx: FX(13), size: 110, phase: 50, bpm: BPM(60) }, '#9ff3ff', '#0033ff'),
  // 1.1: ďalšie predvoľby (nové vždy na koniec, aby ostali čísla b0… obľúbených a Auto)
  P('Techno biely chase', { fx: FX(0), size: 30, wings: WING(2), wx: 255, bpm: BPM(130) }, '#ffffff', '#000000'),
  P('Chase zvonku dnu', { fx: FX(0), size: 50, dir: DIR.in, phase: 20, bpm: BPM(128) }, '#00e5ff', '#000000'),
  P('Červený skener', { fx: FX(0), size: 120, wings: WING(2), bpm: BPM(100) }, '#ff0000', '#200000'),
  P('Policajné majáky', { fx: FX(0), size: 120, wings: WING(2), phase: 128, bpm: BPM(150) }, '#ff0000', '#0000ff'),
  P('Vlna západ slnka', { fx: FX(1), size: 140, phase: 30, bpm: BPM(50) }, '#ff5e00', '#7a00ff'),
  P('Vlna oceán', { fx: FX(1), size: 180, phase: 40, bpm: BPM(40) }, '#0077ff', '#00ffd5'),
  P('Vlna limetka', { fx: FX(1), size: 80, phase: 64, bpm: BPM(110) }, '#7dff00', '#003b10'),
  P('Dúha rýchla', { fx: FX(2), size: 60, phase: 10, bpm: BPM(128) }, '#ffffff', '#000000'),
  P('Dúha zvonku dnu', { fx: FX(2), size: 120, dir: DIR.in, bpm: BPM(70) }, '#ffffff', '#000000'),
  P('Dúha v blokoch', { fx: FX(2), size: 100, blocks: 64, phase: 30, bpm: BPM(90) }, '#ffffff', '#000000'),
  P('Iskry zlaté', { fx: FX(3), size: 60 }, '#ffd27a', '#1a0800'),
  P('Iskry ružové', { fx: FX(3), size: 90, spark: 60, bpm: BPM(128) }, '#ffffff', '#5a0040'),
  P('Iskry + W strobo', { fx: FX(3), size: 50, wsm: WS.seg, wsr: 160, wsd: 50 }, '#ff1f4b', '#000020'),
  P('Žeravé uhlíky', { fx: FX(4), size: 60, phase: 120, bpm: BPM(50) }, '#ff1000', '#100000'),
  P('Meteor ružový', { fx: FX(5), size: 60, phase: 40, bpm: BPM(128) }, '#ff00aa', '#000000'),
  P('Meteor od stredu', { fx: FX(5), size: 80, dir: DIR.out, wx: 180, bpm: BPM(110) }, '#ffffff', '#000000'),
  P('Bloky biela a zlatá', { fx: FX(6), size: 80, phase: 64, bpm: BPM(128) }, '#ffffff', '#ff9a00'),
  P('Šachovnica', { fx: FX(6), size: 40, phase: 128, bpm: BPM(120) }, '#ff0050', '#00c0ff'),
  P('Plazma oceán', { fx: FX(7), size: 120, phase: 40, bpm: BPM(50) }, '#00ffd5', '#0030ff'),
  P('Plazma láva', { fx: FX(7), size: 70, phase: 30, bpm: BPM(60) }, '#ff3000', '#ffb000'),
  P('Prelínanie studené', { fx: FX(8), size: 120, phase: 40, bpm: BPM(30) }, '#00b4ff', '#7a00ff'),
  P('Prelínanie ružová a tyrkys', { fx: FX(8), size: 120, phase: 80, bpm: BPM(40) }, '#ff2fa8', '#00ffc8'),
  P('Ambient teplá biela', { fx: FX(8), size: 200, phase: 30, wx: 160, bpm: BPM(20) }, '#ffb070', '#ff8a3c'),
  P('W strobo všetko', { fx: FX(8), size: 255, wsm: WS.sync, wsr: 180 }, '#000000', '#000000'),
  P('Hviezdy na fialovej', { fx: FX(9), size: 60, phase: 30, bpm: BPM(70) }, '#ffffff', '#2a0050'),
  P('Ľadový dážď', { fx: FX(10), size: 80, phase: 70, bpm: BPM(55) }, '#bff6ff', '#0040ff'),
  P('Pulz biely na dobu', { fx: FX(11), size: 80, wx: 255, bpm: BPM(128) }, '#ffffff', '#000000'),
  P('Pulz striedavý', { fx: FX(11), size: 120, phase: 128, bpm: BPM(128) }, '#00ffcc', '#000000'),
  P('Náhodné farby pomaly', { fx: FX(12), size: 140, bpm: BPM(40) }, '#ffffff', '#000000'),
  P('Kométa ružová', { fx: FX(13), size: 100, phase: 30, bpm: BPM(80) }, '#ff2fa8', '#5a00ff'),
  // 1.2: Vianoce
  P('Sneženie', { fx: FX(14), size: 80, phase: 30, bpm: BPM(40) }, '#ffffff', '#000814'),
  P('Sneženie na modrej', { fx: FX(14), size: 60, phase: 50, bpm: BPM(30) }, '#ffffff', '#001a55'),
  P('Sneh a zlaté iskry', { fx: FX(14), size: 100, phase: 40, spark: 50, bpm: BPM(45) }, '#ffffff', '#1a0d00'),
  P('Vianočná girlanda', { fx: FX(15), size: 40, bpm: BPM(60) }, '#ff0000', '#00c020'),
  P('Girlanda hustá', { fx: FX(15), size: 10, bpm: BPM(80) }, '#ff0000', '#00c020'),
  P('Girlanda teplá biela', { fx: FX(15), size: 25, wx: 120, bpm: BPM(40) }, '#ffb060', '#ff7020'),
  P('Cukrová palička', { fx: FX(6), size: 50, phase: 64, wx: 255, bpm: BPM(90) }, '#ff0000', '#ffffff'),
  P('Červeno-zelená vlna', { fx: FX(1), size: 110, phase: 40, bpm: BPM(60) }, '#ff0000', '#00b020'),
  P('Vianočné prelínanie', { fx: FX(8), size: 120, phase: 64, bpm: BPM(30) }, '#ff0000', '#00a020'),
  P('Zlaté hviezdičky', { fx: FX(3), size: 50, spark: 40 }, '#ffcc55', '#002010'),
  P('Mrazivé iskry', { fx: FX(3), size: 60, spark: 80 }, '#ffffff', '#003a6b'),
  P('Zlaté padajúce hviezdy', { fx: FX(9), size: 100, phase: 40, bpm: BPM(60) }, '#ffb000', '#ff3000'),
  P('Vianočná kométa', { fx: FX(13), size: 100, phase: 30, bpm: BPM(70) }, '#ff0000', '#00ff40'),
  P('Sviečky', { fx: FX(4), size: 40, phase: 90, wx: 80, bpm: BPM(40) }, '#ff8a00', '#200800'),
  // 1.4: vianočný koncert (sada 2: Trblietanie, Prechod, Napĺňanie, Adventné sviece)
  P('Riedke sneženie', { fx: FX(16), size: 18, bpm: BPM(20) }, '#ffffff', '#001244'),
  P('Husté sneženie', { fx: FX(16), size: 150, bpm: BPM(30) }, '#ffffff', '#06306a'),
  P('Sneženie na tyrkysovej', { fx: FX(16), size: 90, bpm: BPM(26) }, '#ffffff', '#00483f'),
  P('Sneženie na tmavomodrej', { fx: FX(16), size: 80, bpm: BPM(24) }, '#ffffff', '#000a2a'),
  P('Hviezdna obloha', { fx: FX(16), size: 8, bpm: BPM(12) }, '#ffffff', '#000a2a'),
  P('Prechod tmavomodrá – levanduľa', { fx: FX(17), size: 220 }, '#000a3a', '#9a7cff'),
  P('Prechod zlatá – červená', { fx: FX(17), size: 220 }, '#ffaa00', '#ff0000'),
  P('Prechod tyrkysová – biela', { fx: FX(17), size: 220 }, '#00d0c0', '#ffffff'),
  P('Prechod zlatá – tyrkysová', { fx: FX(17), size: 220 }, '#ffaa00', '#00d0c0'),
  P('Levanduľová stojaca', { fx: FX(17), size: 0 }, '#9a7cff', '#9a7cff'),
  P('Tmavomodrá stojaca', { fx: FX(17), size: 0 }, '#000a3a', '#000a3a'),
  P('Vlna zlatá a biela', { fx: FX(1), size: 120, phase: 40, bpm: BPM(30) }, '#ffaa00', '#ffffff'),
  P('Vlna modrá a biela', { fx: FX(1), size: 120, phase: 40, bpm: BPM(30) }, '#0030ff', '#ffffff'),
  P('Vlna zlatá a zelená', { fx: FX(1), size: 120, phase: 40, bpm: BPM(30) }, '#ffaa00', '#00b020'),
  P('Vlna zlatá a fialová', { fx: FX(1), size: 120, phase: 40, bpm: BPM(30) }, '#ffaa00', '#8a00ff'),
  P('Vlna zlatá a modrá', { fx: FX(1), size: 120, phase: 40, bpm: BPM(30) }, '#ffaa00', '#0030ff'),
  P('Vlna zlatá a ružová', { fx: FX(1), size: 120, phase: 40, bpm: BPM(30) }, '#ffaa00', '#ff3aa0'),
  P('Beh od stredu + iskry', { fx: FX(0), size: 60, dir: DIR.out, spark: 60, bpm: BPM(110) }, '#ff0000', '#000000'),
  P('Beh od stredu svižne', { fx: FX(0), size: 50, dir: DIR.out, bpm: BPM(140) }, '#ff8a00', '#2a0800'),
  P('Beh od stredu ružový', { fx: FX(0), size: 60, dir: DIR.out, bpm: BPM(100) }, '#ff3aa0', '#200010'),
  P('Rýchly beh červená a zelená', { fx: FX(6), size: 30, dir: DIR.out, phase: 128, bpm: BPM(150) }, '#ff0000', '#00b020'),
  P('Zlatá od stredu (napĺňanie)', { fx: FX(18), size: 60, dir: DIR.out }, '#ffaa00', '#001a66'),
  P('Napĺňanie zlatá na modrej', { fx: FX(18), size: 64 }, '#ffaa00', '#001a66'),
  P('Advent: 1 svieca', { fx: FX(19), size: 0, phase: 120 }, '#000000', '#000000'),
  P('Advent: 2 sviece', { fx: FX(19), size: 70, phase: 120 }, '#000000', '#000000'),
  P('Advent: 3 sviece', { fx: FX(19), size: 140, phase: 120 }, '#000000', '#000000'),
  P('Advent: 4 sviece', { fx: FX(19), size: 220, phase: 120 }, '#000000', '#000000'),
  P('Advent: 1 svieca, plameň', { fx: FX(19), size: 0, phase: 200 }, '#000000', '#000000'),
  P('Advent: 3 sviece, živý plameň', { fx: FX(19), size: 140, phase: 255 }, '#000000', '#000000'),
].map((p, i) => ({ id: 'b' + i, builtin: true, ...p }));

// kanály, ktoré predvoľba nemení
const KEEP = new Set(['dim', 'mR', 'mG', 'mB', 'mW', 'blind', 'src', 'cn', 'cj']);

function clean(v) { const o = {}; for (const [k, x] of Object.entries(v)) if (k in KEY && !KEEP.has(k)) o[k] = Math.max(0, Math.min(255, x | 0)); return o; }
function applyTo(p, arr) { if (!('bank' in p.values)) arr[KEY.bank] = 0; /* staršie predvoľby = sada 1 */ for (const [k, v] of Object.entries(p.values)) if (k in KEY && !KEEP.has(k)) arr[KEY[k]] = Math.max(0, Math.min(255, v | 0)); }
function snapshot(arr, CHANNELS) { const values = {}; CHANNELS.forEach((c, i) => { if (!KEEP.has(c.k)) values[c.k] = arr[i] | 0; }); return values; }

module.exports = { BUILTIN, KEEP, clean, applyTo, snapshot };
