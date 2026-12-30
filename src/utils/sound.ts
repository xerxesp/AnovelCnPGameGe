/**
 * Phase 5+: 1940s European Noir Procedural Music & Foley Engine
 * Pure client-side Web Audio API synthesis (zero external audio files, offline/Pages compatible):
 * - Independent volume channels persisted in localStorage:
 *   1. ambientRain: Continuous rain ambience and raindrop patter texture
 *   2. harborWaves: Lapping harbor surf, crest foam hiss, and low sea mist drone
 *   3. clocktowerChimes: Distant bronze Fogbell clocktower tolls & phase chimes
 *   4. music: 13 atmospheric 1940s symphonic procedural BGM tracks (+ coupled musicRainMix bed)
 *   5. footsteps: Wet cobblestone / wooden deck footsteps with subtle gravel/creak texture
 *   6. uiClicks: Typewriter clicks, ivory dice rattle, paper rustle, coin chink, ink stamp, alerts & stingers
 */

export type BgmTrackId =
  | 'rainy_title'
  | 'prologue_city'
  | 'prologue_society'
  | 'prologue_power'
  | 'prologue_yard'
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
    title: '雾钟交响序曲',
    mood: '主菜单 / 弦乐群、管钟、合唱与细雨混音',
    keyLabel: 'Dm',
    bpm: 64,
  },
  {
    id: 'yard_dusk',
    code: 'II',
    title: '残轮圆舞 · 弦乐四重奏',
    mood: '院落 / 竖琴、巴松对位与檐下雨滴',
    keyLabel: 'Am',
    bpm: 72,
  },
  {
    id: 'cellar_debate',
    code: 'III',
    title: '地库暗涌 · 拨弦赋格',
    mood: '地下室 / 巴松、颤音弦乐与闷雨回响',
    keyLabel: 'Cm',
    bpm: 84,
  },
  {
    id: 'park_mist',
    code: 'IV',
    title: '钟影回廊 · 交响音诗',
    mood: '公园 / 人声合唱、管钟、长笛与薄雾微雨',
    keyLabel: 'Em',
    bpm: 66,
  },
  {
    id: 'harbor_smuggler',
    code: 'V',
    title: '雾海货笛 · 铜管挽歌',
    mood: '港口 / 长号圆号潮涌、远方雾号与海雨',
    keyLabel: 'Bbm',
    bpm: 60,
  },
  {
    id: 'truth_web',
    code: 'VI',
    title: '红线织网 · 怀表谐谑曲',
    mood: '图谱 / 急促拨弦、巴松赋格与小军鼓滚奏',
    keyLabel: 'F#m',
    bpm: 78,
  },
  {
    id: 'ending_seal',
    code: 'VII',
    title: '黎明封缄 · 终章交响',
    mood: '终局 / 全编制弦乐、圣咏合唱、管钟破晓',
    keyLabel: 'G',
    bpm: 58,
  },
  {
    id: 'combat_skirmish',
    code: 'VIII',
    title: '夜巷交锋 · 紧张快板',
    mood: '战斗 / 定音鼓、长号齐鸣与小军鼓突袭',
    keyLabel: 'Gm',
    bpm: 108,
  },
  {
    id: 'combat_elite',
    code: 'IX',
    title: '铁腕围城 · 终末进行曲',
    mood: '精英战 / 全铜管、颤音弦乐、暴雨与闷雷',
    keyLabel: 'Dm',
    bpm: 122,
  },
  {
    id: 'prologue_city',
    code: 'P1',
    title: '雾钟全景 · 宏阔序曲',
    mood: '序幕① / 交响弦乐、合唱、管钟、雾号与城雾细雨',
    keyLabel: 'Cm',
    bpm: 58,
  },
  {
    id: 'prologue_society',
    code: 'P2',
    title: '铅字密约 · 暗室赋格',
    mood: '序幕② / 拨弦、巴松、木管对位与屋檐雨声',
    keyLabel: 'F#m',
    bpm: 78,
  },
  {
    id: 'prologue_power',
    code: 'P3',
    title: '宵禁暗流 · 铁幕交响',
    mood: '序幕③ / 长号齐鸣、小军鼓、颤音弦乐与暴雨惊雷',
    keyLabel: 'Gm',
    bpm: 90,
  },
  {
    id: 'prologue_yard',
    code: 'P4',
    title: '北巷变故 · 宿命夜曲',
    mood: '序幕④ / 独奏提琴、合唱、管钟与石阶夜雨',
    keyLabel: 'Dm',
    bpm: 68,
  },
] as const;

export interface TrackRainProfile {
  label: string;
  rainLevel: number;
  filterHz: number;
  patterLevel: number;
  windLevel: number;
  dropRate: number;
  thunderChance: number;
  foghornChance: number;
}

export const TRACK_RAIN_PROFILES: Record<BgmTrackId, TrackRainProfile> = {
  rainy_title: { label: '街巷雾雨 · 轻风', rainLevel: 0.56, filterHz: 1320, patterLevel: 0.42, windLevel: 0.36, dropRate: 0.28, thunderChance: 0.08, foghornChance: 0.14 },
  prologue_city: { label: '港湾夜雾 · 阔雨远号', rainLevel: 0.62, filterHz: 1480, patterLevel: 0.38, windLevel: 0.52, dropRate: 0.2, thunderChance: 0.12, foghornChance: 0.28 },
  prologue_society: { label: '阁楼檐雨 · 室内闷响', rainLevel: 0.44, filterHz: 780, patterLevel: 0.5, windLevel: 0.18, dropRate: 0.36, thunderChance: 0.04, foghornChance: 0 },
  prologue_power: { label: '宵禁暴雨 · 沉雷疾风', rainLevel: 0.84, filterHz: 1920, patterLevel: 0.68, windLevel: 0.68, dropRate: 0.22, thunderChance: 0.36, foghornChance: 0 },
  prologue_yard: { label: '北巷细雨 · 石阶滴漏', rainLevel: 0.58, filterHz: 1200, patterLevel: 0.54, windLevel: 0.28, dropRate: 0.48, thunderChance: 0.08, foghornChance: 0.06 },
  yard_dusk: { label: '庭院暮雨 · 檐滴轻响', rainLevel: 0.52, filterHz: 1180, patterLevel: 0.46, windLevel: 0.26, dropRate: 0.4, thunderChance: 0.04, foghornChance: 0 },
  cellar_debate: { label: '地库渗水 · 隔墙闷雨', rainLevel: 0.34, filterHz: 620, patterLevel: 0.22, windLevel: 0.1, dropRate: 0.56, thunderChance: 0.06, foghornChance: 0 },
  park_mist: { label: '林间雾雨 · 树梢微风', rainLevel: 0.48, filterHz: 1120, patterLevel: 0.44, windLevel: 0.58, dropRate: 0.32, thunderChance: 0.05, foghornChance: 0 },
  harbor_smuggler: { label: '海面斜雨 · 狂风雾号', rainLevel: 0.72, filterHz: 1680, patterLevel: 0.56, windLevel: 0.78, dropRate: 0.24, thunderChance: 0.18, foghornChance: 0.38 },
  truth_web: { label: '窗外冷雨 · 静谧室内', rainLevel: 0.38, filterHz: 860, patterLevel: 0.36, windLevel: 0.16, dropRate: 0.3, thunderChance: 0, foghornChance: 0 },
  ending_seal: { label: '黎明歇雨 · 余滴清风', rainLevel: 0.28, filterHz: 940, patterLevel: 0.24, windLevel: 0.28, dropRate: 0.22, thunderChance: 0, foghornChance: 0.08 },
  combat_skirmish: { label: '雨巷骤雨 · 疾风打叶', rainLevel: 0.76, filterHz: 1840, patterLevel: 0.64, windLevel: 0.58, dropRate: 0.18, thunderChance: 0.24, foghornChance: 0 },
  combat_elite: { label: '倾盆雷雨 · 狂风呼啸', rainLevel: 0.9, filterHz: 2060, patterLevel: 0.76, windLevel: 0.78, dropRate: 0.2, thunderChance: 0.42, foghornChance: 0.08 },
};

export interface AudioSettings {
  muted: boolean;
  ambientRain: number; // 0..1 independent world rain ambience
  harborWaves: number; // 0..1 independent harbor wave surf & sea mist drone
  clocktowerChimes: number; // 0..1 independent distant clocktower bell chimes
  music: number; // 0..1
  musicRainMix: number; // 0..1 dedicated rain bed mixed with orchestral music
  footsteps: number; // 0..1
  uiClicks: number; // 0..1
  bgmAutoSwitch: boolean;
  manualBgmTrack: BgmTrackId;
}

export const AUDIO_SETTINGS_STORAGE_KEY = 'fogbell_audio_settings_v1';

export const DEFAULT_AUDIO_SETTINGS: Readonly<AudioSettings> = {
  muted: false,
  ambientRain: 0.72,
  harborWaves: 0.62,
  clocktowerChimes: 0.76,
  music: 0.68,
  musicRainMix: 0.54,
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
      harborWaves: clampUnit(parsed.harborWaves, DEFAULT_AUDIO_SETTINGS.harborWaves),
      clocktowerChimes: clampUnit(parsed.clocktowerChimes, DEFAULT_AUDIO_SETTINGS.clocktowerChimes),
      music: clampUnit(parsed.music, DEFAULT_AUDIO_SETTINGS.music),
      musicRainMix: clampUnit(parsed.musicRainMix, DEFAULT_AUDIO_SETTINGS.musicRainMix),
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
// Harbor waves independent stereo bus (swell + shoreline foam hiss)
let wavesMasterGain: GainNode | null = null;
let wavesSwellSource: AudioBufferSourceNode | null = null;
let wavesFoamSource: AudioBufferSourceNode | null = null;
// Periodic distant clocktower echo timer
let clocktowerEchoTimer: number | null = null;
// Spatial ambience state driven quietly from the world render loop
let spatialHarborProx = 0.52;
let spatialInCellar = false;
let spatialTramProx = 0;
let spatialTramSpeed = 0;
let tramRumbleGain: GainNode | null = null;
let tramRumbleFilter: BiquadFilterNode | null = null;
let tramRumbleSource: AudioBufferSourceNode | null = null;
let cellarDripTimer: number | null = null;

// Music bus & procedural sequencer
let musicMasterGain: GainNode | null = null;
let musicReverbFilter: BiquadFilterNode | null = null;
let vinylSourceNode: AudioBufferSourceNode | null = null;
let vinylGainNode: GainNode | null = null;
// Dedicated stereo 3-layer environmental rain stem coupled to active BGM track
let musicRainMasterGain: GainNode | null = null;
let musicRainSheetSource: AudioBufferSourceNode | null = null;
let musicRainSheetFilter: BiquadFilterNode | null = null;
let musicRainSheetGain: GainNode | null = null;
let musicRainPatterSource: AudioBufferSourceNode | null = null;
let musicRainPatterFilter: BiquadFilterNode | null = null;
let musicRainPatterGain: GainNode | null = null;
let musicWindSource: AudioBufferSourceNode | null = null;
let musicWindFilter: BiquadFilterNode | null = null;
let musicWindGain: GainNode | null = null;
let activeBgmTrack: BgmTrackId = settings.manualBgmTrack;
let desiredAutoTrack: BgmTrackId = 'rainy_title';
let bgmSchedulerTimer: number | null = null;
let bgmStep = 0;
let bgmNextBeatAt = 0;
let lastFootstepAt = 0;
let lastThunderAt = 0;
let lastFoghornAt = 0;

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

function createConcertHallImpulse(ctx: AudioContext, seconds = 2.45): AudioBuffer {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, len, rate);
  // Deterministic soft early reflections mimicking a 1940s stone concert hall
  const earlyMs = [11, 19, 27, 36, 48, 63, 79];
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 2.7) * (1 - Math.exp(-i / (rate * 0.018)));
      // Gentle stereo decorrelated velvet noise with progressive high-cut warmth
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      data[i] = lp * env * 0.65;
    }
    for (let r = 0; r < earlyMs.length; r++) {
      const idx = Math.floor(((earlyMs[r] + ch * 3.2) / 1000) * rate);
      if (idx < len) {
        data[idx] += (r % 2 === 0 ? 1 : -1) * (0.28 / (1 + r * 0.45));
      }
    }
  }
  return impulse;
}

function connectPanned(
  ctx: AudioContext,
  node: AudioNode,
  dest: AudioNode,
  pan = 0
): void {
  if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));
    node.connect(panner);
    panner.connect(dest);
  } else {
    node.connect(dest);
  }
}

function ensureMusicBus(ctx: AudioContext): GainNode {
  if (!musicMasterGain || !musicReverbFilter) {
    // Open warm orchestral sheen (5.8 kHz) instead of choking strings & brass
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 5800;
    filter.Q.value = 0.45;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.24;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.74;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.44;

    const convolver = ctx.createConvolver();
    convolver.buffer = createConcertHallImpulse(ctx, 2.5);

    const wetFilter = ctx.createBiquadFilter();
    wetFilter.type = 'lowpass';
    wetFilter.frequency.value = 3800;

    const gain = ctx.createGain();
    gain.gain.value = settings.muted ? 0 : settings.music * 0.48;

    filter.connect(dryGain);
    dryGain.connect(compressor);

    filter.connect(convolver);
    convolver.connect(wetFilter);
    wetFilter.connect(wetGain);
    wetGain.connect(compressor);

    compressor.connect(gain);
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
  if (!musicRainMasterGain) {
    ensureMusicRainStem(ctx);
  }
  return musicReverbFilter;
}

function createStereoRainBuffer(ctx: AudioContext, seconds = 4.0, brighter = false): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let b0 = 0,
      b1 = 0,
      b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (brighter) {
        b0 = 0.96 * b0 + white * 0.08;
        const burst = Math.random() < 0.0022 ? (Math.random() * 2 - 1) * 0.85 : 0;
        data[i] = (b0 * 0.45 + white * 0.16 + burst) * 0.58;
      } else {
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.055) * 0.52;
      }
    }
  }
  return buf;
}

