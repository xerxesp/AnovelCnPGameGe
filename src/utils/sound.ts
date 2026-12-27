/**
 * Phase 5+: 1940s European Noir Procedural Music & Foley Engine
 * Pure client-side Web Audio API synthesis (zero external audio files, offline/Pages compatible):
 * - Independent volume channels persisted in localStorage:
 *   1. ambientRain: Continuous rain ambience, harbor mist drone, and bronze Fogbell chimes
 *   2. music: 7 atmospheric 1940s noir procedural BGM tracks (felt piano, cello drone, muted brass, vinyl warmth)
 *   3. footsteps: Wet cobblestone / wooden deck footsteps with subtle gravel/creak texture
 *   4. uiClicks: Typewriter clicks, ivory dice rattle, paper rustle, coin chink, ink stamp, alerts & stingers
 */

export type BgmTrackId =
  | 'rainy_title'
  | 'yard_dusk'
  | 'cellar_debate'
  | 'park_mist'
  | 'harbor_smuggler'
  | 'truth_web'
  | 'ending_seal'
  | 'combat_skirmish'
  | 'combat_elite';

export interface BgmTrackMeta {
  id: BgmTrackId;
  code: string;
  title: string;
  mood: string;
  keyLabel: string;
  bpm: number;
}

export const BGM_TRACKS: readonly BgmTrackMeta[] = [
  {
    id: 'rainy_title',
    code: 'I',
    title: '雾钟序曲 · 留声机残响',
    mood: '序幕 / 孤独雨夜',
    keyLabel: 'Dm',
    bpm: 64,
  },
  {
    id: 'yard_dusk',
    code: 'II',
    title: '残轮与孤灯',
    mood: '院落 / 哀愁圆舞',
    keyLabel: 'Am',
    bpm: 72,
  },
  {
    id: 'cellar_debate',
    code: 'III',
    title: '地库暗涌',
    mood: '地下室 / 悬疑低音',
    keyLabel: 'Cm',
    bpm: 84,
  },
  {
    id: 'park_mist',
    code: 'IV',
    title: '钟影回廊',
    mood: '公园 / 八音盒迷雾',
    keyLabel: 'Em',
    bpm: 66,
  },
  {
    id: 'harbor_smuggler',
    code: 'V',
    title: '雾海货笛',
    mood: '港口 / 暗潮蓝调',
    keyLabel: 'Bbm',
    bpm: 60,
  },
  {
    id: 'truth_web',
    code: 'VI',
    title: '红线织网',
    mood: '图谱 / 怀表推演',
    keyLabel: 'F#m',
    bpm: 78,
  },
  {
    id: 'ending_seal',
    code: 'VII',
    title: '黎明封缄',
    mood: '终局 / 释然终章',
    keyLabel: 'G',
    bpm: 58,
  },
  {
    id: 'combat_skirmish',
    code: 'VIII',
    title: '夜巷交锋',
    mood: '战斗 / 急促贝斯与铜管',
    keyLabel: 'Gm',
    bpm: 108,
  },
  {
    id: 'combat_elite',
    code: 'IX',
    title: '铁腕围城',
    mood: '精英战 / 定音鼓与肃杀铜管',
    keyLabel: 'Dm',
    bpm: 122,
  },
] as const;

export interface AudioSettings {
  muted: boolean;
  ambientRain: number; // 0..1
  music: number; // 0..1
  footsteps: number; // 0..1
  uiClicks: number; // 0..1
  bgmAutoSwitch: boolean;
  manualBgmTrack: BgmTrackId;
}

export const AUDIO_SETTINGS_STORAGE_KEY = 'fogbell_audio_settings_v1';

export const DEFAULT_AUDIO_SETTINGS: Readonly<AudioSettings> = {
  muted: false,
  ambientRain: 0.72,
  music: 0.68,
  footsteps: 0.78,
  uiClicks: 0.82,
  bgmAutoSwitch: true,
  manualBgmTrack: 'rainy_title',
};

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

function isValidTrackId(v: unknown): v is BgmTrackId {
  return typeof v === 'string' && BGM_TRACKS.some((t) => t.id === v);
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
      music: clampUnit(parsed.music, DEFAULT_AUDIO_SETTINGS.music),
      footsteps: clampUnit(parsed.footsteps, DEFAULT_AUDIO_SETTINGS.footsteps),
      uiClicks: clampUnit(parsed.uiClicks, DEFAULT_AUDIO_SETTINGS.uiClicks),
      bgmAutoSwitch:
        typeof parsed.bgmAutoSwitch === 'boolean'
          ? parsed.bgmAutoSwitch
          : DEFAULT_AUDIO_SETTINGS.bgmAutoSwitch,
      manualBgmTrack: isValidTrackId(parsed.manualBgmTrack)
        ? parsed.manualBgmTrack
        : DEFAULT_AUDIO_SETTINGS.manualBgmTrack,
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

// Ambience bus
let rainGainNode: GainNode | null = null;
let rainFilterNode: BiquadFilterNode | null = null;
let droneGainNode: GainNode | null = null;
let rainSourceNode: AudioBufferSourceNode | null = null;
let droneOscNode: OscillatorNode | null = null;

// Music bus & procedural sequencer
let musicMasterGain: GainNode | null = null;
let musicReverbFilter: BiquadFilterNode | null = null;
let vinylSourceNode: AudioBufferSourceNode | null = null;
let vinylGainNode: GainNode | null = null;
let activeBgmTrack: BgmTrackId = settings.manualBgmTrack;
let desiredAutoTrack: BgmTrackId = 'rainy_title';
let bgmSchedulerTimer: number | null = null;
let bgmStep = 0;
let bgmNextBeatAt = 0;
let lastFootstepAt = 0;

// Shared small noise buffer cache for foley synthesis
let sharedNoiseBuffer: AudioBuffer | null = null;

function getCtx(allowWhenMuted = false): AudioContext | null {
  if (settings.muted && !allowWhenMuted) return null;
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  sharedNoiseBuffer = buf;
  return buf;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function ensureMusicBus(ctx: AudioContext): GainNode {
  if (!musicMasterGain || !musicReverbFilter) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2150;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = settings.muted ? 0 : settings.music * 0.42;

    filter.connect(gain);
    gain.connect(ctx.destination);

    musicReverbFilter = filter;
    musicMasterGain = gain;
  }
  if (!vinylSourceNode) {
    // Subtle warm gramophone crackle loop
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const r = Math.random();
      if (r < 0.0012) {
        data[i] = (Math.random() * 2 - 1) * 0.55;
      } else {
        data[i] = (Math.random() * 2 - 1) * 0.015;
      }
    }
    const vSrc = ctx.createBufferSource();
    vSrc.buffer = buf;
    vSrc.loop = true;

    const vFilter = ctx.createBiquadFilter();
    vFilter.type = 'bandpass';
    vFilter.frequency.value = 2600;
    vFilter.Q.value = 0.9;

    const vGain = ctx.createGain();
    vGain.gain.value = 0;

    vSrc.connect(vFilter);
    vFilter.connect(vGain);
    vGain.connect(ctx.destination);
    vSrc.start();

    vinylSourceNode = vSrc;
    vinylGainNode = vGain;
  }
  return musicReverbFilter;
}

function applyLiveAmbienceGain(timeConstant = 0.14): void {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const rainFactor = settings.muted || !ambienceActive ? 0 : settings.ambientRain;
  const targetRain = rainFactor > 0 ? (0.022 + currentRainIntensity * 0.044) * rainFactor : 0;
  const targetDrone = rainFactor > 0 ? 0.011 * rainFactor : 0;

  if (rainGainNode) {
    rainGainNode.gain.setTargetAtTime(targetRain, now, timeConstant);
  }
  if (droneGainNode) {
    droneGainNode.gain.setTargetAtTime(targetDrone, now, timeConstant + 0.04);
  }

  const musicActive = !settings.muted && settings.music > 0.001 && bgmSchedulerTimer !== null;
  if (musicMasterGain) {
    musicMasterGain.gain.setTargetAtTime(musicActive ? settings.music * 0.42 : 0, now, timeConstant);
  }
  if (vinylGainNode) {
    vinylGainNode.gain.setTargetAtTime(musicActive ? settings.music * 0.032 : 0, now, timeConstant);
  }
}

