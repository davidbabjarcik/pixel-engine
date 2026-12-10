// Živé náhľady predvolieb: každá predvoľba sa kreslí tým istým enginom ako výstup, na 5 lištách po 36 pixelov.
// Použitie: <canvas class="thumb" data-id="..."> v stránke, PXThumbs.set([...predvoľby]) po načítaní zoznamu.
// PXE 480 v náhľade rozloženia: horný a spodný rad RGB (bunka cez 2 segmenty), v strede biele segmenty.
// Kreslí sa v súradniciach lišty (už posunuté a otočené), vráti index ďalšieho pixelu.
window.drawPxe = function (ctx, px, pi, n, s, th, pw) {
  const col = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
  for (let i = 0; i < n; i += 2) {
    const a = (pi + i) * 4, b = (pi + Math.min(i + 1, n - 1)) * 4;
    const r = (px[a] + px[b]) / 2, g = (px[a + 1] + px[b + 1]) / 2, bl = (px[a + 2] + px[b + 2]) / 2;
    if (r + g + bl >= 3) { ctx.fillStyle = col(r, g, bl); ctx.fillRect(i * s - s / 2, -th * 1.5, s + pw, th * .9); ctx.fillRect(i * s - s / 2, th * .6, s + pw, th * .9); }
  }
  for (let i = 0; i < n; i++) {
    const w = px[(pi + i) * 4 + 3];
    if (w >= 3) { ctx.fillStyle = col(w, w * .96, w * .88); ctx.fillRect(i * s - s / 2, -th * .4, pw, th * .8); }
  }
  return pi + n;
};

// Svetlá s vlastným tvarom: K10 (LED ako krúžky v kruhoch) a 960 LED strobe (polia 6 × 2 a biely pás v strede)
window.drawRing = function (ctx, px, pi, n, s, bar) {
  const E = window.PXE, grid = bar && (E.TYPES[bar.type] || {}).grid, rad = Math.max(1.2, s * .5);
  const col = (r, g, b) => (r + g + b < 3 ? '#1a1b22' : `rgb(${r | 0},${g | 0},${b | 0})`);
  for (let i = 0; i < n; i++) {
    const p = (pi + i) * 4, w = px[p + 3], [u, v] = bar ? E.shapePt(bar, i) : E.ringPt(i);
    if (grid) {
      ctx.fillStyle = col(px[p], px[p + 1], px[p + 2]); ctx.fillRect((u - .7) * s, (v - .6) * s, 1.4 * s, 1.2 * s);
      const L = (grid[0] - 1) * 1.6 + 1, sw = L / n; // biely pás: n segmentov cez celú šírku
      ctx.fillStyle = col(w, w * .96, w * .88); ctx.fillRect((i * sw - .5) * s + 1, -.18 * s, sw * s - 2, .36 * s);
    } else {
      const r = Math.min(255, px[p] + w), g = Math.min(255, px[p + 1] + w * .96), b = Math.min(255, px[p + 2] + w * .88);
      ctx.beginPath(); ctx.arc(u * s, v * s, rad, 0, Math.PI * 2); ctx.fillStyle = col(r, g, b); ctx.fill();
    }
  }
  return pi + n;
};

(function () {
  const E = window.PXE;
  if (!E) return;
  const BARS = 5, PX = 36, W = PX, H = BARS * 2 - 1;
  const render = E.makeRenderer({
    mode: 'RGBW', order: 'RGBW', gamma: 1, target: '', mapping: 'groups',
    bars: Array.from({ length: BARS }, (_, i) => ({ pixels: PX, target: '', universe: 1, address: 1, reverse: false, group: i + 1, x: 0, y: i * 4, angle: 0 })),
  });
  const base = E.CHANNELS.map(c => c.d);
  for (const k of ['dim', 'mR', 'mG', 'mB', 'mW']) base[E.KEY[k]] = 255;
  base[E.KEY.blind] = 0;
  const KEEP = new Set(['dim', 'mR', 'mG', 'mB', 'mW', 'blind']);
  let vals = new Map();
  const img = new ImageData(W, H);
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function draw(c, v, time) {
    const pv = render(v, time).preview, d = img.data;
    d.fill(0);
    for (let b = 0; b < BARS; b++) for (let i = 0; i < PX; i++) {
      const s = (b * PX + i) * 4, o = ((b * 2) * W + i) * 4, w = pv[s + 3];
      d[o] = Math.min(255, pv[s] + w); d[o + 1] = Math.min(255, pv[s + 1] + w); d[o + 2] = Math.min(255, pv[s + 2] + w); d[o + 3] = 255;
    }
    for (let y = 1; y < H; y += 2) for (let x = 0; x < W; x++) d[(y * W + x) * 4 + 3] = 255;
    if (c.width !== W) { c.width = W; c.height = H; }
    c.getContext('2d').putImageData(img, 0, 0);
  }
  let last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden || now - last < 40) return;
    last = now;
    const time = still ? 1.7 : now / 1000;
    for (const c of document.querySelectorAll('canvas.thumb')) {
      const v = vals.get(c.dataset.id);
      if (!v) continue;
      const r = c.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || !r.width) continue; // mimo obrazovky
      if (still && c.dataset.done) continue;
      draw(c, v, time); c.dataset.done = 1;
    }
  }
  window.PXThumbs = {
    set(list) {
      vals = new Map();
      for (const p of list) {
        const v = base.slice();
        for (const [k, x] of Object.entries(p.values || {})) if (k in E.KEY && !KEEP.has(k)) v[E.KEY[k]] = x | 0;
        vals.set(p.id, v);
      }
      for (const c of document.querySelectorAll('canvas.thumb')) delete c.dataset.done;
    },
  };
  requestAnimationFrame(tick);
})();
