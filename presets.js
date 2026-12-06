'use strict';
// Vstavané predvoľby a vlastné predvoľby (presets.json). Predvoľba nastavuje len kanály efektu,
// dimmer, mastre R G B W a blinder nechá tak, ako sú.
const fs = require('fs');
const crypto = require('crypto');
const { CHANNELS } = require('./engine');
const { BUILTIN, clean, applyTo, snapshot } = require('./presets-builtin');

class PresetStore {
  constructor(file) { this.file = file; this.user = []; this.load(); }
  load() {
    try { this.user = this.sanitize(JSON.parse(fs.readFileSync(this.file, 'utf8'))); } catch (e) { this.user = []; }
  }
  sanitize(a) {
    return !Array.isArray(a) ? [] : a.filter(p => p && typeof p.name === 'string' && p.values && typeof p.values === 'object')
      .map(p => ({ id: String(p.id || crypto.randomBytes(4).toString('hex')).slice(0, 40), name: p.name.slice(0, 40), values: clean(p.values) })).slice(0, 500);
  }
  replaceAll(a) { this.user = this.sanitize(a); this.save(); }
  save() { fs.writeFileSync(this.file, JSON.stringify(this.user, null, 2)); }
  list() { return { builtin: BUILTIN, user: this.user }; }
  get(id) { return BUILTIN.find(p => p.id === id) || this.user.find(p => p.id === id); }
  add(name, arr) {
    const values = snapshot(arr, CHANNELS);
    const p = { id: crypto.randomBytes(4).toString('hex'), name: String(name || '').trim().slice(0, 40) || 'Moja predvoľba', values };
    this.user.push(p); this.save(); return p;
  }
  remove(id) { const n = this.user.length; this.user = this.user.filter(p => p.id !== id); if (n !== this.user.length) this.save(); }
  // zapíše predvoľbu do poľa hodnôt
  apply(p, arr) { applyTo(p, arr); }
}

module.exports = { PresetStore, BUILTIN };
