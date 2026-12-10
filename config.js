'use strict';
// Konfigurácia: predvolené hodnoty a kontrola. Bez závislostí na sieti/súboroch (používa ju aj webový náhľad).
const E = require('./engine');
const SACN_PORT = 5568;

const DEF = {
  mirror: '', mode: 'RGBW', order: 'RGBW', gamma: 1, target: '', localIp: '', priority: 150, fps: 40, outPort: SACN_PORT, output: 'sacn', artBase: 1, artPort: 6454,
  input: 'sacn', ctrlUniverse: 9, ctrlAddress: 1, inPort: 0,
  source: 'dmx', httpPort: 8787, cid: '', mapping: 'groups', bars: null, requireApproval: true,
  fadeTime: 1, tempoLock: false, playlist: { on: false, ids: [], bars: 8, random: false },
};
const MAX_BARS = 128;

function defaultBars(c) {
  const n = c.lines || 8, px = c.pixels || 128, u0 = c.outUniverse || 1;
  return Array.from({ length: n }, (_, i) => ({ name: 'Lišta ' + (i + 1), pixels: px, target: '', universe: u0 + i, address: 1, reverse: false, group: i + 1, x: 0, y: i * 12, angle: 0 }));
}
const isIp = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every(x => +x <= 255);
// cieľ nody: IP alebo IP:port (vlastný port nody)
const isTarget = s => { const m = /^([\d.]+)(?::(\d{1,5}))?$/.exec(s); return !!m && isIp(m[1]) && (!m[2] || (+m[2] >= 1 && +m[2] <= 65535)); };
const int = (v, lo, hi, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
function validate(c) {
  c.mode = c.mode === 'RGB' ? 'RGB' : 'RGBW';
  const ch = c.mode === 'RGB' ? 3 : 4;
  const ord = String(c.order || '').toUpperCase();
  c.order = ord.length === ch && [...ord].sort().join('') === (ch === 3 ? 'BGR' : 'BGRW') ? ord : (ch === 3 ? 'RGB' : 'RGBW');
  c.gamma = num(c.gamma, 1, 3, 1);
  c.priority = int(c.priority, 0, 200, 150);
  c.fps = int(c.fps, 10, 60, 40);
  c.outPort = int(c.outPort, 1, 65535, SACN_PORT);
  c.inPort = int(c.inPort, 0, 65535, 0);
  c.output = c.output === 'artnet' ? 'artnet' : 'sacn';
  c.artBase = Number(c.artBase) === 0 ? 0 : 1;
  c.artPort = int(c.artPort, 1, 65535, 6454);
  c.passOffset = int(c.passOffset, -63999, 63999, 0); // pixely z Titanu: vstupný universe = universe svetla + posun
  c.input = c.input === 'artnet' ? 'artnet' : 'sacn';
  c.ctrlUniverse = int(c.ctrlUniverse, 0, 63999, 9);
  c.ctrlAddress = int(c.ctrlAddress, 1, 512 - E.CHANNELS.length + 1, 1);
  c.source = c.source === 'manual' ? 'manual' : 'dmx';
  c.httpPort = int(c.httpPort, 1, 65535, 8787);
  c.target = String(c.target || '').trim(); if (c.target && !isTarget(c.target)) c.target = '';
  // kópia výstupu (Capture, vizualizér na inom počítači): IP alebo IP:port, viac oddelených čiarkou
  c.mirror = String(c.mirror || '').split(/[,;\s]+/).filter(isTarget).slice(0, 8).join(', ');
  c.localIp = String(c.localIp || '').trim(); if (c.localIp && !isIp(c.localIp)) c.localIp = '';
  c.mapping = E.MAPPINGS[c.mapping] ? c.mapping : 'groups';
  c.requireApproval = c.requireApproval !== false;
  c.fadeTime = num(c.fadeTime, 0, 10, 1);
  c.tempoLock = !!c.tempoLock;
  const pl = c.playlist && typeof c.playlist === 'object' ? c.playlist : {};
  c.playlist = {
    on: !!pl.on, random: !!pl.random,
    bars: [1, 2, 4, 8, 16, 32].includes(Number(pl.bars)) ? Number(pl.bars) : 8,
    ids: Array.isArray(pl.ids) ? [...new Set(pl.ids.map(String).filter(s => s.length <= 40))].slice(0, 200) : [],
  };
  c.types = vTypes(c.types);
  E.setCustomTypes(c.types);
  c.favs = Array.isArray(c.favs) ? [...new Set(c.favs.map(String).filter(s => s.length <= 40))].slice(0, 200) : []; // obľúbené predvoľby (pult)
  c.bars = vBars(Array.isArray(c.bars) ? c.bars : defaultBars({}), ch);
  if (!c.bars.length) c.bars = defaultBars({ lines: 1 });
  // uložené rozloženia: { name, mapping, bars }
  c.layouts = (Array.isArray(c.layouts) ? c.layouts : []).filter(l => l && typeof l === 'object' && Array.isArray(l.bars) && l.bars.length).slice(0, 50)
    .map(l => ({ name: String(l.name || 'Rozloženie').slice(0, 40), mapping: E.MAPPINGS[l.mapping] ? l.mapping : 'groups', bars: vBars(l.bars, ch) }));
  return c;
}

// vlastné typy svetiel (zadané v Nastaveniach)
function vTypes(list) {
  const ids = new Set();
  return (Array.isArray(list) ? list : []).filter(t => t && typeof t === 'object').slice(0, 30).map((t, i) => {
    let id = /^u[a-z0-9]{1,12}$/.test(t.id) && !ids.has(t.id) ? t.id : '';
    for (let n = i + 1; !id; n++) if (!ids.has('u' + n)) id = 'u' + n;
    ids.add(id);
    const col = String(t.colors || '').toUpperCase();
    const colors = /^[RGBW]{3,4}$/.test(col) && new Set(col).size === col.length && /R/.test(col) && /G/.test(col) && /B/.test(col) ? col : 'RGB';
    const pch = colors.length, start = int(t.start, 1, 513 - pch, 1);
    const pixels = int(t.pixels, 1, Math.floor((513 - start) / pch), 8), need = start - 1 + pixels * pch;
    const channels = int(t.channels, need, 512, need);
    const fixed = (Array.isArray(t.fixed) ? t.fixed : []).map(f => ({ ch: int(f && f.ch, 0, 512, 0), val: int(f && f.val, 0, 255, 0) }))
      .filter(f => f.ch && f.ch <= channels && (f.ch < start || f.ch > need)).slice(0, 64);
    return { id, name: String(t.name || 'Vlastné svetlo ' + (i + 1)).trim().slice(0, 30) || 'Svetlo', pixels, colors, start, channels, fixed };
  });
}

function vBars(list, ch) {
  return list.slice(0, MAX_BARS).map((b, i) => {
    b = b && typeof b === 'object' ? b : {};
    const type = E.TYPES[b.type] ? b.type : 'strip', T = E.TYPES[type];
    const address = int(b.address, 1, T.channels ? 513 - T.channels : 512, 1);
    const target = String(b.target || '').trim();
    return {
      type,
      name: String(b.name || 'Lišta ' + (i + 1)).slice(0, 24),
      pixels: T.pixels || int(b.pixels, 1, Math.floor((513 - address) / ch), 128),
      target: isTarget(target) ? target : '',
      universe: int(b.universe, 1, 63999, i + 1),
      address,
      reverse: !!b.reverse,
      src: ['titan', 'mix'].includes(b.src) ? b.src : 'fx', // fx = efekt, titan = pixely z Titanu, mix = HTP oboch
      fx: typeof b.fx === 'string' ? b.fx.slice(0, 40) : '', // vlastná predvoľba svetla ('' = hlavný efekt)
      group: int(b.group, 1, 999, i + 1),
      x: num(b.x, -100000, 100000, 0), y: num(b.y, -100000, 100000, 0),
      angle: ((num(b.angle, -3600, 3600, 0) % 360) + 360) % 360,
    };
  });
}

module.exports = { DEF, MAX_BARS, defaultBars, validate, isIp };
