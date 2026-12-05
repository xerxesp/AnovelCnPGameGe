/**
 * Phase 4: Procedural Web Audio Nocturnal Soundscape Engine
 * Pure client-side Web Audio API synthesis (zero external audio files, GitHub Pages compatible):
 * - Continuous filtered rain ambience + subtle harbor mist drone (modulated by nocturnal rainIntensity)
 * - Deep bronze Fogbell chime on time phase transitions
 * - Wet cobblestone / wooden deck footsteps during 2.5D movement
 * - Crisp 2d6 dice rattle on White/Red skill checks
 * - Archival parchment rustle when inspecting dossiers
 * - Wax seal stamp + harmonic chord on Truth verification
 */

let audioCtx: AudioContext | null = null;
let muted = false;
let ambienceActive = false;
let currentRainIntensity = 0.45;

let rainGainNode: GainNode | null = null;
let rainFilterNode: BiquadFilterNode | null = null;
let droneGainNode: GainNode | null = null;
let rainSourceNode: AudioBufferSourceNode | null = null;
let droneOscNode: OscillatorNode | null = null;
let lastFootstepAt = 0;

function getCtx(): AudioContext | null {
  if (muted) return null;
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function isAudioMuted(): boolean {
  return muted;
}

export function isAmbienceRunning(): boolean {
  return ambienceActive && !muted;
}

export function setAudioMuted(nextMuted: boolean): void {
  muted = nextMuted;
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  if (rainGainNode) {
    rainGainNode.gain.setTargetAtTime(
      muted || !ambienceActive ? 0 : 0.025 + currentRainIntensity * 0.045,
      now,
      0.15
    );
  }
  if (droneGainNode) {
    droneGainNode.gain.setTargetAtTime(muted || !ambienceActive ? 0 : 0.012, now, 0.2);
  }
}

/**
 * Start or stop the continuous procedural rain & nocturnal harbor drone ambience.
 */
export function setAmbienceEnabled(enabled: boolean, rainIntensity = currentRainIntensity): void {
  currentRainIntensity = rainIntensity;
  ambienceActive = enabled;

  if (!enabled) {
    if (audioCtx && rainGainNode && droneGainNode) {
      const now = audioCtx.currentTime;
      rainGainNode.gain.setTargetAtTime(0, now, 0.2);
      droneGainNode.gain.setTargetAtTime(0, now, 0.25);
    }
    return;
  }

  const ctx = getCtx();
  if (!ctx) return;

  try {
    if (!rainSourceNode) {
      // 3-second seamless pink/brown rain noise buffer
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.045) * 0.55;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900 + rainIntensity * 750;
      filter.Q.value = 0.65;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      rainSourceNode = src;
      rainFilterNode = filter;
      rainGainNode = gain;
    }

    if (!droneOscNode) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 58.27; // Low Bb1 harbor mist resonance

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 140;

      const dGain = ctx.createGain();
      dGain.gain.value = 0;

      osc.connect(droneFilter);
      droneFilter.connect(dGain);
      dGain.connect(ctx.destination);
      osc.start();

      droneOscNode = osc;
      droneGainNode = dGain;
    }

    updateAmbienceWeather(rainIntensity);
  } catch {
    // ignore Web Audio restrictions
  }
}

export function updateAmbienceWeather(rainIntensity: number): void {
  currentRainIntensity = rainIntensity;
  if (!audioCtx || muted || !ambienceActive) return;
  const now = audioCtx.currentTime;
  if (rainGainNode) {
    rainGainNode.gain.setTargetAtTime(0.02 + rainIntensity * 0.045, now, 0.45);
  }
  if (rainFilterNode) {
    rainFilterNode.frequency.setTargetAtTime(850 + rainIntensity * 850, now, 0.45);
  }
  if (droneGainNode) {
    droneGainNode.gain.setTargetAtTime(0.011, now, 0.5);
  }
}

export function playClick(freq = 480) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.032, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  } catch {
    // ignore
  }
}

/** Deep bronze harbor Fogbell chime when crossing into a new nocturnal time phase */
export function playFogbellChime() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const partials = [
      { freq: 110, amp: 0.06, dur: 2.2 },
      { freq: 220, amp: 0.032, dur: 1.7 },
      { freq: 277.18, amp: 0.018, dur: 1.3 },
      { freq: 329.63, amp: 0.014, dur: 1.1 },
    ];
    partials.forEach(({ freq, amp, dur }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  } catch {
    // ignore
  }
}

/** Quiet damp cobblestone / wood-deck footstep during walking */
export function playFootstep(surface: 'wood' | 'stone' = 'stone') {
  const nowMs = performance.now();
  if (nowMs - lastFootstepAt < 290) return;
  lastFootstepAt = nowMs;

  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = surface === 'wood' ? 125 : 170;
    const jitter = (Math.random() - 0.5) * 24;
    osc.frequency.setValueAtTime(baseFreq + jitter, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.055);
    g.gain.setValueAtTime(0.022, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  } catch {
    // ignore
  }
}

/** Crisp double ivory dice clatter on 2d6 skill checks */
export function playDiceRoll() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [0, 0.055, 0.115, 0.19].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680 + i * 110 + Math.random() * 140, now + offset);
      osc.frequency.exponentialRampToValueAtTime(240, now + offset + 0.04);
      g.gain.setValueAtTime(0.035 - i * 0.005, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.045);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.05);
    });
  } catch {
    // ignore
  }
}

/** Archival paper rustle when inspecting paper dossiers */
export function playPaperRustle() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.025, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore
  }
}

export function playStampVerify() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(62, now + 0.12);
    thudGain.gain.setValueAtTime(0.09, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.15);

    [440, 554.37, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.06 + idx * 0.06);
      g.gain.setValueAtTime(0.032, now + 0.06 + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.42 + idx * 0.06);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + 0.06 + idx * 0.06);
      osc.stop(now + 0.45 + idx * 0.06);
    });
  } catch {
    // ignore
  }
}

export function playErrorTone() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.18);
    g.gain.setValueAtTime(0.03, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  } catch {
    // ignore
  }
}