export function getAudioSettings(): AudioSettings {
  return { ...settings };
}

export function getActiveBgmTrack(): BgmTrackId {
  return activeBgmTrack;
}

export function updateAudioSettings(patch: Partial<AudioSettings>): AudioSettings {
  const prevTrack = activeBgmTrack;
  settings = {
    muted: typeof patch.muted === 'boolean' ? patch.muted : settings.muted,
    ambientRain:
      patch.ambientRain !== undefined
        ? clampUnit(patch.ambientRain, settings.ambientRain)
        : settings.ambientRain,
    music:
      patch.music !== undefined ? clampUnit(patch.music, settings.music) : settings.music,
    footsteps:
      patch.footsteps !== undefined
        ? clampUnit(patch.footsteps, settings.footsteps)
        : settings.footsteps,
    uiClicks:
      patch.uiClicks !== undefined
        ? clampUnit(patch.uiClicks, settings.uiClicks)
        : settings.uiClicks,
    bgmAutoSwitch:
      typeof patch.bgmAutoSwitch === 'boolean' ? patch.bgmAutoSwitch : settings.bgmAutoSwitch,
    manualBgmTrack:
      patch.manualBgmTrack !== undefined && isValidTrackId(patch.manualBgmTrack)
        ? patch.manualBgmTrack
        : settings.manualBgmTrack,
  };
  persistSettings(settings);

  const nextTrack = settings.bgmAutoSwitch ? desiredAutoTrack : settings.manualBgmTrack;
  if (nextTrack !== prevTrack) {
    switchBgmTrack(nextTrack);
  }

  if (!settings.muted && ambienceActive && settings.ambientRain > 0 && !rainSourceNode) {
    setAmbienceEnabled(true, currentRainIntensity);
  }

  if (!settings.muted && settings.music > 0.001 && bgmSchedulerTimer === null) {
    startBgmSequencer(nextTrack);
  } else if (settings.muted || settings.music <= 0.001) {
    applyLiveAmbienceGain(0.12);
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

// =====================================================================
// PROCEDURAL 1940s NOIR MUSIC INSTRUMENTS & 7 COMPOSITIONS
// =====================================================================

function playFeltPianoNote(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration: number,
  velocity = 0.14
): void {
  const freq = midiToFreq(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const env = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, when);
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 1.003, when);
  sub.type = 'sine';
  sub.frequency.setValueAtTime(freq * 2, when);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(1800, freq * 3.8), when);
  filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.15), when + duration);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.18, when);

  env.gain.setValueAtTime(0.0004, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.018);
  env.gain.exponentialRampToValueAtTime(velocity * 0.42, when + Math.min(0.28, duration * 0.35));
  env.gain.exponentialRampToValueAtTime(0.0004, when + duration);

  osc1.connect(filter);
  osc2.connect(filter);
  sub.connect(subGain);
  subGain.connect(filter);
  filter.connect(env);
  env.connect(dest);

  osc1.start(when);
  osc2.start(when);
  sub.start(when);
  osc1.stop(when + duration + 0.04);
  osc2.stop(when + duration + 0.04);
  sub.stop(when + duration + 0.04);
}

function playCelloPadNote(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration: number,
  velocity = 0.085
): void {
  const freq = midiToFreq(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc1.type = 'sawtooth';
  osc1.frequency.setValueAtTime(freq, when);
  osc2.type = 'sawtooth';
  osc2.frequency.setValueAtTime(freq * 0.996, when);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(340, when);
  filter.frequency.linearRampToValueAtTime(520, when + duration * 0.45);
  filter.frequency.linearRampToValueAtTime(280, when + duration);

  env.gain.setValueAtTime(0.0004, when);
  env.gain.linearRampToValueAtTime(velocity, when + Math.min(0.45, duration * 0.25));
  env.gain.setValueAtTime(velocity * 0.85, when + duration * 0.72);
  env.gain.exponentialRampToValueAtTime(0.0004, when + duration);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(env);
  env.connect(dest);

  osc1.start(when);
  osc2.start(when);
  osc1.stop(when + duration + 0.06);
  osc2.stop(when + duration + 0.06);
}

function playUprightBass(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration: number,
  velocity = 0.22
): void {
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 1.01, when);
  osc.frequency.exponentialRampToValueAtTime(freq, when + 0.035);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, when);
  filter.frequency.exponentialRampToValueAtTime(140, when + duration);

  env.gain.setValueAtTime(0.0004, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0004, when + duration);

  osc.connect(filter);
  filter.connect(env);
  env.connect(dest);
  osc.start(when);
  osc.stop(when + duration + 0.04);
}

function playCelestaNote(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration: number,
  velocity = 0.09
): void {
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, when);
  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(freq * 3, when);

  const ovGain = ctx.createGain();
  ovGain.gain.setValueAtTime(0.16, when);
  ovGain.gain.exponentialRampToValueAtTime(0.01, when + duration * 0.4);

  env.gain.setValueAtTime(0.0004, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0004, when + duration);

  osc.connect(env);
  overtone.connect(ovGain);
  ovGain.connect(env);
  env.connect(dest);

  osc.start(when);
  overtone.start(when);
  osc.stop(when + duration + 0.03);
  overtone.stop(when + duration + 0.03);
}

function playMutedBrassSwell(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration: number,
  velocity = 0.065
): void {
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, when);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq * 1.4, when);
  filter.frequency.linearRampToValueAtTime(freq * 2.2, when + duration * 0.4);
  filter.frequency.linearRampToValueAtTime(freq * 1.1, when + duration);
  filter.Q.value = 2.4;

  env.gain.setValueAtTime(0.0004, when);
  env.gain.linearRampToValueAtTime(velocity, when + duration * 0.35);
  env.gain.exponentialRampToValueAtTime(0.0004, when + duration);

  osc.connect(filter);
  filter.connect(env);
  env.connect(dest);

  osc.start(when);
  osc.stop(when + duration + 0.05);
}

function playBrushTick(
  ctx: AudioContext,
  dest: AudioNode,
  when: number,
  velocity = 0.04,
  freq = 4200
): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 1.6;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0003, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0003, when + 0.075);

  src.connect(filter);
  filter.connect(env);
  env.connect(dest);
  src.start(when);
  src.stop(when + 0.09);
}

/** Deep vintage timpani / muffled war-drum pulse for noir tactical combat */
function playTimpaniThump(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  velocity = 0.24,
  duration = 0.36
): void {
  const baseFreq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const bodyFilter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq * 1.48, when);
  osc.frequency.exponentialRampToValueAtTime(baseFreq, when + 0.055);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, when + duration);

  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(340, when);
  bodyFilter.frequency.exponentialRampToValueAtTime(110, when + duration);

  env.gain.setValueAtTime(0.0005, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0005, when + duration);

  osc.connect(bodyFilter);
  bodyFilter.connect(env);
  env.connect(dest);
  osc.start(when);
  osc.stop(when + duration + 0.04);
}

