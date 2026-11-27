// All sound is synthesised with the Web Audio API: no audio files, no
// network, nothing to load. A tiny square-wave folk tune loops under the
// run; effects are short blips and noise bursts. Everything is guarded so
// a browser without audio (or a headless screenshot run) simply stays quiet.
export function createSound() {
  let ctx = null;
  let musicTimer = null;
  let muted = false;
  let musicStep = 0;

  // A cheerful harvest jig, one bar looping: C E G A | G E C D ...
  const MELODY = [523, 659, 784, 880, 784, 659, 523, 587, 523, 659, 784, 1047, 880, 784, 659, 587];
  const BASS = [131, 131, 196, 196, 165, 165, 196, 196];

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  function noise(dur, vol, lowpass = 1200) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const t0 = ac.currentTime;
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start(t0);
    } catch { /* see above */ }
  }

  const EFFECTS = {
    jump() { tone(280, 0.16, 'square', 0.10, 0, 620); },
    doubleJump() { tone(420, 0.14, 'square', 0.10, 0, 900); },
    dash() { noise(0.18, 0.12, 2400); tone(180, 0.18, 'sawtooth', 0.06, 0, 90); },
    corn() { tone(880, 0.09, 'sine', 0.12); tone(1318, 0.12, 'sine', 0.10, 0.07); },
    feather() { tone(1047, 0.10, 'sine', 0.12); tone(1568, 0.16, 'sine', 0.10, 0.08); },
    stumble() { noise(0.22, 0.18, 700); tone(160, 0.22, 'sawtooth', 0.10, 0, 70); },
    knife() { tone(1400, 0.10, 'sawtooth', 0.07, 0, 300); },
    alarm() { tone(660, 0.12, 'square', 0.09); tone(440, 0.12, 'square', 0.09, 0.13); },
    hide() { tone(392, 0.12, 'triangle', 0.10); tone(330, 0.14, 'triangle', 0.10, 0.10); },
    relic() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.11, i * 0.09)); },
    boss() { tone(98, 0.5, 'sawtooth', 0.14); tone(147, 0.5, 'sawtooth', 0.12, 0.05); noise(0.4, 0.08, 500); },
    caught() { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.11, i * 0.18)); },
    escaped() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.11)); },
    click() { tone(700, 0.05, 'square', 0.07); },
  };

  function startMusic() {
    if (musicTimer || muted) return;
    ensure();
    musicTimer = setInterval(() => {
      if (muted) return;
      const note = MELODY[musicStep % MELODY.length];
      const bass = BASS[Math.floor(musicStep / 2) % BASS.length];
      tone(note, 0.22, 'square', 0.035);
      if (musicStep % 2 === 0) tone(bass, 0.4, 'triangle', 0.05);
      musicStep += 1;
    }, 210);
  }

  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    play(name) { if (EFFECTS[name]) EFFECTS[name](); },
    startMusic,
    stopMusic,
    toggleMute() {
      muted = !muted;
      if (muted) stopMusic();
      return muted;
    },
    isMuted() { return muted; },
  };
}