function ensureMusicRainStem(ctx: AudioContext): void {
  if (musicRainMasterGain) return;
  try {
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Layer 1: Decorrelated stereo rain sheet
    const sheetSrc = ctx.createBufferSource();
    sheetSrc.buffer = createStereoRainBuffer(ctx, 4.5, false);
    sheetSrc.loop = true;
    const sheetFilter = ctx.createBiquadFilter();
    sheetFilter.type = 'bandpass';
    sheetFilter.frequency.value = 1280;
    sheetFilter.Q.value = 0.52;
    const sheetGain = ctx.createGain();
    sheetGain.gain.value = 0.05;
    sheetSrc.connect(sheetFilter);
    sheetFilter.connect(sheetGain);
    sheetGain.connect(master);
    sheetSrc.start();

    // Layer 2: Crisp cobblestone / eaves raindrop patter with gentle wind-gust LFO
    const patSrc = ctx.createBufferSource();
    patSrc.buffer = createStereoRainBuffer(ctx, 3.8, true);
    patSrc.loop = true;
    const patFilter = ctx.createBiquadFilter();
    patFilter.type = 'bandpass';
    patFilter.frequency.value = 2650;
    patFilter.Q.value = 0.82;
    const patGain = ctx.createGain();
    patGain.gain.value = 0.028;
    const patLfo = ctx.createOscillator();
    patLfo.type = 'sine';
    patLfo.frequency.value = 0.13;
    const patLfoDepth = ctx.createGain();
    patLfoDepth.gain.value = 0.01;
    patLfo.connect(patLfoDepth);
    patLfoDepth.connect(patGain.gain);
    patLfo.start();
    patSrc.connect(patFilter);
    patFilter.connect(patGain);
    patGain.connect(master);
    patSrc.start();

    // Layer 3: Low drifting coastal wind / alley draft
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = createStereoRainBuffer(ctx, 5.2, false);
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.04;
    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.075;
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 120;
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);
    windLfo.start();
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();

    musicRainMasterGain = master;
    musicRainSheetSource = sheetSrc;
    musicRainSheetFilter = sheetFilter;
    musicRainSheetGain = sheetGain;
    musicRainPatterSource = patSrc;
    musicRainPatterFilter = patFilter;
    musicRainPatterGain = patGain;
    musicWindSource = windSrc;
    musicWindFilter = windFilter;
    musicWindGain = windGain;
  } catch {
    // ignore Web Audio restrictions
  }
}

function applyTrackRainProfile(trackId: BgmTrackId, timeConstant = 0.48): void {
  if (!audioCtx || !musicRainMasterGain) return;
  const now = audioCtx.currentTime;
  const profile = TRACK_RAIN_PROFILES[trackId] ?? TRACK_RAIN_PROFILES.rainy_title;
  if (musicRainSheetFilter) {
    musicRainSheetFilter.frequency.setTargetAtTime(profile.filterHz, now, timeConstant);
  }
  if (musicRainSheetGain) {
    musicRainSheetGain.gain.setTargetAtTime(0.068 * profile.rainLevel, now, timeConstant);
  }
  if (musicRainPatterFilter) {
    musicRainPatterFilter.frequency.setTargetAtTime(1950 + profile.filterHz * 0.72, now, timeConstant);
  }
  if (musicRainPatterGain) {
    musicRainPatterGain.gain.setTargetAtTime(0.042 * profile.patterLevel, now, timeConstant);
  }
  if (musicWindFilter) {
    musicWindFilter.frequency.setTargetAtTime(220 + profile.windLevel * 300, now, timeConstant);
  }
  if (musicWindGain) {
    musicWindGain.gain.setTargetAtTime(0.072 * profile.windLevel, now, timeConstant);
  }
}

function ensureHarborWavesAmbience(ctx: AudioContext): void {
  if (wavesMasterGain) return;
  try {
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Layer 1: Rolling low-mid harbor surf swell modulated by slow dual-sine tides
    const swellSrc = ctx.createBufferSource();
    swellSrc.buffer = createStereoRainBuffer(ctx, 6.4, false);
    swellSrc.loop = true;

    const swellFilter = ctx.createBiquadFilter();
    swellFilter.type = 'lowpass';
    swellFilter.frequency.value = 290;
    swellFilter.Q.value = 1.15;

    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.085;

    const swellLfo = ctx.createOscillator();
    swellLfo.type = 'sine';
    swellLfo.frequency.value = 0.115; // ~8.7s wave period
    const swellFreqDepth = ctx.createGain();
    swellFreqDepth.gain.value = 145;
    swellLfo.connect(swellFreqDepth);
    swellFreqDepth.connect(swellFilter.frequency);
    const swellAmpDepth = ctx.createGain();
    swellAmpDepth.gain.value = 0.048;
    swellLfo.connect(swellAmpDepth);
    swellAmpDepth.connect(swellGain.gain);
    swellLfo.start();

    swellSrc.connect(swellFilter);
    swellFilter.connect(swellGain);
    swellGain.connect(master);
    swellSrc.start();

    // Layer 2: Soft receding shoreline foam hiss sweeping slightly out of phase
    const foamSrc = ctx.createBufferSource();
    foamSrc.buffer = createStereoRainBuffer(ctx, 5.1, false);
    foamSrc.loop = true;

    const foamFilter = ctx.createBiquadFilter();
    foamFilter.type = 'bandpass';
    foamFilter.frequency.value = 780;
    foamFilter.Q.value = 0.72;

    const foamGain = ctx.createGain();
    foamGain.gain.value = 0.022;

    const foamLfo = ctx.createOscillator();
    foamLfo.type = 'sine';
    foamLfo.frequency.value = 0.082; // gentle secondary lap against timber pilings
    const foamAmpDepth = ctx.createGain();
    foamAmpDepth.gain.value = 0.017;
    foamLfo.connect(foamAmpDepth);
    foamAmpDepth.connect(foamGain.gain);
    foamLfo.start();

    foamSrc.connect(foamFilter);
    foamFilter.connect(foamGain);
    foamGain.connect(master);
    foamSrc.start();

    wavesMasterGain = master;
    wavesSwellSource = swellSrc;
    wavesFoamSource = foamSrc;
  } catch {
    // ignore Web Audio restrictions
  }
}

function applyLiveAmbienceGain(timeConstant = 0.14): void {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const rainFactor = settings.muted || !ambienceActive ? 0 : settings.ambientRain;
  const waveFactor = settings.muted || !ambienceActive ? 0 : settings.harborWaves;
  const cellarRainMul = spatialInCellar ? 0.42 : 1.0;
  const harborWaveMul = spatialInCellar
    ? 0.08
    : 0.16 + Math.max(0, Math.min(1, spatialHarborProx)) * 0.84;
  const targetRain =
    rainFactor > 0 ? (0.022 + currentRainIntensity * 0.044) * rainFactor * cellarRainMul : 0;
  const targetDrone = waveFactor > 0 ? 0.013 * waveFactor * (0.35 + harborWaveMul * 0.65) : 0;
  const targetWaves = waveFactor > 0 ? 0.72 * waveFactor * harborWaveMul : 0;

  if (rainGainNode) {
    rainGainNode.gain.setTargetAtTime(targetRain, now, timeConstant);
  }
  if (wavesMasterGain) {
    wavesMasterGain.gain.setTargetAtTime(targetWaves, now, timeConstant + 0.06);
  }
  if (droneGainNode) {
    droneGainNode.gain.setTargetAtTime(targetDrone, now, timeConstant + 0.04);
  }
  if (tramRumbleGain) {
    const tramFactor =
      !settings.muted && ambienceActive && !spatialInCellar && settings.ambientRain > 0.01
        ? Math.min(1, Math.max(0.25, settings.ambientRain))
        : !settings.muted && ambienceActive && !spatialInCellar
        ? 0.55
        : 0;
    const speedFactor = Math.min(1, Math.max(0, spatialTramSpeed / 3.0));
    const rumbleLevel =
      tramFactor * Math.max(0, Math.min(1, spatialTramProx)) * speedFactor * 0.068;
    tramRumbleGain.gain.setTargetAtTime(rumbleLevel, now, 0.22);
    if (tramRumbleFilter) {
      tramRumbleFilter.frequency.setTargetAtTime(88 + speedFactor * 96, now, 0.22);
    }
  }

  const musicActive = !settings.muted && settings.music > 0.001 && bgmSchedulerTimer !== null;
  if (musicMasterGain) {
    musicMasterGain.gain.setTargetAtTime(musicActive ? settings.music * 0.46 : 0, now, timeConstant);
  }
  if (vinylGainNode) {
    vinylGainNode.gain.setTargetAtTime(musicActive ? settings.music * 0.028 : 0, now, timeConstant);
  }
  // Dedicated environmental rain stem blended underneath active symphonic music
  if (musicRainMasterGain) {
    const stemActive = !settings.muted && settings.musicRainMix > 0.001 && bgmSchedulerTimer !== null;
    // Slightly duck music rain stem when full world rain ambience is also blasting so it never muddies
    const duck = ambienceActive && settings.ambientRain > 0.25 ? 0.62 : 1.0;
    const stemTarget = stemActive ? settings.musicRainMix * duck : 0;
    musicRainMasterGain.gain.setTargetAtTime(stemTarget, now, timeConstant + 0.08);
    if (stemActive) {
      applyTrackRainProfile(activeBgmTrack, 0.36);
    }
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
    harborWaves:
      patch.harborWaves !== undefined
        ? clampUnit(patch.harborWaves, settings.harborWaves)
        : settings.harborWaves,
    clocktowerChimes:
      patch.clocktowerChimes !== undefined
        ? clampUnit(patch.clocktowerChimes, settings.clocktowerChimes)
        : settings.clocktowerChimes,
    music:
      patch.music !== undefined ? clampUnit(patch.music, settings.music) : settings.music,
    musicRainMix:
      patch.musicRainMix !== undefined
        ? clampUnit(patch.musicRainMix, settings.musicRainMix)
        : settings.musicRainMix,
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

  if (
    !settings.muted &&
    ambienceActive &&
    ((settings.ambientRain > 0 && !rainSourceNode) ||
      (settings.harborWaves > 0 && (!wavesSwellSource || !wavesFoamSource)))
  ) {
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
  return (
    ambienceActive &&
    !settings.muted &&
    (settings.ambientRain > 0 || settings.harborWaves > 0)
  );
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

// =====================================================================
// SYMPHONIC ORCHESTRA ENSEMBLE INSTRUMENTS (Stereo Panned + Hall Space)
// =====================================================================

/** Lush multi-voice bowed string chord section with subtle slow vibrato & stereo spread */
function playStringEnsembleChord(
  ctx: AudioContext,
  dest: AudioNode,
  midis: number[],
  when: number,
  duration: number,
  velocity = 0.055,
  brightHz = 1450,
  pan = -0.15
): void {
  const bus = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  const startHz = Math.max(280, brightHz * 0.48);
  filter.frequency.setValueAtTime(startHz, when);
  filter.frequency.linearRampToValueAtTime(brightHz, when + Math.min(0.85, duration * 0.36));
  filter.frequency.linearRampToValueAtTime(Math.max(260, brightHz * 0.56), when + duration);
  filter.Q.value = 0.65;

  const env = ctx.createGain();
  const atk = Math.min(0.65, duration * 0.28);
  env.gain.setValueAtTime(0.0003, when);
  env.gain.linearRampToValueAtTime(velocity, when + atk);
  env.gain.setValueAtTime(velocity * 0.88, when + Math.max(atk, duration * 0.72));
  env.gain.exponentialRampToValueAtTime(0.0003, when + duration);

  // Subtle ensemble vibrato LFO shared across the chord voices
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(4.8, when);
  lfoGain.gain.setValueAtTime(0, when);
  lfoGain.gain.linearRampToValueAtTime(3.2, when + atk * 1.1);
  lfo.connect(lfoGain);

  const detunes = [-8.5, 0, 8.2];
  const oscs: OscillatorNode[] = [];
  for (let i = 0; i < midis.length; i++) {
    const baseFreq = midiToFreq(midis[i]);
    const voiceScale = i === 0 ? 0.42 : 0.34 / Math.max(1, midis.length - 1);
    const vGain = ctx.createGain();
    vGain.gain.value = voiceScale;
    vGain.connect(bus);
    for (let d = 0; d < detunes.length; d++) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq, when);
      osc.detune.setValueAtTime(detunes[d] + (i % 2 === 0 ? 1.5 : -1.5), when);
      lfoGain.connect(osc.detune);
      osc.connect(vGain);
      osc.start(when);
      osc.stop(when + duration + 0.08);
      oscs.push(osc);
    }
  }

  bus.connect(filter);
  filter.connect(env);
  connectPanned(ctx, env, dest, pan);
  lfo.start(when);
  lfo.stop(when + duration + 0.08);
}

/** Expressive singing solo violin / viola melody voice with delayed bow vibrato */
function playSoloViolinNote(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration: number,
  velocity = 0.092,
  pan = -0.45
): void {
  const freq = midiToFreq(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const body = ctx.createBiquadFilter();
  const shelf = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq * 0.994, when);
  osc1.frequency.exponentialRampToValueAtTime(freq, when + Math.min(0.08, duration * 0.15));
  osc2.frequency.setValueAtTime(freq * 1.001, when);

  // Expressive delayed vibrato
  const vib = ctx.createOscillator();
  const vibDepth = ctx.createGain();
  vib.type = 'sine';
  vib.frequency.setValueAtTime(5.6, when);
  vibDepth.gain.setValueAtTime(0.4, when);
  vibDepth.gain.linearRampToValueAtTime(11.5, when + Math.min(0.42, duration * 0.5));
  vib.connect(vibDepth);
  vibDepth.connect(osc1.detune);
  vibDepth.connect(osc2.detune);

  body.type = 'bandpass';
  body.frequency.setValueAtTime(Math.min(2600, Math.max(580, freq * 2.1)), when);
  body.Q.value = 1.1;

  shelf.type = 'lowpass';
  shelf.frequency.setValueAtTime(3600, when);

  const atk = Math.min(0.18, duration * 0.25);
  env.gain.setValueAtTime(0.0003, when);
  env.gain.linearRampToValueAtTime(velocity, when + atk);
  env.gain.setValueAtTime(velocity * 0.84, when + Math.max(atk, duration * 0.72));
  env.gain.exponentialRampToValueAtTime(0.0003, when + duration);

  const mix2 = ctx.createGain();
  mix2.gain.value = 0.55;

  osc1.connect(body);
  osc2.connect(mix2);
  mix2.connect(body);
  body.connect(shelf);
  shelf.connect(env);
  connectPanned(ctx, env, dest, pan);

  osc1.start(when);
  osc2.start(when);
  vib.start(when);
  osc1.stop(when + duration + 0.08);
  osc2.stop(when + duration + 0.08);
  vib.stop(when + duration + 0.08);
}

/** Crisp orchestral pizzicato string pluck for rhythmic ostinato & counterpoint */
function playPizzicatoNote(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  velocity = 0.11,
  pan = -0.25
): void {
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const body = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 1.008, when);
  osc.frequency.exponentialRampToValueAtTime(freq, when + 0.025);

  body.type = 'lowpass';
  body.frequency.setValueAtTime(Math.min(2800, freq * 4.2), when);
  body.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.25), when + 0.22);

  env.gain.setValueAtTime(0.0004, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0004, when + 0.26);

  osc.connect(body);
  body.connect(env);
  connectPanned(ctx, env, dest, pan);
  osc.start(when);
  osc.stop(when + 0.29);
}

