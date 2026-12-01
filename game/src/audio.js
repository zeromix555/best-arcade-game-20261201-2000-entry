// audio.js — every sound is synthesised with WebAudio: no audio files, no
// network. Created lazily on the first user gesture (browser autoplay rules).
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let musicStep = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Sound is garnish: a failure never breaks the game.
    }
  }

  function noise(dur, vol, filterFreq) {
    if (!ctx || muted) return;
    try {
      const t = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t);
    } catch {
      // Sound is garnish.
    }
  }

  // A slow two-note bass pulse; the "music" is a heartbeat, not a track.
  const BASS = [55, 55, 65.41, 49];
  function startMusic() {
    if (!ctx || musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (muted || !ctx) return;
      const f = BASS[musicStep % BASS.length];
      musicStep += 1;
      tone(f, 0.5, 'sine', 0.12);
      tone(f * 2, 0.3, 'triangle', 0.04);
    }, 480);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone(880, 0.09, 'square', 0.06, 440);
    },
    hit() {
      noise(0.08, 0.12, 1800);
      tone(220, 0.08, 'sawtooth', 0.07, 90);
    },
    enemyDown() {
      tone(330, 0.16, 'sawtooth', 0.1, 55);
      noise(0.14, 0.1, 900);
    },
    orb() {
      tone(1320, 0.12, 'sine', 0.09, 1760);
    },
    shard() {
      tone(1046, 0.1, 'sine', 0.09);
      window.setTimeout(() => tone(1568, 0.14, 'sine', 0.09), 70);
    },
    dash() {
      noise(0.16, 0.1, 3200);
    },
    hurt() {
      tone(160, 0.3, 'sawtooth', 0.14, 40);
      noise(0.25, 0.14, 500);
    },
    waveClear() {
      [523, 659, 784].forEach((f, i) => window.setTimeout(() => tone(f, 0.18, 'triangle', 0.1), i * 90));
    },
    gameOver() {
      [392, 311, 233, 175].forEach((f, i) => window.setTimeout(() => tone(f, 0.3, 'triangle', 0.11), i * 160));
    },
    start() {
      [262, 392, 523].forEach((f, i) => window.setTimeout(() => tone(f, 0.12, 'triangle', 0.1), i * 80));
    },
  };
}
