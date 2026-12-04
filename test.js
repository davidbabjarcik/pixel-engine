'use strict';
// Test bez siete: pošle riadiace sACN na localhost a overí, že prídu všetky výstupné universy.
const dgram = require('dgram'), path = require('path'), fs = require('fs'), os = require('os');
const { spawn } = require('child_process');
const { sacnPacket } = require('./net');
const cfgPath = path.join(os.tmpdir(), 'pxeng-test-' + process.pid + '.json');
fs.writeFileSync(cfgPath, JSON.stringify({ target: '127.0.0.1', outPort: 25568, inPort: 25569, ctrlUniverse: 9, ctrlAddress: 10, httpPort: 18080, source: 'dmx' }));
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
const ch = [255, 255, 255, 255, 255, 0, 28, 122, 80, 40, 0, 0, 0, 255, 255, 255, 0, 0, 0, 0, 255, 0, 0, 110, 255, 50];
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
  const ok = !fail && us.join(',') === '1,2,3,4,5,6,7,8' && u1.length === 512 && w > 0 && rgb === 0 && st.includes('"channels"');
  console.log(ok ? 'TEST OK' : 'TEST ZLYHAL ' + fail);
  srv.kill('SIGINT'); rx.close(); tx.close(); fs.unlinkSync(cfgPath);
  process.exitCode = ok ? 0 : 1;
}, 1500);
