/**
 * Phase 4+: Procedural Web Audio Nocturnal Soundscape Engine
 * Pure client-side Web Audio API synthesis (zero external audio files, GitHub Pages compatible):
 * - Independent volume channels persisted in localStorage:
 *   1. ambientRain: Continuous filtered rain ambience, harbor mist drone, and Fogbell chimes
 *   2. footsteps: Wet cobblestone / wooden deck footsteps during 2.5D movement
 *   3. uiClicks: Button clicks, 2d6 dice rattle, archival parchment rustle, wax seal stamps, and error tones
 */

export interface AudioSettings {
  muted: boolean;
  ambientRain: number; // 0..1
  footsteps: number; // 0..1
  uiClicks: number; // 0..1
}

export const AUDIO_SETTINGS_STORAGE_KEY = 'fogbell_audio_settings_v1';

export const DEFAULT_AUDIO_SETTINGS: Readonly<AudioSettings> = {
  muted: false,
  ambientRain: 0.8,
  footsteps: 0.8,
  uiClicks: 0.8,
};

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

function loadPersistedSettings(): AudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = window.localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_AUDIO_SETTINGS.muted,
      ambientRain: clampUnit(parsed.ambientRain, DEFAULT_AUDIO_SETTINGS.ambientRain),
      footsteps: clampUnit(parsed.footsteps, DEFAULT_AUDIO_SETTINGS.footsteps),
      uiClicks: clampUnit(parsed.uiClicks, DEFAULT_AUDIO_SETTINGS.uiClicks),
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

function persistSettings(next: AudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota/privacy errors
  }
}

let settings: AudioSettings = loadPersistedSettings();
let audioCtx: AudioContext | null = null;
let ambienceActive = false;
let currentRainIntensity = 0.45;

let rainGainNode: GainNode | null = null;
let rainFilterNode: BiquadFilterNode | null = null;
let droneGainNode: GainNode | null = null;
let rainSourceNode: AudioBufferSourceNode | null = null;
let droneOscNode: OscillatorNode | null = null;
let lastFootstepAt = 0;

function getCtx(allowWhenMuted = false): AudioContext | null {
  if (settings.muted && !allowWhenMuted) return null;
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

function applyLiveAmbienceGain(timeConstant = 0.14): void {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const activeFactor = settings.muted || !ambienceActive ? 0 : settings.ambientRain;
  const targetRain = activeFactor > 0 ? (0.02 + currentRainIntensity * 0.045) * activeFactor : 0;
  const targetDrone = activeFactor > 0 ? 0.011 * activeFactor : 0;

  if (rainGainNode) {
    rainGainNode.gain.setTargetAtTime(targetRain, now, timeConstant);
  }
  if (droneGainNode) {
    droneGainNode.gain.setTargetAtTime(targetDrone, now, timeConstant + 0.04);
  }
}

export function getAudioSettings(): AudioSettings {
  return { ...settings };
}

export function updateAudioSettings(patch: Partial<AudioSettings>): AudioSettings {
  settings = {
    muted: typeof patch.muted === 'boolean' ? patch.muted : settings.muted,
    ambientRain:
      patch.ambientRain !== undefined
        ? clampUnit(patch.ambientRain, settings.ambientRain)
        : settings.ambientRain,
    footsteps:
      patch.footsteps !== undefined
        ? clampUnit(patch.footsteps, settings.footsteps)
        : settings.footsteps,
    uiClicks:
      patch.uiClicks !== undefined
        ? clampUnit(patch.uiClicks, settings.uiClicks)
        : settings.uiClicks,
  };
  persistSettings(settings);

  // If user unmuted or raised rain volume while ambience is already active, ensure nodes exist
  if (!settings.muted && ambienceActive && settings.ambientRain > 0 && !rainSourceNode) {
    setAmbienceEnabled(true, currentRainIntensity);
  } else {
    applyLiveAmbienceGain(0.1);
  }

  return { ...settings };
}

export function resetAudioSettings(): AudioSettings {
  return updateAudioSettings({ ...DEFAULT_AUDIO_SETTINGS });
}

export function isAudioMuted(): boolean {
  return settings.muted;
}

export function isAmbienceRunning(): boolean {
  return ambienceActive && !settings.muted && settings.ambientRain > 0;
}

export function setAudioMuted(nextMuted: boolean): void {
  updateAudioSettings({ muted: nextMuted });
}

/**
 * Start or stop the continuous procedural rain & nocturnal harbor drone ambience.
 */
export function setAmbienceEnabled(enabled: boolean, rainIntensity = currentRainIntensity): void {
  currentRainIntensity = rainIntensity;
  ambienceActive = enabled;

  if (!enabled) {
    applyLiveAmbienceGain(0.2);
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
  if (!audioCtx || settings.muted || !ambienceActive) return;
  const now = audioCtx.currentTime;
  if (rainFilterNode) {
    rainFilterNode.frequency.setTargetAtTime(850 + rainIntensity * 850, now, 0.45);
  }
  applyLiveAmbienceGain(0.45);
}

/**
 * Play a brief 1.1s rain burst sample so players can preview ambient rain volume even on the Title Screen.
 */
export function previewAmbientRain(): void {
  if (settings.muted || settings.ambientRain <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const duration = 1.1;
    const len = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.045) * 0.65;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 0.65;

    const gain = ctx.createGain();
    const peak = (0.028 + currentRainIntensity * 0.05) * settings.ambientRain;
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.16);
    gain.gain.setValueAtTime(peak, now + 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  } catch {
    // ignore
  }
}

export function playClick(freq = 480) {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.034 * vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  } catch {
    // ignore
  }
}