/** Warm orchestral woodwind (clarinet / oboe / flute) color for counter-melodies */
function playWoodwindNote(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration: number,
  voice: 'clarinet' | 'oboe' | 'flute' = 'clarinet',
  velocity = 0.078,
  pan = 0.08
): void {
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  if (voice === 'flute') {
    osc.type = 'sine';
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(3400, freq * 3.2);
  } else if (voice === 'oboe') {
    osc.type = 'sawtooth';
    filter.type = 'bandpass';
    filter.frequency.value = Math.min(2100, Math.max(700, freq * 2.4));
    filter.Q.value = 2.8;
  } else {
    osc.type = 'square';
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(1900, Math.max(520, freq * 2.5));
    filter.Q.value = 0.9;
  }
  osc.frequency.setValueAtTime(freq, when);

  const vib = ctx.createOscillator();
  const vibG = ctx.createGain();
  vib.frequency.value = voice === 'flute' ? 5.2 : 4.5;
  vibG.gain.setValueAtTime(0, when);
  vibG.gain.linearRampToValueAtTime(voice === 'oboe' ? 7 : 5, when + Math.min(0.28, duration * 0.45));
  vib.connect(vibG);
  vibG.connect(osc.detune);

  const atk = Math.min(0.09, duration * 0.22);
  env.gain.setValueAtTime(0.0003, when);
  env.gain.linearRampToValueAtTime(velocity, when + atk);
  env.gain.setValueAtTime(velocity * 0.82, when + Math.max(atk, duration * 0.72));
  env.gain.exponentialRampToValueAtTime(0.0003, when + duration);

  osc.connect(filter);
  filter.connect(env);
  connectPanned(ctx, env, dest, pan);
  osc.start(when);
  vib.start(when);
  osc.stop(when + duration + 0.06);
  vib.stop(when + duration + 0.06);
}

/** Noble multi-voice French Horn & low-brass section swell for cinematic noir climax */
function playFrenchHornChord(
  ctx: AudioContext,
  dest: AudioNode,
  midis: number[],
  when: number,
  duration: number,
  velocity = 0.08,
  pan = 0.28
): void {
  const bus = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(260, when);
  filter.frequency.linearRampToValueAtTime(1180, when + Math.min(0.65, duration * 0.34));
  filter.frequency.linearRampToValueAtTime(420, when + duration);
  filter.Q.value = 1.4;

  const env = ctx.createGain();
  const atk = Math.min(0.45, duration * 0.3);
  env.gain.setValueAtTime(0.0004, when);
  env.gain.linearRampToValueAtTime(velocity, when + atk);
  env.gain.setValueAtTime(velocity * 0.84, when + Math.max(atk, duration * 0.7));
  env.gain.exponentialRampToValueAtTime(0.0004, when + duration);

  for (let i = 0; i < midis.length; i++) {
    const f = midiToFreq(midis[i]);
    const vG = ctx.createGain();
    vG.gain.value = 0.5 / Math.max(1, midis.length);
    vG.connect(bus);
    for (const det of [-5.5, 5.5]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, when);
      osc.detune.setValueAtTime(det, when);
      osc.connect(vG);
      osc.start(when);
      osc.stop(when + duration + 0.06);
    }
  }

  bus.connect(filter);
  filter.connect(env);
  connectPanned(ctx, env, dest, pan);
}

/** Sweeping golden concert harp arpeggio cascade */
function playConcertHarpArp(
  ctx: AudioContext,
  dest: AudioNode,
  midis: number[],
  when: number,
  spacing = 0.075,
  velocity = 0.078,
  pan = 0.42
): void {
  for (let i = 0; i < midis.length; i++) {
    const t = when + i * spacing;
    const freq = midiToFreq(midis[i]);
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 2, t);

    const hG = ctx.createGain();
    hG.gain.setValueAtTime(0.24, t);
    hG.gain.exponentialRampToValueAtTime(0.01, t + 0.55);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4400, freq * 5.2), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.6), t + 1.4);

    const noteVel = velocity * (0.85 + 0.15 * (i / Math.max(1, midis.length)));
    env.gain.setValueAtTime(0.0003, t);
    env.gain.linearRampToValueAtTime(noteVel, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0003, t + 1.65);

    osc.connect(filter);
    harm.connect(hG);
    hG.connect(filter);
    filter.connect(env);
    connectPanned(ctx, env, dest, Math.max(-0.85, Math.min(0.85, pan - i * 0.04)));

    osc.start(t);
    harm.start(t);
    osc.stop(t + 1.72);
    harm.stop(t + 1.72);
  }
}

/** Dramatic orchestral timpani roll building into phrase turns */
function playTimpaniRoll(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration = 0.85,
  peakVel = 0.22,
  pan = -0.3
): void {
  const hits = Math.max(4, Math.round(duration * 12));
  const step = duration / hits;
  for (let i = 0; i < hits; i++) {
    const progress = (i + 1) / hits;
    const vel = peakVel * (0.18 + Math.pow(progress, 1.7) * 0.82);
    const bus = ctx.createGain();
    connectPanned(ctx, bus, dest, pan);
    playTimpaniThump(ctx, bus, midi, when + i * step, vel, 0.22 + progress * 0.14);
  }
}

/** Silky suspended orchestral cymbal crescendo swell */
function playCymbalSwell(
  ctx: AudioContext,
  dest: AudioNode,
  when: number,
  duration = 1.8,
  velocity = 0.068,
  pan = 0.32
): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  src.loop = true;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(3200, when);
  hp.frequency.linearRampToValueAtTime(5200, when + duration * 0.85);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(6800, when);
  bp.Q.value = 0.55;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0003, when);
  env.gain.exponentialRampToValueAtTime(velocity, when + duration * 0.78);
  env.gain.exponentialRampToValueAtTime(0.0003, when + duration + 0.35);

  src.connect(hp);
  hp.connect(bp);
  bp.connect(env);
  connectPanned(ctx, env, dest, pan);

  src.start(when);
  src.stop(when + duration + 0.4);
}

/** Warm woody double-reed bassoon for contrapuntal bass & noir chamber intrigue */
function playBassoonNote(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration = 0.85,
  velocity = 0.088,
  pan = 0.24
): void {
  const freq = midiToFreq(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, when);
  osc2.frequency.setValueAtTime(freq * 1.003, when);

  const formant = ctx.createBiquadFilter();
  formant.type = 'bandpass';
  formant.frequency.setValueAtTime(Math.max(320, Math.min(720, freq * 2.4)), when);
  formant.Q.value = 1.9;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1180, when);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.065);
  env.gain.setValueAtTime(velocity * 0.85, when + Math.max(0.1, duration * 0.65));
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.16);

  osc1.connect(formant);
  osc2.connect(lp);
  formant.connect(lp);
  lp.connect(env);
  connectPanned(ctx, env, dest, pan);

  osc1.start(when);
  osc2.start(when);
  osc1.stop(when + duration + 0.2);
  osc2.stop(when + duration + 0.2);
}

/** Dark heroic low-brass trombone choir stab / swell */
function playTromboneStab(
  ctx: AudioContext,
  dest: AudioNode,
  midis: number[],
  when: number,
  duration = 1.4,
  velocity = 0.082,
  pan = 0.34
): void {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(220, when);
  filter.frequency.exponentialRampToValueAtTime(1750, when + Math.min(0.28, duration * 0.35));
  filter.frequency.exponentialRampToValueAtTime(420, when + duration + 0.2);
  filter.Q.value = 1.1;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.09);
  env.gain.setValueAtTime(velocity * 0.88, when + Math.max(0.14, duration * 0.55));
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.32);

  filter.connect(env);
  connectPanned(ctx, env, dest, pan);

  for (let i = 0; i < midis.length; i++) {
    const f = midiToFreq(midis[i]);
    for (const det of [-0.004, 0.004]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * (1 + det), when);
      const vg = ctx.createGain();
      vg.gain.value = 0.5 / Math.max(1, midis.length);
      osc.connect(vg);
      vg.connect(filter);
      osc.start(when);
      osc.stop(when + duration + 0.36);
    }
  }
}

/** Shimmering bowed tremolo high-string suspense bed */
function playTremoloStrings(
  ctx: AudioContext,
  dest: AudioNode,
  midis: number[],
  when: number,
  duration = 2.6,
  velocity = 0.042,
  pan = -0.3
): void {
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2150, when);
  filter.Q.value = 0.85;

  const tremGain = ctx.createGain();
  tremGain.gain.setValueAtTime(0.65, when);
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 11.4;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.34;
  lfo.connect(lfoDepth);
  lfoDepth.connect(tremGain.gain);
  lfo.start(when);
  lfo.stop(when + duration + 0.45);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.35);
  env.gain.setValueAtTime(velocity * 0.9, when + Math.max(0.45, duration * 0.72));
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.38);

  filter.connect(tremGain);
  tremGain.connect(env);
  connectPanned(ctx, env, dest, pan);

  for (const m of midis) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(m), when);
    osc.connect(filter);
    osc.start(when);
    osc.stop(when + duration + 0.42);
  }
}

/** Ethereal distant wordless liturgical choir pad ('ah'/'oo' dual formant) */
function playChoirPadChord(
  ctx: AudioContext,
  dest: AudioNode,
  midis: number[],
  when: number,
  duration = 3.8,
  velocity = 0.048,
  vowel: 'oo' | 'ah' = 'oo',
  pan = 0
): void {
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass';
  f1.frequency.setValueAtTime(vowel === 'ah' ? 680 : 380, when);
  f1.Q.value = 3.2;

  const f2 = ctx.createBiquadFilter();
  f2.type = 'bandpass';
  f2.frequency.setValueAtTime(vowel === 'ah' ? 1180 : 840, when);
  f2.Q.value = 4.0;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.72);
  env.gain.setValueAtTime(velocity * 0.9, when + Math.max(0.9, duration * 0.7));
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.85);

  f1.connect(env);
  f2.connect(env);
  connectPanned(ctx, env, dest, pan);

  for (const m of midis) {
    const base = midiToFreq(m);
    for (const det of [-0.005, 0.005]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base * (1 + det), when);
      const vg = ctx.createGain();
      vg.gain.value = 0.35 / Math.max(1, midis.length);
      osc.connect(vg);
      vg.connect(f1);
      vg.connect(f2);
      osc.start(when);
      osc.stop(when + duration + 0.9);
    }
  }
}

/** Resonant orchestral bronze tubular bell (Fogbell cathedral chime leitmotif) */
function playTubularBellNote(
  ctx: AudioContext,
  dest: AudioNode,
  midi: number,
  when: number,
  duration = 3.2,
  velocity = 0.075,
  pan = 0.38
): void {
  const base = midiToFreq(midi);
  const ratios = [1.0, 2.0, 2.756, 4.07, 5.43];
  const amps = [1.0, 0.56, 0.42, 0.24, 0.14];
  const decays = [1.0, 0.82, 0.65, 0.48, 0.34];

  for (let i = 0; i < ratios.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * ratios[i], when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(velocity * amps[i], when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration * decays[i]);
    osc.connect(g);
    connectPanned(ctx, g, dest, pan);
    osc.start(when);
    osc.stop(when + duration * decays[i] + 0.1);
  }
}

/** Crisp orchestral snare drum crescendo roll into phrase climaxes */
function playOrchestralSnareRoll(
  ctx: AudioContext,
  dest: AudioNode,
  when: number,
  duration = 1.1,
  velocity = 0.068,
  pan = -0.18
): void {
  const hits = Math.max(10, Math.round(duration * 18));
  const noiseBuf = getNoiseBuffer(ctx);
  for (let i = 0; i < hits; i++) {
    const t = i / Math.max(1, hits - 1);
    const at = when + t * duration;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400 + t * 900, at);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    const hitVel = velocity * (0.18 + t * t * 0.92);
    g.gain.setValueAtTime(hitVel, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.075);
    src.connect(bp);
    bp.connect(g);
    connectPanned(ctx, g, dest, pan);
    src.start(at);
    src.stop(at + 0.09);
  }
}

/** Individual raindrop plink echoing on wet cobblestones or cellar flagstones */
function playRainDropPlink(
  ctx: AudioContext,
  dest: AudioNode,
  when: number,
  velocity = 0.024,
  muffled = false
): void {
  const base = muffled ? 720 + Math.random() * 480 : 1200 + Math.random() * 950;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(base, when);
  osc.frequency.exponentialRampToValueAtTime(base * 1.65, when + 0.042);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(velocity, when + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.085);

  osc.connect(g);
  connectPanned(ctx, g, dest, Math.random() * 1.5 - 0.75);
  osc.start(when);
  osc.stop(when + 0.1);
}

/** Distant rolling harbor storm thunder rumble mixed delicately behind the orchestra */
function playDistantThunder(
  ctx: AudioContext,
  dest: AudioNode,
  when: number,
  velocity = 0.16
): void {
  const dur = 3.2 + Math.random() * 1.4;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  src.loop = true;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(160, when);
  lp.frequency.exponentialRampToValueAtTime(68, when + dur);
  lp.Q.value = 1.8;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(velocity, when + 0.18);
  g.gain.exponentialRampToValueAtTime(velocity * 0.42, when + 0.9);
  g.gain.linearRampToValueAtTime(velocity * 0.65, when + 1.25);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

  src.connect(lp);
  lp.connect(g);
  connectPanned(ctx, g, dest, Math.random() * 0.8 - 0.4);
  src.start(when);
  src.stop(when + dur + 0.1);
}

/** Mournful distant coastal Fogbell harbor horn (low brass fifth in sea mist) */
function playDistantFoghorn(
  ctx: AudioContext,
  dest: AudioNode,
  midiRoot = 34,
  when: number,
  velocity = 0.068
): void {
  const dur = 3.6;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(360, when);
  lp.Q.value = 1.2;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.55);
  env.gain.setValueAtTime(velocity * 0.85, when + 2.2);
  env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

  lp.connect(env);
  connectPanned(ctx, env, dest, 0.48);

  for (const m of [midiRoot, midiRoot + 7]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(m), when);
    const vg = ctx.createGain();
    vg.gain.value = m === midiRoot ? 0.65 : 0.35;
    osc.connect(vg);
    vg.connect(lp);
    osc.start(when);
    osc.stop(when + dur + 0.15);
  }
}

