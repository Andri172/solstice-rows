// Tiny synthesized sounds — no audio files, just short WebAudio blips shaped
// per action: a soft thock for planting, a pour for watering, a pluck for
// harvesting and a two-note chime when coins land. Sound starts on the first
// user gesture, as browsers require, and M mutes it.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx !== null && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, at, dur, type, gain) {
    const ac = ensure();
    if (ac === null || muted) return;
    const t0 = ac.currentTime + at;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    plant() {
      tone(180, 0, 0.09, 'triangle', 0.18);
      tone(120, 0.02, 0.1, 'sine', 0.14);
    },
    water() {
      tone(620, 0, 0.07, 'sine', 0.07);
      tone(520, 0.06, 0.07, 'sine', 0.07);
      tone(700, 0.12, 0.08, 'sine', 0.06);
    },
    harvest() {
      tone(880, 0, 0.06, 'triangle', 0.12);
      tone(660, 0.05, 0.08, 'triangle', 0.1);
    },
    coin() {
      tone(988, 0, 0.07, 'square', 0.06);
      tone(1319, 0.07, 0.12, 'square', 0.06);
    },
    squash() {
      tone(240, 0, 0.08, 'sawtooth', 0.1);
    },
    deny() {
      tone(160, 0, 0.1, 'square', 0.07);
    },
    dayEnd() {
      tone(523, 0, 0.1, 'sine', 0.09);
      tone(659, 0.1, 0.1, 'sine', 0.09);
      tone(784, 0.2, 0.16, 'sine', 0.09);
    },
  };
}
