'use strict';
// Pixel Engine: Titan -> (sACN/Art-Net, 26 kanálov) -> efekty -> sACN 8 universov -> LED noda
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const E = require('./engine');
const N = require('./net');

const CFG_PATH = process.env.PXENG_CONFIG || path.join(__dirname, 'config.json');
const DEF = {
  lines: 8, pixels: 128, mode: 'RGBW', order: 'RGBW', gamma: 1,
  outUniverse: 1, target: '', localIp: '', priority: 150, fps: 40, outPort: N.SACN_PORT,
  input: 'sacn', ctrlUniverse: 9, ctrlAddress: 1, inPort: 0,
  source: 'dmx', httpPort: 8080, cid: '',
};

function loadCfg() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(CFG_PATH, 'utf8')); } catch (e) { /* prvé spustenie */ }
  c = { ...DEF, ...c };
  if (!/^[0-9a-f]{32}$/.test(c.cid)) c.cid = crypto.randomBytes(16).toString('hex');
  return c;
}
function validate(c) {
  const int = (v, lo, hi, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  c.mode = c.mode === 'RGB' ? 'RGB' : 'RGBW';
  const ch = c.mode === 'RGB' ? 3 : 4;
  c.lines = int(c.lines, 1, 64, 8);
  c.pixels = int(c.pixels, 1, Math.floor(512 / ch), 128);
  const ord = String(c.order || '').toUpperCase();
  const want = ch === 3 ? 'BGR' : 'BGRW';
  c.order = ord.length === ch && [...ord].sort().join('') === want ? ord : (ch === 3 ? 'RGB' : 'RGBW');
  c.gamma = Math.max(1, Math.min(3, Number(c.gamma) || 1));
  c.outUniverse = int(c.outUniverse, 1, 63999, 1);
  c.priority = int(c.priority, 0, 200, 150);
  c.fps = int(c.fps, 10, 60, 40);
  c.outPort = int(c.outPort, 1, 65535, N.SACN_PORT);
  c.inPort = int(c.inPort, 0, 65535, 0);
  c.input = c.input === 'artnet' ? 'artnet' : 'sacn';
  c.ctrlUniverse = int(c.ctrlUniverse, 0, 63999, 9);
  c.ctrlAddress = int(c.ctrlAddress, 1, 512 - E.CHANNELS.length + 1, 1);
  c.source = c.source === 'manual' ? 'manual' : 'dmx';
  c.httpPort = int(c.httpPort, 1, 65535, 8080);
  c.target = String(c.target || '').trim();
  if (c.target && !/^\d{1,3}(\.\d{1,3}){3}$/.test(c.target)) c.target = '';
  c.localIp = String(c.localIp || '').trim();
  return c;
}

let cfg = validate(loadCfg());
const save = () => { try { fs.writeFileSync(CFG_PATH, JSON.stringify(cfg, null, 2)); } catch (e) { console.error('Neviem uložiť config:', e.message); } };
save();

const NCH = E.CHANNELS.length;
const dmxIn = new Uint8Array(NCH);
const manual = Uint8Array.from(E.CHANNELS.map(c => c.d));
let inputCount = 0, lastInput = 0, seen = new Map(), lastError = '';
let render, sender, receiver, loop, frames = 0, outFps = 0, lastPreview = null;
const t0 = process.hrtime.bigint();

function onSeen(kind, u) {
  if (kind === 'error') { lastError = String(u); return; }
  seen.set(kind + ':' + u, Date.now());
}
function onData(data) {
  const a = cfg.ctrlAddress - 1;
  for (let i = 0; i < NCH; i++) dmxIn[i] = data[a + i] || 0;
  inputCount++; lastInput = Date.now();
}

function start() {
  stop();
  render = E.makeRenderer(cfg);
  sender = new N.SacnSender({ cid: cfg.cid, priority: cfg.priority, target: cfg.target, localIp: cfg.localIp, port: cfg.outPort });
  const inOpts = { universe: cfg.ctrlUniverse, localIp: cfg.localIp };
  if (cfg.inPort) inOpts.port = cfg.inPort;
  receiver = cfg.input === 'artnet' ? N.artnetReceiver(inOpts, onData, onSeen) : N.sacnReceiver(inOpts, onData, onSeen);
  const period = 1000 / cfg.fps;
  let next = Date.now();
  const tick = () => {
    const time = Number(process.hrtime.bigint() - t0) / 1e9;
    const vals = cfg.source === 'manual' ? manual : dmxIn;
    const out = render(vals, time);
    for (let i = 0; i < out.universes.length; i++) sender.send(cfg.outUniverse + i, out.universes[i]);
    lastPreview = out.preview; frames++;
    next += period; const now = Date.now();
    if (next < now - 200) next = now; // dobehnutie po uspaní
    loop = setTimeout(tick, Math.max(0, next - now));
  };
  tick();
}
function stop() {
  if (loop) clearTimeout(loop);
  if (sender) sender.close();
  if (receiver) receiver.close();
  loop = sender = receiver = null;
}
setInterval(() => { outFps = frames; frames = 0; }, 1000);
let pps = 0, lastCount = 0;
setInterval(() => { pps = inputCount - lastCount; lastCount = inputCount; }, 1000);

function status() {
  const now = Date.now();
  for (const [k, t] of seen) if (now - t > 5000) seen.delete(k);
  return {
    source: cfg.source, inputOk: now - lastInput < 2500, pps, lastAgo: lastInput ? now - lastInput : null,
    outFps, values: Array.from(cfg.source === 'manual' ? manual : dmxIn),
    seen: [...seen.keys()].sort(), error: lastError, sendErrors: sender ? sender.errors : 0,
  };
}

// ---------- HTTP / UI ----------
const clients = new Set();
const PUBLIC = path.join(__dirname, 'public');
function body(req) {
  return new Promise((res, rej) => {
    let s = ''; req.on('data', d => { s += d; if (s.length > 1e5) req.destroy(); });
    req.on('end', () => { try { res(JSON.parse(s || '{}')); } catch (e) { rej(e); } });
  });
}
function json(res, obj, code = 200) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  try {
    if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(path.join(PUBLIC, 'index.html')).pipe(res);
    }
    if (req.method === 'GET' && url === '/api/info') {
      return json(res, { cfg, channels: E.CHANNELS, fx: E.FX, slot: E.SLOT, interfaces: N.ipv4List() });
    }
    if (req.method === 'POST' && url === '/api/config') {
      const b = await body(req);
      const oldHttp = cfg.httpPort;
      cfg = validate({ ...cfg, ...b, cid: cfg.cid });
      save(); start();
      return json(res, { cfg, restartNeeded: cfg.httpPort !== oldHttp });
    }
    if (req.method === 'POST' && url === '/api/manual') {
      const b = await body(req);
      if (Array.isArray(b.values)) b.values.slice(0, NCH).forEach((v, i) => { manual[i] = Math.max(0, Math.min(255, v | 0)); });
      if (Number.isInteger(b.i) && b.i >= 0 && b.i < NCH) manual[b.i] = Math.max(0, Math.min(255, b.v | 0));
      return json(res, { values: Array.from(manual) });
    }
    if (req.method === 'POST' && url === '/api/source') {
      const b = await body(req);
      cfg.source = b.source === 'manual' ? 'manual' : 'dmx'; save();
      if (b.copy && cfg.source === 'manual') manual.set(dmxIn);
      return json(res, { source: cfg.source });
    }
    if (req.method === 'GET' && url === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('retry: 1000\n\n');
      clients.add(res); req.on('close', () => clients.delete(res));
      return;
    }
    res.writeHead(404); res.end('Nenájdené');
  } catch (e) { json(res, { error: e.message }, 400); }
});

