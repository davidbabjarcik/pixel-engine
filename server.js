'use strict';
// Pixel Engine: Titan -> (sACN/Art-Net, 26 kanálov) -> efekty -> sACN na jednu alebo viac LED nôd
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const E = require('./engine');
const N = require('./net');
const { PresetStore } = require('./presets');
const { DEF, defaultBars, validate } = require('./config');
const { DeviceStore } = require('./devices');
const VERSION = require('./package.json').version;

const CFG_PATH = process.env.PXENG_CONFIG || path.join(__dirname, 'config.json');
const PRESET_PATH = process.env.PXENG_PRESETS || path.join(path.dirname(CFG_PATH), 'presets.json');
function loadCfg() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(CFG_PATH, 'utf8')); } catch (e) { /* prvé spustenie */ }
  if (!Array.isArray(c.bars)) c.bars = defaultBars(c); // prechod z 0.1.0
  delete c.lines; delete c.pixels; delete c.outUniverse;
  c = { ...DEF, ...c };
  if (!/^[0-9a-f]{32}$/.test(c.cid)) c.cid = crypto.randomBytes(16).toString('hex');
  return c;
}
let cfg = validate(loadCfg());
const save = () => { try { fs.writeFileSync(CFG_PATH, JSON.stringify(cfg, null, 2)); } catch (e) { console.error('Neviem uložiť config:', e.message); } };
save();
const presets = new PresetStore(PRESET_PATH);
const devices = new DeviceStore(process.env.PXENG_DEVICES || path.join(path.dirname(CFG_PATH), 'devices.json'));

const NCH = E.CHANNELS.length;
const dmxIn = new Uint8Array(NCH);
const manual = Uint8Array.from(E.CHANNELS.map(c => c.d));
let inputCount = 0, lastInput = 0, seen = new Map(), lastError = '';
let render, sender, receiver, loop, frames = 0, outFps = 0, lastPreview = null, layoutRev = 0;
const t0 = process.hrtime.bigint();

function onSeen(kind, u) { if (kind === 'error') { lastError = String(u); return; } seen.set(kind + ':' + u, Date.now()); }
function onData(data) {
  const a = cfg.ctrlAddress - 1;
  for (let i = 0; i < NCH; i++) dmxIn[i] = data[a + i] || 0;
  inputCount++; lastInput = Date.now();
}

function buildRenderer() { render = E.makeRenderer(cfg); layoutRev++; }
function startNet() {
  stopNet();
  sender = new N.SacnSender({ cid: cfg.cid, priority: cfg.priority, localIp: cfg.localIp, port: cfg.outPort });
  const inOpts = { universe: cfg.ctrlUniverse, localIp: cfg.localIp };
  if (cfg.inPort) inOpts.port = cfg.inPort;
  receiver = cfg.input === 'artnet' ? N.artnetReceiver(inOpts, onData, onSeen) : N.sacnReceiver(inOpts, onData, onSeen);
  lastError = '';
}
function stopNet() { if (sender) sender.close(); if (receiver) receiver.close(); sender = receiver = null; }
function startLoop() {
  if (loop) clearTimeout(loop);
  let next = Date.now();
  const tick = () => {
    const time = Number(process.hrtime.bigint() - t0) / 1e9;
    const out = render(cfg.source === 'manual' ? manual : dmxIn, time);
    if (sender) for (const p of out.packets) sender.send(p.universe, p.data, p.target);
    lastPreview = out.preview; frames++;
    next += 1000 / cfg.fps; const now = Date.now();
    if (next < now - 200) next = now;
    loop = setTimeout(tick, Math.max(0, next - now));
  };
  tick();
}
setInterval(() => { outFps = frames; frames = 0; }, 1000);
let pps = 0, lastCount = 0;
setInterval(() => { pps = inputCount - lastCount; lastCount = inputCount; }, 1000);

function status() {
  const now = Date.now();
  for (const [k, t] of seen) if (now - t > 5000) seen.delete(k);
  return {
    source: cfg.source, inputOk: now - lastInput < 2500, pps, lastAgo: lastInput ? now - lastInput : null,
    outFps, values: Array.from(cfg.source === 'manual' ? manual : dmxIn), layoutRev,
    seen: [...seen.keys()].sort(), error: lastError, sendErrors: sender ? sender.errors : 0,
    pending: devices.pendingCount(),
  };
}

