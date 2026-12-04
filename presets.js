'use strict';
// Vstavané predvoľby a vlastné predvoľby (presets.json). Predvoľba nastavuje len kanály efektu,
// dimmer, mastre R G B W a blinder nechá tak, ako sú.
const fs = require('fs');
const crypto = require('crypto');
const { CHANNELS, KEY, SLOT } = require('./engine');

const FX = i => i * SLOT;
const BPM = b => Math.round((b - 10) * 255 / 230);
const WING = n => (n - 1) * 32;
const DIR = { lr: 0, rl: 64, out: 128, in: 192 };
const WS = { off: 0, sync: 51, px: 102, seg: 153, bar: 204 };
const col = (k, hex) => ({ [k + 'r']: parseInt(hex.slice(1, 3), 16), [k + 'g']: parseInt(hex.slice(3, 5), 16), [k + 'b']: parseInt(hex.slice(5, 7), 16) });
const base = { strobe: 0, size: 80, phase: 0, dir: 0, wings: 0, blocks: 0, spark: 0, wx: 0, wsm: 0, wsr: 110, wsi: 255, wsd: 50, bpm: BPM(120) };
const P = (name, o, c1, c2) => ({ name, values: { ...base, ...o, ...col('c1', c1), ...col('c2', c2) } });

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
].map((p, i) => ({ id: 'b' + i, builtin: true, ...p }));

// kanály, ktoré predvoľba nemení
const KEEP = new Set(['dim', 'mR', 'mG', 'mB', 'mW', 'blind']);

class PresetStore {
  constructor(file) { this.file = file; this.user = []; this.load(); }
  load() {
    try {
      const a = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      if (Array.isArray(a)) this.user = a.filter(p => p && typeof p.name === 'string' && p.values && typeof p.values === 'object')
        .map(p => ({ id: String(p.id || crypto.randomBytes(4).toString('hex')), name: p.name.slice(0, 40), values: clean(p.values) }));
    } catch (e) { this.user = []; }
  }
  save() { fs.writeFileSync(this.file, JSON.stringify(this.user, null, 2)); }
  list() { return { builtin: BUILTIN, user: this.user }; }
  get(id) { return BUILTIN.find(p => p.id === id) || this.user.find(p => p.id === id); }
  add(name, arr) {
    const values = {};
    CHANNELS.forEach((c, i) => { if (!KEEP.has(c.k)) values[c.k] = arr[i] | 0; });
    const p = { id: crypto.randomBytes(4).toString('hex'), name: String(name || '').trim().slice(0, 40) || 'Moja predvoľba', values };
    this.user.push(p); this.save(); return p;
  }
  remove(id) { const n = this.user.length; this.user = this.user.filter(p => p.id !== id); if (n !== this.user.length) this.save(); }
  // zapíše predvoľbu do poľa hodnôt
  apply(p, arr) { for (const [k, v] of Object.entries(p.values)) if (k in KEY && !KEEP.has(k)) arr[KEY[k]] = Math.max(0, Math.min(255, v | 0)); }
}
function clean(v) { const o = {}; for (const [k, x] of Object.entries(v)) if (k in KEY && !KEEP.has(k)) o[k] = Math.max(0, Math.min(255, x | 0)); return o; }

module.exports = { PresetStore, BUILTIN };