function scheduleTrackStep(
  trackId: BgmTrackId,
  step: number,
  when: number,
  ctx: AudioContext,
  dest: AudioNode
): number {
  const s = step % 32;
  const bar = Math.floor(s / 4);
  const beatInBar = s % 4;

  switch (trackId) {
    case 'rainy_title': {
      // 64 BPM D minor melancholic gramophone nocturne
      const dur = 60 / 64;
      const chords: number[][] = [
        [50, 53, 57, 60], // Dm7
        [50, 53, 57, 60],
        [46, 50, 53, 57], // BbMaj7
        [46, 50, 53, 57],
        [48, 52, 55, 58], // C7sus / C
        [45, 48, 52, 55], // Am7
        [43, 46, 50, 53], // Gm7
        [45, 49, 52, 55], // A7
      ];
      const melody: (number | null)[] = [
        69, null, 67, 65, 64, null, 62, null,
        65, null, 64, 62, 60, null, 57, null,
        67, null, 65, 64, 62, null, 60, 62,
        64, null, 61, null, 57, null, null, null,
      ];
      if (beatInBar === 0) {
        const ch = chords[bar];
        playCelloPadNote(ctx, dest, ch[0] - 12, when, dur * 4.2, 0.09);
        playFeltPianoNote(ctx, dest, ch[0], when, dur * 3.6, 0.08);
        playFeltPianoNote(ctx, dest, ch[2], when + 0.06, dur * 3.4, 0.065);
        playFeltPianoNote(ctx, dest, ch[3], when + 0.12, dur * 3.2, 0.055);
      }
      const note = melody[s];
      if (note !== null) {
        playFeltPianoNote(ctx, dest, note, when, dur * 2.1, 0.12);
      }
      if (bar === 6 && beatInBar === 0) {
        playMutedBrassSwell(ctx, dest, 62, when, dur * 3.6, 0.05);
      }
      return dur;
    }

    case 'yard_dusk': {
      // 72 BPM A minor gentle waltz-feel noir piano
      const dur = 60 / 72;
      const chords: number[][] = [
        [45, 52, 55, 60], // Am7
        [41, 48, 52, 57], // FMaj7
        [43, 50, 53, 59], // G6
        [40, 47, 52, 56], // E7
      ];
      const ch = chords[Math.floor((s % 16) / 4)];
      const melody: (number | null)[] = [
        64, null, 60, 62, 60, null, 57, null,
        59, null, 62, 64, 60, null, 55, null,
        64, 67, 65, null, 64, null, 60, null,
        62, null, 59, 56, 57, null, null, null,
      ];
      if (beatInBar === 0) {
        playUprightBass(ctx, dest, ch[0], when, dur * 2.2, 0.16);
      } else if (beatInBar === 2) {
        playFeltPianoNote(ctx, dest, ch[2], when, dur * 1.4, 0.065);
        playFeltPianoNote(ctx, dest, ch[3], when + 0.03, dur * 1.3, 0.055);
      }
      if (melody[s] !== null) {
        playFeltPianoNote(ctx, dest, melody[s] as number, when, dur * 1.8, 0.115);
      }
      if (s % 4 === 1 || s % 4 === 3) {
        playBrushTick(ctx, dest, when, 0.018, 3600);
      }
      return dur;
    }

    case 'cellar_debate': {
      // 84 BPM C minor tense walking noir bass + muted brass
      const dur = 60 / 84;
      const bassWalk = [
        36, 39, 41, 42, 43, 41, 39, 38,
        36, 43, 44, 43, 41, 39, 43, 47,
      ];
      const bNote = bassWalk[s % 16];
      playUprightBass(ctx, dest, bNote, when, dur * 0.92, 0.21);
      playBrushTick(ctx, dest, when, s % 2 === 0 ? 0.032 : 0.018, s % 4 === 2 ? 2200 : 4800);

      if (s % 8 === 0) {
        const chordRoots = [48, 51, 53, 55];
        const r = chordRoots[Math.floor((s % 32) / 8)];
        playCelloPadNote(ctx, dest, r - 12, when, dur * 7.2, 0.075);
        playMutedBrassSwell(ctx, dest, r + 7, when + dur * 1.5, dur * 3.8, 0.055);
      }
      const stabs: (number | null)[] = [
        63, null, null, 62, null, 60, null, null,
        65, null, null, 63, null, null, 62, 59,
      ];
      if (stabs[s % 16] !== null) {
        playFeltPianoNote(ctx, dest, stabs[s % 16] as number, when, dur * 1.2, 0.09);
      }
      return dur;
    }

    case 'park_mist': {
      // 66 BPM E minor ethereal celesta / music box & cello
      const dur = 60 / 66;
      const drones = [40, 40, 43, 43, 45, 45, 47, 47];
      if (beatInBar === 0) {
        playCelloPadNote(ctx, dest, drones[bar], when, dur * 4.4, 0.075);
      }
      const box: (number | null)[] = [
        76, null, 79, 78, 76, null, 71, null,
        74, null, 76, 74, 71, null, 67, null,
        72, null, 76, 74, 71, null, 69, null,
        71, null, 66, 69, 67, null, 64, null,
      ];
      if (box[s] !== null) {
        playCelestaNote(ctx, dest, box[s] as number, when, dur * 2.4, 0.08);
      }
      if (s % 8 === 4) {
        playFeltPianoNote(ctx, dest, 55 + (bar % 2) * 4, when, dur * 3.0, 0.065);
      }
      return dur;
    }

    case 'harbor_smuggler': {
      // 60 BPM Bb minor brooding slow blues & distant horn
      const dur = 60 / 60;
      const bass = [34, null, 34, 37, 39, null, 38, 37, 34, null, 39, 41, 41, null, 37, 34];
      const bn = bass[s % 16];
      if (bn !== null) {
        playUprightBass(ctx, dest, bn, when, dur * 1.6, 0.2);
      }
      if (s % 16 === 0) {
        playMutedBrassSwell(ctx, dest, 46, when, dur * 5.2, 0.07);
        playMutedBrassSwell(ctx, dest, 53, when + 0.15, dur * 4.6, 0.045);
      }
      if (s % 16 === 8) {
        playMutedBrassSwell(ctx, dest, 49, when, dur * 4.0, 0.05);
      }
      const blues: (number | null)[] = [
        null, 65, null, 61, 64, null, 61, null,
        null, 58, 61, 65, 64, null, 58, null,
      ];
      if (blues[s % 16] !== null) {
        playFeltPianoNote(ctx, dest, blues[s % 16] as number, when, dur * 1.9, 0.1);
      }
      return dur;
    }

    case 'truth_web': {
      // 78 BPM F# minor focused pocket-watch tick & deduction pizzicato motif
      const dur = 60 / 78;
      // Subtle clockwork tick-tock
      playBrushTick(ctx, dest, when, s % 2 === 0 ? 0.028 : 0.016, s % 2 === 0 ? 5200 : 3900);
      const arp = [54, 57, 61, 64, 54, 59, 62, 66, 52, 56, 59, 64, 53, 57, 61, 65];
      playCelestaNote(ctx, dest, arp[s % 16], when, dur * 1.15, 0.055);
      if (s % 4 === 0) {
        const bass = [42, 42, 38, 40, 42, 45, 44, 41];
        playUprightBass(ctx, dest, bass[bar], when, dur * 2.4, 0.15);
      }
      if (s % 8 === 0) {
        playCelloPadNote(ctx, dest, 42 + (bar % 2) * 3, when, dur * 7.6, 0.065);
      }
      if (s % 16 === 6 || s % 16 === 14) {
        playFeltPianoNote(ctx, dest, s % 16 === 6 ? 73 : 69, when, dur * 2.2, 0.085);
      }
      return dur;
    }

    case 'ending_seal': {
      // 58 BPM G major / Em bittersweet warm epilogue
      const dur = 60 / 58;
      const chords: number[][] = [
        [43, 50, 55, 59], // G
        [40, 47, 52, 55], // Em
        [48, 52, 55, 59], // CMaj7
        [45, 50, 54, 57], // Dadd9
      ];
      const ch = chords[Math.floor((s % 16) / 4)];
      if (beatInBar === 0) {
        playCelloPadNote(ctx, dest, ch[0], when, dur * 4.2, 0.09);
        playFeltPianoNote(ctx, dest, ch[1], when + 0.04, dur * 3.8, 0.08);
        playFeltPianoNote(ctx, dest, ch[2], when + 0.1, dur * 3.6, 0.075);
        playFeltPianoNote(ctx, dest, ch[3], when + 0.16, dur * 3.4, 0.065);
      }
      const mel: (number | null)[] = [
        71, null, 67, null, 64, null, 67, 69,
        71, null, 74, null, 69, null, null, null,
      ];
      if (mel[s % 16] !== null) {
        playFeltPianoNote(ctx, dest, mel[s % 16] as number, when, dur * 2.5, 0.115);
      }
      return dur;
    }

    case 'combat_skirmish': {
      // 108 BPM G minor tense 1940s alley standoff: punchy bass ostinato, crisp snare brushes, muted brass stabs
      const dur = 60 / 108 / 2; // eighth-note grid for taut tactical drive
      const step16 = s % 16;
      const bar4 = Math.floor(s / 8) % 4;
      // Low noir upright bass riff (Gm -> Cm -> Eb/Bb -> D7)
      const bassRoots = [
        [43, null, 43, null, 46, null, 48, 49], // G - Bb - C - C#
        [43, null, 46, null, 50, null, 49, 46], // G - Bb - D - C# - Bb
        [39, null, 39, null, 43, null, 46, null], // Eb - G - Bb
        [38, null, 41, null, 44, null, 42, 41], // D - F - Ab - F# - F
      ];
      const bn = bassRoots[bar4][step16 % 8];
      if (bn !== null) {
        playUprightBass(ctx, dest, bn, when, dur * 1.45, step16 % 4 === 0 ? 0.24 : 0.16);
      }
      // Heartbeat timpani on 1 & "and of 2"
      if (step16 % 8 === 0) {
        playTimpaniThump(ctx, dest, bar4 === 3 ? 38 : 43, when, 0.2, 0.34);
      } else if (step16 % 8 === 5) {
        playTimpaniThump(ctx, dest, 38, when, 0.13, 0.22);
      }
      // Crisp jazz rim/brush rhythm
      if (step16 % 4 === 2) {
        playBrushTick(ctx, dest, when, 0.055, 2900);
      } else if (step16 % 2 === 1) {
        playBrushTick(ctx, dest, when, 0.025, 5600);
      }
      // Tense cello drone underneath each bar
      if (step16 % 8 === 0) {
        const celloMidi = bar4 === 2 ? 39 : bar4 === 3 ? 38 : 43;
        playCelloPadNote(ctx, dest, celloMidi, when, dur * 7.5, 0.085);
      }
      // Menacing muted brass stabs on dramatic accents
      if (s % 16 === 0) {
        playMutedBrassSwell(ctx, dest, 55, when, dur * 4.5, 0.08);
        playMutedBrassSwell(ctx, dest, 58, when + 0.02, dur * 3.8, 0.055);
      } else if (s % 16 === 10) {
        playMutedBrassSwell(ctx, dest, 61, when, dur * 3.0, 0.062);
      } else if (s === 24) {
        playMutedBrassSwell(ctx, dest, 54, when, dur * 4.0, 0.075);
      }
      // Offbeat staccato felt-piano noir motif
      const stabMap: Record<number, number> = {
        2: 67,
        5: 70,
        7: 69,
        10: 67,
        14: 66,
        18: 72,
        21: 70,
        23: 67,
        26: 69,
        30: 62,
      };
      if (stabMap[s] !== undefined) {
        playFeltPianoNote(ctx, dest, stabMap[s], when, dur * 1.4, 0.095);
      }
      return dur;
    }

    case 'combat_elite': {
      // 122 BPM D Phrygian relentless elite showdown: heavy war-drum timpani, brass tritone swells, piercing clockwork
      const dur = 60 / 122 / 2; // eighth-note drive
      const step8 = s % 8;
      const bar4 = Math.floor(s / 8) % 4;
      // Heavy military heartbeat timpani
      if (step8 === 0 || step8 === 3 || step8 === 6) {
        playTimpaniThump(
          ctx,
          dest,
          bar4 === 1 ? 39 : bar4 === 3 ? 33 : 38,
          when,
          step8 === 0 ? 0.28 : 0.17,
          step8 === 0 ? 0.38 : 0.22
        );
      }
      // Aggressive chugging bass line with Phrygian Eb flat-2 bite!
      const eliteBass = [
        [38, 38, 39, 38, 41, 38, 44, 43],
        [38, 38, 45, 44, 41, 39, 38, 37],
        [34, 34, 39, 38, 41, 41, 44, 45],
        [33, 33, 38, 37, 40, 41, 44, 45],
      ];
      playUprightBass(ctx, dest, eliteBass[bar4][step8], when, dur * 0.96, step8 % 2 === 0 ? 0.22 : 0.14);
      // Urgent ticking brush hi-hat + heavy rim snare
      playBrushTick(
        ctx,
        dest,
        when,
        step8 === 4 ? 0.072 : step8 % 2 === 0 ? 0.036 : 0.022,
        step8 === 4 ? 2200 : 6200
      );
      // Ominous low cello tritone sustain
      if (step8 === 0) {
        playCelloPadNote(ctx, dest, bar4 === 2 ? 34 : 38, when, dur * 7.6, 0.1);
        playCelloPadNote(ctx, dest, bar4 === 1 ? 45 : 44, when, dur * 7.2, 0.065);
      }
      // Dramatic brass siren swells
      if (s === 0 || s === 16) {
        playMutedBrassSwell(ctx, dest, 50, when, dur * 6.0, 0.095);
        playMutedBrassSwell(ctx, dest, 56, when + 0.03, dur * 5.2, 0.075);
      } else if (s === 12 || s === 28) {
        playMutedBrassSwell(ctx, dest, 51, when, dur * 4.2, 0.088);
        playMutedBrassSwell(ctx, dest, 58, when + 0.03, dur * 3.8, 0.068);
      }
      // Sharp celesta alarm ticks & diminished felt-piano stabs
      const celestaHits: Record<number, number> = { 0: 74, 6: 75, 14: 80, 16: 74, 22: 81, 30: 75 };
      if (celestaHits[s] !== undefined) {
        playCelestaNote(ctx, dest, celestaHits[s], when, dur * 1.6, 0.075);
      }
      if (step8 === 2 || step8 === 5) {
        const pianoTop = bar4 % 2 === 0 ? 63 : 62;
        playFeltPianoNote(ctx, dest, pianoTop, when, dur * 1.15, 0.1);
        playFeltPianoNote(ctx, dest, pianoTop + 6, when + 0.015, dur * 1.1, 0.075);
      }
      return dur;
    }
  }
}