function scheduleTrackRainMicroEvents(
  trackId: BgmTrackId,
  step: number,
  when: number,
  ctx: AudioContext
): void {
  if (settings.muted || settings.musicRainMix <= 0.001 || !musicRainMasterGain) return;
  const profile = TRACK_RAIN_PROFILES[trackId] ?? TRACK_RAIN_PROFILES.rainy_title;
  const rainGain = musicRainMasterGain;

  // Gentle organic cobblestone / cellar water drop plinks
  if (Math.random() < profile.dropRate * 0.45) {
    playRainDropPlink(
      ctx,
      rainGain,
      when + Math.random() * 0.35,
      0.018 + profile.dropRate * 0.025,
      profile.filterHz < 900
    );
  }

  // Phrase-boundary rolling thunder (cooldown >= 11s)
  if (
    step % 16 === 0 &&
    profile.thunderChance > 0 &&
    ctx.currentTime - lastThunderAt > 11 &&
    Math.random() < profile.thunderChance
  ) {
    lastThunderAt = ctx.currentTime;
    playDistantThunder(ctx, rainGain, when + 0.12, 0.14 + profile.rainLevel * 0.09);
  }

  // Distant coastal foghorn on harbor / panoramic prologue phrases (cooldown >= 15s)
  if (
    step % 16 === 8 &&
    profile.foghornChance > 0 &&
    ctx.currentTime - lastFoghornAt > 15 &&
    Math.random() < profile.foghornChance
  ) {
    lastFoghornAt = ctx.currentTime;
    const hornScale = Math.max(0.35, settings.harborWaves);
    playDistantFoghorn(ctx, rainGain, trackId === 'prologue_city' ? 36 : 34, when, 0.068 * hornScale);
  }
}

