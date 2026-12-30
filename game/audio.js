/* Food Empire: original looping tune and sound effects, made live with Web Audio (no sound files). */
const Sound = (() => {
  let ac, mus, fx, noise, on = { music: true, sfx: true }, step = 0, nextT = 0, key = 0, timer;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // C - Am - F - G, then C - Em - F/Dm - G; melody in scale steps, -1 = rest
  const CH = [[48, 64, 67, 72], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67], [48, 64, 67, 72], [40, 59, 64, 67], [38, 57, 62, 65], [43, 59, 65, 67]];
  const ME = [76, -1, 79, -1, 81, 79, 76, -1, 72, -1, 76, -1, 74, 72, 69, -1, 77, -1, 76, 77, 81, -1, 77, -1, 74, -1, 71, 74, 79, -1, -1, -1, 84, -1, 83, 79, 76, -1, 79, -1, 79, 78, 79, -1, 76, -1, 71, -1, 74, -1, 77, 76, 74, -1, 69, -1, 71, 74, 77, 74, 72, -1, -1, -1];
  const SH = [{ k: 0, t: .2, w: 'triangle' }, { k: -3, t: .19, w: 'triangle' }, { k: 5, t: .185, w: 'sine' }, { k: -5, t: .175, w: 'triangle' }, { k: 7, t: .16, w: 'square' }];
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); mus = ac.createGain(); fx = ac.createGain(); mus.gain.value = on.music ? .16 : 0; fx.gain.value = on.sfx ? .5 : 0; mus.connect(ac.destination); fx.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac.resume?.().catch(() => {}); nextT = ac.currentTime + .1; timer = setInterval(sched, 60); } catch { ac = null; }
  }
  function tone(o, f, t, len, v, w = 'triangle', f2) { const a = ac.createOscillator(), g = ac.createGain(); a.type = w; a.frequency.setValueAtTime(f, t); if (f2) a.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); a.connect(g).connect(o); a.start(t); a.stop(t + len + .02); }
  function hiss(o, t, len, v, f, q = 1) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b).connect(g).connect(o); s.start(t); s.stop(t + len); }
  function sched() {
    if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
    while (nextT < ac.currentTime + .2) {
      const h = SH[key], t = nextT; if (on.music) {
        const bar = Math.floor(step / 8) % 8, s = step % 8, c = CH[bar], m = ME[step % 64], second = Math.floor(step / 64) % 3 === 1;
        if (s === 0 || s === 5) tone(mus, hz(c[0] + h.k), t, .5, .5, 'triangle'); tone(mus, hz(c[1 + s % 3] + h.k), t, .22, s % 2 ? .13 : .2, 'sine'); if (m > 0 && !second) tone(mus, hz(m + h.k), t, .42, h.w === 'square' ? .1 : .3, h.w); if (second && s % 4 === 2) tone(mus, hz(c[3] + 12 + h.k), t, .6, .18, 'sine'); if (s % 2) hiss(mus, t, .05, .12, 7000);
      } step++; nextT += h.t * (step % 2 ? 1.08 : .92);
    }
  }
  const last = {};
  function play(n, gap = .05) {
    if (!ac || !on.sfx || ac.state !== 'running') return; const t = ac.currentTime; if (last[n] && t - last[n] < gap) return; last[n] = t;
    switch (n) {
      case 'take': tone(fx, 520, t, .09, .18, 'sine', 760); break; case 'drop': tone(fx, 420, t, .09, .2, 'sine', 300); break;
      case 'splash': hiss(fx, t, .3, .3, 1400, .7); tone(fx, 300, t, .18, .15, 'sine', 700); break; case 'chop': hiss(fx, t, .06, .5, 2600, 2); tone(fx, 180, t, .06, .3, 'square', 90); break;
      case 'crunch': hiss(fx, t, .12, .35, 3600, 1.5); break; case 'mix': tone(fx, 200, t, .16, .16, 'triangle', 260); hiss(fx, t, .14, .1, 900); break; case 'sizzle': hiss(fx, t, .38, .22, 5200, .8); break; case 'pop': tone(fx, 640, t, .1, .25, 'sine', 1200); break; case 'cluck': tone(fx, 700, t, .06, .15, 'square', 950); tone(fx, 850, t + .08, .08, .15, 'square', 600); break;
      case 'coin': tone(fx, 988, t, .08, .22, 'square'); tone(fx, 1319, t + .07, .26, .2, 'square'); break; case 'tick': tone(fx, 880 + Math.random() * 200, t, .04, .12, 'sine'); break;
      case 'buy': [523, 659, 784, 1047].forEach((f, i) => tone(fx, f, t + i * .08, .3, .3, 'triangle')); break; case 'big': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(fx, f, t + i * .1, .6, .3, 'triangle')); break;
      case 'rush': [784, 988, 784, 988].forEach((f, i) => tone(fx, f, t + i * .12, .14, .22, 'square')); break; case 'ui': tone(fx, 600, t, .05, .15, 'sine', 800); break;
    }
  }
  return { init, play, shop: i => { key = i; }, set(k, v) { on[k] = v; if (ac) (k === 'music' ? mus : fx).gain.setTargetAtTime(v ? (k === 'music' ? .16 : .5) : 0, ac.currentTime, .05); }, pause(p) { if (ac) p ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); } };
})();
