// Tempo z MIDI clock (24 impulzov na dobu) alebo z mikrofónu (detekcia basových úderov + autokorelácia).
// Beží v prehliadači; mikrofón a Web MIDI fungujú len na zabezpečenej adrese (localhost alebo https).
(function () {
  let stopFn = null;
  const median = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

  async function midi(onBpm, onStatus) {
    if (!navigator.requestMIDIAccess) throw new Error('Tento prehliadač nevie MIDI (skús Chrome alebo Edge na počítači s aplikáciou).');
    const acc = await navigator.requestMIDIAccess();
    let ticks = [], last = 0;
    const onMsg = e => {
      const st = e.data[0];
      if (st === 0xfa || st === 0xfc) { ticks = []; return; } // start / stop
      if (st !== 0xf8) return;
      const t = e.timeStamp || performance.now();
      ticks.push(t); if (ticks.length > 97) ticks.shift();
      if (ticks.length >= 25 && t - last > 400) {
        last = t;
        const bpm = 60000 * (ticks.length - 1) / 24 / (t - ticks[0]); // 24 impulzov = 1 doba
        const b = Math.round(bpm * 10) / 10; onStatus('MIDI clock: ' + b + ' BPM'); onBpm(b);
      }
    };
    const hook = () => {
      const names = [];
      for (const i of acc.inputs.values()) { i.onmidimessage = onMsg; names.push(i.name); }
      onStatus(names.length ? 'MIDI: ' + names.join(', ') + ' – čakám na clock' : 'Nenašiel som žiadne MIDI zariadenie.');
    };
    hook(); acc.onstatechange = hook;
    return () => { for (const i of acc.inputs.values()) i.onmidimessage = null; acc.onstatechange = null; };
  }

  async function mic(onBpm, onStatus) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Mikrofón tu nie je dostupný. Otvor pult na počítači s aplikáciou cez http://localhost.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const src = ac.createMediaStreamSource(stream), lp = ac.createBiquadFilter(), an = ac.createAnalyser();
    lp.type = 'lowpass'; lp.frequency.value = 180; an.fftSize = 512;
    src.connect(lp); lp.connect(an);
    const buf = new Float32Array(an.fftSize), RATE = 100, N = RATE * 8; // obálka úderov 100 Hz, 8 s
    const env = new Float32Array(N); let pos = 0, prev = 0, filled = 0, est = [], level = 0;
    const iv = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      let e = 0; for (const v of buf) e += v * v; e = Math.sqrt(e / buf.length);
      level = Math.max(e, level * .995);
      env[pos] = Math.max(0, e - prev); prev = e; pos = (pos + 1) % N; filled = Math.min(N, filled + 1);
    }, 1000 / RATE);
    let good = null; // pri neistom rytme drží posledné tempo ešte 15 s
    const hold = msg => { onStatus(msg + (good && Date.now() - good.t < 15000 ? ` (drží ${good.bpm} BPM)` : '')); if (good && Date.now() - good.t < 15000) onBpm(good.bpm); };
    const calc = setInterval(() => {
      if (filled < RATE * 4) return onStatus('Mikrofón: počúvam…');
      if (level < .003) return hold('Mikrofón: ticho');
      const n = filled, x = new Float32Array(n);
      for (let i = 0; i < n; i++) x[i] = env[(pos - n + i + N) % N];
      let mean = 0; for (const v of x) mean += v; mean /= n;
      for (let i = 0; i < n; i++) x[i] -= mean;
      // autokorelácia pre 60–200 BPM; doby v rozsahu 85–170 majú prednosť (zdvojenie / polovica tempa)
      const lo = Math.floor(60 * RATE / 200), hi = Math.ceil(60 * RATE / 60), r = [];
      let best = -1, bl = 0, sum = 0;
      for (let l = lo; l <= hi; l++) { let s = 0; for (let i = l; i < n; i++) s += x[i] * x[i - l]; r[l] = s; sum += Math.max(0, s); }
      for (let l = lo; l <= hi; l++) {
        const bpm = 60 * RATE / l, w = bpm >= 85 && bpm <= 170 ? 1 : .75;
        if (r[l] * w > best) { best = r[l] * w; bl = l; }
      }
      if (best <= 0 || best < 2.2 * sum / (hi - lo + 1)) return hold('Mikrofón: neistý rytmus');
      const a = r[bl - 1] || 0, b = r[bl], c = r[bl + 1] || 0, d = a - 2 * b + c;
      const lag = bl + (d ? .5 * (a - c) / d : 0);
      let bpm = 60 * RATE / lag;
      while (bpm < 85) bpm *= 2; while (bpm > 170) bpm /= 2;
      est.push(bpm); if (est.length > 5) est.shift();
      const m = Math.round(median(est) * 10) / 10;
      good = { bpm: m, t: Date.now() }; onStatus('Mikrofón: ' + m + ' BPM'); onBpm(m);
    }, 1000);
    return () => { clearInterval(iv); clearInterval(calc); stream.getTracks().forEach(t => t.stop()); ac.close(); };
  }

  window.PXTempo = {
    async start(mode, onBpm, onStatus) {
      this.stop();
      stopFn = await (mode === 'midi' ? midi : mic)(onBpm, onStatus);
    },
    stop() { if (stopFn) { stopFn(); stopFn = null; } },
  };
})();
