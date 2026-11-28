// All sound is synthesised at runtime with WebAudio oscillators and a short
// noise buffer: no audio files, no network. The first user gesture unlocks the
// context (browsers require that); M toggles mute.
const NOTES = {
  corn: 880,
  jump: 420,
  dash: 610,
  hit: 150,
  alert: 310,
  caught: 118,
  stage: 660,
  escape: 784,
  click: 520,
};

export function createAudio() {
  let context = null;
  let muted = false;
  let lastNote = '';
  let lastAt = 0;

  function wake() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      try {
        context = new AudioContext();
      } catch {
        return null;
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  /** A single oscillator note with an exponential fade. */
  function tone(frequency, duration, type, volume, slide = 0, delay = 0) {
    const ctx = wake();
    if (ctx === null || muted) return;
    try {
      const start = ctx.currentTime + delay;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (slide !== 0) {
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + slide), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    } catch {
      // A browser that refuses audio never breaks the game.
    }
  }

  /** A decaying noise burst: the thud under a hit, the whoosh of a dash. */
  function noise(duration, volume) {
    const ctx = wake();
    if (ctx === null || muted) return;
    try {
      const frames = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 2;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch {
      // Ignore audio failures.
    }
  }

  return {
    unlock() {
      wake();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    play(name) {
      // Rate limit: the same urgent cue twice inside 90 ms is one sound, which
      // keeps a knife hit from turning into a burst of noise.
      const now = performance.now();
      if (name === lastNote && (name === 'alert' || name === 'hit') && now - lastAt < 90) return;
      lastNote = name;
      lastAt = now;

      const base = NOTES[name];
      if (base === undefined) return;
      if (name === 'hit') {
        tone(base, 0.30, 'sawtooth', 0.13, -70);
        noise(0.20, 0.10);
      } else if (name === 'caught') {
        tone(base, 0.55, 'sawtooth', 0.14, -60);
        tone(base * 0.75, 0.6, 'square', 0.06, -40, 0.05);
        noise(0.30, 0.10);
      } else if (name === 'alert') {
        tone(base, 0.12, 'square', 0.055, 90);
        tone(base * 1.5, 0.10, 'square', 0.04, 60, 0.13);
      } else if (name === 'corn') {
        tone(base, 0.09, 'triangle', 0.075, 260);
        tone(base * 1.5, 0.07, 'sine', 0.045, 120, 0.05);
      } else if (name === 'jump') {
        tone(base, 0.15, 'triangle', 0.065, 200);
      } else if (name === 'dash') {
        noise(0.12, 0.05);
        tone(base, 0.11, 'sine', 0.045, 180);
      } else if (name === 'stage') {
        [1, 1.25, 1.5].forEach((step, i) => tone(base * step, 0.22, 'triangle', 0.06, 40, i * 0.1));
      } else if (name === 'escape') {
        [1, 1.25, 1.5, 2].forEach((step, i) => tone(base * step, 0.34, 'triangle', 0.075, 30, i * 0.13));
      } else if (name === 'click') {
        tone(base, 0.07, 'square', 0.04, 60);
      } else {
        tone(base, 0.20, 'triangle', 0.065, 120);
      }
    },
  };
}