function scheduleTrackStep(
  trackId: BgmTrackId,
  step: number,
  when: number,
  ctx: AudioContext,
  dest: AudioNode
): number {
  // 128-step 4-movement symphonic variation form:
  // A (0..31) Exposition · B (32..63) Development · C (64..95) Orchestral Variation · D (96..127) Tutti Climax
  const s128 = step % 128;
  const s = s128 % 64;
  const s32 = s128 % 32;
  const section = Math.floor(s128 / 32); // 0=A, 1=B, 2=C, 3=D
  const bar = Math.floor(s / 4); // 0..15
  const bar8 = bar % 8;
  const beatInBar = s % 4;
  const inB = section === 1 || section === 3;
  const inVar = section === 2;
  const inClimax = section === 3;

  // Trigger scene-adapted environmental rain micro-events (droplets, distant thunder, coastal foghorn)
  scheduleTrackRainMicroEvents(trackId, s128, when, ctx);

  switch (trackId) {
    case 'rainy_title': {
      // 64 BPM Dm Symphonic Overture: Strings choir, solo violin melody, clarinet reply, golden harp & horn swells
      const dur = 60 / 64;
      const chordsA: number[][] = [
        [38, 50, 53, 57, 60], // Dm7
        [38, 50, 53, 57, 64], // Dm9
        [34, 46, 50, 53, 57], // BbMaj7
        [36, 48, 52, 55, 58], // C7
        [33, 45, 48, 52, 55], // Am7
        [31, 43, 46, 50, 53], // Gm7
        [34, 46, 50, 53, 58], // Bbadd9
        [33, 45, 49, 52, 55], // A7
      ];
      const chordsB: number[][] = [
        [31, 43, 46, 50, 57], // Gm9
        [36, 48, 52, 55, 62], // C9
        [29, 41, 45, 48, 52], // FMaj7
        [34, 46, 50, 53, 57], // BbMaj7
        [32, 44, 47, 50, 56], // Ab/E dim color
        [33, 45, 50, 53, 57], // Dm/A
        [34, 46, 50, 53, 56], // Bb7
        [33, 45, 49, 55, 61], // A7(b9)->resolve
      ];
      const ch = inB ? chordsB[bar8] : chordsA[bar8];

      if (beatInBar === 0) {
        playStringEnsembleChord(ctx, dest, ch.slice(1), when, dur * 4.5, inB ? 0.072 : 0.056, inB ? 1850 : 1380, -0.2);
        playCelloPadNote(ctx, dest, ch[0], when, dur * 4.6, 0.095);
        playUprightBass(ctx, dest, ch[0], when, dur * 2.4, 0.14);
        if (bar % 2 === 0) {
          playConcertHarpArp(ctx, dest, [ch[1], ch[2], ch[3], ch[4], ch[2] + 12], when, 0.085, inB ? 0.074 : 0.06, 0.46);
        }
        if (inB && (bar8 === 0 || bar8 === 4 || bar8 === 6)) {
          playFrenchHornChord(ctx, dest, [ch[0] + 12, ch[2], ch[3]], when + 0.08, dur * 3.8, 0.076, 0.28);
        }
      }
      if (s === 28 || s === 60) {
        playTimpaniRoll(ctx, dest, 33, when, dur * 1.9, 0.18, -0.28);
        playCymbalSwell(ctx, dest, when - 0.1, dur * 2.2, 0.055, 0.3);
      }

      // Main soaring solo violin theme in A & sweeping octave climb in B
      const violinA: (number | null)[] = [
        69, null, 67, 65, 64, null, 62, null,
        65, null, 64, 62, 60, null, 57, null,
        67, null, 69, 72, 70, null, 69, 67,
        65, null, 64, 62, 61, null, null, null,
      ];
      const violinB: (number | null)[] = [
        70, null, 74, 72, 70, null, 67, null,
        72, null, 77, 76, 74, null, 69, null,
        74, null, 72, 69, 70, null, 69, 65,
        67, null, 65, 64, 61, null, 64, null,
      ];
      const vn = inB ? violinB[s32] : violinA[s32];
      if (vn !== null) {
        playSoloViolinNote(ctx, dest, vn, when, dur * 2.15, inB ? 0.105 : 0.086, -0.46);
      }

      // Clarinet / flute counter-melody answering in the gaps
      if (beatInBar === 2) {
        const reply = inB ? ch[3] + 12 : ch[2] + 12;
        playWoodwindNote(ctx, dest, reply, when, dur * 1.5, inB ? 'flute' : 'clarinet', 0.056, 0.18);
      }
      if (beatInBar === 0 || beatInBar === 2) {
        playFeltPianoNote(ctx, dest, ch[beatInBar === 0 ? 1 : 3], when, dur * 2.2, 0.055);
      }
      // Orchestral Variations C & D: bassoon counterpoint, wordless choir, tubular Fogbell & tremolo shimmer
      if ((inVar || inClimax) && beatInBar === 0) {
        playChoirPadChord(ctx, dest, [ch[1], ch[2], ch[3]], when, dur * 4.4, inClimax ? 0.052 : 0.036, inClimax ? 'ah' : 'oo', 0.14);
        if (bar8 === 0 || bar8 === 4) {
          playTubularBellNote(ctx, dest, ch[0] + 24, when + 0.02, 3.6, inClimax ? 0.068 : 0.052, 0.4);
        }
      }
      if (inVar && beatInBar === 1) {
        playBassoonNote(ctx, dest, ch[0] + 12, when, dur * 1.4, 0.072, 0.28);
      }
      if (inClimax && beatInBar === 0 && (bar8 === 0 || bar8 === 4 || bar8 === 7)) {
        playTromboneStab(ctx, dest, [ch[0], ch[1], ch[2]], when, dur * 2.8, 0.072, 0.34);
      }
      if (inClimax && beatInBar === 0) {
        playTremoloStrings(ctx, dest, [ch[3] + 12, ch[4] + 12], when, dur * 3.8, 0.034, -0.34);
      }
      return dur;
    }

    case 'prologue_city': {
      // 58 BPM C minor Grand Symphonic Overture: full wide string choir, heroic French horn fifths,
      // sweeping golden harp waves, soaring violins, oboe echoes & distant harbor timpani swells
      const dur = 60 / 58;
      const chordsA: number[][] = [
        [36, 48, 55, 60, 63], // Cm wide
        [36, 48, 55, 58, 63], // Cm7
        [32, 44, 51, 55, 60], // AbMaj7
        [32, 44, 48, 55, 63], // AbMaj9
        [34, 46, 53, 58, 62], // Bbadd9
        [31, 43, 50, 55, 58], // Gm7
        [29, 41, 48, 53, 56], // Fm7
        [31, 43, 47, 53, 59], // G7
      ];
      const chordsB: number[][] = [
        [36, 48, 55, 63, 67], // Cm soaring tutti
        [34, 46, 53, 62, 65], // Bbadd9
        [32, 44, 51, 60, 67], // AbMaj9
        [31, 43, 50, 58, 62], // Gm7
        [29, 41, 48, 56, 63], // Fm9
        [30, 42, 48, 54, 60], // F#dim7 tension
        [31, 43, 50, 55, 60], // Gsus4
        [31, 43, 47, 53, 59], // G7 -> dramatic swell
      ];
      const ch = inB ? chordsB[bar8] : chordsA[bar8];

      if (beatInBar === 0) {
        playStringEnsembleChord(ctx, dest, ch.slice(1), when, dur * 4.7, inB ? 0.088 : 0.068, inB ? 2350 : 1650, -0.22);
        playStringEnsembleChord(ctx, dest, [ch[0] + 12, ch[2] + 12], when + 0.06, dur * 4.4, 0.042, 1200, 0.35);
        playCelloPadNote(ctx, dest, ch[0], when, dur * 4.8, 0.125);
        // Noble French horn choir announcing the panoramic cityscape
        if (!inB && (bar8 === 0 || bar8 === 2 || bar8 === 4 || bar8 === 7)) {
          playFrenchHornChord(ctx, dest, [ch[1], ch[2], ch[3]], when + 0.08, dur * 4.1, 0.088, 0.3);
        } else if (inB) {
          playFrenchHornChord(ctx, dest, [ch[0] + 12, ch[1], ch[2], ch[3]], when + 0.04, dur * 4.1, 0.105, 0.25);
        }
        // Broad harp wave across the skyline
        playConcertHarpArp(ctx, dest, [ch[1], ch[2], ch[3], ch[4], ch[2] + 12, ch[3] + 12], when, 0.082, inB ? 0.072 : 0.058, 0.44);
      }

      // Rolling bass pizzicato pulse underneath for quiet nocturnal momentum
      if (beatInBar === 1 || beatInBar === 3) {
        playPizzicatoNote(ctx, dest, beatInBar === 1 ? ch[1] : ch[2], when, 0.085, 0.22);
      }

      // Cinematic timpani swells & suspended cymbal blooms at grand transitions
      if (s === 0 || s === 32) {
        playTimpaniThump(ctx, dest, 36, when, 0.28, 0.72);
      }
      if (s === 28 || s === 60) {
        playTimpaniRoll(ctx, dest, 31, when, dur * 2.2, 0.24, -0.28);
        playCymbalSwell(ctx, dest, when - 0.15, dur * 2.5, 0.074, 0.34);
      } else if (s === 12 || s === 44) {
        playCymbalSwell(ctx, dest, when, dur * 1.9, 0.048, -0.24);
      }

      // Soaring solo violin skyline melody (sings above the brass & fog)
      const themeA: (number | null)[] = [
        null, 67, null, 72, 75, null, 74, 72,
        70, null, 67, 68, 67, null, 63, null,
        65, null, 67, 70, 74, null, 72, 70,
        68, null, 67, 65, 67, null, null, null,
      ];
      const themeB: (number | null)[] = [
        79, null, 75, 79, 80, null, 79, 75,
        77, null, 74, 70, 74, null, 75, null,
        72, null, 75, 79, 82, null, 80, 79,
        75, null, 74, 72, 71, null, 74, null,
      ];
      const vn = inB ? themeB[s32] : themeA[s32];
      if (vn !== null) {
        playSoloViolinNote(ctx, dest, vn, when, dur * 2.4, inB ? 0.112 : 0.092, -0.45);
      }

      // Oboe counter-melody + celesta tram-spark highlights
      const oboeMap: Record<number, number> = { 6: 63, 14: 60, 22: 65, 30: 62, 38: 68, 46: 67, 54: 68, 62: 65 };
      if (oboeMap[s] !== undefined) {
        playWoodwindNote(ctx, dest, oboeMap[s], when, dur * 1.9, 'oboe', 0.062, 0.14);
      }
      if (s % 4 === 2) {
        playCelestaNote(ctx, dest, ch[4] + 12, when, dur * 2.4, 0.052);
      }
      // Prologue I Variations C & D: Cathedral choir over the misty skyline, Fogbell chimes, trombone & bassoon
      if ((inVar || inClimax) && beatInBar === 0) {
        playChoirPadChord(ctx, dest, [ch[1], ch[2], ch[4]], when, dur * 4.5, inClimax ? 0.058 : 0.04, inClimax ? 'ah' : 'oo', 0.12);
        if (bar8 === 0 || bar8 === 4) {
          playTubularBellNote(ctx, dest, bar8 === 0 ? 60 : 55, when, 3.8, inClimax ? 0.074 : 0.058, 0.42);
        }
      }
      if ((inVar || section === 1) && beatInBar === 3) {
        playBassoonNote(ctx, dest, ch[0] + 12, when, dur * 1.4, 0.074, 0.24);
      }
      if (inClimax && beatInBar === 0 && (bar8 === 0 || bar8 === 2 || bar8 === 5 || bar8 === 7)) {
        playTromboneStab(ctx, dest, [ch[0], ch[1], ch[2]], when, dur * 3.2, 0.088, 0.34);
      }
      if (inClimax && s === 124) {
        playOrchestralSnareRoll(ctx, dest, when, dur * 2.2, 0.068, -0.2);
      }
      if (inVar && beatInBar === 0) {
        playTremoloStrings(ctx, dest, [ch[2] + 12, ch[3] + 12], when, dur * 4.0, 0.032, -0.3);
      }
      return dur;
    }

    case 'prologue_society': {
      // 78 BPM F# minor Chamber Symphonic Fugue: taut pizzicato ostinato, bassoon/upright bass counterpoint,
      // clarinet & flute duet, brooding string swells, letterpress rhythmic brush
      const dur = 60 / 78;
      const chordsA: number[][] = [
        [42, 54, 57, 61, 64], // F#m7
        [42, 54, 57, 61, 66], // F#m
        [38, 50, 54, 57, 61], // DMaj7
        [40, 52, 56, 59, 64], // E6
        [42, 54, 57, 61, 68], // F#m9
        [45, 57, 61, 64, 68], // AMaj7
        [41, 53, 56, 59, 65], // Fm/F# dim tension
        [37, 49, 53, 56, 61], // C#7
      ];
      const chordsB: number[][] = [
        [47, 59, 62, 66, 69], // Bm7
        [40, 52, 56, 59, 64], // E7
        [45, 57, 61, 64, 68], // AMaj7
        [38, 50, 54, 57, 62], // DMaj7
        [44, 56, 59, 62, 66], // G#m7b5
        [37, 49, 53, 59, 64], // C#7sus/7
        [42, 54, 57, 61, 64], // F#m7
        [37, 49, 53, 56, 61], // C#7
      ];
      const ch = inB ? chordsB[bar8] : chordsA[bar8];

      // Subtle printshop roller brush + conspiratorial pizzicato engine
      playBrushTick(ctx, dest, when, beatInBar === 2 ? 0.036 : 0.017, beatInBar % 2 === 0 ? 3100 : 5400);
      const pizzPattern = [ch[1], ch[2], ch[3], ch[2]];
      playPizzicatoNote(ctx, dest, pizzPattern[beatInBar] + (inB && beatInBar === 3 ? 12 : 0), when, inB ? 0.115 : 0.095, beatInBar % 2 === 0 ? -0.32 : 0.24);

      if (beatInBar === 0 || beatInBar === 2) {
        const bassMidi = beatInBar === 0 ? ch[0] : ch[0] + 7;
        playUprightBass(ctx, dest, bassMidi, when, dur * 1.45, 0.175);
      }

      if (beatInBar === 0) {
        playStringEnsembleChord(ctx, dest, ch.slice(1), when, dur * 4.2, inB ? 0.068 : 0.05, inB ? 1750 : 1280, -0.18);
        playCelloPadNote(ctx, dest, ch[0], when, dur * 4.3, 0.092);
        if (inB && bar8 % 2 === 0) {
          playFrenchHornChord(ctx, dest, [ch[1], ch[2]], when + 0.06, dur * 3.5, 0.064, 0.3);
        }
        if (bar % 2 === 1) {
          playConcertHarpArp(ctx, dest, [ch[1], ch[2], ch[3], ch[4]], when, 0.065, 0.052, 0.4);
        }
      }

      if (s === 30 || s === 62) {
        playTimpaniRoll(ctx, dest, 37, when, dur * 1.6, 0.16, -0.25);
      }

      // Clarinet / oboe fugal dialogue + high violin suspense sustained replies
      const clarA: (number | null)[] = [
        69, null, 73, 71, 69, null, 68, 69,
        66, null, 69, 71, 68, null, 64, null,
        73, 71, 69, null, 68, 71, 73, null,
        76, null, 73, 71, 68, null, 65, null,
      ];
      const vlnB: (number | null)[] = [
        74, null, 78, 76, 74, null, 71, null,
        73, null, 76, 80, 76, null, 73, null,
        71, null, 74, 78, 77, null, 73, 71,
        69, null, 73, 68, 65, null, null, null,
      ];
      if (!inB && clarA[s32] !== null) {
        playWoodwindNote(ctx, dest, clarA[s32] as number, when, dur * 1.55, bar8 % 2 === 0 ? 'clarinet' : 'oboe', 0.075, 0.12);
      }
      if (inB && vlnB[s32] !== null) {
        playSoloViolinNote(ctx, dest, vlnB[s32] as number, when, dur * 1.9, 0.09, -0.42);
      }
      if (beatInBar === 1 || beatInBar === 3) {
        playFeltPianoNote(ctx, dest, ch[beatInBar === 1 ? 2 : 4], when, dur * 1.25, 0.056);
      }
      // Prologue II Variations C & D: bassoon fugue subject, whispered tremolo tension & snare crescendo
      if (beatInBar === 0 || (inVar && beatInBar === 2)) {
        playBassoonNote(ctx, dest, ch[0] + (beatInBar === 0 ? 12 : 19), when, dur * 1.15, inVar ? 0.09 : 0.068, 0.28);
      }
      if ((inVar || inClimax) && beatInBar === 0) {
        playTremoloStrings(ctx, dest, [ch[2] + 12, ch[3] + 12], when, dur * 3.6, inClimax ? 0.044 : 0.03, -0.32);
      }
      if (inClimax && (s32 === 28 || s32 === 12)) {
        playOrchestralSnareRoll(ctx, dest, when, dur * 1.8, 0.058, -0.18);
      }
      if (inClimax && beatInBar === 0 && (bar8 === 0 || bar8 === 4)) {
        playTromboneStab(ctx, dest, [ch[0], ch[1]], when, dur * 2.4, 0.068, 0.34);
      }
      return dur;
    }

    case 'prologue_power': {
      // 90 BPM G minor Imperial Curfew Symphony: pounding timpani ostinato, biting spiccato strings,
      // full menacing French horn & trombone chords, cymbal crashes, tragic soaring violins
      const dur = 60 / 90;
      const chordsA: number[][] = [
        [43, 55, 58, 62, 67], // Gm
        [42, 54, 57, 62, 66], // D/F#
        [41, 53, 56, 60, 65], // Fm/F color
        [39, 51, 55, 58, 63], // EbMaj7
        [36, 48, 51, 55, 60], // Cm
        [37, 49, 52, 55, 61], // C#dim7
        [38, 50, 54, 57, 62], // D
        [38, 50, 54, 60, 63], // D7(b9)
      ];
      const chordsB: number[][] = [
        [43, 55, 58, 62, 70], // Gm tutti peak
        [44, 56, 60, 63, 68], // AbMaj7 Neapolitan dark lift!
        [36, 48, 51, 55, 63], // Cm7
        [38, 50, 53, 57, 62], // Dm7
        [39, 51, 55, 58, 66], // Eb+aug tension
        [38, 50, 54, 60, 66], // D7 sharp drive
        [37, 49, 52, 58, 64], // C#dim7
        [38, 50, 54, 57, 62], // D fermata hit
      ];
      const ch = inB ? chordsB[bar8] : chordsA[bar8];

      // Driving orchestral timpani & snare march
      if (beatInBar === 0) {
        playTimpaniThump(ctx, dest, ch[0] - (ch[0] > 40 ? 0 : 0), when, inB ? 0.3 : 0.25, 0.36);
      } else if (beatInBar === 2) {
        playTimpaniThump(ctx, dest, 38, when, 0.19, 0.24);
      } else if (inB && beatInBar === 3) {
        playTimpaniThump(ctx, dest, 43, when, 0.15, 0.2);
      }
      playBrushTick(ctx, dest, when, beatInBar === 1 || beatInBar === 3 ? 0.056 : 0.024, beatInBar % 2 === 1 ? 2100 : 4800);

      // Relentless double-bass & cello spiccato ostinato
      playUprightBass(ctx, dest, ch[0] - (beatInBar % 2 === 0 ? 12 : 0), when, dur * 0.9, beatInBar === 0 ? 0.23 : 0.16);
      playPizzicatoNote(ctx, dest, beatInBar % 2 === 0 ? ch[1] : ch[2], when, inB ? 0.125 : 0.1, -0.25);

      if (beatInBar === 0) {
        playStringEnsembleChord(ctx, dest, ch.slice(1), when, dur * 4.1, inB ? 0.088 : 0.068, inB ? 2450 : 1750, -0.2);
        playFrenchHornChord(ctx, dest, [ch[0], ch[1], ch[2]], when, dur * 3.6, inB ? 0.115 : 0.088, 0.28);
      } else if (beatInBar === 2 && (inB || bar8 % 2 === 1)) {
        playFrenchHornChord(ctx, dest, [ch[1], ch[3]], when, dur * 1.9, 0.085, -0.3);
      }

      if (s === 28 || s === 60) {
        playTimpaniRoll(ctx, dest, 38, when, dur * 2.1, 0.26, -0.26);
        playCymbalSwell(ctx, dest, when - 0.1, dur * 2.3, 0.078, 0.32);
      }

      // Tragic piercing violin melody & dark felt-piano octaves
      const violinLine: (number | null)[] = [
        67, null, 70, 69, 67, null, 66, 67,
        68, null, 67, 63, 67, null, 62, null,
        70, null, 74, 72, 70, null, 69, 70,
        74, null, 72, 70, 69, null, 66, null,
      ];
      if (violinLine[s32] !== null) {
        const octShift = inB ? 12 : 0;
        playSoloViolinNote(ctx, dest, Math.min(84, (violinLine[s32] as number) + octShift), when, dur * 1.85, inB ? 0.105 : 0.088, -0.46);
      }
      if (beatInBar === 0 || beatInBar === 2) {
        playFeltPianoNote(ctx, dest, ch[3], when, dur * 0.9, 0.082);
        playFeltPianoNote(ctx, dest, ch[4], when + 0.015, dur * 0.9, 0.068);
      }
      // Prologue III Variations C & D: Iron-curtain trombone choir, relentless snare march & ominous tubular bells
      if (beatInBar === 0 && (section >= 1)) {
        playTromboneStab(ctx, dest, [ch[0], ch[1], ch[2]], when, dur * 2.6, inClimax ? 0.105 : 0.078, 0.32);
      }
      if (inVar || inClimax) {
        if (beatInBar === 0) {
          playTremoloStrings(ctx, dest, [ch[2] + 12, ch[3] + 12], when, dur * 3.8, inClimax ? 0.048 : 0.036, -0.32);
        }
        if (s32 === 12 || s32 === 28) {
          playOrchestralSnareRoll(ctx, dest, when, dur * 1.85, inClimax ? 0.082 : 0.062, -0.18);
        }
      }
      if (inClimax && beatInBar === 0 && (bar8 === 0 || bar8 === 4)) {
        playChoirPadChord(ctx, dest, [ch[1], ch[2], ch[3]], when, dur * 4.0, 0.052, 'ah', 0.08);
        playTubularBellNote(ctx, dest, ch[0] + 12, when, 3.2, 0.074, 0.4);
      }
      return dur;
    }

    case 'prologue_yard': {
      // 68 BPM D minor Haunting Nocturne-Fantasy leading into Act 1: solo violin & cello duet,
      // glistening harp raindrops, eerie suspended chords & distant rotary phone-bell harmonics
      const dur = 60 / 68;
      const chordsA: number[][] = [
        [38, 50, 53, 57, 64], // Dm(add9)
        [38, 50, 53, 57, 62], // Dm
        [34, 46, 50, 53, 62], // BbMaj9
        [33, 45, 50, 53, 60], // Dm/A
        [31, 43, 46, 50, 57], // Gm9
        [31, 43, 46, 50, 55], // Gm
        [33, 45, 49, 52, 58], // A7(b9)
        [33, 45, 49, 55, 62], // A7sus
      ];
      const chordsB: number[][] = [
        [38, 50, 53, 57, 64], // Dm(add9)
        [29, 41, 45, 48, 55], // FMaj9
        [34, 46, 50, 53, 60], // BbMaj7#11 feel
        [31, 43, 46, 50, 57], // Gm9
        [32, 44, 47, 50, 59], // G#dim7 suspense
        [33, 45, 50, 53, 60], // Dm/A
        [34, 46, 50, 55, 62], // Bb6/9
        [33, 45, 49, 55, 64], // A7(b13) cliffhanger
      ];
      const ch = inB ? chordsB[bar8] : chordsA[bar8];

      if (beatInBar === 0) {
        playStringEnsembleChord(ctx, dest, ch.slice(1), when, dur * 4.5, inB ? 0.07 : 0.052, inB ? 1850 : 1380, -0.22);
        playCelloPadNote(ctx, dest, ch[0], when, dur * 4.6, 0.1);
        playConcertHarpArp(ctx, dest, [ch[1], ch[2], ch[3], ch[4], ch[2] + 12], when, 0.095, inB ? 0.072 : 0.06, 0.45);
        if (inB && (bar8 === 0 || bar8 === 4 || bar8 === 6)) {
          playFrenchHornChord(ctx, dest, [ch[1], ch[2], ch[3]], when + 0.12, dur * 3.8, 0.068, 0.28);
        }
      }

      if (s === 28 || s === 60) {
        playCymbalSwell(ctx, dest, when, dur * 2.2, 0.052, 0.3);
        playTimpaniRoll(ctx, dest, 33, when, dur * 1.9, 0.15, -0.26);
      }

      // Fragile celesta raindrops + singing solo violin theme
      const melA: (number | null)[] = [
        74, null, 76, 77, null, 74, null, 69,
        72, null, 74, 70, null, 69, null, null,
        67, null, 70, 74, null, 72, null, 69,
        68, null, 69, null, 64, null, null, null,
      ];
      const melB: (number | null)[] = [
        77, null, 76, 74, 72, null, 69, null,
        74, null, 77, 81, 79, null, 74, null,
        75, null, 74, 70, 74, null, 69, null,
        69, null, 67, 65, 64, null, 69, null,
      ];
      const mn = inB ? melB[s32] : melA[s32];
      if (mn !== null) {
        playCelestaNote(ctx, dest, mn, when, dur * 2.3, 0.068);
        if (inB || bar8 >= 2) {
          playSoloViolinNote(ctx, dest, mn - (inB ? 0 : 12), when + 0.03, dur * 2.1, inB ? 0.095 : 0.072, -0.42);
        }
      }
      if (beatInBar === 2) {
        playFeltPianoNote(ctx, dest, ch[2], when, dur * 2.4, 0.058);
        playWoodwindNote(ctx, dest, ch[3], when + 0.04, dur * 1.9, 'flute', 0.048, 0.18);
      }

      // Distant haunting double-ring echoing the corner telephone booth
      if (s === 8 || s === 24 || s === 40 || s === 56) {
        playCelestaNote(ctx, dest, 81, when, 0.16, 0.062);
        playCelestaNote(ctx, dest, 86, when + 0.07, 0.16, 0.05);
        playCelestaNote(ctx, dest, 81, when + 0.19, 0.24, 0.055);
        playCelestaNote(ctx, dest, 86, when + 0.26, 0.28, 0.045);
      }
      // Prologue IV Variations C & D: haunting wordless choir, Fogbell toll & bassoon farewell
      if ((inVar || inClimax) && beatInBar === 0) {
        playChoirPadChord(ctx, dest, [ch[1], ch[2], ch[3]], when, dur * 4.5, inClimax ? 0.05 : 0.036, 'oo', 0.1);
        if (bar8 === 0 || bar8 === 4) {
          playTubularBellNote(ctx, dest, bar8 === 0 ? 62 : 57, when, 3.8, inClimax ? 0.068 : 0.052, 0.42);
        }
      }
      if (inVar && beatInBar === 3) {
        playBassoonNote(ctx, dest, ch[0] + 12, when, dur * 1.5, 0.068, 0.26);
      }
      if (inClimax && beatInBar === 0) {
        playTremoloStrings(ctx, dest, [ch[3] + 12, ch[4]], when, dur * 4.0, 0.036, -0.34);
      }
      return dur;
    }

    case 'yard_dusk': {
      // 72 BPM A minor Symphonic Waltz-Nocturne: strings, harp, warm clarinet, gentle upright bass
      const dur = 60 / 72;
      const chords: number[][] = [
        [45, 52, 57, 60, 64], // Am7
        [41, 48, 53, 57, 60], // FMaj7
        [43, 50, 55, 59, 62], // G6
        [40, 47, 52, 56, 59], // E7
        [45, 52, 57, 60, 67], // Am9
        [38, 45, 50, 53, 57], // Dm7
        [41, 48, 52, 57, 62], // FMaj9
        [40, 47, 52, 56, 62], // E7b9/sus
      ];
      const ch = chords[bar8];
      if (beatInBar === 0) {
        playUprightBass(ctx, dest, ch[0], when, dur * 2.4, 0.17);
        playStringEnsembleChord(ctx, dest, ch.slice(1), when, dur * 4.2, inB ? 0.068 : 0.05, inB ? 1700 : 1280, -0.2);
        playConcertHarpArp(ctx, dest, [ch[1], ch[2], ch[3], ch[4]], when, 0.085, 0.056, 0.42);
      } else if (beatInBar === 2) {
        playPizzicatoNote(ctx, dest, ch[2], when, 0.085, 0.22);
        playFeltPianoNote(ctx, dest, ch[3], when + 0.02, dur * 1.4, 0.06);
      }
      const melodyA: (number | null)[] = [
        64, null, 60, 62, 60, null, 57, null,
        59, null, 62, 64, 60, null, 55, null,
        64, 67, 65, null, 64, null, 60, null,
        62, null, 59, 56, 57, null, null, null,
      ];
      const mn = melodyA[s32];
      if (mn !== null) {
        playFeltPianoNote(ctx, dest, mn, when, dur * 1.9, 0.095);
        if (inB) {
          playSoloViolinNote(ctx, dest, mn + 12, when + 0.02, dur * 2.0, 0.082, -0.44);
        } else if (s % 4 === 0) {
          playWoodwindNote(ctx, dest, mn, when + 0.04, dur * 1.8, 'clarinet', 0.055, 0.14);
        }
      }
      if (s % 4 === 1 || s % 4 === 3) {
        playBrushTick(ctx, dest, when, 0.018, 3600);
      }
      if (inB && beatInBar === 0 && (bar8 === 0 || bar8 === 4)) {
        playFrenchHornChord(ctx, dest, [ch[1], ch[2]], when, dur * 3.6, 0.062, 0.28);
      }
      if (inVar && beatInBar === 1) {
        playBassoonNote(ctx, dest, ch[0] + 12, when, dur * 1.6, 0.072, 0.28);
      }
      if ((inVar || inClimax) && beatInBar === 0 && (bar8 === 0 || bar8 === 4)) {
        playChoirPadChord(ctx, dest, [ch[1], ch[2], ch[3]], when, dur * 4.0, 0.034, 'oo', 0.14);
        playTubularBellNote(ctx, dest, 57, when, 3.2, 0.044, 0.4);
      }
      return dur;
    }

    case 'cellar_debate': {
      // 84 BPM C minor Symphonic Conspiracy Fugue: walking bass, taut pizzicato, oboe/clarinet argument & brass swells
      const dur = 60 / 84;
      const bassWalk = [
        36, 39, 41, 42, 43, 41, 39, 38,
        36, 43, 44, 43, 41, 39, 43, 47,
      ];
      const bNote = bassWalk[s % 16];
      playUprightBass(ctx, dest, bNote, when, dur * 0.95, 0.21);
      playPizzicatoNote(ctx, dest, bNote + 12, when, 0.088, s % 2 === 0 ? -0.3 : 0.25);
      playBrushTick(ctx, dest, when, s % 2 === 0 ? 0.032 : 0.018, s % 4 === 2 ? 2200 : 4800);

      if (s % 8 === 0) {
        const chordRoots = [48, 51, 53, 55];
        const r = chordRoots[Math.floor((s % 32) / 8)];
        playStringEnsembleChord(ctx, dest, [r, r + 3, r + 7], when, dur * 7.4, inB ? 0.072 : 0.052, inB ? 1680 : 1200, -0.2);
        playCelloPadNote(ctx, dest, r - 12, when, dur * 7.5, 0.085);
        playFrenchHornChord(ctx, dest, [r - 5, r + 7], when + dur * 1.5, dur * 3.9, inB ? 0.078 : 0.056, 0.3);
      }
      if (s === 28 || s === 60) {
        playTimpaniRoll(ctx, dest, 31, when, dur * 1.8, 0.17, -0.26);
      }
      const stabs: (number | null)[] = [
        63, null, null, 62, null, 60, null, null,
        65, null, null, 63, null, null, 62, 59,
      ];
      const sn = stabs[s % 16];
      if (sn !== null) {
        playFeltPianoNote(ctx, dest, sn, when, dur * 1.25, 0.082);
        playWoodwindNote(ctx, dest, sn + (inB ? 12 : 0), when, dur * 1.15, inB ? 'oboe' : 'clarinet', 0.06, 0.16);
      }
      if (beatInBar === 0 || (inVar && beatInBar === 2)) {
        playBassoonNote(ctx, dest, bNote + 12, when, dur * 1.05, 0.078, 0.28);
      }
      if ((inVar || inClimax) && s % 8 === 0) {
        playTremoloStrings(ctx, dest, [63, 66, 70], when, dur * 6.5, inClimax ? 0.038 : 0.026, -0.32);
      }
      if (inClimax && s32 === 0) {
        playTromboneStab(ctx, dest, [48, 51, 55], when, dur * 2.8, 0.072, 0.32);
      }
      return dur;
    }

    case 'park_mist': {
      // 66 BPM E minor Tone Poem: shimmering strings, celesta music-box, flute mists & golden harp
      const dur = 60 / 66;
      const chords: number[][] = [
        [40, 52, 55, 59, 64], // Em
        [40, 52, 55, 62, 66], // Em9
        [43, 55, 59, 62, 67], // G
        [36, 48, 52, 55, 59], // CMaj7
        [45, 57, 60, 64, 67], // Am7
        [38, 50, 54, 57, 62], // D
        [35, 47, 51, 54, 59], // B7
        [40, 52, 55, 59, 64], // Em
      ];
      const ch = chords[bar8];
      if (beatInBar === 0) {
        playStringEnsembleChord(ctx, dest, ch.slice(1), when, dur * 4.5, inB ? 0.068 : 0.05, inB ? 1900 : 1400, -0.22);
        playCelloPadNote(ctx, dest, ch[0], when, dur * 4.6, 0.085);
        playConcertHarpArp(ctx, dest, [ch[1], ch[2], ch[3], ch[4], ch[2] + 12], when, 0.09, 0.06, 0.44);
      }
      const box: (number | null)[] = [
        76, null, 79, 78, 76, null, 71, null,
        74, null, 76, 74, 71, null, 67, null,
        72, null, 76, 74, 71, null, 69, null,
        71, null, 66, 69, 67, null, 64, null,
      ];
      const bn = box[s32];
      if (bn !== null) {
        playCelestaNote(ctx, dest, bn, when, dur * 2.5, 0.072);
        if (inB) {
          playSoloViolinNote(ctx, dest, bn - 12, when + 0.04, dur * 2.2, 0.08, -0.45);
        } else if (s % 4 === 0) {
          playWoodwindNote(ctx, dest, bn, when + 0.02, dur * 1.9, 'flute', 0.048, 0.16);
        }
      }
      if (inB && s % 16 === 0) {
        playFrenchHornChord(ctx, dest, [ch[1], ch[2]], when, dur * 4.0, 0.062, 0.3);
      }
      if ((inVar || inClimax) && beatInBar === 0) {
        playChoirPadChord(ctx, dest, [ch[1], ch[2], ch[4]], when, dur * 4.5, inClimax ? 0.048 : 0.034, 'oo', 0.12);
        if (bar8 === 0 || bar8 === 4) {
          playTubularBellNote(ctx, dest, 64, when, 3.6, 0.056, 0.42);
        }
      }
      if (inClimax && beatInBar === 0) {
        playTremoloStrings(ctx, dest, [ch[3] + 12, ch[4] + 12], when, dur * 3.8, 0.032, -0.34);
      }
      return dur;
    }

    case 'harbor_smuggler': {
      // 60 BPM Bb minor Symphonic Sea Elegy: deep horn swells, dark waves of cellos, harp foam & clarinet blues
      const dur = 60 / 60;
      const bass = [34, null, 34, 37, 39, null, 38, 37, 34, null, 39, 41, 41, null, 37, 34];
      const bn = bass[s % 16];
      if (bn !== null) {
        playUprightBass(ctx, dest, bn, when, dur * 1.65, 0.2);
      }
      if (s % 8 === 0) {
        const root = s % 32 === 16 ? 49 : 46;
        playStringEnsembleChord(ctx, dest, [root - 12, root, root + 3, root + 7], when, dur * 7.6, inB ? 0.078 : 0.056, 1280, -0.2);
        playFrenchHornChord(ctx, dest, [root - 12, root - 5, root + 3], when + 0.1, dur * 6.0, inB ? 0.095 : 0.072, 0.28);
        playConcertHarpArp(ctx, dest, [root, root + 3, root + 7, root + 10], when, 0.11, 0.055, 0.44);
      }
      if (s === 28 || s === 60) {
        playCymbalSwell(ctx, dest, when, dur * 2.4, 0.062, 0.34);
      }
      const blues: (number | null)[] = [
        null, 65, null, 61, 64, null, 61, null,
        null, 58, 61, 65, 64, null, 58, null,
      ];
      const bl = blues[s % 16];
      if (bl !== null) {
        playFeltPianoNote(ctx, dest, bl, when, dur * 1.9, 0.088);
        playWoodwindNote(ctx, dest, bl + (inB ? 12 : 0), when + 0.04, dur * 2.1, inB ? 'oboe' : 'clarinet', 0.06, -0.2);
      }
      if ((inVar || inClimax) && s % 8 === 0) {
        playTromboneStab(ctx, dest, [34, 41, 46], when, dur * 4.2, inClimax ? 0.086 : 0.064, 0.36);
        playChoirPadChord(ctx, dest, [53, 58, 61], when + 0.08, dur * 6.0, 0.038, 'oo', -0.14);
      }
      if (s128 === 0 || s128 === 64) {
        playTubularBellNote(ctx, dest, 58, when, 4.0, 0.062, 0.44);
      }
      return dur;
    }

    case 'truth_web': {
      // 78 BPM F# minor Deduction Scherzo: clockwork tick, rapid pizzicato arpeggio, cello drone & soaring string climax
      const dur = 60 / 78;
      playBrushTick(ctx, dest, when, s % 2 === 0 ? 0.028 : 0.016, s % 2 === 0 ? 5200 : 3900);
      const arp = [54, 57, 61, 64, 54, 59, 62, 66, 52, 56, 59, 64, 53, 57, 61, 65];
      const an = arp[s % 16];
      playCelestaNote(ctx, dest, an, when, dur * 1.15, 0.05);
      playPizzicatoNote(ctx, dest, an, when, 0.088, s % 2 === 0 ? -0.34 : 0.32);
      if (s % 4 === 0) {
        const bass = [42, 42, 38, 40, 42, 45, 44, 41];
        const r = bass[bar8];
        playUprightBass(ctx, dest, r, when, dur * 2.4, 0.16);
        playStringEnsembleChord(ctx, dest, [r + 12, r + 15, r + 19], when, dur * 4.0, inB ? 0.066 : 0.045, inB ? 1850 : 1320, -0.16);
      }
      if (s % 8 === 0) {
        playCelloPadNote(ctx, dest, 42 + (bar % 2) * 3, when, dur * 7.6, 0.075);
      }
      if (s % 8 === 6) {
        playSoloViolinNote(ctx, dest, inB ? 78 : 73, when, dur * 2.1, 0.085, -0.45);
      }
      if (s % 16 === 6 || s % 16 === 14) {
        playFeltPianoNote(ctx, dest, s % 16 === 6 ? 73 : 69, when, dur * 2.2, 0.075);
      }
      if (inVar && beatInBar === 0) {
        playBassoonNote(ctx, dest, [42, 38, 40, 41][bar8 % 4] + 12, when, dur * 1.35, 0.072, 0.26);
      }
      if (inClimax && s32 === 28) {
        playOrchestralSnareRoll(ctx, dest, when, dur * 1.8, 0.056, -0.16);
      }
      if (inClimax && beatInBar === 0) {
        playTremoloStrings(ctx, dest, [66, 69, 73], when, dur * 3.5, 0.034, -0.32);
      }
      return dur;
    }

    case 'ending_seal': {
      // 58 BPM G major Grand Epilogue Symphony: full luminous strings, golden harp, warm horns & soaring violin finale
      const dur = 60 / 58;
      const chords: number[][] = [
        [43, 50, 55, 59, 62], // G
        [40, 47, 52, 55, 59], // Em
        [48, 52, 55, 59, 62], // CMaj7
        [45, 50, 54, 57, 62], // Dadd9
      ];
      const ch = chords[Math.floor((s % 16) / 4)];
      if (beatInBar === 0) {
        playStringEnsembleChord(ctx, dest, ch.slice(1), when, dur * 4.6, inB ? 0.086 : 0.065, inB ? 2500 : 1850, -0.2);
        playCelloPadNote(ctx, dest, ch[0] - 12, when, dur * 4.7, 0.11);
        playConcertHarpArp(ctx, dest, [ch[1], ch[2], ch[3], ch[4], ch[2] + 12, ch[4] + 12], when, 0.095, inB ? 0.078 : 0.062, 0.44);
        playFrenchHornChord(ctx, dest, [ch[0], ch[2], ch[3]], when + 0.08, dur * 4.1, inB ? 0.088 : 0.065, 0.28);
        playFeltPianoNote(ctx, dest, ch[1], when + 0.04, dur * 3.8, 0.072);
      }
      if (s === 28 || s === 60) {
        playCymbalSwell(ctx, dest, when, dur * 2.5, 0.068, 0.32);
      }
      const mel: (number | null)[] = [
        71, null, 67, null, 64, null, 67, 69,
        71, null, 74, null, 69, null, null, null,
      ];
      const mn = mel[s % 16];
      if (mn !== null) {
        playFeltPianoNote(ctx, dest, mn, when, dur * 2.5, 0.095);
        playSoloViolinNote(ctx, dest, mn + (inB ? 12 : 0), when + 0.04, dur * 2.7, inB ? 0.105 : 0.085, -0.44);
      }
      if ((inVar || inClimax) && beatInBar === 0) {
        playChoirPadChord(ctx, dest, [ch[1], ch[2], ch[3]], when, dur * 4.6, inClimax ? 0.062 : 0.042, 'ah', 0.1);
        if (s % 16 === 0) {
          playTubularBellNote(ctx, dest, 67, when, 4.2, inClimax ? 0.078 : 0.058, 0.42);
        }
      }
      if (inClimax && beatInBar === 0) {
        playTromboneStab(ctx, dest, [ch[0], ch[1], ch[2]], when, dur * 3.5, 0.078, 0.3);
      }
      return dur;
    }

    case 'combat_skirmish': {
      // 108 BPM G minor Symphonic Action Scherzo: pounding timpani, sharp pizzicato/spiccato strings, horn stabs
      const dur = 60 / 108 / 2;
      const step16 = s % 16;
      const bar4 = Math.floor(s / 8) % 4;
      const bassRoots = [
        [43, null, 43, null, 46, null, 48, 49],
        [43, null, 46, null, 50, null, 49, 46],
        [39, null, 39, null, 43, null, 46, null],
        [38, null, 41, null, 44, null, 42, 41],
      ];
      const bn = bassRoots[bar4][step16 % 8];
      if (bn !== null) {
        playUprightBass(ctx, dest, bn, when, dur * 1.45, step16 % 4 === 0 ? 0.24 : 0.16);
        playPizzicatoNote(ctx, dest, bn + 12, when, 0.115, step16 % 2 === 0 ? -0.35 : 0.3);
      }
      if (step16 % 8 === 0) {
        playTimpaniThump(ctx, dest, bar4 === 3 ? 38 : 43, when, 0.24, 0.34);
      } else if (step16 % 8 === 5) {
        playTimpaniThump(ctx, dest, 38, when, 0.16, 0.22);
      }
      if (step16 % 4 === 2) {
        playBrushTick(ctx, dest, when, 0.055, 2900);
      } else if (step16 % 2 === 1) {
        playBrushTick(ctx, dest, when, 0.025, 5600);
      }
      if (step16 % 8 === 0) {
        const root = bar4 === 2 ? 39 : bar4 === 3 ? 38 : 43;
        playStringEnsembleChord(ctx, dest, [root + 12, root + 15, root + 19], when, dur * 7.6, inB ? 0.075 : 0.058, 2200, -0.2);
        playCelloPadNote(ctx, dest, root, when, dur * 7.5, 0.09);
      }
      if (s % 16 === 0) {
        playFrenchHornChord(ctx, dest, [55, 58, 62], when, dur * 4.5, 0.092, 0.28);
      } else if (s % 16 === 10) {
        playFrenchHornChord(ctx, dest, [55, 61], when, dur * 3.2, 0.078, -0.28);
      }
      if (s === 28 || s === 60) {
        playTimpaniRoll(ctx, dest, 38, when, dur * 3.6, 0.22, -0.26);
        playCymbalSwell(ctx, dest, when, dur * 3.8, 0.065, 0.32);
      }
      const stabMap: Record<number, number> = {
        2: 67, 5: 70, 7: 69, 10: 67, 14: 66,
        18: 72, 21: 70, 23: 67, 26: 69, 30: 62,
      };
      if (stabMap[s32] !== undefined) {
        playFeltPianoNote(ctx, dest, stabMap[s32], when, dur * 1.4, 0.088);
        if (inB) {
          playSoloViolinNote(ctx, dest, stabMap[s32] + 12, when, dur * 1.8, 0.092, -0.45);
        }
      }
      if ((inVar || inClimax) && s % 16 === 0) {
        playTromboneStab(ctx, dest, [43, 46, 50], when, dur * 5.2, inClimax ? 0.095 : 0.072, 0.34);
      }
      if (inClimax && (s32 === 12 || s32 === 28)) {
        playOrchestralSnareRoll(ctx, dest, when, dur * 3.2, 0.074, -0.2);
      }
      if (inVar && s % 8 === 0) {
        playTremoloStrings(ctx, dest, [67, 70, 74], when, dur * 6.5, 0.036, -0.3);
      }
      return dur;
    }

    case 'combat_elite': {
      // 122 BPM D Phrygian Full-Orchestra Boss Battle: relentless war timpani rolls, brass tritone choir, fierce strings
      const dur = 60 / 122 / 2;
      const step8 = s % 8;
      const bar4 = Math.floor(s / 8) % 4;
      if (step8 === 0 || step8 === 3 || step8 === 6) {
        playTimpaniThump(
          ctx,
          dest,
          bar4 === 1 ? 39 : bar4 === 3 ? 33 : 38,
          when,
          step8 === 0 ? 0.3 : 0.19,
          step8 === 0 ? 0.38 : 0.22
        );
      }
      const eliteBass = [
        [38, 38, 39, 38, 41, 38, 44, 43],
        [38, 38, 45, 44, 41, 39, 38, 37],
        [34, 34, 39, 38, 41, 41, 44, 45],
        [33, 33, 38, 37, 40, 41, 44, 45],
      ];
      const bn = eliteBass[bar4][step8];
      playUprightBass(ctx, dest, bn, when, dur * 0.96, step8 % 2 === 0 ? 0.22 : 0.14);
      playPizzicatoNote(ctx, dest, bn + 24, when, 0.11, step8 % 2 === 0 ? -0.38 : 0.35);
      playBrushTick(
        ctx,
        dest,
        when,
        step8 === 4 ? 0.072 : step8 % 2 === 0 ? 0.036 : 0.022,
        step8 === 4 ? 2200 : 6200
      );
      if (step8 === 0) {
        const root = bar4 === 2 ? 34 : 38;
        playStringEnsembleChord(ctx, dest, [root + 12, root + 15, root + 18, root + 23], when, dur * 7.6, 0.088, 2650, -0.18);
        playCelloPadNote(ctx, dest, root, when, dur * 7.6, 0.115);
      }
      if (s % 16 === 0) {
        playFrenchHornChord(ctx, dest, [50, 56, 62], when, dur * 6.2, 0.12, 0.28);
      } else if (s % 16 === 12) {
        playFrenchHornChord(ctx, dest, [51, 58, 63], when, dur * 4.4, 0.11, -0.28);
      }
      if (s === 28 || s === 60) {
        playTimpaniRoll(ctx, dest, 33, when, dur * 3.8, 0.28, -0.26);
        playCymbalSwell(ctx, dest, when, dur * 3.8, 0.082, 0.34);
      }
      const celestaHits: Record<number, number> = { 0: 74, 6: 75, 14: 80, 16: 74, 22: 81, 30: 75 };
      if (celestaHits[s32] !== undefined) {
        playCelestaNote(ctx, dest, celestaHits[s32], when, dur * 1.6, 0.07);
        playSoloViolinNote(ctx, dest, celestaHits[s32], when, dur * 2.2, 0.095, -0.46);
      }
      if (step8 === 2 || step8 === 5) {
        const pianoTop = bar4 % 2 === 0 ? 63 : 62;
        playFeltPianoNote(ctx, dest, pianoTop, when, dur * 1.15, 0.095);
        playFeltPianoNote(ctx, dest, pianoTop + 6, when + 0.015, dur * 1.1, 0.075);
      }
      if (step8 === 0 && (inVar || inClimax)) {
        playTromboneStab(ctx, dest, [38, 44, 50], when, dur * 5.4, inClimax ? 0.12 : 0.092, 0.34);
        playTremoloStrings(ctx, dest, [62, 65, 68], when, dur * 6.2, inClimax ? 0.05 : 0.036, -0.34);
      }
      if (inClimax && s % 16 === 0) {
        playChoirPadChord(ctx, dest, [50, 56, 62], when, dur * 7.5, 0.064, 'ah', 0.08);
        playTubularBellNote(ctx, dest, 62, when, 3.4, 0.078, 0.42);
      }
      if ((inVar || inClimax) && (s32 === 12 || s32 === 28)) {
        playOrchestralSnareRoll(ctx, dest, when, dur * 3.2, 0.084, -0.2);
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
    bgmStep = (bgmStep + 1) % 128;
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
  const wasPlaying = bgmSchedulerTimer !== null;
  activeBgmTrack = trackId;
  bgmStep = 0;
  if (audioCtx) {
    const now = audioCtx.currentTime;
    // Brief velvet dip-and-swell so transitions between prologue cues feel cinematic rather than abrupt
    if (wasPlaying && musicMasterGain && !settings.muted && settings.music > 0.001) {
      const target = settings.music * 0.46;
      try {
        musicMasterGain.gain.cancelScheduledValues(now);
        musicMasterGain.gain.setTargetAtTime(target * 0.16, now, 0.06);
        musicMasterGain.gain.setTargetAtTime(target, now + 0.14, 0.24);
      } catch {
        // ignore audio param restrictions
      }
    }
    applyTrackRainProfile(trackId, 0.48);
    bgmNextBeatAt = now + (wasPlaying ? 0.14 : 0.06);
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
    if (clocktowerEchoTimer !== null) {
      window.clearInterval(clocktowerEchoTimer);
      clocktowerEchoTimer = null;
    }
    applyLiveAmbienceGain(0.2);
    return;
  }

  const ctx = getCtx();
  if (!ctx) return;

  try {
    if (!rainSourceNode) {
      const src = ctx.createBufferSource();
      src.buffer = createStereoRainBuffer(ctx, 4.2, false);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900 + rainIntensity * 750;
      filter.Q.value = 0.58;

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

    ensureHarborWavesAmbience(ctx);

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

    if (clocktowerEchoTimer === null && typeof window !== 'undefined') {
      clocktowerEchoTimer = window.setInterval(() => {
        if (!ambienceActive || settings.muted || settings.clocktowerChimes <= 0.01) return;
        playDistantClocktowerEcho();
      }, 62000);
    }

    ensureTramRumbleBus(ctx);

    if (cellarDripTimer === null && typeof window !== 'undefined') {
      cellarDripTimer = window.setInterval(() => {
        if (!ambienceActive || settings.muted || !spatialInCellar || settings.ambientRain <= 0.05) {
          return;
        }
        if (Math.random() < 0.72) playCellarWaterDrip();
      }, 3600);
    }

    if (!settings.muted && settings.music > 0.001 && bgmSchedulerTimer === null) {
      startBgmSequencer(settings.bgmAutoSwitch ? desiredAutoTrack : settings.manualBgmTrack);
    }

    updateAmbienceWeather(rainIntensity);
  } catch {
    // ignore Web Audio restrictions
  }
}

function ensureTramRumbleBus(ctx: AudioContext): void {
  if (tramRumbleSource || tramRumbleGain) return;
  try {
    const src = ctx.createBufferSource();
    src.buffer = createStereoRainBuffer(ctx, 4.6, false);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 135;
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    tramRumbleSource = src;
    tramRumbleFilter = filter;
    tramRumbleGain = gain;
  } catch {
    // ignore
  }
}

function playCellarWaterDrip(): void {
  if (settings.muted || settings.ambientRain <= 0.05) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime;
    const baseFreq = 1120 + Math.random() * 520;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.76, t0);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, t0 + 0.055);
    const amp = 0.022 * settings.ambientRain;
    g.gain.setValueAtTime(0.0003, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.14);
    osc.connect(g);
    connectPanned(ctx, g, ctx.destination, (Math.random() - 0.5) * 1.1);
    osc.start(t0);
    osc.stop(t0 + 0.16);
  } catch {
    // ignore
  }
}

export interface SpatialAmbienceInput {
  rainIntensity: number;
  harborProximity: number;
  inCellar: boolean;
  tramProximity: number;
  tramSpeed: number;
}

export function updateSpatialAmbience(input: SpatialAmbienceInput): void {
  currentRainIntensity = Math.max(0.05, Math.min(1, input.rainIntensity));
  spatialHarborProx = Math.max(0, Math.min(1, input.harborProximity));
  spatialInCellar = input.inCellar;
  spatialTramProx = Math.max(0, Math.min(1, input.tramProximity));
  spatialTramSpeed = Math.max(0, input.tramSpeed);

  if (!audioCtx || settings.muted || !ambienceActive) return;
  const now = audioCtx.currentTime;
  if (rainFilterNode) {
    const targetHz = spatialInCellar
      ? 380 + currentRainIntensity * 170
      : 850 + currentRainIntensity * 880;
    rainFilterNode.frequency.setTargetAtTime(targetHz, now, 0.45);
  }
  if (musicRainSheetFilter) {
    const profile = TRACK_RAIN_PROFILES[activeBgmTrack] ?? TRACK_RAIN_PROFILES.rainy_title;
    const hz = spatialInCellar ? Math.min(540, profile.filterHz * 0.48) : profile.filterHz;
    musicRainSheetFilter.frequency.setTargetAtTime(hz, now, 0.45);
  }
  applyLiveAmbienceGain(0.42);
}

export function updateAmbienceWeather(rainIntensity: number): void {
  currentRainIntensity = rainIntensity;
  if (!audioCtx || settings.muted || !ambienceActive) return;
  const now = audioCtx.currentTime;
  if (rainFilterNode) {
    const targetHz = spatialInCellar
      ? 380 + rainIntensity * 170
      : 850 + rainIntensity * 850;
    rainFilterNode.frequency.setTargetAtTime(targetHz, now, 0.45);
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

/** Audition rolling harbor surf & receding pier foam hiss */
export function previewHarborWaves(): void {
  if (settings.muted || settings.harborWaves <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const duration = 2.6;
    const src = ctx.createBufferSource();
    src.buffer = createStereoRainBuffer(ctx, duration, false);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, now);
    lp.frequency.linearRampToValueAtTime(480, now + 0.95);
    lp.frequency.exponentialRampToValueAtTime(185, now + duration);
    lp.Q.value = 1.1;

    const gain = ctx.createGain();
    const peak = 0.145 * settings.harborWaves;
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.05);

    // Subtle sea mist foam shimmer right after wave crest
    const foamSrc = ctx.createBufferSource();
    foamSrc.buffer = createStereoRainBuffer(ctx, 1.9, false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now + 0.65);
    bp.Q.value = 0.7;
    const fGain = ctx.createGain();
    fGain.gain.setValueAtTime(0.0001, now);
    fGain.gain.linearRampToValueAtTime(0.036 * settings.harborWaves, now + 1.1);
    fGain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
    foamSrc.connect(bp);
    bp.connect(fGain);
    fGain.connect(ctx.destination);
    foamSrc.start(now + 0.45);
    foamSrc.stop(now + duration + 0.05);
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

function playClocktowerBellStrike(
  ctx: AudioContext,
  when: number,
  volScale: number,
  distanceMuffleHz: number,
  pitchMult = 1.0
): void {
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(distanceMuffleHz, when);
  lp.Q.value = 0.85;
  lp.connect(ctx.destination);

  const partials = [
    { freq: 110 * pitchMult, amp: 0.08, dur: 3.4 },
    { freq: 220 * pitchMult, amp: 0.042, dur: 2.5 },
    { freq: 261.63 * pitchMult, amp: 0.026, dur: 2.0 },
    { freq: 329.63 * pitchMult, amp: 0.02, dur: 1.65 },
    { freq: 440 * pitchMult, amp: 0.011, dur: 1.15 },
  ];
  partials.forEach(({ freq, amp, dur }) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.0004, when);
    g.gain.linearRampToValueAtTime(amp * volScale, when + 0.032);
    g.gain.exponentialRampToValueAtTime(0.0004, when + dur);
    osc.connect(g);
    g.connect(lp);
    osc.start(when);
    osc.stop(when + dur + 0.08);
  });
}

/** Subtle ambient distant clocktower toll echoing through fog */
function playDistantClocktowerEcho(): void {
  if (settings.muted || settings.clocktowerChimes <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.clocktowerChimes * 0.42;
    const now = ctx.currentTime;
    playClocktowerBellStrike(ctx, now, vol, 560, 0.94);
    playClocktowerBellStrike(ctx, now + 2.35, vol * 0.58, 420, 0.94);
  } catch {
    // ignore
  }
}

/** Deep bronze harbor Fogbell chime when crossing into a new nocturnal time phase */
export function playFogbellChime() {
  if (settings.muted || settings.clocktowerChimes <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.clocktowerChimes;
    const now = ctx.currentTime;
    playClocktowerBellStrike(ctx, now, vol, 1400, 1.0);
  } catch {
    // ignore
  }
}

/** Audition distant Fogbell clocktower chime (double toll echoing across town) */
export function previewClocktowerChime(): void {
  if (settings.muted || settings.clocktowerChimes <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.clocktowerChimes;
    const now = ctx.currentTime;
    playClocktowerBellStrike(ctx, now, vol * 0.92, 920, 1.0);
    playClocktowerBellStrike(ctx, now + 1.45, vol * 0.52, 540, 0.89);
  } catch {
    // ignore
  }
}

/** Gentle vintage 1940s streetcar brass foot-bell double-ding (proximity-scaled) */
export function playTramBellDing(proximity = 0.75): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const p = Math.max(0.15, Math.min(1, proximity));
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks * p * 0.42;
    const now = ctx.currentTime;
    const ring = (offsetSec: number) => {
      const t0 = now + offsetSec;
      const partials = [
        { freq: 988, amp: 0.09, dur: 0.85 },
        { freq: 2046, amp: 0.045, dur: 0.52 },
        { freq: 3110, amp: 0.02, dur: 0.3 },
      ];
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600 + p * 1800, t0);
      lp.connect(ctx.destination);
      for (const { freq, amp, dur } of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0004, t0);
        g.gain.linearRampToValueAtTime(amp * vol, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0003, t0 + dur);
        osc.connect(g);
        g.connect(lp);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
      }
    };
    ring(0);
    ring(0.24);
  } catch {
    // ignore
  }
}

