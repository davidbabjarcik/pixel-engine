'use strict';
// Test bez siete: pošle riadiace sACN na localhost a overí, že prídu všetky výstupné universy.
const dgram = require('dgram'), path = require('path'), fs = require('fs'), os = require('os');
const { spawn } = require('child_process');
const { sacnPacket } = require('./net');
const cfgPath = path.join(os.tmpdir(), 'pxeng-test-' + process.pid + '.json');
process.env.PXENG_PRESETS = path.join(os.tmpdir(), 'pxeng-test-presets-' + process.pid + '.json');
process.env.PXENG_DEVICES = path.join(os.tmpdir(), 'pxeng-test-devices-' + process.pid + '.json');
process.env.PXENG_STATE = path.join(os.tmpdir(), 'pxeng-test-state-' + process.pid + '.json');
// 8 líšt po 128 px spojených po 2, plus jedna lišta otočená, rovnaký universe na 2 "nodách" (obe localhost cez rôzne adresy v universe)
const bars = Array.from({ length: 8 }, (_, i) => ({ pixels: 128, universe: i + 1, address: 1, group: Math.floor(i / 2) + 1, x: (i % 2) * 130, y: Math.floor(i / 2) * 12, angle: 0, reverse: i === 3 }));
bars.push({ type: 'pxe480', universe: 10, address: 1, group: 9, x: 0, y: 60, angle: 0 }); // Ding Yang PXE 480, 256 ch
bars.push({ type: 'aura94', universe: 11, address: 1, group: 10, x: 0, y: 72, angle: 0 }); // Light4Me Wash Aura RGB, 94 ch
bars.push({ type: 'k10w', universe: 11, address: 200, group: 11, x: 0, y: 84, angle: 0 }); // Clay Paky B-EYE K10 Extended RGBW, 97 ch
bars.push({ type: 'strobe960', universe: 11, address: 300, group: 12, x: 0, y: 96, angle: 0 }); // 960 LED Moving Head Strobe, 52 ch
bars.push({ type: 'utest', universe: 12, address: 1, group: 11, x: 0, y: 84, angle: 0 }); // vlastný typ: 4 px GRBW od kanála 3, pevné 1=255 2=7
bars.push({ pixels: 4, universe: 13, address: 1, group: 12, x: 0, y: 96, angle: 0, src: 'titan' }); // pixely z Titanu
bars.push({ pixels: 4, universe: 14, address: 1, group: 13, x: 0, y: 108, angle: 0, src: 'mix' }); // HTP efekt + Titan
bars.push({ pixels: 8, universe: 15, address: 1, group: 14, x: 0, y: 120, angle: 0, fx: 'b2' }); // vlastný efekt (predvoľba)
const types = [{ id: 'utest', name: 'Test', pixels: 4, colors: 'GRBW', start: 3, channels: 22, fixed: [{ ch: 1, val: 255 }, { ch: 2, val: 7 }] }];
fs.writeFileSync(cfgPath, JSON.stringify({ types, target: '127.0.0.1', outPort: 25568, inPort: 25569, ctrlUniverse: 9, ctrlAddress: 10, httpPort: 18080, source: 'dmx', bars }));
const srv = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PXENG_CONFIG: cfgPath }, stdio: 'inherit' });
const got = new Map(); let fail = '';
const rx = dgram.createSocket('udp4');
rx.on('message', m => {
  if (m.toString('latin1', 4, 13) !== 'ASC-E1.17') fail = 'zlá hlavička';
  const u = m.readUInt16BE(113), n = m.readUInt16BE(123) - 1;
  if (m.length !== 126 + n) fail = 'zlá dĺžka';
  if ((m.readUInt16BE(16) & 0x0fff) !== m.length - 16) fail = 'zlá root dĺžka';
  got.set(u, m.subarray(126));
});
rx.bind(25568);
const ctrl = Buffer.alloc(512);
// adresa 10: dimmer 255, mastre 255, efekt Vlna, farba1 biela, farba2 čierna, W z farby 255
const ch = [255, 255, 255, 255, 255, 0, 16, 122, 80, 40, 0, 0, 0, 255, 255, 255, 0, 0, 0, 0, 255, 0, 0, 110, 255, 50];
ch.forEach((v, i) => ctrl[9 + i] = v);
const tx = dgram.createSocket('udp4');
const cid = Buffer.alloc(16, 7);
let seq = 0;
const tpx = Buffer.alloc(16); for (let i = 0; i < 16; i++) tpx[i] = 10 + i; // Titan: 4 px RGBW
const red = Buffer.alloc(16); for (let i = 0; i < 16; i += 4) red[i] = 200;
const iv = setInterval(() => {
  tx.send(sacnPacket(cid, 'test', 9, 100, seq & 255, ctrl), 25569, '127.0.0.1');
  tx.send(sacnPacket(cid, 'test', 13, 100, seq & 255, tpx), 25569, '127.0.0.1');
  tx.send(sacnPacket(cid, 'test', 14, 100, seq++ & 255, red), 25569, '127.0.0.1');
}, 25);
setTimeout(async () => {
  clearInterval(iv);
  let st = '';
  try { st = await (await fetch('http://127.0.0.1:18080/api/info')).text(); } catch (e) { fail = 'HTTP nebeží'; }
  const us = [...got.keys()].sort((a, b) => a - b);
  const u1 = got.get(1) || Buffer.alloc(0);
  let w = 0, rgb = 0; for (let i = 0; i < u1.length; i += 4) { rgb += u1[i] + u1[i + 1] + u1[i + 2]; w += u1[i + 3]; }
  const u10 = got.get(10) || Buffer.alloc(0);
  let pw = 0, prgb = 0; for (let i = 0; i < 192; i++) prgb += u10[i] || 0; for (let i = 192; i < 256; i++) pw += u10[i] || 0;
  console.log('PXE 480 (U10): dĺžka', u10.length, '| W súčet:', pw, '| RGB súčet:', prgb);
  const u11 = got.get(11) || Buffer.alloc(0);
  let argb = 0; for (let i = 0; i < 90; i++) argb += u11[i] || 0;
  const aend = [...u11.subarray(90, 94)].reduce((a, b) => a + b, 0);
  console.log('Wash Aura (U11): dĺžka', u11.length, '| RGB súčet:', argb, '| kanály 91–94:', aend);
  const k10 = u11.subarray(199, 296), k10ok = k10[10] === 255 && k10[11] === 255 && k10[13] === 0 && k10.subarray(21).some(x => x > 0);
  console.log('Strobe960 (U11 @300): RGB', [...u11.subarray(302, 338)].filter(x => x).length, 'W', [...u11.subarray(338, 350)].filter(x => x).length, 'reset', u11[351]);
  console.log('K10 (U11 @200): strobe', k10[10], 'dimmer', k10[11], 'pixely', k10.subarray(21).filter(x => x).length);
  const u12 = got.get(12) || Buffer.alloc(0);
  let cw = 0, crgb = 0; for (let i = 2; i < 18; i += 4) { crgb += u12[i] + u12[i + 1] + u12[i + 2]; cw += u12[i + 3]; }
  const cok = u12.length === 22 && u12[0] === 255 && u12[1] === 7 && cw > 0 && crgb === 0 && u12[18] === 0;
  console.log('Vlastný typ (U12): dĺžka', u12.length, '| pevné', u12[0], u12[1], '| W súčet:', cw, '| RGB súčet:', crgb);
  const u13 = got.get(13) || Buffer.alloc(0), u14 = got.get(14) || Buffer.alloc(0), u15 = got.get(15) || Buffer.alloc(0);
  const tok = u13.length >= 16 && [...u13.subarray(0, 16)].every((v, i) => v === 10 + i);
  let mr = 0, mw = 0; for (let i = 0; i < 16; i += 4) { mr += u14[i] === 200 ? 1 : 0; mw += u14[i + 3]; }
  let fx15 = 0; for (let i = 0; i < u15.length; i++) fx15 += u15[i];
  const pok = tok && mr === 4 && mw > 0 && u15.length === 32 && fx15 > 0 && !u15.equals(u1.subarray(0, 32));
  console.log('Titan (U13):', tok, '| Mix (U14) R=200:', mr, 'W:', mw, '| vlastný efekt (U15):', fx15);
  console.log('universy:', us.join(','), '| dĺžka U1:', u1.length, '| W súčet:', w, '| RGB súčet:', rgb, '| info OK:', st.includes('"channels"'));
  const ok = !fail && us.join(',') === '1,2,3,4,5,6,7,8,10,11,12,13,14,15' && cok && pok && u11.length === 352 && u11.subarray(338, 350).filter(x => x > 0).length >= 6 && u11[351] === 0 && k10ok && argb > 0 && aend === 0 && u10.length === 256 && pw > 0 && prgb === 0 && u1.length === 512 && w > 0 && rgb === 0 && st.includes('"channels"') && st.includes('"version":"1.7.3"');
  srv.kill('SIGINT'); rx.close(); tx.close();
  artTest(aok => {
    console.log(ok && aok ? 'TEST OK' : 'TEST ZLYHAL ' + fail + (aok ? '' : ' Art-Net'));
    fs.unlinkSync(cfgPath); try { fs.unlinkSync(process.env.PXENG_PRESETS); } catch (e) { /* nič */ }
    process.exitCode = ok && aok ? 0 : 1;
  });
}, 1500);

// Art-Net výstup: universe 1 -> Art-Net 0, universe 3 (PXE) -> Art-Net 2, dĺžky 512 a 256
function artTest(done) {
  fs.writeFileSync(cfgPath, JSON.stringify({ httpPort: 18081, output: 'artnet', artPort: 26454, artBase: 1, target: '127.0.0.1', source: 'manual',
    bars: [{ pixels: 128, universe: 1, address: 1 }, { type: 'pxe480', universe: 3, address: 1 }] }));
  const s2 = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PXENG_CONFIG: cfgPath }, stdio: 'inherit' });
  const art = new Map(), ar = dgram.createSocket('udp4');
  ar.on('message', m => { if (m.toString('latin1', 0, 8) === 'Art-Net\0' && m.readUInt16LE(8) === 0x5000) art.set(m[14] | (m[15] << 8), m.readUInt16BE(16)); });
  ar.bind(26454);
  setTimeout(() => {
    s2.kill('SIGINT'); ar.close();
    console.log('Art-Net výstup:', [...art.entries()].map(([u, n]) => `${u}:${n}`).join(' '));
    done(art.get(0) === 512 && art.get(2) === 256 && !art.has(1));
  }, 1200);
}
