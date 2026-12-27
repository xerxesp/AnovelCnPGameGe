import React, { useRef, useState } from 'react';
import {
  CloudRain,
  Disc3,
  Footprints,
  MousePointerClick,
  Music2,
  Play,
  Power,
  Radio,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BGM_TRACKS,
  DEFAULT_AUDIO_SETTINGS,
  TRACK_RAIN_PROFILES,
  getActiveBgmTrack,
  playBranchSpawned,
  playClueAcquired,
  playContradictionAlert,
  playDistrictGate,
  playStampVerify,
  playTruthUnlocked,
  previewAmbientRain,
  previewBgmTrack,
  previewFootstep,
  previewUiClick,
  type AudioSettings,
  type BgmTrackId,
} from '../utils/sound';

interface AudioSettingsModalProps {
  settings: AudioSettings;
  onChange: (patch: Partial<AudioSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

type ChannelKey = 'ambientRain' | 'music' | 'footsteps' | 'uiClicks';

interface ChannelDef {
  key: ChannelKey;
  code: string;
  label: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  onPreview: () => void;
}

const CHANNELS: ChannelDef[] = [
  {
    key: 'music',
    code: '轨一',
    label: '背景配乐',
    subtitle: '配乐',
    description: '随序幕、街区与战斗切换的交响管弦乐与立体声雨声混音',
    icon: Music2,
    onPreview: () => previewBgmTrack(getActiveBgmTrack()),
  },
  {
    key: 'ambientRain',
    code: '轨二',
    label: '环境夜雨',
    subtitle: '环境',
    description: '雾钟镇持续夜雨、港口低频雾鸣与时序切换铜钟声',
    icon: CloudRain,
    onPreview: previewAmbientRain,
  },
  {
    key: 'footsteps',
    code: '轨三',
    label: '脚步声',
    subtitle: '行走',
    description: '人物在湿润石板路与码头木栈道移动时的踏步声',
    icon: Footprints,
    onPreview: previewFootstep,
  },
  {
    key: 'uiClicks',
    code: '轨四',
    label: '交互拟音',
    subtitle: '拟音',
    description: '线索收录、案卷解锁、火漆印章、骰子检定、翻页与抵牾警报',
    icon: MousePointerClick,
    onPreview: previewUiClick,
  },
];

interface AudioPreset {
  id: string;
  code: string;
  label: string;
  values: Pick<AudioSettings, 'ambientRain' | 'music' | 'footsteps' | 'uiClicks'>;
}

const PRESETS: AudioPreset[] = [
  {
    id: 'balanced',
    code: 'I',
    label: '均衡默认',
    values: {
      ambientRain: DEFAULT_AUDIO_SETTINGS.ambientRain,
      music: DEFAULT_AUDIO_SETTINGS.music,
      footsteps: DEFAULT_AUDIO_SETTINGS.footsteps,
      uiClicks: DEFAULT_AUDIO_SETTINGS.uiClicks,
    },
  },
  {
    id: 'gramophone',
    code: 'II',
    label: '留声机叙事',
    values: { ambientRain: 0.45, music: 0.95, footsteps: 0.55, uiClicks: 0.8 },
  },
  {
    id: 'rain-immersive',
    code: 'III',
    label: '夜雨沉浸',
    values: { ambientRain: 1, music: 0.4, footsteps: 0.65, uiClicks: 0.55 },
  },
  {
    id: 'quiet-deduction',
    code: 'IV',
    label: '静谧推演',
    values: { ambientRain: 0.25, music: 0.35, footsteps: 0.35, uiClicks: 0.9 },
  },
];

const SFX_AUDITION_BUTTONS: { label: string; desc: string; fn: () => void }[] = [
  { label: '线索收录', desc: '翻页与打字机叮响', fn: playClueAcquired },
  { label: '案卷挂板', desc: '低音钢琴与铜管刺音', fn: playTruthUnlocked },
  { label: '火漆核验', desc: '印章落槌与和弦', fn: () => playStampVerify('extended') },
  { label: '新卷派生', desc: '八音盒琶音回响', fn: playBranchSpawned },
  { label: '铁闸开启', desc: '门闩与铁门吱呀', fn: playDistrictGate },
  { label: '逻辑抵牾', desc: '小二度悬疑警示', fn: playContradictionAlert },
];

/** Engraved 1940s Analog VU Meter Needle Gauge */
const AnalogVuMeter: React.FC<{ pct: number; muted: boolean }> = ({ pct, muted }) => {
  const effectivePct = muted ? 0 : pct;
  const angleDeg = -52 + (effectivePct / 100) * 100;
  const cx = 60;
  const cy = 54;
  const r = 36;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const nx = cx + r * Math.cos(rad);
  const ny = cy + r * Math.sin(rad);

  return (
    <div className="relative bg-[#efe4c8] border-2 border-[#191714] shadow-[inset_0_2px_10px_rgba(48,34,14,0.32)] px-2 pt-2 pb-1">
      <svg viewBox="0 0 120 62" className="w-full h-[50px] block select-none" aria-hidden="true">
        <path d="M 22 48 A 42 42 0 0 1 84 20" fill="none" stroke="#4b4236" strokeWidth="2.2" />
        <path d="M 85 21 A 42 42 0 0 1 98 48" fill="none" stroke="#8c2e26" strokeWidth="3" />
        {[-52, -32, -12, 8, 28, 48].map((deg, idx) => {
          const tRad = ((deg - 90) * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={cx + 31 * Math.cos(tRad)}
              y1={cy + 31 * Math.sin(tRad)}
              x2={cx + 38 * Math.cos(tRad)}
              y2={cy + 38 * Math.sin(tRad)}
              stroke={idx >= 4 ? '#8c2e26' : '#3a3329'}
              strokeWidth={idx % 2 === 0 ? '1.6' : '1'}
            />
          );
        })}
        <text x="16" y="55" className="fill-[#5e5445] text-[7px] font-mono-num">
          -20
        </text>
        <text x="60" y="13" textAnchor="middle" className="fill-[#5e5445] text-[7px] font-mono-num font-bold">
          VU
        </text>
        <text x="103" y="55" textAnchor="end" className="fill-[#8c2e26] text-[7px] font-mono-num font-bold">
          +3
        </text>
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke={muted || pct === 0 ? '#6e6454' : '#8c2e26'}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="4.5" fill="#191714" stroke="#c59b45" strokeWidth="1.4" />
      </svg>
      <span className="absolute top-1 left-1 w-1.5 h-1.5 bg-[#a37528] border border-[#191714]" aria-hidden="true" />
      <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#a37528] border border-[#191714]" aria-hidden="true" />
    </div>
  );
};

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  settings,
  onChange,
  onReset,
  onClose,
}) => {
  const [auditionTrack, setAuditionTrack] = useState<BgmTrackId>(() => getActiveBgmTrack());

  const lastNonZeroRef = useRef<Record<ChannelKey, number>>({
    ambientRain: settings.ambientRain > 0 ? settings.ambientRain : DEFAULT_AUDIO_SETTINGS.ambientRain,
    music: settings.music > 0 ? settings.music : DEFAULT_AUDIO_SETTINGS.music,
    footsteps: settings.footsteps > 0 ? settings.footsteps : DEFAULT_AUDIO_SETTINGS.footsteps,
    uiClicks: settings.uiClicks > 0 ? settings.uiClicks : DEFAULT_AUDIO_SETTINGS.uiClicks,
  });

  const lastRainMixRef = useRef<number>(
    settings.musicRainMix > 0 ? settings.musicRainMix : DEFAULT_AUDIO_SETTINGS.musicRainMix,
  );

  const rainMixPct = Math.round(settings.musicRainMix * 100);
  const rainMixSilent = settings.muted || rainMixPct === 0 || settings.music <= 0;
  const activeRainProfile = TRACK_RAIN_PROFILES[auditionTrack];

  const handleRainMixChange = (rawPercent: number) => {
    const normalized = Math.max(0, Math.min(1, Math.round(rawPercent) / 100));
    if (normalized > 0) {
      lastRainMixRef.current = normalized;
    }
    onChange({
      musicRainMix: normalized,
      ...(settings.muted && normalized > 0 ? { muted: false } : {}),
    });
  };

  const handleToggleRainMix = () => {
    if (settings.musicRainMix > 0) {
      lastRainMixRef.current = settings.musicRainMix;
      onChange({ musicRainMix: 0 });
    } else {
      onChange({
        musicRainMix: lastRainMixRef.current || DEFAULT_AUDIO_SETTINGS.musicRainMix,
        muted: false,
      });
    }
  };

  const handleSliderChange = (key: ChannelKey, rawPercent: number) => {
    const normalized = Math.max(0, Math.min(1, Math.round(rawPercent) / 100));
    if (normalized > 0) {
      lastNonZeroRef.current[key] = normalized;
    }
    onChange({
      [key]: normalized,
      ...(settings.muted && normalized > 0 ? { muted: false } : {}),
    });
  };

  const handleToggleChannelMute = (key: ChannelKey) => {
    const current = settings[key];
    if (current > 0) {
      lastNonZeroRef.current[key] = current;
      onChange({ [key]: 0 });
    } else {
      const restore = lastNonZeroRef.current[key] || 0.72;
      onChange({ [key]: restore, muted: false });
      if (key === 'uiClicks') {
        window.setTimeout(() => previewUiClick(), 20);
      } else if (key === 'footsteps') {
        window.setTimeout(() => previewFootstep(), 20);
      } else if (key === 'music') {
        window.setTimeout(() => previewBgmTrack(auditionTrack), 20);
      } else {
        window.setTimeout(() => previewAmbientRain(), 20);
      }
    }
  };

  const isPresetActive = (preset: AudioPreset) =>
    !settings.muted &&
    Math.round(settings.ambientRain * 100) === Math.round(preset.values.ambientRain * 100) &&
    Math.round(settings.music * 100) === Math.round(preset.values.music * 100) &&
    Math.round(settings.footsteps * 100) === Math.round(preset.values.footsteps * 100) &&
    Math.round(settings.uiClicks * 100) === Math.round(preset.values.uiClicks * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#100e0b]/85 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92vh] bakelite-console border border-[#c59b45]/50 shadow-[0_22px_58px_rgba(0,0,0,0.75)] text-[#f1e7d2] flex flex-col overflow-hidden animate-fade-slide">
        {/* Clean Broadsheet Broadcast Header */}
        <div className="shrink-0 broadsheet-masthead px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 shrink-0 bg-[#251f19] border border-[#c59b45]/50 flex items-center justify-center text-[#dfb868]">
              {settings.muted ? (
                <VolumeX className="w-5 h-5 text-[#ef8e85]" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="audio-settings-title"
                className="font-display text-xl font-bold tracking-wide truncate text-[#f6eedb]"
              >
                音频与留声机
              </h2>
              <p className="text-xs font-medium tracking-[0.06em] leading-[1.45] text-[#c4b89f] truncate">
                独立调节配乐、夜雨环境、脚步与界面拟音音量
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭音频设置"
            className="px-2.5 py-1.5 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/35 text-[#e6dac3] hover:bg-[#8c2e26] hover:border-[#dfb868] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>关闭</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          {/* Top Instrument Switchboard: Master Knife-Switch + Etched Preset Selector Strip */}
          <div className="px-5 sm:px-6 py-3 bg-[#201b15] border-b border-[#c59b45]/30 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !settings.muted;
                  onChange({ muted: nextMuted });
                  if (!nextMuted) {
                    window.setTimeout(() => previewUiClick(), 25);
                  }
                }}
                className={`min-h-9 px-3.5 py-1.5 text-xs font-bold border-2 transition-all cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  settings.muted
                    ? 'vermilion-ribbon border-[#f1e7d2]/60'
                    : 'bg-[#2b5941] text-[#f5eedc] border-[#d9b66c] shadow-[0_0_12px_rgba(43,89,65,0.45)]'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>{settings.muted ? '已切断总输出 · 点击恢复' : '总母线导通 · 点击静音'}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-mono-num tracking-wider text-[#c59b45] uppercase mr-1">
                PRESET:
              </span>
              {PRESETS.map((preset) => {
                const active = isPresetActive(preset);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onChange({ ...preset.values, muted: false });
                      window.setTimeout(() => previewUiClick(), 20);
                    }}
                    className={`min-h-8 px-2.5 py-1 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                      active
                        ? 'bg-[#e8dcc2] text-[#191714] border-[#f5eedc] shadow-[2px_2px_0_#8c2e26]'
                        : 'bg-[#171410] text-[#cfc5b2] border-[#574c3d] hover:border-[#c59b45] hover:text-[#f5eedc]'
                    }`}
                  >
                    <span className="font-mono-num text-[10px] opacity-75">{preset.code}.</span>
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Side-by-Side Sculpted Studio Channel Strips */}
          <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x lg:divide-[#c59b45]/25">
            {CHANNELS.map((ch) => {
              const Icon = ch.icon;
              const pct = Math.round(settings[ch.key] * 100);
              const effectivelySilent = settings.muted || pct === 0;
              const sliderId = `audio-slider-${ch.key}`;

              return (
                <section
                  key={ch.key}
                  className="lg:px-3.5 first:lg:pl-0 last:lg:pr-0 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono-num text-[#c59b45]">
                      <span className="tracking-widest font-bold">{ch.code}</span>
                      <span>{ch.subtitle}</span>
                    </div>

                    <AnalogVuMeter pct={pct} muted={settings.muted} />

                    <div className="flex items-baseline justify-between gap-1.5 pt-0.5">
                      <label
                        htmlFor={sliderId}
                        className="font-display text-sm font-bold text-[#f5eedc] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#d9b66c] shrink-0" />
                        <span>{ch.label}</span>
                      </label>
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          effectivelySilent ? 'text-[#8c7e68]' : 'text-[#f3d48a]'
                        }`}
                      >
                        {settings.muted ? 'MUTED' : `${pct}%`}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#b8ae99] leading-relaxed min-h-[34px]">
                      {ch.description}
                    </p>
                  </div>

                  <div className="bg-[#120f0c] border border-[#524637] p-2.5 space-y-2 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
                    <input
                      id={sliderId}
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={pct}
                      disabled={settings.muted}
                      onChange={(e) => handleSliderChange(ch.key, Number(e.target.value))}
                      onMouseUp={() => {
                        if (!settings.muted && pct > 0 && ch.key !== 'ambientRain') {
                          ch.onPreview();
                        }
                      }}
                      className="audio-range w-full"
                    />

                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleToggleChannelMute(ch.key)}
                        className={`flex-1 py-1 text-[11px] font-bold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                          effectivelySilent
                            ? 'bg-[#2a1917] border-[#8c2e26] text-[#ef9b92]'
                            : 'bg-[#251f19] border-[#6e5f4a] text-[#e8dcc2] hover:border-[#c59b45]'
                        }`}
                      >
                        {effectivelySilent ? (
                          <>
                            <VolumeX className="w-3 h-3" />
                            <span>关闭</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3 text-[#98d6b3]" />
                            <span>开启</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={effectivelySilent}
                        onClick={ch.onPreview}
                        className="px-2 py-1 text-[11px] font-bold border border-[#c59b45]/60 bg-[#262018] text-[#f3d48a] hover:bg-[#8c2e26] hover:text-[#faf3e3] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" />
                        <span>试听</span>
                      </button>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Dedicated Sub-Fader Strip: Symphonic Music Rain Mix */}
          <div className="mx-5 sm:mx-6 mb-5 bg-[#1b1611] border border-[#c59b45]/40 px-4 py-3 shadow-[inset_0_2px_10px_rgba(0,0,0,0.45)] flex flex-col md:flex-row md:items-center gap-3 md:gap-5">
            <div className="flex items-center gap-2.5 md:w-[270px] shrink-0 min-w-0">
              <div className="w-8 h-8 shrink-0 bg-[#14100d] border border-[#c59b45]/45 flex items-center justify-center text-[#98d6b3]">
                <CloudRain className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="audio-slider-musicRainMix"
                    className="font-display text-xs sm:text-sm font-bold text-[#f5eedc] whitespace-nowrap cursor-pointer"
                  >
                    配乐环境雨声混音
                  </label>
                  <span
                    className={`font-mono-num text-[11px] font-bold shrink-0 ${
                      rainMixSilent ? 'text-[#8c7e68]' : 'text-[#f3d48a]'
                    }`}
                  >
                    {settings.muted ? 'MUTED' : `${rainMixPct}%`}
                  </span>
                </div>
                <p
                  className="text-[11px] text-[#b8ae99] truncate"
                  title={activeRainProfile?.label ?? ''}
                >
                  当前曲目声场：{activeRainProfile?.label ?? '雾钟夜雨'}
                </p>
              </div>
            </div>

            <div className="flex-1 flex items-center gap-3 min-w-0 bg-[#120f0c] border border-[#524637] px-3 py-2 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
              <input
                id="audio-slider-musicRainMix"
                type="range"
                min={0}
                max={100}
                step={1}
                value={rainMixPct}
                disabled={settings.muted}
                onChange={(e) => handleRainMixChange(Number(e.target.value))}
                className="audio-range w-full"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleRainMix}
                className={`px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                  settings.muted || rainMixPct === 0
                    ? 'bg-[#2a1917] border-[#8c2e26] text-[#ef9b92]'
                    : 'bg-[#251f19] border-[#6e5f4a] text-[#e8dcc2] hover:border-[#c59b45]'
                }`}
              >
                {settings.muted || rainMixPct === 0 ? (
                  <>
                    <VolumeX className="w-3 h-3" />
                    <span>恢复</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3 h-3 text-[#98d6b3]" />
                    <span>归零</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={settings.muted}
                onClick={previewAmbientRain}
                className="px-2.5 py-1.5 text-[11px] font-bold border border-[#c59b45]/60 bg-[#262018] text-[#f3d48a] hover:bg-[#8c2e26] hover:text-[#faf3e3] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Play className="w-3 h-3" />
                <span>试听雨声</span>
              </button>
            </div>
          </div>

          {/* 1940s Gramophone Track Selector Deck */}
          <div className="px-5 sm:px-6 pb-5 space-y-3 border-t border-[#c59b45]/25 pt-4 bg-[#16120e]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Disc3 className="w-4 h-4 text-[#c59b45]" />
                <h3 className="font-display text-sm font-bold text-[#f3ead6] tracking-wide">
                  留声机唱片盒 · {BGM_TRACKS.length} 首雾钟镇原声配乐
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  onChange({ bgmAutoSwitch: !settings.bgmAutoSwitch });
                  previewUiClick();
                }}
                className={`px-2.5 py-1 text-[11px] font-bold border cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                  settings.bgmAutoSwitch
                    ? 'bg-[#2b5941] text-[#ecfaf1] border-[#8cc7a5]'
                    : 'bg-[#262018] text-[#d9ceb5] border-[#6e5f4a] hover:border-[#c59b45]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{settings.bgmAutoSwitch ? '随街区/图谱自动切歌：开' : '手动锁定当前唱片'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {BGM_TRACKS.map((track) => {
                const isSelected = auditionTrack === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    disabled={settings.muted || settings.music <= 0}
                    onClick={() => {
                      setAuditionTrack(track.id);
                      onChange({ manualBgmTrack: track.id, bgmAutoSwitch: false, muted: false });
                      previewBgmTrack(track.id);
                    }}
                    className={`text-left px-3 py-2 border transition-all cursor-pointer disabled:opacity-45 ${
                      isSelected
                        ? 'bg-[#2b2116] border-[#c59b45] shadow-[2px_2px_0_#8c2e26]'
                        : 'bg-[#1c1712] border-[#4e4234] hover:border-[#c59b45]/75'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num text-[#c59b45]">
                      <span className="font-bold">SIDE {track.code}</span>
                      <span>
                        {track.keyLabel} · {track.bpm} BPM
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#f3ead6] truncate mt-0.5">
                      {track.title}
                    </div>
                    <div className="text-[10px] text-[#b4a790] truncate mt-0.5">{track.mood}</div>
                  </button>
                );
              })}
            </div>

            {/* Foley Audition Keypad */}
            <div className="pt-2 border-t border-dashed border-[#4d4132] flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono-num text-[#c59b45] font-bold shrink-0">
                拟音试音键：
              </span>
              {SFX_AUDITION_BUTTONS.map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={settings.muted || settings.uiClicks <= 0}
                  onClick={btn.fn}
                  title={btn.desc}
                  className="px-2.5 py-1 text-[11px] bg-[#221c15] border border-[#6e5f4a] text-[#e8dcc2] hover:border-[#c59b45] hover:bg-[#33271c] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Lower Calibration Lip */}
        <div className="shrink-0 px-5 sm:px-6 py-3 bg-[#120f0c] border-t border-[#c59b45]/30 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onReset();
              window.setTimeout(() => previewUiClick(), 25);
            }}
            className="min-h-9 px-3.5 py-1.5 text-xs font-bold bg-[#251f19] text-[#dfd5bf] border border-[#6e5f4a] hover:border-[#c59b45] hover:text-[#faf3e3] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#c59b45]" />
            <span>校准回默认值</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-9 px-5 py-1.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            完成校准
          </button>
        </div>
      </div>
    </div>
  );
};
