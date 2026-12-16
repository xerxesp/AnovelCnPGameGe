import React, { useRef } from 'react';
import {
  CloudRain,
  Footprints,
  MousePointerClick,
  Play,
  Power,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DEFAULT_AUDIO_SETTINGS,
  previewAmbientRain,
  previewFootstep,
  previewUiClick,
  type AudioSettings,
} from '../utils/sound';

interface AudioSettingsModalProps {
  settings: AudioSettings;
  onChange: (patch: Partial<AudioSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

type ChannelKey = 'ambientRain' | 'footsteps' | 'uiClicks';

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
    key: 'ambientRain',
    code: 'CH-I',
    label: '环境夜雨',
    subtitle: 'RAIN & FOGHORN',
    description: '雾钟镇持续夜雨、港口低频雾鸣与时序切换钟声',
    icon: CloudRain,
    onPreview: previewAmbientRain,
  },
  {
    key: 'footsteps',
    code: 'CH-II',
    label: '脚步声',
    subtitle: 'COBBLE STEPS',
    description: '人物在湿润石板路与码头木栈道移动时的踏步声',
    icon: Footprints,
    onPreview: previewFootstep,
  },
  {
    key: 'uiClicks',
    code: 'CH-III',
    label: '界面点击',
    subtitle: 'PRESS & STAMP',
    description: '按钮交互、纸质档案翻页、2d6 骰子检定与核验印章音效',
    icon: MousePointerClick,
    onPreview: previewUiClick,
  },
];

interface AudioPreset {
  id: string;
  code: string;
  label: string;
  values: Pick<AudioSettings, 'ambientRain' | 'footsteps' | 'uiClicks'>;
}

const PRESETS: AudioPreset[] = [
  {
    id: 'balanced',
    code: 'I',
    label: '均衡默认',
    values: {
      ambientRain: DEFAULT_AUDIO_SETTINGS.ambientRain,
      footsteps: DEFAULT_AUDIO_SETTINGS.footsteps,
      uiClicks: DEFAULT_AUDIO_SETTINGS.uiClicks,
    },
  },
  {
    id: 'rain-immersive',
    code: 'II',
    label: '夜雨沉浸',
    values: { ambientRain: 1, footsteps: 0.65, uiClicks: 0.45 },
  },
  {
    id: 'quiet-deduction',
    code: 'III',
    label: '静谧推演',
    values: { ambientRain: 0.25, footsteps: 0.35, uiClicks: 0.85 },
  },
];

