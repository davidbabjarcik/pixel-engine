'use strict';
// Pixel Engine: Titan (alebo vlastné ovládanie) -> efekty -> sACN na jednu alebo viac LED nôd
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const E = require('./engine');
const N = require('./net');
const { PresetStore } = require('./presets');
const { DEF, defaultBars } = require('./config');
const { DeviceStore } = require('./devices');
const { createCore } = require('./core');
const VERSION = require('./package.json').version;

// Nastavenia sa ukladajú na stále miesto v počítači, nie do priečinka aplikácie,
// takže ich nájde aj nová verzia rozbalená inde:
//   Mac: ~/Library/Application Support/Pixel Engine, Windows: %APPDATA%\Pixel Engine
function dataDir() {
  if (process.env.PXENG_DATA) return process.env.PXENG_DATA;
  const home = require('os').homedir();
  if (process.platform === 'darwin') return path.join(home, 'Library', 'Application Support', 'Pixel Engine');
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Pixel Engine');
  return path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'pixel-engine');
}
let DIR = process.env.PXENG_CONFIG ? path.dirname(process.env.PXENG_CONFIG) : dataDir();
try {
  fs.mkdirSync(DIR, { recursive: true });
  // prechod zo starších verzií: súbory z priečinka aplikácie sa raz skopírujú
  if (!process.env.PXENG_CONFIG) for (const f of ['config.json', 'presets.json', 'state.json', 'devices.json']) {
    const from = path.join(__dirname, f), to = path.join(DIR, f);
    if (fs.existsSync(from) && !fs.existsSync(to)) fs.copyFileSync(from, to);
  }
} catch (e) { console.error('Neviem použiť priečinok nastavení', DIR, '-', e.message, '→ ukladám vedľa aplikácie'); DIR = __dirname; }
const CFG_PATH = process.env.PXENG_CONFIG || path.join(DIR, 'config.json');
const PRESET_PATH = process.env.PXENG_PRESETS || path.join(DIR, 'presets.json');
const STATE_PATH = process.env.PXENG_STATE || path.join(DIR, 'state.json');
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };

function loadCfg() {
  let c = readJson(CFG_PATH) || {};
  if (!Array.isArray(c.bars)) c.bars = defaultBars(c); // prechod z 0.1.0
  delete c.lines; delete c.pixels; delete c.outUniverse;
  // 0.10.0: predvolený port 8080 → 8787 (8080 často drží iný program a adresa pre mobil by sa menila)
  if (!c.cfgVer && (c.httpPort === undefined || c.httpPort === 8080)) c.httpPort = 8787;
  c.cfgVer = 2;
  c = { ...DEF, ...c };
  if (!/^[0-9a-f]{32}$/.test(c.cid)) c.cid = crypto.randomBytes(16).toString('hex');
  return c;
}
const writeCfg = c => { try { fs.writeFileSync(CFG_PATH, JSON.stringify(c, null, 2)); } catch (e) { console.error('Neviem uložiť config:', e.message); } };
let stateT = null, stateLast = null;
const flushState = () => { clearTimeout(stateT); stateT = null; if (stateLast) { try { fs.writeFileSync(STATE_PATH, JSON.stringify(stateLast)); } catch (e) { /* ignor */ } stateLast = null; } };
const writeState = s => { stateLast = s; clearTimeout(stateT); stateT = setTimeout(flushState, 1000); };

const presets = new PresetStore(PRESET_PATH);
const devices = new DeviceStore(process.env.PXENG_DEVICES || path.join(DIR, 'devices.json'));
const core = createCore({ cfg: loadCfg(), presets, onCfg: writeCfg, onState: writeState, state0: readJson(STATE_PATH) });
let cfg = () => core.cfg;
writeCfg(cfg());

let seen = new Map(), lastError = '', sender, receiver, loop, frames = 0, outFps = 0, lastPreview = null;
const t0 = process.hrtime.bigint();
const onSeen = (kind, u) => { if (kind === 'error') { lastError = String(u); return; } seen.set(kind + ':' + u, Date.now()); };
const onData = data => core.setDmx(data, cfg().ctrlAddress);