setInterval(() => {
  if (!clients.size || !lastPreview) return;
  const msg = `event: frame\ndata: ${cfg.lines},${cfg.pixels},${Buffer.from(lastPreview).toString('base64')}\n\n`;
  for (const c of clients) c.write(msg);
}, 50);
setInterval(() => {
  if (!clients.size) return;
  const msg = `event: status\ndata: ${JSON.stringify(status())}\n\n`;
  for (const c of clients) c.write(msg);
}, 250);

start();
server.listen(cfg.httpPort, () => {
  console.log(`Pixel Engine beží. Otvor http://localhost:${cfg.httpPort}`);
  for (const a of N.ipv4List()) console.log(`  z iného zariadenia: http://${a.address}:${cfg.httpPort}  (${a.name})`);
  console.log(`Vstup: ${cfg.input} universe ${cfg.ctrlUniverse}, adresa ${cfg.ctrlAddress}. Výstup: sACN universe ${cfg.outUniverse}–${cfg.outUniverse + cfg.lines - 1} -> ${cfg.target || 'multicast'}`);
});
server.on('error', e => { console.error('HTTP chyba:', e.message); process.exit(1); });
const bye = () => {
  if (loop) clearTimeout(loop); loop = null;
  const us = Array.from({ length: cfg.lines }, (_, i) => cfg.outUniverse + i);
  const quit = () => { stop(); process.exit(0); };
  setTimeout(quit, 500);
  if (sender) sender.terminate(us, quit); else quit();
};
process.on('SIGINT', bye); process.on('SIGTERM', bye);
