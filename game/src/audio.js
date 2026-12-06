// Synthesised sound: no audio files, no network, just WebAudio.
//
// A soft sea wash runs underneath everything, built from filtered
// noise with a slow swell. On top of it sit small, honest effects:
// a wooden click, a brass pickup chime, a lock turning, and the
// warm hum of the lamp once it is lit. Everything is created after
// the first user gesture, as browsers require, and M mutes it all.

/** Note frequencies used by the little chimes. */
const NOTES = Object.freeze({
  c5: 523.25,
  e5: 659.25,
  g5: 783.99,
  c6: 1046.5,
  a4: 440,
  f4: 349.23,
});

export class GullRockAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.seaGain = null;
    this.lampNodes = null;
  }

  /**
   * Create the context on first use. Safe to call on every click;
   * after the first call it merely resumes a suspended context.
   */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.startSea();
    return true;
  }

  /** Mute or unmute everything at the master gain. */
  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.05);
    }
  }

  /**
   * The sea: two seconds of looped brown-ish noise through a low
   * filter, breathing with a slow oscillator on its gain.
   */
  startSea() {
    const ctx = this.ctx;
    const seconds = 3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.seaGain = ctx.createGain();
    this.seaGain.gain.value = 0.16;
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.09;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.07;
    swell.connect(swellDepth);
    swellDepth.connect(this.seaGain.gain);
    source.connect(filter);
    filter.connect(this.seaGain);
    this.seaGain.connect(this.master);
    source.start();
    swell.start();
  }

  /** One short enveloped tone, the atom of every effect below. */
  tone(freq, { type = 'sine', at = 0, dur = 0.18, gain = 0.16, slideTo = null } = {}) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(env);
    env.connect(this.master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  /** A burst of filtered noise, for wood, cloth and sea spray. */
  noise({ at = 0, dur = 0.12, gain = 0.12, freq = 900, q = 0.8 } = {}) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + at;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, start);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    source.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    source.start(start);
  }

  /** A soft wooden click for buttons and selections. */
  click() {
    this.noise({ dur: 0.06, gain: 0.1, freq: 1400, q: 1.4 });
    this.tone(320, { type: 'triangle', dur: 0.07, gain: 0.06 });
  }

  /** Footsteps are implied; a page-turn tick for dialogue advance. */
  blip() {
    this.tone(740, { type: 'sine', dur: 0.06, gain: 0.045 });
  }

  /** A gull-ish squawk, kept polite and brief. */
  squawk() {
    this.tone(1180, { type: 'sawtooth', dur: 0.16, gain: 0.035, slideTo: 760 });
    this.tone(1560, { type: 'sawtooth', at: 0.05, dur: 0.12, gain: 0.02, slideTo: 980 });
  }

  /** Brass chime when the key is found. */
  pickupKey() {
    this.tone(NOTES.e5, { dur: 0.22, gain: 0.12 });
    this.tone(NOTES.g5, { at: 0.09, dur: 0.26, gain: 0.12 });
    this.tone(NOTES.c6, { at: 0.18, dur: 0.4, gain: 0.1 });
  }

  /** A heavier thunk and slosh for the oil can. */
  pickupOil() {
    this.noise({ dur: 0.18, gain: 0.14, freq: 420, q: 0.7 });
    this.tone(NOTES.a4, { type: 'triangle', at: 0.05, dur: 0.24, gain: 0.1 });
    this.tone(NOTES.f4, { type: 'triangle', at: 0.16, dur: 0.3, gain: 0.08 });
  }

  /** The lock: a scrape, a clunk, and a satisfied bell. */
  unlock() {
    this.noise({ dur: 0.22, gain: 0.1, freq: 2400, q: 2.2 });
    this.tone(180, { type: 'square', at: 0.2, dur: 0.12, gain: 0.07 });
    this.tone(NOTES.c6, { at: 0.3, dur: 0.5, gain: 0.07 });
    this.tone(NOTES.g5, { at: 0.3, dur: 0.42, gain: 0.05 });
  }

  /** A dull wooden knock for locked things and wrong ideas. */
  knock() {
    this.noise({ dur: 0.09, gain: 0.16, freq: 300, q: 1.1 });
    this.tone(140, { type: 'sine', dur: 0.14, gain: 0.12 });
  }

  /**
   * Lighting the lamp: oil glug, match strike, a warm chord, and
   * then a low hum that stays for the rest of the night.
   */
  lightLamp() {
    if (!this.ensure()) return;
    this.noise({ dur: 0.5, gain: 0.08, freq: 500, q: 0.6 });
    this.noise({ at: 0.55, dur: 0.14, gain: 0.16, freq: 3200, q: 1.2 });
    this.tone(NOTES.c5, { at: 0.72, dur: 1.6, gain: 0.09 });
    this.tone(NOTES.e5, { at: 0.82, dur: 1.6, gain: 0.08 });
    this.tone(NOTES.g5, { at: 0.92, dur: 1.8, gain: 0.08 });
    this.tone(NOTES.c6, { at: 1.05, dur: 2.0, gain: 0.06 });
    this.startLampHum(1.1);
  }

  /** The lamp's steady hum: two soft harmonics under the sea. */
  startLampHum(delay = 0) {
    if (!this.ctx || this.lampNodes) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(0.028, ctx.currentTime + delay + 1.6);
    const low = ctx.createOscillator();
    low.type = 'sine';
    low.frequency.value = 110;
    const high = ctx.createOscillator();
    high.type = 'sine';
    high.frequency.value = 220.5;
    const highGain = ctx.createGain();
    highGain.gain.value = 0.35;
    low.connect(gain);
    high.connect(highGain);
    highGain.connect(gain);
    gain.connect(this.master);
    low.start(ctx.currentTime + delay);
    high.start(ctx.currentTime + delay);
    this.lampNodes = { gain, low, high };
  }

  /** Silence the hum when the story restarts. */
  stopLampHum() {
    if (!this.lampNodes || !this.ctx) return;
    const { gain, low, high } = this.lampNodes;
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    const stopAt = this.ctx.currentTime + 0.8;
    low.stop(stopAt);
    high.stop(stopAt);
    this.lampNodes = null;
  }
}