function tickBgmScheduler(): void {
  if (settings.muted || settings.music <= 0.001) return;
  const ctx = getCtx();
  if (!ctx || ctx.state !== 'running') return;
  const dest = ensureMusicBus(ctx);

  const lookahead = 0.25;
  if (bgmNextBeatAt < ctx.currentTime) {
    bgmNextBeatAt = ctx.currentTime + 0.04;
  }
  while (bgmNextBeatAt < ctx.currentTime + lookahead) {
    const stepDur = scheduleTrackStep(activeBgmTrack, bgmStep, bgmNextBeatAt, ctx, dest);
    bgmNextBeatAt += stepDur;
    bgmStep = (bgmStep + 1) % 32;
  }
}

export function startBgmSequencer(trackId?: BgmTrackId): void {
  if (trackId && isValidTrackId(trackId)) {
    activeBgmTrack = trackId;
  }
  if (settings.muted || settings.music <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  ensureMusicBus(ctx);
  if (bgmSchedulerTimer === null) {
    bgmStep = 0;
    bgmNextBeatAt = ctx.currentTime + 0.06;
    bgmSchedulerTimer = window.setInterval(tickBgmScheduler, 110);
  }
  applyLiveAmbienceGain(0.18);
}

export function stopBgmSequencer(): void {
  if (bgmSchedulerTimer !== null) {
    window.clearInterval(bgmSchedulerTimer);
    bgmSchedulerTimer = null;
  }
  applyLiveAmbienceGain(0.24);
}

export function switchBgmTrack(trackId: BgmTrackId): void {
  if (!isValidTrackId(trackId)) return;
  if (activeBgmTrack === trackId && bgmSchedulerTimer !== null) return;
  activeBgmTrack = trackId;
  bgmStep = 0;
  if (audioCtx) {
    bgmNextBeatAt = audioCtx.currentTime + 0.08;
  }
  if (!settings.muted && settings.music > 0.001 && bgmSchedulerTimer === null) {
    startBgmSequencer(trackId);
  }
}

/**
 * Sets the scene/context-appropriate background music track.
 * Respects `bgmAutoSwitch`: if user locked a manual track, keeps their choice.
 */
export function setSceneMusicContext(trackId: BgmTrackId): void {
  desiredAutoTrack = trackId;
  if (settings.bgmAutoSwitch) {
    switchBgmTrack(trackId);
  }
}

export function previewBgmTrack(trackId: BgmTrackId): void {
  if (settings.muted || settings.music <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  activeBgmTrack = trackId;
  bgmStep = 0;
  bgmNextBeatAt = ctx.currentTime + 0.05;
  if (bgmSchedulerTimer === null) {
    startBgmSequencer(trackId);
  } else {
    applyLiveAmbienceGain(0.12);
  }
}

// =====================================================================
// AMBIENCE (Rain + Harbor Fog Drone)
// =====================================================================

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

    if (!settings.muted && settings.music > 0.001 && bgmSchedulerTimer === null) {
      startBgmSequencer(settings.bgmAutoSwitch ? desiredAutoTrack : settings.manualBgmTrack);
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

// =====================================================================
// 1940s DETECTIVE FOLEY & SOUND EFFECTS LIBRARY (15+ SFX)
// =====================================================================

/** Tactile Bakelite / brass switch click */
export function playClick(freq = 480) {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    // Crisp wood/bakelite transient
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.48, now + 0.045);
    gain.gain.setValueAtTime(0.036 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);

    // Subtle mechanical click snap
    playBrushTick(ctx, ctx.destination, now, 0.015 * vol, 1900);
  } catch {
    // ignore
  }
}

export function previewUiClick(): void {
  playClick(560);
}

/** Subtle vintage typewriter key tap */
export function playTypewriterTick(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    playBrushTick(ctx, ctx.destination, ctx.currentTime, 0.022 * vol, 2600 + Math.random() * 500);
  } catch {
    // ignore
  }
}