// pixely z Titanu pre svetlá v režime Titan / Mix: posledné dáta každého vstupného universa
const passBuf = new Map();
const passSet = c => new Set(c.bars.map(b => b.universe + c.passOffset).filter(u => u > 0 && u !== c.ctrlUniverse)); // všetky: zdroj sa dá prepnúť aj kanálom
const netChanged = (a, b) => NET_KEYS.some(k => a[k] !== b[k]) || [...passSet(a)].join() !== [...passSet(b)].join();
const onExtra = (u, d) => {
  let e = passBuf.get(u); if (!e) passBuf.set(u, e = { data: new Uint8Array(512), t: 0 });
  e.data.fill(0); e.data.set(d.subarray(0, 512)); e.t = Date.now();
};
const mirrorsOf = c => (c.mirror ? c.mirror.split(', ') : []); // kópia výstupu pre Capture / vizualizér
core.setPass((out, eff) => {
  const c = cfg(), now = Date.now(), ch = c.mode === 'RGB' ? 3 : 4;
  for (let bi = 0; bi < c.bars.length; bi++) {
    const b = c.bars[bi], src = eff[bi], T = E.TYPES[b.type] || {};
    if (src === 'fx' && !T.head) continue;
    const pk = out.packets.find(p => p.universe === b.universe && p.target === (b.target || c.target || ''));
    if (!pk) continue;
    const e = passBuf.get(b.universe + c.passOffset), d = e && now - e.t < 3000 ? e.data : null; // bez signálu 3 s = tma
    if (src === 'fx') { // hlavica: pan, tilt, zoom… z Titanu, pevné kanály (strobe, dimmer) ostávajú; bez signálu drží poslednú polohu
      if (!d) continue;
      const fx = new Set(T.fixed.map(f => f.ch - 1));
      for (let i = 0; i < T.head && b.address - 1 + i < 512; i++) if (!fx.has(i)) pk.data[b.address - 1 + i] = d[b.address - 1 + i];
      continue;
    }
    const a0 = b.address - 1, n = Math.min(pk.data.length - a0, E.barChannels(b, ch));
    for (let i = 0; i < n; i++) { const v = d ? d[a0 + i] : 0; pk.data[a0 + i] = src === 'titan' ? v : Math.max(pk.data[a0 + i], v); }
  }
});

// zvolená sieťová karta, ak ešte existuje (napr. hotspot sa odpojil): inak automaticky
let netIp = '';
const liveIp = c => (c.localIp && N.ipv4List().some(a => a.address === c.localIp) ? c.localIp : '');
setInterval(() => { if (liveIp(cfg()) !== netIp) startNet(); }, 5000);
function startNet() {
  stopNet();
  const c = { ...cfg() }; c.localIp = netIp = liveIp(c);
  const snd = sender = c.output === 'artnet' ? new N.ArtnetSender({ localIp: c.localIp, port: c.artPort, base: c.artBase })
    : new N.SacnSender({ cid: c.cid, priority: c.priority, localIp: c.localIp, port: c.outPort });
  const own = new Set(N.ipv4List().map(a => a.address).concat('127.0.0.1'));
  const inOpts = { universe: c.ctrlUniverse, localIp: c.localIp, ownCid: c.cid, isOwn: r => snd.localPort === r.port && own.has(r.address), extra: passSet(c), onExtra };
  if (c.inPort) inOpts.port = c.inPort;
  receiver = c.input === 'artnet' ? N.artnetReceiver(inOpts, onData, onSeen) : N.sacnReceiver(inOpts, onData, onSeen);
  lastError = '';
}
function stopNet() { if (sender) sender.close(); if (receiver) receiver.close(); sender = receiver = null; }
function startLoop() {
  let next = Date.now();
  const tick = () => {
    const out = core.frame(Number(process.hrtime.bigint() - t0) / 1e9);
    if (sender) for (const p of out.packets) sender.send(p.universe, p.data, p.target);
    if (sender) for (const m of mirrorsOf(cfg())) for (const p of out.packets) if (m !== p.target) sender.send(p.universe, p.data, m);
    lastPreview = out.preview; frames++;
    next += 1000 / cfg().fps; const now = Date.now();
    if (next < now - 200) next = now;
    loop = setTimeout(tick, Math.max(0, next - now));
  };
  tick();
}
setInterval(() => { outFps = frames; frames = 0; }, 1000);
let pps = 0, lastCount = 0;
let errHist = []; // chyby odoslania za posledných 10 s (staré jednorazové chyby nesvietia naveky)
setInterval(() => {
  const n = core.input().count; pps = n - lastCount; lastCount = n;
  errHist.push(sender ? sender.errors : 0); if (errHist.length > 11) errHist.shift();
}, 1000);
const recentErrors = () => (sender && errHist.length ? Math.max(0, sender.errors - errHist[0]) : 0);