/** Engraved 1940s Analog VU Meter Needle Gauge */
const AnalogVuMeter: React.FC<{ pct: number; muted: boolean }> = ({ pct, muted }) => {
  const effectivePct = muted ? 0 : pct;
  // Angle spans from -52deg (silence) to +48deg (peak +3dB)
  const angleDeg = -52 + (effectivePct / 100) * 100;
  const cx = 60;
  const cy = 54;
  const r = 36;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const nx = cx + r * Math.cos(rad);
  const ny = cy + r * Math.sin(rad);

  return (
    <div className="relative bg-[#efe4c8] border-2 border-[#191714] shadow-[inset_0_2px_10px_rgba(48,34,14,0.32)] px-2 pt-2 pb-1">
      <svg viewBox="0 0 120 62" className="w-full h-[54px] block select-none" aria-hidden="true">
        {/* Warm aged dial arc */}
        <path
          d="M 22 48 A 42 42 0 0 1 84 20"
          fill="none"
          stroke="#4b4236"
          strokeWidth="2.2"
        />
        {/* Crimson overload zone */}
        <path
          d="M 85 21 A 42 42 0 0 1 98 48"
          fill="none"
          stroke="#8c2e26"
          strokeWidth="3"
        />
        {/* Graduated scale ticks */}
        {[-52, -32, -12, 8, 28, 48].map((deg, idx) => {
          const tRad = ((deg - 90) * Math.PI) / 180;
          const x1 = cx + 31 * Math.cos(tRad);
          const y1 = cy + 31 * Math.sin(tRad);
          const x2 = cx + 38 * Math.cos(tRad);
          const y2 = cy + 38 * Math.sin(tRad);
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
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
        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke={muted || pct === 0 ? '#6e6454' : '#8c2e26'}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Brass needle pivot */}
        <circle cx={cx} cy={cy} r="4.5" fill="#191714" stroke="#c59b45" strokeWidth="1.4" />
      </svg>
      {/* Corner micro brass screws */}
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
  const lastNonZeroRef = useRef<Record<ChannelKey, number>>({
    ambientRain: settings.ambientRain > 0 ? settings.ambientRain : DEFAULT_AUDIO_SETTINGS.ambientRain,
    footsteps: settings.footsteps > 0 ? settings.footsteps : DEFAULT_AUDIO_SETTINGS.footsteps,
    uiClicks: settings.uiClicks > 0 ? settings.uiClicks : DEFAULT_AUDIO_SETTINGS.uiClicks,
  });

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
      const restore = lastNonZeroRef.current[key] || 0.8;
      onChange({ [key]: restore, muted: false });
      if (key === 'uiClicks') {
        window.setTimeout(() => previewUiClick(), 20);
      } else if (key === 'footsteps') {
        window.setTimeout(() => previewFootstep(), 20);
      } else {
        window.setTimeout(() => previewAmbientRain(), 20);
      }
    }
  };

  const isPresetActive = (preset: AudioPreset) =>
    !settings.muted &&
    Math.round(settings.ambientRain * 100) === Math.round(preset.values.ambientRain * 100) &&
    Math.round(settings.footsteps * 100) === Math.round(preset.values.footsteps * 100) &&
    Math.round(settings.uiClicks * 100) === Math.round(preset.values.uiClicks * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#100e0b]/85 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl bakelite-console border-2 border-[#c59b45]/65 shadow-[10px_10px_0_#090806] ring-1 ring-[#191714] text-[#f1e7d2] flex flex-col overflow-hidden animate-fade-slide">
        {/* Engraved Brass Broadcast Header Plate */}
        <div className="bg-[#120f0c] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b-2 border-[#8c2e26]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 shrink-0 bg-[#251f19] border border-[#c59b45]/70 flex items-center justify-center text-[#d9b66c] shadow-[inset_0_0_8px_rgba(0,0,0,0.6)]">
              {settings.muted ? (
                <VolumeX className="w-5 h-5 text-[#ef8e85]" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono-num tracking-[0.22em] text-[#c59b45] uppercase">
                FOGBELL WIRELESS STUDIO · 1948 MIXING DESK
              </div>
              <h2
                id="audio-settings-title"
                className="font-display italic text-xl font-bold tracking-wide truncate text-[#f5eedc]"
              >
                监听调音台与声场刻度
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭音频设置"
            className="px-3 py-1.5 text-xs font-bold bg-[#251f19] border border-[#c59b45]/45 text-[#f1e7d2] hover:bg-[#8c2e26] hover:border-[#f1e7d2] focus-visible:outline-2 focus-visible:outline-[#c59b45] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>关闭</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Top Instrument Switchboard: Master Knife-Switch + Etched Preset Selector Strip */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#201b15] border-b border-[#c59b45]/30 flex flex-wrap items-center justify-between gap-4">
          {/* Master Power Knife-Switch */}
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
              className={`min-h-10 px-3.5 py-2 text-xs font-bold border-2 transition-all cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#c59b45] ${
                settings.muted
                  ? 'vermilion-ribbon border-[#f1e7d2]/60'
                  : 'bg-[#2b5941] text-[#f5eedc] border-[#d9b66c] shadow-[0_0_12px_rgba(43,89,65,0.45)]'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{settings.muted ? '已切断总输出 · 点击恢复' : '总母线导通 · 点击静音'}</span>
            </button>
            <span className="hidden md:inline text-[11px] font-mono-num text-[#b8ae99]">
              {settings.muted ? 'SIGNAL: MUTED' : 'SIGNAL: LIVE'}
            </span>
          </div>

          {/* Preset Selector Switches */}
          <div className="flex items-center gap-2 flex-wrap">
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
                  className={`min-h-9 px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[#c59b45] ${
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

        {/* 3 Side-by-Side Sculpted Studio Channel Strips */}
        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x sm:divide-[#c59b45]/25">
          {CHANNELS.map((ch) => {
            const Icon = ch.icon;
            const pct = Math.round(settings[ch.key] * 100);
            const effectivelySilent = settings.muted || pct === 0;
            const sliderId = `audio-slider-${ch.key}`;

            return (
              <section
                key={ch.key}
                className="sm:px-4 first:sm:pl-0 last:sm:pr-0 flex flex-col justify-between gap-3.5"
              >
                {/* Channel Nameplate + VU Needle Meter */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] font-mono-num text-[#c59b45]">
                    <span className="tracking-widest font-bold">{ch.code}</span>
                    <span>{ch.subtitle}</span>
                  </div>

                  <AnalogVuMeter pct={pct} muted={settings.muted} />

                  <div className="flex items-baseline justify-between gap-2 pt-0.5">
                    <label
                      htmlFor={sliderId}
                      className="font-display text-base font-bold text-[#f5eedc] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-[#d9b66c] shrink-0" />
                      <span>{ch.label}</span>
                    </label>
                    <span
                      className={`font-mono-num text-sm font-bold ${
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

                {/* Engraved Brass Fader Bay */}
                <div className="bg-[#120f0c] border border-[#524637] p-3 space-y-2.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
                  <div className="flex justify-between text-[9px] font-mono-num text-[#7f7462] select-none">
                    <span>-∞</span>
                    <span>|</span>
                    <span>50</span>
                    <span>|</span>
                    <span>MAX</span>
                  </div>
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
                    onTouchEnd={() => {
                      if (!settings.muted && pct > 0 && ch.key !== 'ambientRain') {
                        ch.onPreview();
                      }
                    }}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    aria-valuetext={`${pct}%`}
                    className="audio-range w-full"
                  />

                  {/* Channel Latch Controls */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleToggleChannelMute(ch.key)}
                      aria-label={pct === 0 ? `恢复${ch.label}音量` : `静音${ch.label}`}
                      className={`flex-1 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                        effectivelySilent
                          ? 'bg-[#2a1917] border-[#8c2e26] text-[#ef9b92] hover:bg-[#3a211d]'
                          : 'bg-[#251f19] border-[#6e5f4a] text-[#e8dcc2] hover:border-[#c59b45]'
                      }`}
                    >
                      {effectivelySilent ? (
                        <>
                          <VolumeX className="w-3 h-3" />
                          <span>声道关闭</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3 text-[#98d6b3]" />
                          <span>开启中</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={effectivelySilent}
                      onClick={ch.onPreview}
                      className="px-2.5 py-1.5 text-[11px] font-bold border border-[#c59b45]/60 bg-[#262018] text-[#f3d48a] hover:bg-[#8c2e26] hover:text-[#faf3e3] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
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

        {/* Lower Calibration Lip */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#120f0c] border-t border-[#c59b45]/30 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onReset();
              window.setTimeout(() => previewUiClick(), 25);
            }}
            className="min-h-9 px-3.5 py-1.5 text-xs font-bold bg-[#251f19] text-[#dfd5bf] border border-[#6e5f4a] hover:border-[#c59b45] hover:text-[#faf3e3] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#c59b45]" />
            <span>校准回默认值 (80%)</span>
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
