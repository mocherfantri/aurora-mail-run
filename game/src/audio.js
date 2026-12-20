// Aurora Mail Run — procedural WebAudio (original code, no samples)
window.AM = window.AM || {};
AM.audio = (() => {
  let ctx = null, master, engOsc, engOsc2, engGain, engFilter, windGain, windFilter, muted = false, stallT = 0;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ctx.destination);
      engFilter = ctx.createBiquadFilter(); engFilter.type = 'lowpass'; engFilter.frequency.value = 700;
      engGain = ctx.createGain(); engGain.gain.value = 0;
      engOsc = ctx.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 70;
      engOsc2 = ctx.createOscillator(); engOsc2.type = 'square'; engOsc2.frequency.value = 35;
      const g2 = ctx.createGain(); g2.gain.value = 0.5;
      engOsc.connect(engFilter); engOsc2.connect(g2); g2.connect(engFilter);
      engFilter.connect(engGain); engGain.connect(master);
      engOsc.start(); engOsc2.start();
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 600; windFilter.Q.value = 0.6;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      src.connect(windFilter); windFilter.connect(windGain); windGain.connect(master); src.start();
      AM.audio._noise = buf;
      return true;
    } catch (e) { return false; }
  }
  function tone(freq, t0, dur, type, vol, slideTo) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noiseBurst(dur, freq, vol, type) {
    if (!ctx || !AM.audio._noise) return;
    const src = ctx.createBufferSource(); src.buffer = AM.audio._noise;
    const f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); const t = ctx.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(); src.stop(t + dur + 0.05);
  }
  return {
    ensure,
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.85; },
    update(g, dt) {
      if (!ctx) return;
      const p = g.plane, flying = g.screen === 'flying' && !g.paused;
      const rpm = flying && g.fuel > 0 ? 0.25 + p.throttle * 0.75 : 0;
      const f = 52 + rpm * 95;
      engOsc.frequency.setTargetAtTime(f, ctx.currentTime, 0.08);
      engOsc2.frequency.setTargetAtTime(f / 2, ctx.currentTime, 0.08);
      engFilter.frequency.setTargetAtTime(400 + rpm * 1100, ctx.currentTime, 0.1);
      engGain.gain.setTargetAtTime(flying ? 0.028 + rpm * 0.05 : 0, ctx.currentTime, 0.12);
      const spd = flying ? p.speed : 0;
      windGain.gain.setTargetAtTime(Math.min(0.16, spd / 520), ctx.currentTime, 0.15);
      windFilter.frequency.setTargetAtTime(380 + spd * 11, ctx.currentTime, 0.15);
      if (flying && g.stall) { stallT -= dt; if (stallT <= 0) { stallT = 0.42; tone(1180, ctx.currentTime, 0.14, 'square', 0.045); } }
    },
    chime(big) { if (!ensure()) return; const t = ctx.currentTime; tone(880, t, 0.35, 'sine', 0.16); tone(1318, t + 0.09, 0.45, 'sine', 0.16); if (big) tone(1760, t + 0.18, 0.6, 'sine', 0.15); },
    buzz() { if (!ensure()) return; tone(196, ctx.currentTime, 0.28, 'square', 0.07, 147); },
    thud(v) { if (!ensure()) return; noiseBurst(0.22, 240, v || 0.4); tone(74, ctx.currentTime, 0.25, 'sine', 0.22, 44); },
    splash() { if (!ensure()) return; noiseBurst(0.55, 1400, 0.2, 'bandpass'); },
    crash() { if (!ensure()) return; noiseBurst(0.9, 500, 0.5); tone(58, ctx.currentTime, 0.9, 'sine', 0.4, 30); },
    click() { if (!ensure()) return; tone(660, ctx.currentTime, 0.07, 'triangle', 0.1); },
    fanfare() { if (!ensure()) return; const t = ctx.currentTime; [523, 659, 784, 1046, 784, 1046].forEach((n, i) => tone(n, t + i * 0.14, 0.5, 'triangle', 0.17)); },
  };
})();
