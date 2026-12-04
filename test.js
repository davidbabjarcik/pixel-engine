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
fs.writeFileSync(cfgPath, JSON.stringify({ target: '127.0.0.1', outPort: 25568, inPort: 25569, ctrlUniverse: 9, ctrlAddress: 10, httpPort: 18080, source: 'dmx', bars }));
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
const iv = setInterval(() => tx.send(sacnPacket(cid, 'test', 9, 100, seq++ & 255, ctrl), 25569, '127.0.0.1'), 25);
setTimeout(async () => {
  clearInterval(iv);
  let st = '';
  try { st = await (await fetch('http://127.0.0.1:18080/api/info')).text(); } catch (e) { fail = 'HTTP nebeží'; }
  const us = [...got.keys()].sort((a, b) => a - b);
  const u1 = got.get(1) || Buffer.alloc(0);
  let w = 0, rgb = 0; for (let i = 0; i < u1.length; i += 4) { rgb += u1[i] + u1[i + 1] + u1[i + 2]; w += u1[i + 3]; }
  console.log('universy:', us.join(','), '| dĺžka U1:', u1.length, '| W súčet:', w, '| RGB súčet:', rgb, '| info OK:', st.includes('"channels"'));
  const ok = !fail && us.join(',') === '1,2,3,4,5,6,7,8' && u1.length === 512 && w > 0 && rgb === 0 && st.includes('"channels"') && st.includes('"version":"0.4.0"');
  console.log(ok ? 'TEST OK' : 'TEST ZLYHAL ' + fail);
  srv.kill('SIGINT'); rx.close(); tx.close(); fs.unlinkSync(cfgPath); try { fs.unlinkSync(process.env.PXENG_PRESETS); } catch (e) { /* nič */ }
  process.exitCode = ok ? 0 : 1;
}, 1500);
