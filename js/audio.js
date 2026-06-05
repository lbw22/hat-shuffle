// Synthesized SFX via Web Audio API — no asset files needed for the prototype.
// Real .mp3 clips can replace these later behind the same SFX.play() API.
const SFX = (() => {
  let ctx = null;
  let muted = false;

  // Must be created/resumed inside a user gesture (we call unlock() on first tap).
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
  }

  function noiseBuffer(dur) {
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function env(gain, peak, dur) {
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  // A soft swoosh for each hat swap.
  function swoosh() {
    if (!ctx || muted) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.22);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(500, ctx.currentTime);
    bp.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + 0.18);
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    env(g, 0.18, 0.22);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start();
  }

  function tone(freq, dur, type = "sine", peak = 0.25) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    env(g, peak, dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur + 0.05);
  }

  function win() {
    if (muted) return;
    tone(660, 0.15, "triangle", 0.3);
    setTimeout(() => tone(880, 0.25, "triangle", 0.3), 120);
    vibrate([30, 40, 60]);
  }

  function lose() {
    if (!ctx || muted) return;
    tone(180, 0.4, "sawtooth", 0.25);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.3);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    const g = ctx.createGain();
    env(g, 0.2, 0.3);
    src.connect(lp).connect(g).connect(ctx.destination);
    src.start();
    vibrate(220);
  }

  function tick() { tone(900, 0.06, "square", 0.12); }
  function tap() { tone(420, 0.05, "square", 0.15); vibrate(15); }

  function vibrate(p) { if (!muted && navigator.vibrate) navigator.vibrate(p); }

  function toggleMute() { muted = !muted; return muted; }

  return { unlock, swoosh, win, lose, tick, tap, vibrate, toggleMute };
})();