export type FootstepSurface = 'wood' | 'stone' | 'puddle' | 'grate' | 'mud' | 'carpet';

/** Surface-aware 1940s wet street footsteps (cobblestone, pier timber, puddle splash, iron tram rail, mud, carpet). */
export function playFootstep(surface: FootstepSurface = 'stone', bypassThrottle = false) {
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
    const baseFreq =
      surface === 'wood'
        ? 118
        : surface === 'carpet'
        ? 78
        : surface === 'mud'
        ? 92
        : surface === 'grate'
        ? 210
        : surface === 'puddle'
        ? 148
        : 165;
    const jitter = (Math.random() - 0.5) * 26;
    const peakGain =
      surface === 'carpet'
        ? 0.018
        : surface === 'mud'
        ? 0.026
        : surface === 'puddle'
        ? 0.028
        : 0.032;
    osc.frequency.setValueAtTime(baseFreq + jitter, now);
    osc.frequency.exponentialRampToValueAtTime(surface === 'grate' ? 88 : 48, now + 0.062);
    g.gain.setValueAtTime(peakGain * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + (surface === 'mud' ? 0.092 : 0.068));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (surface === 'mud' ? 0.1 : 0.075));

    if (surface === 'puddle') {
      // Crisp bright water splash burst + airy droplet hiss
      playBrushTick(ctx, ctx.destination, now + 0.004, 0.036 * vol, 2600 + Math.random() * 520);
      playBrushTick(ctx, ctx.destination, now + 0.032, 0.022 * vol, 3600 + Math.random() * 680);
    } else if (surface === 'grate') {
      // Subtle iron rail / cast-iron street grate metallic ping
      const ring = ctx.createOscillator();
      const rg = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(760 + Math.random() * 140, now);
      ring.frequency.exponentialRampToValueAtTime(690, now + 0.09);
      rg.gain.setValueAtTime(0.014 * vol, now);
      rg.gain.exponentialRampToValueAtTime(0.0003, now + 0.095);
      ring.connect(rg);
      rg.connect(ctx.destination);
      ring.start(now);
      ring.stop(now + 0.1);
      playBrushTick(ctx, ctx.destination, now + 0.005, 0.018 * vol, 2850);
    } else if (surface === 'mud') {
      playBrushTick(ctx, ctx.destination, now + 0.012, 0.018 * vol, 620);
    } else if (surface === 'carpet') {
      playBrushTick(ctx, ctx.destination, now + 0.008, 0.008 * vol, 480);
    } else {
      // Subtle wet cobblestone grit / hollow timber creak tail
      playBrushTick(ctx, ctx.destination, now + 0.006, 0.016 * vol, surface === 'wood' ? 950 : 1950);
    }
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
    // Subtle light brass ledger-stamp press for tactile clue check-in
    const press = ctx.createOscillator();
    const pg = ctx.createGain();
    press.type = 'sine';
    press.frequency.setValueAtTime(168, now);
    press.frequency.exponentialRampToValueAtTime(64, now + 0.09);
    pg.gain.setValueAtTime(0.0004, now);
    pg.gain.linearRampToValueAtTime(0.085 * vol, now + 0.006);
    pg.gain.exponentialRampToValueAtTime(0.0004, now + 0.11);
    press.connect(pg);
    pg.connect(ctx.destination);
    press.start(now);
    press.stop(now + 0.12);
    playBrushTick(ctx, ctx.destination, now + 0.018, 0.026 * vol, 1950);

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
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.15);
    thudGain.gain.setValueAtTime(0.14 * vol, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.19);

    // Warm wax-press resistance crunch (short tactile noise burst)
    const wLen = Math.floor(ctx.sampleRate * 0.068);
    const wBuf = ctx.createBuffer(1, wLen, ctx.sampleRate);
    const wData = wBuf.getChannelData(0);
    for (let i = 0; i < wLen; i++) {
      wData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / wLen, 1.9);
    }
    const wSrc = ctx.createBufferSource();
    wSrc.buffer = wBuf;
    const wFilter = ctx.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.setValueAtTime(820, now);
    wFilter.frequency.exponentialRampToValueAtTime(340, now + 0.065);
    wFilter.Q.setValueAtTime(2.0, now);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.095 * vol, now);
    wGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.068);
    wSrc.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(ctx.destination);
    wSrc.start(now);

    // Brass clasp lock-in tick
    playBrushTick(ctx, ctx.destination, now, 0.03 * vol, 1400);
    playBrushTick(ctx, ctx.destination, now + 0.048, 0.038 * vol, 2650);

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

