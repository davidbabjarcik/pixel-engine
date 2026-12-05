// Živé náhľady predvolieb: každá predvoľba sa kreslí tým istým enginom ako výstup, na 5 lištách po 36 pixelov.
// Použitie: <canvas class="thumb" data-id="..."> v stránke, PXThumbs.set([...predvoľby]) po načítaní zoznamu.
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