// ---------- HTTP / UI ----------
const clients = new Set();
const PUBLIC = path.join(__dirname, 'public');
function body(req) {
  return new Promise((res, rej) => {
    let s = ''; req.on('data', d => { s += d; if (s.length > 1e6) req.destroy(); });
    req.on('end', () => { try { res(JSON.parse(s || '{}')); } catch (e) { rej(e); } });
  });
}
function json(res, obj, code = 200) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }
const NET_KEYS = ['input', 'ctrlUniverse', 'inPort', 'localIp', 'priority', 'outPort'];

// --- prístup z iných zariadení ---
const COOKIE = 'pxeng_dev';
const cleanIp = a => String(a || '').replace(/^::ffff:/, '');
// PXENG_LOCAL_IPS (čiarkou oddelené) prepíše, ktoré adresy sa berú ako tento počítač (napr. na testy)
const LOCAL_IPS = process.env.PXENG_LOCAL_IPS ? process.env.PXENG_LOCAL_IPS.split(',').map(s => s.trim()) : null;
function isLocal(req) {
  const ip = cleanIp(req.socket.remoteAddress);
  if (LOCAL_IPS) return LOCAL_IPS.includes(ip);
  return ip === '::1' || ip.startsWith('127.') || N.ipv4List().some(a => a.address === ip);
}
function cookie(req) {
  const m = /(?:^|;\s*)pxeng_dev=([0-9a-f]{48})/.exec(req.headers.cookie || '');
  return m ? m[1] : '';
}
const setCookie = (res, tok) => res.setHeader('Set-Cookie', `${COOKIE}=${tok}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly`);
function sendFile(res, f, type) {
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  fs.createReadStream(path.join(PUBLIC, f)).pipe(res);
}
const urls = () => N.ipv4List().map(a => ({ name: a.name, url: `http://${a.address}:${cfg.httpPort}` }));

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  try {
    const local = isLocal(req), tok = cookie(req);
    const allowed = local || !cfg.requireApproval || !!devices.isApproved(tok);
    if (req.method === 'GET' && url === '/qrcode.js') return sendFile(res, 'qrcode.js', 'text/javascript; charset=utf-8');
    // párovanie: zariadenie požiada, PC povolí
    if (url === '/pair/status') return json(res, { status: allowed ? 'approved' : devices.status(tok) });
    if (url === '/pair/request' && req.method === 'POST') {
      if (allowed) return json(res, { status: 'approved' });
      const b = await body(req);
      const t = devices.request(tok, String(b.name || ''), cleanIp(req.socket.remoteAddress), req.headers['user-agent']);
      setCookie(res, t);
      console.log(`Zariadenie „${String(b.name || '').slice(0, 40)}“ (${cleanIp(req.socket.remoteAddress)}) žiada o prístup. Povoľ ho v aplikácii na tomto počítači.`);
      return json(res, { status: 'pending' });
    }
    if (!allowed) {
      if (req.method === 'GET' && (url === '/' || url === '/index.html')) return sendFile(res, 'pair.html', 'text/html; charset=utf-8');
      return json(res, { error: 'Zariadenie nie je povolené' }, 401);
    }
    if (req.method === 'GET' && (url === '/' || url === '/index.html')) return sendFile(res, 'index.html', 'text/html; charset=utf-8');
    if (req.method === 'GET' && url === '/api/info') {
      return json(res, { version: VERSION, cfg, channels: E.CHANNELS, fx: E.FX, slot: E.SLOT, mappings: E.MAPPINGS, interfaces: N.ipv4List(), local, urls: urls() });
    }
    // správa zariadení len z počítača, kde aplikácia beží
    if (url.startsWith('/api/devices')) {
      if (!local) return json(res, { error: 'Zariadenia sa spravujú len na počítači s aplikáciou' }, 403);
      if (req.method === 'GET') return json(res, { ...devices.list(), requireApproval: cfg.requireApproval, urls: urls() });
      const b = await body(req), act = url.slice(13);
      if (act === 'approve') devices.approve(String(b.id));
      else if (act === 'deny') devices.deny(String(b.id));
      else if (act === 'remove') { const t = devices.remove(String(b.id)); if (t) for (const c of clients) if (c.tok === t) c.end(); }
      else if (act === 'require') { cfg.requireApproval = !!b.on; save(); }
      return json(res, { ...devices.list(), requireApproval: cfg.requireApproval, urls: urls() });
    }
    if (req.method === 'POST' && url === '/api/config') {
      const b = await body(req);
      if (!local) delete b.requireApproval;
      const old = cfg;
      cfg = validate({ ...cfg, ...b, cid: cfg.cid });
      save(); buildRenderer();
      if (NET_KEYS.some(k => old[k] !== cfg[k])) startNet();
      return json(res, { cfg, restartNeeded: cfg.httpPort !== old.httpPort });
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
      if (b.copy && cfg.source === 'manual' && Date.now() - lastInput < 2500) manual.set(dmxIn);
      return json(res, { source: cfg.source, values: Array.from(manual) });
    }
    if (url === '/api/presets' && req.method === 'GET') return json(res, presets.list());
    if (url === '/api/presets' && req.method === 'POST') {
      const b = await body(req);
      presets.add(b.name, cfg.source === 'manual' ? manual : dmxIn);
      return json(res, presets.list());
    }
    if (url.startsWith('/api/presets/') && req.method === 'DELETE') {
      presets.remove(decodeURIComponent(url.slice(13)));
      return json(res, presets.list());
    }
    if (url === '/api/presets/apply' && req.method === 'POST') {
      const b = await body(req); const p = presets.get(String(b.id));
      if (!p) return json(res, { error: 'Predvoľba neexistuje' }, 404);
      // z Titanu prevezmi hodnoty (mastre, dimmer) len ak naozaj prichádza signál
      if (cfg.source !== 'manual') { if (Date.now() - lastInput < 2500) manual.set(dmxIn); cfg.source = 'manual'; save(); }
      presets.apply(p, manual);
      return json(res, { source: cfg.source, values: Array.from(manual) });
    }
    if (req.method === 'GET' && url === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('retry: 1000\n\n');
      res.tok = tok; clients.add(res); req.on('close', () => clients.delete(res));
      return;
    }
    res.writeHead(404); res.end('Nenájdené');
  } catch (e) { json(res, { error: e.message }, 400); }
});