/** Tactile 1948 brass signet wax-seal stamp + mechanical metal clasp lock for SkillArchive unlocks */
export function playWaxSealClasp(tier: 'combat' | 'chaos' | 'privilege' = 'combat'): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;

    // 1. Heavy mahogany-handled signet thud hitting thick ledger paper
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    const startHz = tier === 'chaos' ? 142 : tier === 'privilege' ? 132 : 156;
    thud.frequency.setValueAtTime(startHz, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    thudGain.gain.setValueAtTime(0.0005, now);
    thudGain.gain.linearRampToValueAtTime(0.18 * vol, now + 0.008);
    thudGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.19);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.21);

    // Sub-harmonic body knock for physical desk weight
    const knock = ctx.createOscillator();
    const knockGain = ctx.createGain();
    knock.type = 'triangle';
    knock.frequency.setValueAtTime(92, now);
    knock.frequency.exponentialRampToValueAtTime(34, now + 0.1);
    knockGain.gain.setValueAtTime(0.11 * vol, now);
    knockGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
    knock.connect(knockGain);
    knockGain.connect(ctx.destination);
    knock.start(now);
    knock.stop(now + 0.12);

    // 2. Warm wax-press resistance crunch (filtered noise transient)
    const bufLen = Math.floor(ctx.sampleRate * 0.085);
    const waxBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = waxBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.pow(1 - i / bufLen, 1.85);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const waxSrc = ctx.createBufferSource();
    waxSrc.buffer = waxBuf;
    const waxFilter = ctx.createBiquadFilter();
    waxFilter.type = 'bandpass';
    waxFilter.frequency.setValueAtTime(760, now);
    waxFilter.frequency.exponentialRampToValueAtTime(310, now + 0.08);
    waxFilter.Q.setValueAtTime(2.2, now);
    const waxGain = ctx.createGain();
    waxGain.gain.setValueAtTime(0.13 * vol, now);
    waxGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.085);
    waxSrc.connect(waxFilter);
    waxFilter.connect(waxGain);
    waxGain.connect(ctx.destination);
    waxSrc.start(now);

    // 3. Double antique brass clasp click ("ka-chk" permanent lock-in)
    const triggerClaspHit = (offset: number, gainScale: number, pitchMult: number) => {
      const t = now + offset;
      const partials = [1420 * pitchMult, 2340 * pitchMult, 3490 * pitchMult];
      partials.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.055);
        const peak = (0.045 - idx * 0.011) * gainScale * vol;
        g.gain.setValueAtTime(0.0004, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0004, t + (idx === 0 ? 0.09 : 0.055));
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.1);
      });
      playBrushTick(ctx, ctx.destination, t, 0.042 * gainScale * vol, 2650 * pitchMult);
    };

    triggerClaspHit(0.028, 0.85, 0.96);
    triggerClaspHit(0.072, 1.15, 1.08);

    // 4. Dignified bronze die resonance tail tuned by node category
    const bellNotes =
      tier === 'privilege'
        ? [392, 493.88, 587.33, 783.99]
        : tier === 'chaos'
        ? [293.66, 440, 523.25]
        : [440, 659.25, 880];
    bellNotes.forEach((freq, idx) => {
      const t = now + 0.088 + idx * 0.042;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0004, t);
      g.gain.linearRampToValueAtTime((tier === 'privilege' ? 0.032 : 0.028) * vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, t + 0.62 + idx * 0.08);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.72 + idx * 0.08);
    });

    // 5. Subtle settling paper tick as ledger absorbs the impact
    playBrushTick(ctx, ctx.destination, now + 0.14, 0.022 * vol, 1280);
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