/** Sharp thumbtack press into corkboard */
export function playPinSnap(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const g = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(290, now);
    thud.frequency.exponentialRampToValueAtTime(92, now + 0.045);
    g.gain.setValueAtTime(0.065 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);
    thud.connect(g);
    g.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.065);
    playBrushTick(ctx, ctx.destination, now, 0.032 * vol, 3200);
  } catch {
    // ignore
  }
}

/** Metallic brass coin clink */
export function playCoinChink(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    [
      { f: 2150, d: 0.24, t: 0 },
      { f: 2890, d: 0.2, t: 0.055 },
      { f: 3420, d: 0.16, t: 0.1 },
    ].forEach(({ f, d, t }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + t);
      g.gain.setValueAtTime(0.024 * vol, now + t);
      g.gain.exponentialRampToValueAtTime(0.0004, now + t + d);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + d + 0.02);
    });
  } catch {
    // ignore
  }
}

/** Heavy iron gate / cellar hatch opening with night gust */
export function playDistrictGate(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    // Metallic latch clunk
    const clunk = ctx.createOscillator();
    const cg = ctx.createGain();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(140, now);
    clunk.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    cg.gain.setValueAtTime(0.08 * vol, now);
    cg.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
    clunk.connect(cg);
    cg.connect(ctx.destination);
    clunk.start(now);
    clunk.stop(now + 0.18);

    // Creaking hinge glide
    const creak = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const crg = ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(310, now + 0.06);
    creak.frequency.exponentialRampToValueAtTime(195, now + 0.42);
    filter.type = 'bandpass';
    filter.frequency.value = 620;
    filter.Q.value = 5.5;
    crg.gain.setValueAtTime(0.0004, now + 0.06);
    crg.gain.linearRampToValueAtTime(0.026 * vol, now + 0.16);
    crg.gain.exponentialRampToValueAtTime(0.0004, now + 0.46);
    creak.connect(filter);
    filter.connect(crg);
    crg.connect(ctx.destination);
    creak.start(now + 0.06);
    creak.stop(now + 0.48);
  } catch {
    // ignore
  }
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
      { freq: 110, amp: 0.075, dur: 3.1 },
      { freq: 220, amp: 0.04, dur: 2.3 },
      { freq: 261.63, amp: 0.024, dur: 1.85 },
      { freq: 329.63, amp: 0.02, dur: 1.6 },
      { freq: 440, amp: 0.011, dur: 1.1 },
    ];
    partials.forEach(({ freq, amp, dur }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(amp * vol, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.06);
    });
  } catch {
    // ignore
  }
}

/** Damp cobblestone / wood-deck footstep with subtle gravel texture */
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
    const baseFreq = surface === 'wood' ? 118 : 165;
    const jitter = (Math.random() - 0.5) * 26;
    osc.frequency.setValueAtTime(baseFreq + jitter, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.06);
    g.gain.setValueAtTime(0.032 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.068);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.072);

    // Subtle grit / wet splash tail
    playBrushTick(ctx, ctx.destination, now + 0.006, 0.016 * vol, surface === 'wood' ? 950 : 1950);
  } catch {
    // ignore
  }
}

export function previewFootstep(): void {
  if (settings.muted || settings.footsteps <= 0.001) return;
  playFootstep('stone', true);
  window.setTimeout(() => {
    playFootstep('wood', true);
  }, 210);
}

/** Wooden dice cup & ivory double-dice tumble */
export function playDiceRoll() {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    [0, 0.052, 0.11, 0.175, 0.24].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660 + i * 95 + Math.random() * 140, now + offset);
      osc.frequency.exponentialRampToValueAtTime(220, now + offset + 0.042);
      g.gain.setValueAtTime((0.038 - i * 0.005) * vol, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.048);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.052);
    });
  } catch {
    // ignore
  }
}

/** Archival newsprint turning rustle */
export function playPaperRustle() {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2200;
    filter.Q.value = 0.85;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.036 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0006, now + 0.16);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore
  }
}

/** Crisp Clue Acquisition Sting: paper tuck + typewriter bell + warm chime */
export function playClueAcquired(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    // Brief archival paper flip
    playPaperRustle();
    // Classic brass typewriter carriage ding + noir minor-to-major shimmer
    const bellNotes = [
      { f: 587.33, t: 0.04, d: 0.52, a: 0.042 }, // D5
      { f: 880.0, t: 0.11, d: 0.65, a: 0.038 },  // A5
      { f: 1174.66, t: 0.18, d: 0.78, a: 0.03 }, // D6
    ];
    bellNotes.forEach(({ f, t, d, a }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + t);
      g.gain.setValueAtTime(0.0004, now + t);
      g.gain.linearRampToValueAtTime(a * vol, now + t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, now + t + d);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + d + 0.04);
    });
  } catch {
    // ignore
  }
}

/** Dramatic Core Truth Dossier Unlock: deep folder thump + muted noir piano/brass sting */
export function playTruthUnlocked(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    // Heavy dossier pin thud
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    tg.gain.setValueAtTime(0.11 * vol, now);
    tg.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
    thud.connect(tg);
    tg.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.24);

    // Suspenseful noir octave sting (D3-A3-D4-F4)
    [50, 57, 62, 65].forEach((m, idx) => {
      playFeltPianoNote(ctx, ctx.destination, m, now + 0.06 + idx * 0.045, 1.35, 0.075 * vol);
    });
    playMutedBrassSwell(ctx, ctx.destination, 50, now + 0.05, 1.25, 0.05 * vol);
  } catch {
    // ignore
  }
}

/** Wax Seal Stamp Verification (richer flourishes for Sub & Extended truths) */
export function playStampVerify(kind: 'core' | 'sub' | 'extended' = 'core') {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    // Heavy rubber ink-stamp thump
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(kind === 'extended' ? 175 : 155, now);
    thud.frequency.exponentialRampToValueAtTime(56, now + 0.14);
    thudGain.gain.setValueAtTime(0.11 * vol, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.17);

    playBrushTick(ctx, ctx.destination, now, 0.03 * vol, 1400);

    const chord =
      kind === 'extended'
        ? [440, 554.37, 659.25, 880, 1108.73]
        : kind === 'sub'
        ? [392, 493.88, 587.33, 783.99]
        : [440, 554.37, 659.25];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + 0.065 + idx * 0.058);
      g.gain.setValueAtTime(0.0004, now + 0.065 + idx * 0.058);
      g.gain.linearRampToValueAtTime(0.036 * vol, now + 0.08 + idx * 0.058);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.6 + idx * 0.07);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + 0.065 + idx * 0.058);
      osc.stop(now + 0.65 + idx * 0.07);
    });
  } catch {
    // ignore
  }
}

/** Mysterious echoing celesta arpeggio when a cross-clue spawns a Sub-Truth or Extended Truth */
export function playBranchSpawned(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    playPaperRustle();
    [62, 65, 69, 74, 77].forEach((m, i) => {
      playCelestaNote(ctx, ctx.destination, m, now + 0.04 + i * 0.07, 0.95, 0.068 * vol);
    });
    playMutedBrassSwell(ctx, ctx.destination, 57, now + 0.1, 1.05, 0.038 * vol);
  } catch {
    // ignore
  }
}