setInterval(() => {
  if (!clients.size || !lastPreview) return;
  const msg = `event: frame\ndata: ${layoutRev},${Buffer.from(lastPreview).toString('base64')}\n\n`;
  for (const c of clients) c.write(msg);
}, 50);
setInterval(() => {
  if (!clients.size) return;
  const msg = `event: status\ndata: ${JSON.stringify(status())}\n\n`;
  for (const c of clients) c.write(msg);
}, 250);

buildRenderer(); startNet(); startLoop();
server.listen(cfg.httpPort, () => {
  console.log(`Pixel Engine ${VERSION} beží. Otvor http://localhost:${cfg.httpPort}`);
  for (const u of urls()) console.log(`  z iPadu / mobilu na tej istej sieti: ${u.url}  (${u.name})`);
  console.log(cfg.requireApproval ? '  Nové zariadenie treba povoliť v aplikácii na tomto počítači.' : '  Pozor: povoľovanie zariadení je vypnuté, ovládať môže ktokoľvek v sieti.');
  const nodes = [...new Set(cfg.bars.map(b => b.target || cfg.target || 'multicast'))];
  console.log(`Vstup: ${cfg.input} universe ${cfg.ctrlUniverse}, adresa ${cfg.ctrlAddress}. Výstup: ${cfg.bars.length} líšt -> ${nodes.join(', ')}`);
});
server.on('error', e => { console.error('HTTP chyba:', e.message); process.exit(1); });
const bye = () => {
  if (loop) clearTimeout(loop); loop = null;
  const quit = () => { stopNet(); process.exit(0); };
  setTimeout(quit, 500);
  const us = [...new Map(cfg.bars.map(b => [(b.target || cfg.target) + '|' + b.universe, { u: b.universe, t: b.target || cfg.target }])).values()];
  if (sender) sender.terminate(us, quit); else quit();
};
process.on('SIGINT', bye); process.on('SIGTERM', bye);
