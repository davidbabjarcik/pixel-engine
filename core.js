'use strict';
// Jadro aplikácie: stav (manuál, DMX z Titanu, držané tlačidlá, blackout, prelínanie, Auto),
// výpočet snímky a API, ktoré nepotrebuje sieť ani súbory. Používa ho server aj webový náhľad.
const E = require('./engine');
const PB = require('./presets-builtin');
const { validate } = require('./config');

const K = E.KEY;
const bpmToDmx = b => Math.max(0, Math.min(255, Math.round((b - 10) * 255 / 230)));
const ease = k => k * k * (3 - 2 * k);

// presets: { list(), get(id), add(name, values), remove(id) }
// hooks: onCfg(cfg) uložiť nastavenia, onState({manual,current}) uložiť stav
function createCore({ cfg, presets, onCfg = () => {}, onState = () => {}, state0 = null }) {
  const NCH = E.CHANNELS.length;
  cfg = validate({ ...cfg });
  const dmxIn = new Uint8Array(NCH);
  const manual = Uint8Array.from(E.CHANNELS.map(c => c.d));
  if (state0 && Array.isArray(state0.manual) && state0.manual.length === NCH) manual.set(state0.manual.map(v => Math.max(0, Math.min(255, v | 0))));
  let current = state0 && typeof state0.current === 'string' ? state0.current : '';
  const fadeFrom = new Uint8Array(NCH), wA = new Uint8Array(NCH), wB = new Uint8Array(NCH);
  // držané tlačidlá: čas posledného „drží“; ovládač to posiela opakovane, inak sa po 1,5 s pustí samo
  const holds = { blind: 0, strobe: 0, wsync: 0 };
  const held = k => holds[k] && Date.now() - holds[k] < 1500;
  let fade = null, blackout = false, rA, rB, layoutRev = 0, now = 0, lastTime = null, beats = 0;
  let lastInput = 0, inputCount = 0;
  let ident = null; // { bar, mode, until }: hľadanie / test jedného svetla, samo sa vypne po minúte

  const build = () => { rA = E.makeRenderer(cfg); rB = E.makeRenderer(cfg); layoutRev++; };
  build();
  const saveState = () => onState({ manual: Array.from(manual), current });
  const inputActive = () => Date.now() - lastInput < 2500;
  const active = () => (cfg.source === 'manual' ? manual : dmxIn);

  // tempo z mikrofónu / MIDI clock (posiela pult v prehliadači); platí 3 s od poslednej správy, aj keď ovláda Titan
  let ext = null;
  const extOn = () => ext && Date.now() - ext.t < 3000;
  const bpmNow = src => (extOn() ? ext.bpm : E.decode(src).bpm);
  function withHolds(src, dst) {
    dst.set(src);
    if (extOn()) dst[K.bpm] = bpmToDmx(ext.bpm);
    if (held('blind')) dst[K.blind] = 255;
    if (held('strobe')) dst[K.strobe] = Math.max(dst[K.strobe], 200);
    if (held('wsync')) { dst[K.wsm] = 51; dst[K.wsi] = 255; dst[K.wsr] = Math.max(dst[K.wsr], 150); }
    return dst;
  }
  function toManual() {
    if (cfg.source === 'manual') return;
    if (inputActive()) manual.set(dmxIn); // prevezmi z Titanu len ak naozaj prichádza signál
    cfg.source = 'manual'; onCfg(cfg);
  }
  function apply(id, fadeSec) {
    const p = presets.get(String(id));
    if (!p) return false;
    toManual();
    fadeFrom.set(manual);
    const keepBpm = manual[K.bpm];
    PB.applyTo(p, manual);
    if (cfg.tempoLock) manual[K.bpm] = keepBpm; // naťukané tempo platí pre všetky predvoľby
    const dur = Number.isFinite(Number(fadeSec)) ? Math.max(0, Math.min(10, Number(fadeSec))) : cfg.fadeTime;
    fade = dur > 0 ? { start: now, dur } : null;
    current = p.id; beats = 0; saveState();
    return true;
  }
  function next() {
    const ids = cfg.playlist.ids.filter(id => presets.get(id));
    if (!ids.length) return false;
    let id;
    if (cfg.playlist.random && ids.length > 1) { do id = ids[Math.floor(Math.random() * ids.length)]; while (id === current); }
    else id = ids[(ids.indexOf(current) + 1) % ids.length];
    return apply(id);
  }

  // vlastný efekt lišty: predvoľba nanesená na hlavné hodnoty (dimmer, mastre a tempo ostávajú z hlavného ovládania)
  let pass = null;
  function altFor(src) {
    if (!cfg.bars.some(b => b.fx)) return undefined;
    return cfg.bars.map(b => {
      const p = b.fx && presets.get(b.fx); if (!p) return null;
      const a = Uint8Array.from(src); PB.applyTo(p, a); a[K.bpm] = src[K.bpm]; return a;
    });
  }
  // zdroj každého svetla: kanál Zdroj (všetko Efekt / Titan / Mix) prebije stĺpec Zdroj z Patchu
  const srcNow = () => { const o = E.SRC[(active()[K.src] || 0) >> 6]; return cfg.bars.map(b => o || b.src); };
  let clock = 0; // doby od štartu; tempo mení rýchlosť, nie fázu
  const rnd = (r, src, time) => r(src, time, null, altFor(src), clock);

  // time v sekundách (monotónny)
  function frame(time) {
    const dt = lastTime === null ? 0 : Math.max(0, Math.min(1, time - lastTime));
    lastTime = time; now = time;
    const man = cfg.source === 'manual';
    clock += dt * bpmNow(man ? manual : dmxIn) / 60;
    if (man && cfg.playlist.on) {
      beats += dt * bpmNow(manual) / 60;
      if (beats >= cfg.playlist.bars * 4) { beats = 0; next(); }
    }
    let out;
    if (ident && Date.now() > ident.until) ident = null;
    if (ident) return rB(manual, time, ident);
    if (fade && man) {
      const k = Math.min(1, (time - fade.start) / fade.dur), m = ease(k);
      const a = rnd(rA, withHolds(fadeFrom, wA), time);
      out = rnd(rB, withHolds(manual, wB), time);
      for (let p = 0; p < out.packets.length; p++) {
        const x = a.packets[p].data, y = out.packets[p].data;
        for (let i = 0; i < y.length; i++) y[i] = Math.round(x[i] + (y[i] - x[i]) * m);
      }
      const x = a.preview, y = out.preview;
      for (let i = 0; i < y.length; i++) y[i] = Math.round(x[i] + (y[i] - x[i]) * m);
      if (k >= 1) fade = null;
    } else {
      out = rnd(rB, withHolds(active(), wB), time);
    }
    const eff = srcNow();
    if (pass) {
      pass(out, eff); // Titan pixely (zdroj Titan/Mix) a riadiace kanály hlavíc (pan, tilt…)
      if (eff.some(s => s !== 'fx')) rB.readBack(new Set(eff.map((s, i) => (s !== 'fx' ? i : -1)).filter(i => i >= 0))); // náhľad = to, čo naozaj ide von
    }
    if (blackout) { for (const p of out.packets) p.data.fill(0); out.preview.fill(0); }
    return out;
  }

  // Titan: ktorá predvoľba zodpovedá prijatým hodnotám (tempo, dimmer a mastre sa neporovnávajú)
  let mKey = '', mId = '';
  function matchPreset(v) {
    const key = v.join(); if (key === mKey) return mId;
    const same = (k, a, b) => k === 'bank' ? (a >= 128) === (b >= 128) : k === 'fx' ? Math.floor(a / E.SLOT) === Math.floor(b / E.SLOT) : k === 'wsm' ? Math.floor(a / 51) === Math.floor(b / 51) : Math.abs(a - b) <= 2;
    const l = presets.list(), all = [...l.user, ...l.builtin];
    const hit = all.find(p => Object.entries(p.values).every(([k, x]) => k === 'bpm' || !(k in K) || PB.KEEP.has(k) || same(k, v[K[k]] | 0, x | 0)));
    mKey = key; mId = hit ? hit.id : ''; return mId;
  }
  function live() {
    return {
      tempoLock: cfg.tempoLock, blackout, holds: { blind: !!held('blind'), strobe: !!held('strobe'), wsync: !!held('wsync') }, fadeTime: cfg.fadeTime, playlist: cfg.playlist, favs: cfg.favs, current, titanPreset: cfg.source === 'dmx' ? matchPreset(Array.from(active())) : '', srcAll: E.SRC[(active()[K.src] || 0) >> 6] || 'patch',
      ident: ident ? { bar: ident.bar, mode: ident.mode } : null, fading: !!fade, bpm: Math.round(bpmNow(active())), ext: extOn() ? ext.src : '', beat: Math.floor(beats), bars: cfg.playlist.bars,
    };
  }

  // jednoduché API: vráti { code, body } alebo null, ak cestu nepozná
  function api(method, url, b = {}) {
    const r = (body, code = 200) => ({ code, body });
    if (method === 'POST' && url === '/api/manual') {
      if (Array.isArray(b.values)) b.values.slice(0, NCH).forEach((v, i) => { manual[i] = Math.max(0, Math.min(255, v | 0)); });
      if (Number.isInteger(b.i) && b.i >= 0 && b.i < NCH) manual[b.i] = Math.max(0, Math.min(255, b.v | 0));
      saveState();
      return r({ values: Array.from(manual) });
    }
    if (method === 'POST' && url === '/api/source') {
      if (b.source === 'manual') { if (b.copy) toManual(); else { cfg.source = 'manual'; onCfg(cfg); } }
      else { cfg.source = 'dmx'; fade = null; onCfg(cfg); }
      return r({ source: cfg.source, values: Array.from(manual) });
    }
    if (url === '/api/presets' && method === 'GET') return r(presets.list());
    if (url === '/api/presets' && method === 'POST') { presets.add(b.name, active()); return r(presets.list()); }
    if (url === '/api/presets/apply' && method === 'POST') {
      if (!apply(b.id, b.fade)) return r({ error: 'Predvoľba neexistuje' }, 404);
      return r({ source: cfg.source, values: Array.from(manual), live: live() });
    }
    if (url.startsWith('/api/presets/') && method === 'DELETE') {
      const id = decodeURIComponent(url.slice(13));
      presets.remove(id);
      if (cfg.playlist.ids.includes(id)) { cfg.playlist.ids = cfg.playlist.ids.filter(x => x !== id); onCfg(cfg); }
      return r(presets.list());
    }
    if (url === '/api/live' && method === 'GET') return r(live());
    if (url === '/api/live' && method === 'POST') {
      if (typeof b.blackout === 'boolean') blackout = b.blackout;
      const c = {};
      if (b.fadeTime !== undefined) c.fadeTime = b.fadeTime;
      if (typeof b.tempoLock === 'boolean') c.tempoLock = b.tempoLock;
      if (b.playlist && typeof b.playlist === 'object') c.playlist = { ...cfg.playlist, ...b.playlist };
      if (Array.isArray(b.favs)) c.favs = b.favs;
      if (Object.keys(c).length) {
        const wasOn = cfg.playlist.on;
        cfg = validate({ ...cfg, ...c }); onCfg(cfg);
        if (cfg.playlist.on && !wasOn) { beats = 0; toManual(); if (!cfg.playlist.ids.includes(current)) next(); }
      }
      return r(live());
    }
    if (url === '/api/live/next' && method === 'POST') { next(); return r(live()); }
    if (url === '/api/ident' && method === 'POST') {
      const bar = Number(b.bar);
      ident = (b.mode === 'find' || b.mode === 'test') && Number.isInteger(bar) && bar >= 0 && bar < cfg.bars.length
        ? { bar, mode: b.mode, until: Date.now() + 60000 } : null;
      return r(live());
    }
    if (url === '/api/hold' && method === 'POST') {
      if (b.k in holds) holds[b.k] = b.on ? Date.now() : 0;
      return r(live());
    }
    if (url === '/api/tempo' && method === 'POST') {
      const bpm = Number(b.bpm);
      if (bpm >= 10 && bpm <= 240) ext = { bpm, t: Date.now(), src: b.src === 'midi' ? 'midi' : 'mic' };
      else ext = null;
      return r({ live: live() });
    }
    if (url === '/api/tap' && method === 'POST') {
      const bpm = Number(b.bpm);
      if (bpm >= 10 && bpm <= 240) {
        toManual(); manual[K.bpm] = bpmToDmx(bpm); saveState();
        if (!cfg.tempoLock) { cfg = validate({ ...cfg, tempoLock: true }); onCfg(cfg); }
      }
      return r({ values: Array.from(manual), live: live() });
    }
    return null;
  }

  return {
    get cfg() { return cfg; },
    setPass(fn) { pass = fn; },
    setCfg(next) { cfg = validate({ ...cfg, ...next, cid: cfg.cid }); build(); onCfg(cfg); if (ident && ident.bar >= cfg.bars.length) ident = null; return cfg; },
    setDmx(data, address) { const a = address - 1; for (let i = 0; i < NCH; i++) dmxIn[i] = data[a + i] || 0; inputCount++; lastInput = Date.now(); },
    input: () => ({ count: inputCount, last: lastInput, ok: inputActive() }),
    values: () => Array.from(active()),
    layoutRev: () => layoutRev,
    frame, live, api, apply, next,
  };
}

module.exports = { createCore, bpmToDmx };