/** Triumphant warm chord swell when a multi-dossier Conspiracy Chain completes */
export function playChainComplete(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    playStampVerify('extended');
    [55, 62, 67, 71, 74].forEach((m, i) => {
      playFeltPianoNote(ctx, ctx.destination, m, now + 0.12 + i * 0.055, 1.5, 0.065 * vol);
    });
    playMutedBrassSwell(ctx, ctx.destination, 62, now + 0.18, 1.4, 0.05 * vol);
  } catch {
    // ignore
  }
}

/** Tense minor-second noir sting when detecting a logical contradiction */
export function playContradictionAlert(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    [58, 59].forEach((m) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(m), now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(980, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.42);
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(0.032 * vol, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.45);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  } catch {
    // ignore
  }
}

/** Ceremonial final dossier sealing: heavy slam + harbor fogbell + grand resolved chord */
export function playSealEnding(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    playFogbellChime();
    playStampVerify('extended');
    [43, 50, 55, 59, 62, 67].forEach((m, i) => {
      playFeltPianoNote(ctx, ctx.destination, m, now + 0.14 + i * 0.07, 2.8, 0.07 * vol);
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
    // Double muted low-brass negative tone
    [195, 164.81].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      osc.frequency.linearRampToValueAtTime(freq * 0.88, now + i * 0.085 + 0.13);
      filter.type = 'lowpass';
      filter.frequency.value = 560;
      g.gain.setValueAtTime(0.032 * vol, now + i * 0.085);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.085 + 0.15);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.16);
    });
  } catch {
    // ignore
  }
}

/** Piercing 1940s brass pea-whistle when patrolling police spot the detective */
export function playPoliceWhistle(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2280, now);
    osc.frequency.linearRampToValueAtTime(2520, now + 0.08);
    osc.frequency.linearRampToValueAtTime(2360, now + 0.34);

    // Classic pea-whistle trill
    lfo.type = 'sine';
    lfo.frequency.value = 32;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    env.gain.setValueAtTime(0.0004, now);
    env.gain.linearRampToValueAtTime(0.068 * vol, now + 0.025);
    env.gain.setValueAtTime(0.056 * vol, now + 0.28);
    env.gain.exponentialRampToValueAtTime(0.0004, now + 0.42);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.44);
    lfo.stop(now + 0.44);

    // Breath hiss
    playBrushTick(ctx, ctx.destination, now, 0.028 * vol, 3200);
  } catch {
    // ignore
  }
}

/** Bubbling glass-vial fizz when brewing or offering poisoned/sleep tonics */
export function playBrewFizz(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    // Soft liquid clink
    const clink = ctx.createOscillator();
    const cg = ctx.createGain();
    clink.type = 'sine';
    clink.frequency.setValueAtTime(1480, now);
    clink.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    cg.gain.setValueAtTime(0.032 * vol, now);
    cg.gain.exponentialRampToValueAtTime(0.0004, now + 0.11);
    clink.connect(cg);
    cg.connect(ctx.destination);
    clink.start(now);
    clink.stop(now + 0.12);

    // Filtered fizzing bubbles
    [0.04, 0.11, 0.18, 0.25].forEach((offset, idx) => {
      const pop = ctx.createOscillator();
      const pg = ctx.createGain();
      pop.type = 'sine';
      const base = 420 + idx * 115 + Math.random() * 80;
      pop.frequency.setValueAtTime(base, now + offset);
      pop.frequency.exponentialRampToValueAtTime(base * 1.9, now + offset + 0.055);
      pg.gain.setValueAtTime(0.0003, now + offset);
      pg.gain.linearRampToValueAtTime(0.024 * vol, now + offset + 0.012);
      pg.gain.exponentialRampToValueAtTime(0.0003, now + offset + 0.07);
      pop.connect(pg);
      pg.connect(ctx.destination);
      pop.start(now + offset);
      pop.stop(now + offset + 0.08);
    });
    playBrushTick(ctx, ctx.destination, now + 0.03, 0.026 * vol, 4600);
  } catch {
    // ignore
  }
}

/** Heavy wooden truncheon thud / tactical impact */
export function playCombatHit(heavy = false): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 185 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.16 : 0.11));
    g.gain.setValueAtTime((heavy ? 0.12 : 0.09) * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0004, now + (heavy ? 0.18 : 0.12));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
    playBrushTick(ctx, ctx.destination, now, (heavy ? 0.05 : 0.036) * vol, 1250);
  } catch {
    // ignore
  }
}

/** Soft pressurized puff when deploying smoke vial or tripwire dust */
export function playSmokePuff(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.42);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin(Math.min(1, i / (len * 0.25)) * Math.PI * 0.5) * (1 - i / len);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore
  }
}

/** Warm resolving chime when a persuasion argument weakens police resolve */
export function playPersuadeChime(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;
    [392, 493.88, 587.33].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(0.0004, now + idx * 0.055);
      g.gain.linearRampToValueAtTime(0.036 * vol, now + idx * 0.055 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0004, now + idx * 0.055 + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.46);
    });
  } catch {
    // ignore
  }
}

// =====================================================================
// CONTINUOUS SIMULATED NPC SPEECH ENGINE (Formant-Filtered Noir Voices)
// =====================================================================

interface NpcVoiceProfile {
  baseFreq: number;
  pitchSpan: number;
  syllableMs: number;
  wave: 'triangle' | 'sawtooth';
  f1Base: number;
  f2Base: number;
  q: number;
  gain: number;
  radioFilter?: boolean;
  whisper?: boolean;
}

const VOWEL_FORMANTS: ReadonlyArray<readonly [number, number]> = [
  [1.0, 1.0],   // warm open "a"
  [0.78, 1.32], // forward "e"
  [0.64, 1.56], // bright "i"
  [0.82, 0.78], // rounded "o"
  [0.66, 0.64], // hushed "u"
];

const NON_NPC_SPEAKER_PREFIXES = ['现场勘查', '下水道检修闸', '暗渠向导'];