/** Exclusive heavy shatter + brass harmonic chime for ×2 weakpoint/vulnerable strikes */
export function playWeakpointStrike(): void {
  if (settings.muted || settings.uiClicks <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const vol = settings.uiClicks;
    const now = ctx.currentTime;

    // 1. Deep sub-bass body punch
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(210, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    bodyGain.gain.setValueAtTime(0.18 * vol, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.26);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.28);

    // 2. Crisp brass/whip impact snap (bandpass noise burst)
    const snapLen = Math.floor(ctx.sampleRate * 0.09);
    const snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
    const snapData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapLen; i++) {
      const env = Math.pow(1 - i / snapLen, 2.4);
      snapData[i] = (Math.random() * 2 - 1) * env;
    }
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = snapBuf;
    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(2350, now);
    snapFilter.Q.setValueAtTime(1.6, now);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.16 * vol, now);
    snapGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
    snapSrc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(ctx.destination);
    snapSrc.start(now);

    // 3. Staggered brass-bell harmonic glint (D5 -> A5 -> D6)
    const freqs = [587.33, 880, 1174.66];
    freqs.forEach((freq, idx) => {
      const start = now + 0.015 + idx * 0.022;
      const chime = ctx.createOscillator();
      const cg = ctx.createGain();
      chime.type = idx === 0 ? 'sine' : 'triangle';
      chime.frequency.setValueAtTime(freq, start);
      chime.frequency.exponentialRampToValueAtTime(freq * 0.992, start + 0.32);
      cg.gain.setValueAtTime((idx === 0 ? 0.075 : 0.048) * vol, start);
      cg.gain.exponentialRampToValueAtTime(0.0004, start + 0.36);
      chime.connect(cg);
      cg.connect(ctx.destination);
      chime.start(start);
      chime.stop(start + 0.38);
    });

    playBrushTick(ctx, ctx.destination, now, 0.065 * vol, 1650);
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

/** Tactile wooden door latch, staircase creak, or damp stone basement descent sound */
export function playDoorTransition(kind: 'door' | 'stairs' | 'cellar' = 'door'): void {
  if (settings.muted || settings.footsteps <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const vol = Math.max(0.2, settings.footsteps);
    if (kind === 'stairs') {
      [0, 0.14, 0.28].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(108 + i * 16, now + offset);
        osc.frequency.exponentialRampToValueAtTime(54, now + offset + 0.08);
        g.gain.setValueAtTime(0.042 * vol, now + offset);
        g.gain.exponentialRampToValueAtTime(0.0004, now + offset + 0.09);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.1);
      });
    } else if (kind === 'cellar') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now);
      lp.frequency.exponentialRampToValueAtTime(110, now + 0.34);
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.34);
      g.gain.setValueAtTime(0.055 * vol, now);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.36);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
      playBrushTick(ctx, ctx.destination, now + 0.04, 0.024 * vol, 720);
    } else {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(112, now + 0.14);
      g.gain.setValueAtTime(0.04 * vol, now);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
      playBrushTick(ctx, ctx.destination, now + 0.015, 0.02 * vol, 1450);
    }
  } catch {
    // ignore
  }
}
