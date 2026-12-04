'use strict';
// Povolené zariadenia (iPad, mobil…) na ovládanie cez sieť. Žiadosti čakajú, kým ich na PC niekto povolí.
const fs = require('fs');
const crypto = require('crypto');

const PENDING_TTL = 10 * 60 * 1000; // žiadosť platí 10 minút
const MAX_PENDING = 20;
const id = () => crypto.randomBytes(4).toString('hex');
const token = () => crypto.randomBytes(24).toString('hex');

class DeviceStore {
  constructor(file) {
    this.file = file; this.approved = []; this.pending = new Map();
    try {
      const a = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(a)) this.approved = a.filter(d => d && /^[0-9a-f]{48}$/.test(d.token)).map(d => ({
        id: String(d.id || id()), token: d.token, name: String(d.name || 'Zariadenie').slice(0, 40),
        ip: String(d.ip || ''), added: Number(d.added) || Date.now(), lastSeen: Number(d.lastSeen) || 0,
      }));
    } catch (e) { /* zatiaľ žiadne */ }
  }
  save() { try { fs.writeFileSync(this.file, JSON.stringify(this.approved, null, 2)); } catch (e) { console.error('Neviem uložiť zariadenia:', e.message); } }
  cleanup() { const now = Date.now(); for (const [k, p] of this.pending) if (now - p.time > PENDING_TTL) this.pending.delete(k); }

  isApproved(tok) {
    if (!tok) return null;
    const d = this.approved.find(x => x.token === tok);
    if (d) d.lastSeen = Date.now();
    return d || null;
  }
  status(tok) {
    if (this.isApproved(tok)) return 'approved';
    this.cleanup();
    for (const p of this.pending.values()) if (p.token === tok) return p.status;
    return 'none';
  }
  // vráti token žiadosti (nový alebo existujúci)
  request(tok, name, ip, ua) {
    this.cleanup();
    for (const p of this.pending.values()) if (tok && p.token === tok) { p.name = name || p.name; p.status = 'pending'; p.time = Date.now(); return p.token; }
    if (this.pending.size >= MAX_PENDING) this.pending.delete(this.pending.keys().next().value);
    const p = { id: id(), token: token(), name: String(name || 'Zariadenie').slice(0, 40), ip, ua: String(ua || '').slice(0, 200), time: Date.now(), status: 'pending' };
    this.pending.set(p.id, p);
    return p.token;
  }
  approve(pid) {
    const p = this.pending.get(pid); if (!p) return false;
    this.pending.delete(pid);
    this.approved.push({ id: p.id, token: p.token, name: p.name, ip: p.ip, added: Date.now(), lastSeen: Date.now() });
    this.save(); return true;
  }
  deny(pid) { const p = this.pending.get(pid); if (p) { p.status = 'denied'; p.time = Date.now(); } return !!p; }
  // vráti token odobratého zariadenia (aby sa dalo odpojiť)
  remove(did) {
    const d = this.approved.find(x => x.id === did); if (!d) return null;
    this.approved = this.approved.filter(x => x !== d); this.save(); return d.token;
  }
  pendingCount() { this.cleanup(); let n = 0; for (const p of this.pending.values()) if (p.status === 'pending') n++; return n; }
  list() {
    this.cleanup();
    return {
      pending: [...this.pending.values()].filter(p => p.status === 'pending').map(({ id, name, ip, ua, time }) => ({ id, name, ip, ua, time })),
      approved: this.approved.map(({ id, name, ip, added, lastSeen }) => ({ id, name, ip, added, lastSeen })),
    };
  }
}

module.exports = { DeviceStore };