export function resolveNpcVoiceProfile(
  speaker?: string,
  npcName?: string
): NpcVoiceProfile | null {
  const s = (speaker ?? '').trim();
  const n = (npcName ?? '').trim();
  const combined = `${n} ${s}`;

  if (!combined.trim()) return null;

  const isPhoneOrRadio =
    s.includes('电话') ||
    s.includes('听筒') ||
    s.includes('短波') ||
    s.includes('电台') ||
    s.includes('电视') ||
    s.includes('播报');

  if (!isPhoneOrRadio && NON_NPC_SPEAKER_PREFIXES.some((p) => s.startsWith(p))) {
    // Keep non-NPC object inspection distinctly quiet unless it's the guide speaking
    if (!s.includes('暗渠向导')) return null;
  }

  if (combined.includes('候补法官') || combined.includes('书记员')) {
    return {
      baseFreq: 118,
      pitchSpan: 34,
      syllableMs: 76,
      wave: 'sawtooth',
      f1Base: 410,
      f2Base: 1080,
      q: 3.1,
      gain: 0.088,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('船长')) {
    return {
      baseFreq: 96,
      pitchSpan: 28,
      syllableMs: 82,
      wave: 'sawtooth',
      f1Base: 360,
      f2Base: 940,
      q: 2.8,
      gain: 0.095,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('邻居')) {
    return {
      baseFreq: 126,
      pitchSpan: 38,
      syllableMs: 70,
      wave: 'sawtooth',
      f1Base: 440,
      f2Base: 1160,
      q: 3.2,
      gain: 0.084,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('哲学博士') || combined.includes('博士')) {
    return {
      baseFreq: 138,
      pitchSpan: 44,
      syllableMs: 74,
      wave: 'triangle',
      f1Base: 430,
      f2Base: 1180,
      q: 3.0,
      gain: 0.096,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('占星师')) {
    return {
      baseFreq: 184,
      pitchSpan: 64,
      syllableMs: 60,
      wave: 'sawtooth',
      f1Base: 510,
      f2Base: 1460,
      q: 3.6,
      gain: 0.072,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('游戏主播') || combined.includes('主播')) {
    return {
      baseFreq: 256,
      pitchSpan: 78,
      syllableMs: 50,
      wave: 'triangle',
      f1Base: 620,
      f2Base: 1720,
      q: 3.4,
      gain: 0.086,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('线索商人') || combined.includes('商人')) {
    return {
      baseFreq: 152,
      pitchSpan: 50,
      syllableMs: 64,
      wave: 'sawtooth',
      f1Base: 465,
      f2Base: 1280,
      q: 3.3,
      gain: 0.082,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('好友')) {
    return {
      baseFreq: 156,
      pitchSpan: 48,
      syllableMs: 66,
      wave: 'triangle',
      f1Base: 470,
      f2Base: 1310,
      q: 2.9,
      gain: isPhoneOrRadio ? 0.082 : 0.095,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('母亲')) {
    return {
      baseFreq: 188,
      pitchSpan: 40,
      syllableMs: 74,
      wave: 'triangle',
      f1Base: 520,
      f2Base: 1480,
      q: 3.1,
      gain: 0.082,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (combined.includes('Anta') || combined.includes('短波')) {
    return {
      baseFreq: 128,
      pitchSpan: 42,
      syllableMs: 68,
      wave: 'sawtooth',
      f1Base: 420,
      f2Base: 1120,
      q: 3.4,
      gain: 0.078,
      radioFilter: true,
    };
  }
  if (combined.includes('博客') || combined.includes('牙医')) {
    return {
      baseFreq: 172,
      pitchSpan: 56,
      syllableMs: 62,
      wave: 'triangle',
      f1Base: 495,
      f2Base: 1380,
      q: 3.1,
      gain: 0.088,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (s.includes('暗渠向导')) {
    return {
      baseFreq: 112,
      pitchSpan: 24,
      syllableMs: 72,
      wave: 'sawtooth',
      f1Base: 375,
      f2Base: 980,
      q: 2.7,
      gain: 0.068,
      whisper: true,
    };
  }
  if (
    combined.includes('督察') ||
    combined.includes('铁腕') ||
    combined.includes('特派') ||
    combined.includes('精英')
  ) {
    return {
      baseFreq: 90,
      pitchSpan: 24,
      syllableMs: 82,
      wave: 'sawtooth',
      f1Base: 340,
      f2Base: 900,
      q: 3.1,
      gain: 0.098,
      radioFilter: isPhoneOrRadio,
    };
  }
  if (
    combined.includes('巡警') ||
    combined.includes('警长') ||
    combined.includes('警官') ||
    combined.includes('警察')
  ) {
    return {
      baseFreq: 108,
      pitchSpan: 32,
      syllableMs: 74,
      wave: 'sawtooth',
      f1Base: 385,
      f2Base: 1010,
      q: 2.9,
      gain: 0.092,
      radioFilter: isPhoneOrRadio,
    };
  }

  // Fallback warm detective/NPC voice for custom config NPCs
  return {
    baseFreq: 148,
    pitchSpan: 42,
    syllableMs: 68,
    wave: 'triangle',
    f1Base: 460,
    f2Base: 1260,
    q: 3.0,
    gain: 0.086,
    radioFilter: isPhoneOrRadio,
  };
}

export function hasNpcVoiceProfile(speaker?: string, npcName?: string): boolean {
  return resolveNpcVoiceProfile(speaker, npcName) !== null;
}

let speechTimer: number | null = null;
let speechSessionId = 0;
let speechBusGain: GainNode | null = null;
let speechRadioFilter: BiquadFilterNode | null = null;
let speechText = '';
let speechCursor = 0;
let speechNextAt = 0;
let speechProfile: NpcVoiceProfile | null = null;

function ensureSpeechBus(ctx: AudioContext, useRadioFilter: boolean): AudioNode {
  if (!speechBusGain || !speechRadioFilter) {
    const gain = ctx.createGain();
    gain.gain.value = 1;
    const radio = ctx.createBiquadFilter();
    radio.type = 'bandpass';
    radio.frequency.value = 1120;
    radio.Q.value = 0.85;
    radio.connect(gain);
    gain.connect(ctx.destination);
    speechBusGain = gain;
    speechRadioFilter = radio;
  }
  return useRadioFilter ? speechRadioFilter : speechBusGain;
}

function scheduleSpeechSyllable(
  ctx: AudioContext,
  dest: AudioNode,
  profile: NpcVoiceProfile,
  ch: string,
  index: number,
  when: number,
  durationSec: number,
  isQuestionTail: boolean,
  isPeriodTail: boolean,
  volScale: number
): void {
  const code = ch.charCodeAt(0);
  const hashA = ((code * 37 + index * 17) % 100) / 100; // 0..0.99
  const hashB = ((code * 53 + index * 29) % 100) / 100;
  const [f1Mul, f2Mul] = VOWEL_FORMANTS[(code + index) % VOWEL_FORMANTS.length];

  // Smooth intonation wave across the sentence
  const cadence = Math.sin(index * 0.62) * 0.32 + (hashA - 0.5) * 0.68;
  let pitch = profile.baseFreq + profile.pitchSpan * cadence * 0.58;
  if (isQuestionTail) pitch *= 1.16;
  if (isPeriodTail) pitch *= 0.91;

  const endPitch = isQuestionTail
    ? pitch * 1.14
    : isPeriodTail
    ? pitch * 0.88
    : pitch * (0.94 + hashB * 0.14);

  const osc = ctx.createOscillator();
  osc.type = profile.wave;
  osc.frequency.setValueAtTime(Math.max(68, pitch), when);
  osc.frequency.linearRampToValueAtTime(Math.max(62, endPitch), when + durationSec);

  // Subtle glottal sub-harmonic for warm chest body
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(Math.max(45, pitch * 0.5), when);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(profile.whisper ? 0.08 : 0.24, when);

  // Parallel F1 + F2 vowel formants for natural continuous mumbling
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass';
  f1.frequency.setValueAtTime(profile.f1Base * f1Mul, when);
  f1.frequency.linearRampToValueAtTime(profile.f1Base * f1Mul * (0.92 + hashB * 0.16), when + durationSec);
  f1.Q.value = profile.q;

  const f2 = ctx.createBiquadFilter();
  f2.type = 'bandpass';
  f2.frequency.setValueAtTime(profile.f2Base * f2Mul, when);
  f2.Q.value = profile.q * 1.15;

  const f2Mix = ctx.createGain();
  f2Mix.gain.setValueAtTime(profile.radioFilter ? 0.55 : 0.34, when);

  const env = ctx.createGain();
  const peak = profile.gain * volScale * (0.78 + hashA * 0.32);
  const attack = Math.min(0.014, durationSec * 0.22);
  const release = Math.min(0.032, durationSec * 0.42);
  env.gain.setValueAtTime(0.0003, when);
  env.gain.linearRampToValueAtTime(peak, when + attack);
  env.gain.setValueAtTime(peak * 0.86, Math.max(when + attack, when + durationSec - release));
  env.gain.exponentialRampToValueAtTime(0.0003, when + durationSec + 0.016);

  osc.connect(f1);
  sub.connect(subGain);
  subGain.connect(f1);
  osc.connect(f2);
  f2.connect(f2Mix);
  f1.connect(env);
  f2Mix.connect(env);
  env.connect(dest);

  osc.start(when);
  sub.start(when);
  osc.stop(when + durationSec + 0.03);
  sub.stop(when + durationSec + 0.03);

  // Subtle consonant breath puff on every other syllable for natural articulation
  if (profile.whisper || (code + index) % 2 === 0) {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = profile.f2Base * (0.95 + hashB * 0.4);
    nf.Q.value = 1.8;
    const ng = ctx.createGain();
    const nPeak = (profile.whisper ? 0.032 : 0.014) * volScale;
    ng.gain.setValueAtTime(0.0002, when);
    ng.gain.linearRampToValueAtTime(nPeak, when + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0002, when + 0.022);
    src.connect(nf);
    nf.connect(ng);
    ng.connect(dest);
    src.start(when);
    src.stop(when + 0.026);
  }
}

export function stopNpcSpeech(): void {
  speechSessionId++;
  if (speechTimer !== null) {
    window.clearInterval(speechTimer);
    speechTimer = null;
  }
  speechText = '';
  speechCursor = 0;
  speechProfile = null;

  if (audioCtx && speechBusGain) {
    const now = audioCtx.currentTime;
    try {
      speechBusGain.gain.cancelScheduledValues(now);
      speechBusGain.gain.setTargetAtTime(0.0001, now, 0.022);
    } catch {
      // ignore
    }
  }
}

export interface StartNpcSpeechOptions {
  speaker?: string;
  npcName?: string;
  /** Cap total syllables voiced so very long paragraphs stay pleasant */
  maxSyllables?: number;
}

/**
 * Plays a continuous, formant-synthesized simulated NPC voice synchronized with dialogue playback.
 * Uses Web Audio lookahead scheduling for smooth, uninterrupted cadence with natural punctuation pauses.
 */
export function startNpcSpeech(
  text: string,
  options: StartNpcSpeechOptions = {}
): (() => void) {
  stopNpcSpeech();
  if (settings.muted || settings.uiClicks <= 0.001) return () => {};
  const profile = resolveNpcVoiceProfile(options.speaker, options.npcName);
  if (!profile) return () => {};
  const ctx = getCtx();
  if (!ctx) return () => {};

  const mySession = ++speechSessionId;
  const maxSyllables = options.maxSyllables ?? 72;
  speechText = text.trim();
  speechCursor = 0;
  speechProfile = profile;
  speechNextAt = ctx.currentTime + 0.02;

  const dest = ensureSpeechBus(ctx, Boolean(profile.radioFilter));
  if (speechBusGain) {
    try {
      const now = ctx.currentTime;
      speechBusGain.gain.cancelScheduledValues(now);
      speechBusGain.gain.setValueAtTime(1, now);
    } catch {
      // ignore
    }
  }

  let spokenSyllables = 0;
  const lookahead = 0.11;

  const tick = () => {
    if (mySession !== speechSessionId || !speechProfile) {
      if (speechTimer !== null) {
        window.clearInterval(speechTimer);
        speechTimer = null;
      }
      return;
    }
    if (settings.muted || settings.uiClicks <= 0.001 || ctx.state !== 'running') {
      stopNpcSpeech();
      return;
    }

    while (
      speechNextAt < ctx.currentTime + lookahead &&
      speechCursor < speechText.length &&
      spokenSyllables < maxSyllables
    ) {
      const ch = speechText[speechCursor++];
      // Natural breath / phrase pauses on punctuation & whitespace
      if (/\s/.test(ch)) {
        speechNextAt += 0.032;
        continue;
      }
      if (/[，、；：,:;]/.test(ch)) {
        speechNextAt += 0.11;
        continue;
      }
      if (/[。！？.!?…—]/.test(ch)) {
        speechNextAt += 0.19;
        continue;
      }
      if (/[“”"‘’'（）()【】\[\]《》「」]/.test(ch)) {
        continue;
      }

      const nextCh = speechText[speechCursor] ?? '';
      const nextNextCh = speechText[speechCursor + 1] ?? '';
      const isQuestionTail = nextCh === '？' || nextCh === '?' || nextNextCh === '？';
      const isPeriodTail =
        nextCh === '。' || nextCh === '.' || nextCh === '！' || nextCh === '!';

      // Every other ASCII letter collapses slightly so English words flow smoothly
      const isAscii = ch.charCodeAt(0) < 128;
      if (isAscii && spokenSyllables > 0 && speechCursor % 2 === 0) {
        speechNextAt += 0.022;
        continue;
      }

      const jitter = 0.88 + ((ch.charCodeAt(0) * 19 + spokenSyllables * 7) % 25) / 100;
      const durSec = (speechProfile.syllableMs / 1000) * jitter;
      const overlap = 0.84; // slight legato overlap for continuous speech feel

      scheduleSpeechSyllable(
        ctx,
        dest,
        speechProfile,
        ch,
        spokenSyllables,
        speechNextAt,
        durSec * 1.12,
        isQuestionTail,
        isPeriodTail,
        Math.min(1, settings.uiClicks * 1.05)
      );

      speechNextAt += durSec * overlap;
      spokenSyllables++;
    }

    if (
      (speechCursor >= speechText.length || spokenSyllables >= maxSyllables) &&
      ctx.currentTime >= speechNextAt + 0.04
    ) {
      if (speechTimer !== null) {
        window.clearInterval(speechTimer);
        speechTimer = null;
      }
    }
  };

  tick();
  speechTimer = window.setInterval(tick, 42);

  return () => {
    if (mySession === speechSessionId) {
      stopNpcSpeech();
    }
  };
}

/** Dramatic low timpani & muted brass chord stinger when entering tactical combat */
export function playCombatStartStinger(isElite = false): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = Math.min(1, settings.uiClicks * 1.05);
  playTimpaniThump(ctx, ctx.destination, isElite ? 34 : 38, now, 0.34 * gain, 0.55);
  playMutedBrassSwell(ctx, ctx.destination, isElite ? 50 : 55, now + 0.02, 0.72, 0.14 * gain);
  playMutedBrassSwell(ctx, ctx.destination, isElite ? 56 : 58, now + 0.05, 0.68, 0.1 * gain);
  if (isElite) {
    playMutedBrassSwell(ctx, ctx.destination, 63, now + 0.09, 0.62, 0.075 * gain);
  }
}

/** Heavy bass thump & metallic rattle for elite strikes, crits, and tripwire collapses */
export function playImpactThump(heavy = false): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = Math.min(1, settings.uiClicks * 1.1);
  playTimpaniThump(ctx, ctx.destination, heavy ? 31 : 36, now, (heavy ? 0.38 : 0.25) * gain, heavy ? 0.42 : 0.28);
  playBrushTick(ctx, ctx.destination, now, (heavy ? 0.14 : 0.09) * gain, heavy ? 1600 : 2400);
}

/** Resolving warm brass chord stinger when winning or peacefully persuading an officer */
export function playCombatVictoryStinger(persuaded = false): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = Math.min(1, settings.uiClicks * 1.0);
  const notes = persuaded ? [55, 59, 62, 67] : [50, 57, 62, 66];
  notes.forEach((n, idx) => {
    playFeltPianoNote(ctx, ctx.destination, n, now + idx * 0.07, 1.3, 0.12 * gain);
  });
  playCelestaNote(ctx, ctx.destination, notes[3] + 12, now + 0.28, 1.4, 0.09 * gain);
}

/** Subtle brass caliper tick as the QTE needle crosses a graduation band */
export function playQteTick(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = Math.min(1, settings.uiClicks);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(980, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.024);
  g.gain.setValueAtTime(0.018 * gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.032);
}

/** Result chime when the sliding-needle QTE stops */
export function playQteHit(tier: 'perfect' | 'good' | 'miss'): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = Math.min(1, settings.uiClicks);
  const freqs =
    tier === 'perfect' ? [523.25, 659.25, 783.99] : tier === 'good' ? [392, 466.16] : [185, 146.83];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = tier === 'miss' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(f, now + idx * 0.05);
    g.gain.setValueAtTime(0.001, now + idx * 0.05);
    g.gain.exponentialRampToValueAtTime((tier === 'miss' ? 0.06 : 0.08) * gain, now + idx * 0.05 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + idx * 0.05);
    osc.stop(now + idx * 0.05 + 0.3);
  });
}

/** Dramatic stamp/shatter sound when a power command-chain node collapses */
export function playCommandBreak(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = Math.min(1, settings.uiClicks);
  playTimpaniThump(ctx, ctx.destination, 33, now, 0.34 * gain, 0.42);
  playCelestaNote(ctx, ctx.destination, 69, now + 0.06, 0.9, 0.1 * gain);
  playCelestaNote(ctx, ctx.destination, 74, now + 0.13, 1.1, 0.08 * gain);
}

/** Rising muffled crowd ripple when social conflict escalates */
export function playCrowdMurmur(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = Math.min(1, settings.uiClicks);
  const bufSize = Math.floor(ctx.sampleRate * 0.4);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (0.4 + 0.6 * Math.sin((i / bufSize) * Math.PI));
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(420, now);
  filter.frequency.exponentialRampToValueAtTime(760, now + 0.24);
  filter.Q.value = 1.6;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.exponentialRampToValueAtTime(0.075 * gain, now + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(now);
}

/** Broken airy puff when an elite's piercing whistle is disabled by Power/Floor Chaos */
export function playMutedWhistle(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = Math.min(1, settings.uiClicks);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.18);
  g.gain.setValueAtTime(0.04 * gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}