export function previewUiClick(): void {
  playClick(560);
}

/** Deep bronze harbor Fogbell chime when crossing into a new nocturnal time phase */
export function playFogbellChime() {
  if (settings.muted || settings.ambientRain <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.ambientRain;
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
      g.gain.linearRampToValueAtTime(amp * vol, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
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
export function playFootstep(surface: 'wood' | 'stone' = 'stone', bypassThrottle = false) {
  if (settings.muted || settings.footsteps <= 0.001) return;
  const nowMs = performance.now();
  if (!bypassThrottle && nowMs - lastFootstepAt < 290) return;
  lastFootstepAt = nowMs;

  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.footsteps;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = surface === 'wood' ? 125 : 170;
    const jitter = (Math.random() - 0.5) * 24;
    osc.frequency.setValueAtTime(baseFreq + jitter, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.055);
    g.gain.setValueAtTime(0.026 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  } catch {
    // ignore
  }
}

/** Play a quick two-step cobblestone cadence so users can judge footstep volume immediately */
export function previewFootstep(): void {
  if (settings.muted || settings.footsteps <= 0.001) return;
  playFootstep('stone', true);
  window.setTimeout(() => {
    playFootstep('wood', true);
  }, 210);
}

/** Crisp double ivory dice clatter on 2d6 skill checks */
export function playDiceRoll() {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    [0, 0.055, 0.115, 0.19].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680 + i * 110 + Math.random() * 140, now + offset);
      osc.frequency.exponentialRampToValueAtTime(240, now + offset + 0.04);
      g.gain.setValueAtTime((0.035 - i * 0.005) * vol, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.045);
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
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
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
    g.gain.setValueAtTime(0.028 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0006, now + 0.14);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore
  }
}

export function playStampVerify() {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(62, now + 0.12);
    thudGain.gain.setValueAtTime(0.09 * vol, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.14);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.15);

    [440, 554.37, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.06 + idx * 0.06);
      g.gain.setValueAtTime(0.032 * vol, now + 0.06 + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.42 + idx * 0.06);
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
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.18);
    g.gain.setValueAtTime(0.03 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0006, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  } catch {
    // ignore
  }
}
