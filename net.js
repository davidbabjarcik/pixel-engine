'use strict';
// sACN (E1.31) výstup a vstup, Art-Net vstup. Len vstavaný modul dgram, žiadne knižnice.
const dgram = require('dgram');
const os = require('os');

const ACN_ID = Buffer.from([0x41, 0x53, 0x43, 0x2d, 0x45, 0x31, 0x2e, 0x31, 0x37, 0x00, 0x00, 0x00]);
const SACN_PORT = 5568, ARTNET_PORT = 6454;
const mcast = u => `239.255.${(u >> 8) & 255}.${u & 255}`;

function ipv4List() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push({ name, address: a.address });
  }
  return out;
}

function sacnPacket(cid, name, universe, priority, seq, data, options = 0) {
  const n = data.length, len = 126 + n;
  const p = Buffer.alloc(len);
  p.writeUInt16BE(0x0010, 0); p.writeUInt16BE(0, 2); ACN_ID.copy(p, 4);
  p.writeUInt16BE(0x7000 | (len - 16), 16); p.writeUInt32BE(0x00000004, 18); cid.copy(p, 22);
  p.writeUInt16BE(0x7000 | (len - 38), 38); p.writeUInt32BE(0x00000002, 40);
  p.write(name.slice(0, 63), 44, 'utf8');
  p[108] = priority; p.writeUInt16BE(0, 109); p[111] = seq; p[112] = options; p.writeUInt16BE(universe, 113);
  p.writeUInt16BE(0x7000 | (len - 115), 115); p[117] = 0x02; p[118] = 0xa1;
  p.writeUInt16BE(0, 119); p.writeUInt16BE(1, 121); p.writeUInt16BE(n + 1, 123); p[125] = 0;
  data.copy(p, 126);
  return p;
}

class SacnSender {
  constructor({ cid, name = 'Pixel Engine', priority = 100, localIp = '', port = SACN_PORT }) {
    this.cid = Buffer.from(cid, 'hex'); this.name = name; this.priority = priority;
    this.port = port; this.seq = new Map(); this.ready = false; this.errors = 0;
    this.sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    this.sock.on('error', () => { this.errors++; });
    this.sock.bind({ port: 0, address: localIp || undefined }, () => {
      try { this.sock.setMulticastTTL(8); if (localIp) this.sock.setMulticastInterface(localIp); } catch (e) { /* ignor */ }
      this.ready = true;
    });
  }
  // target = IP nody, prázdne = multicast. Sekvencia sa počíta zvlášť pre každú nodu a universe.
  send(universe, data, target = '') {
    if (!this.ready) return;
    const key = target + '|' + universe;
    const s = ((this.seq.get(key) || 0) + 1) & 255; this.seq.set(key, s);
    const pkt = sacnPacket(this.cid, this.name, universe, this.priority, s, data);
    this.sock.send(pkt, this.port, target || mcast(universe), e => { if (e) this.errors++; });
  }
  // E1.31: pri vypnutí 3x "stream terminated", aby noda hneď uvoľnila universe
  // list: [{ u: universe, t: IP nody alebo '' }]
  terminate(list, done) {
    if (!this.ready) return done && done();
    let left = list.length * 3;
    if (!left) return done && done();
    for (let r = 0; r < 3; r++) for (const { u, t } of list) {
      const key = (t || '') + '|' + u;
      const s = ((this.seq.get(key) || 0) + 1) & 255; this.seq.set(key, s);
      const pkt = sacnPacket(this.cid, this.name, u, this.priority, s, Buffer.alloc(0), 0x40);
      this.sock.send(pkt, this.port, t || mcast(u), () => { if (--left === 0 && done) done(); });
    }
  }
  close() { try { this.sock.close(); } catch (e) { /* ignor */ } }
}

// Spoločné pre prijímače: hlási každý videný universe (pomáha pri hľadaní správneho čísla)
function sacnReceiver({ universe, localIp = '', port = SACN_PORT, ownCid = '' }, onData, onSeen) {
  const own = ownCid ? Buffer.from(ownCid, 'hex') : null;
  const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  sock.on('error', e => onSeen && onSeen('error', e.message));
  sock.on('message', msg => {
    if (msg.length < 126 || !msg.subarray(4, 16).equals(ACN_ID)) return;
    if (msg.readUInt32BE(18) !== 4 || msg.readUInt32BE(40) !== 2) return;
    if (msg[112] & 0x40) return; // stream terminated
    if (own && own.length === 16 && msg.subarray(22, 38).equals(own)) return; // vlastný výstup (svetlo na universe vstupu)
    const u = msg.readUInt16BE(113);
    if (onSeen) onSeen('sacn', u);
    if (u !== universe || msg[125] !== 0) return;
    const count = msg.readUInt16BE(123) - 1;
    onData(msg.subarray(126, 126 + count), msg[108]);
  });
  sock.bind(port, () => {
    const ifs = localIp ? [localIp] : ipv4List().map(a => a.address);
    let ok = false;
    for (const a of ifs) { try { sock.addMembership(mcast(universe), a); ok = true; } catch (e) { /* ignor */ } }
    if (!ok) { try { sock.addMembership(mcast(universe)); } catch (e) { /* unicast stále funguje */ } }
  });
  return { close() { try { sock.close(); } catch (e) { /* ignor */ } } };
}

function artnetReceiver({ universe, port = ARTNET_PORT }, onData, onSeen) {
  const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  sock.on('error', e => onSeen && onSeen('error', e.message));
  sock.on('message', msg => {
    if (msg.length < 18 || msg.toString('latin1', 0, 8) !== 'Art-Net\0') return;
    if (msg.readUInt16LE(8) !== 0x5000) return;
    const u = msg[14] | (msg[15] << 8);
    if (onSeen) onSeen('artnet', u);
    if (u !== universe) return;
    const len = msg.readUInt16BE(16);
    onData(msg.subarray(18, 18 + len), 100);
  });
  sock.bind(port, () => { try { sock.setBroadcast(true); } catch (e) { /* ignor */ } });
  return { close() { try { sock.close(); } catch (e) { /* ignor */ } } };
}

module.exports = { SacnSender, sacnReceiver, artnetReceiver, sacnPacket, ipv4List, mcast, SACN_PORT, ARTNET_PORT };