function status() {
  const now = Date.now(), inp = core.input();
  for (const [k, t] of seen) if (now - t > 5000) seen.delete(k);
  return {
    source: cfg().source, inputOk: inp.ok, pps, lastAgo: inp.last ? now - inp.last : null,
    outFps, values: core.values(), layoutRev: core.layoutRev(),
    seen: [...seen.keys()].sort(), error: lastError, sendErrors: recentErrors(), sendErr: sender && recentErrors() ? sender.lastErr || '' : '',
    pending: devices.pendingCount(), live: core.live(), clash: clash(), ifMissing: cfg().localIp && !netIp ? cfg().localIp : '',
  };
}
// Titan a Pixel Engine na rovnakých universoch: noda to vyrieši prioritou, Capture a iné vizualizéry ich zmiešajú
function clash() {
  const c = cfg(), out = new Set(c.bars.map(b => b.universe));
  const titan = [...new Set([...seen.keys()].filter(k => k !== 'error').map(k => +k.split(':')[1]))].filter(u => out.has(u)).sort((a, b) => a - b);
  return { ctrl: out.has(c.ctrlUniverse) ? c.ctrlUniverse : 0, titan };
}

// ---------- HTTP ----------
const clients = new Set();
const PUBLIC = path.join(__dirname, 'public');
function body(req, max = 1e6) {
  return new Promise((res, rej) => {
    let s = ''; req.on('data', d => { s += d; if (s.length > max) req.destroy(); });
    req.on('end', () => { try { res(JSON.parse(s || '{}')); } catch (e) { rej(e); } });
  });
}
function json(res, obj, code = 200) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }
const NET_KEYS = ['passOffset', 'input', 'ctrlUniverse', 'inPort', 'localIp', 'priority', 'outPort', 'output', 'artBase', 'artPort'];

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
function cookie(req) { const m = /(?:^|;\s*)pxeng_dev=([0-9a-f]{48})/.exec(req.headers.cookie || ''); return m ? m[1] : ''; }
const setCookie = (res, tok) => res.setHeader('Set-Cookie', `${COOKIE}=${tok}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly`);
function sendFile(res, f, type) {
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  fs.createReadStream(path.join(PUBLIC, f)).pipe(res);
}
let port = 0; // skutočný port (ak je nastavený obsadený iným programom, použije sa ďalší voľný)
const urls = () => N.ipv4List().map(a => ({ name: a.name, url: `http://${a.address}:${port}` }));
// engine.js zabalený pre prehliadač (náhľady predvolieb)
const ENGINE_JS = `(function(){const Buffer={alloc:n=>new Uint8Array(n)};const module={exports:{}};\n${fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8')}\nwindow.PXE=module.exports})();`;
const PAGES = { '/': 'index.html', '/index.html': 'index.html', '/live': 'live.html', '/live.html': 'live.html' };

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  try {
    const local = isLocal(req), tok = cookie(req);
    const allowed = local || !cfg().requireApproval || !!devices.isApproved(tok);
    if (req.method === 'GET' && url === '/qrcode.js') return sendFile(res, 'qrcode.js', 'text/javascript; charset=utf-8');
    if (req.method === 'GET' && url === '/thumbs.js') return sendFile(res, 'thumbs.js', 'text/javascript; charset=utf-8');
    // logo a ikony (aj pred spárovaním zariadenia: ikona na ploche iPadu)
    const IMG = { '/img/favicon.png': 'image/png', '/img/icon-180.png': 'image/png', '/img/icon-512.png': 'image/png', '/img/icon.ico': 'image/x-icon', '/favicon.ico': 'image/x-icon' };
    if (req.method === 'GET' && IMG[url]) return sendFile(res, url === '/favicon.ico' ? 'img/icon.ico' : url.slice(1), IMG[url]);
    if (req.method === 'GET' && url === '/tempo.js') return sendFile(res, 'tempo.js', 'text/javascript; charset=utf-8');
    if (req.method === 'GET' && url === '/engine.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }); return res.end(ENGINE_JS); }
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
      if (req.method === 'GET' && PAGES[url]) return sendFile(res, 'pair.html', 'text/html; charset=utf-8');
      return json(res, { error: 'Zariadenie nie je povolené' }, 401);
    }
    if (req.method === 'GET' && PAGES[url]) return sendFile(res, PAGES[url], 'text/html; charset=utf-8');
    if (req.method === 'GET' && url.startsWith('/fixtures/')) { // fixtúry pre pulty (Titan, grandMA, QLC+, …)
      const f = path.basename(decodeURIComponent(url.slice(10))), p = path.join(__dirname, 'fixtures', f);
      if (!fs.existsSync(p)) { res.writeHead(404); return res.end('Nenájdené'); }
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${f}"` });
      return fs.createReadStream(p).pipe(res);
    }
    if (req.method === 'GET' && url === '/api/info') {
      return json(res, { version: VERSION, cfg: cfg(), channels: E.CHANNELS, fx: E.FX, slot: E.SLOT, mappings: E.MAPPINGS, interfaces: N.ipv4List(), local, urls: urls() });
    }
    // správa zariadení len z počítača, kde aplikácia beží
    if (url.startsWith('/api/devices')) {
      if (!local) return json(res, { error: 'Zariadenia sa spravujú len na počítači s aplikáciou' }, 403);
      const out = () => ({ ...devices.list(), requireApproval: cfg().requireApproval, urls: urls() });
      if (req.method === 'GET') return json(res, out());
      const b = await body(req), act = url.slice(13);
      if (act === 'approve') devices.approve(String(b.id));
      else if (act === 'deny') devices.deny(String(b.id));
      else if (act === 'remove') { const t = devices.remove(String(b.id)); if (t) for (const c of clients) if (c.tok === t) c.end(); }
      else if (act === 'require') core.setCfg({ requireApproval: !!b.on });
      return json(res, out());
    }
    // záloha: nastavenia (patch, rozloženia, vlastné typy…) a vlastné predvoľby v jednom súbore
    if (req.method === 'GET' && url === '/api/backup') {
      const { cid, ...config } = cfg(), d = new Date().toISOString().slice(0, 10);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="pixel-engine-zaloha-${d}.json"` });
      return res.end(JSON.stringify({ app: 'pixel-engine', version: VERSION, date: new Date().toISOString(), config, presets: presets.list().user }, null, 1));
    }
    if (req.method === 'POST' && url === '/api/restore') {
      if (!local) return json(res, { error: 'Zálohu obnovíš len na počítači s aplikáciou' }, 403);
      let b; try { b = await body(req, 2e7); } catch (e) { return json(res, { error: 'Súbor nie je platná záloha' }, 400); }
      if (!b || b.app !== 'pixel-engine' || !b.config || typeof b.config !== 'object') return json(res, { error: 'Súbor nie je záloha Pixel Engine' }, 400);
      const old = cfg(), { cid, httpPort, localIp, ...rest } = b.config; // port a sieťová karta patria tomuto počítaču
      const c = core.setCfg(rest);
      if (netChanged(old, c)) startNet();
      if (Array.isArray(b.presets)) presets.replaceAll(b.presets);
      return json(res, { cfg: c, presets: presets.list().user.length });
    }
    if (req.method === 'POST' && url === '/api/config') {
      const b = await body(req);
      if (!local) delete b.requireApproval;
      delete b.source; delete b.playlist; delete b.favs; delete b.fadeTime; delete b.tempoLock;
      const old = cfg();
      const c = core.setCfg(b);
      if (netChanged(old, c)) startNet();
      return json(res, { cfg: c, restartNeeded: c.httpPort !== old.httpPort });
    }
    if (req.method === 'GET' && url === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('retry: 1000\n\n');
      res.tok = tok; clients.add(res); req.on('close', () => clients.delete(res));
      return;
    }
    if (url.startsWith('/api/')) {
      const r = core.api(req.method, url, req.method === 'POST' ? await body(req) : {});
      if (r) return json(res, r.body, r.code);
    }
    res.writeHead(404); res.end('Nenájdené');
  } catch (e) { json(res, { error: e.message }, 400); }
});

setInterval(() => {
  if (!clients.size || !lastPreview) return;
  const msg = `event: frame\ndata: ${core.layoutRev()},${Buffer.from(lastPreview).toString('base64')}\n\n`;
  for (const c of clients) c.write(msg);
}, 50);
setInterval(() => {
  if (!clients.size) return;
  const msg = `event: status\ndata: ${JSON.stringify(status())}\n\n`;
  for (const c of clients) c.write(msg);
}, 250);

// Je port voľný na IPv4 pre celú sieť? Na Windows môže iný program držať 0.0.0.0:port a Node by sa potichu
// naviazal len na IPv6: na počítači cez localhost by to fungovalo, ale mobil by trafil ten iný program.
const freeV4 = p => new Promise(ok => {
  const t = require('net').createServer();
  t.once('error', () => ok(false));
  t.listen({ port: p, host: '0.0.0.0', exclusive: true }, () => t.close(() => ok(true)));
});
// from: pri obsadenom porte (aj len na IPv6, napr. iná bežiaca kópia) sa skúša ďalší
async function listen(from) {
  const want = cfg().httpPort;
  for (port = from || want; port < want + 20 && !(await freeV4(port)); port++);
  if (port >= want + 20) { console.error(`HTTP chyba: porty ${want}–${want + 19} sú obsadené.`); process.exit(1); }
  if (port !== want) console.log(`Pozor: port ${want} používa iný program, Pixel Engine beží na porte ${port}.`);
  server.listen(port, onListen);
}
startNet(); startLoop(); listen();
function onListen() {
  const c = cfg();
  console.log(`Pixel Engine ${VERSION} beží. Otvor http://localhost:${port}  (ovládací pult: http://localhost:${port}/live)`);
  console.log(`  Nastavenia a predvoľby: ${DIR}`);
  for (const u of urls()) console.log(`  z iPadu / mobilu na tej istej sieti: ${u.url}  (${u.name})`);
  console.log(c.requireApproval ? '  Nové zariadenie treba povoliť v aplikácii na tomto počítači.' : '  Pozor: povoľovanie zariadení je vypnuté, ovládať môže ktokoľvek v sieti.');
  const nodes = [...new Set(c.bars.map(b => b.target || c.target || 'multicast'))];
  console.log(`Zdroj: ${c.source === 'manual' ? 'vlastné ovládanie' : `Titan, ${c.input} universe ${c.ctrlUniverse}, adresa ${c.ctrlAddress}`}. Výstup: ${c.bars.length} líšt -> ${nodes.join(', ')}`);
  if (process.env.PXENG_OPEN) { // štartovacie skripty: otvor prehliadač na skutočnom porte
    const u = `http://localhost:${port}`, cp = require('child_process');
    if (process.platform === 'win32') cp.exec(`start "" "${u}"`); else if (process.platform === 'darwin') cp.exec(`open "${u}"`);
  }
}
server.on('error', e => {
  if (e.code === 'EADDRINUSE' && !server.listening && port + 1 < cfg().httpPort + 20) return listen(port + 1);
  console.error('HTTP chyba:', e.message); process.exit(1);
});
const bye = () => {
  if (loop) clearTimeout(loop); loop = null;
  flushState();
  const quit = () => { stopNet(); process.exit(0); };
  setTimeout(quit, 500);
  const c = cfg();
  const us = [...new Map(c.bars.map(b => [(b.target || c.target) + '|' + b.universe, { u: b.universe, t: b.target || c.target }])).values()];
  for (const m of mirrorsOf(c)) for (const u of new Set(c.bars.map(b => b.universe))) us.push({ u, t: m });
  if (sender) sender.terminate(us, quit); else quit();
};
process.on('SIGINT', bye); process.on('SIGTERM', bye);
