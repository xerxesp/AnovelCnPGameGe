import React, { useRef } from 'react';
import {
  CloudRain,
  Footprints,
  MousePointerClick,
  Play,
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
  label: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  onPreview: () => void;
}

const CHANNELS: ChannelDef[] = [
  {
    key: 'ambientRain',
    label: '环境夜雨',
    subtitle: 'Ambient Rain',
    description: '雾钟镇持续夜雨、港口低频雾鸣与时序切换钟声',
    icon: CloudRain,
    onPreview: previewAmbientRain,
  },
  {
    key: 'footsteps',
    label: '脚步声',
    subtitle: 'Footsteps',
    description: '人物在湿润石板路与码头木栈道移动时的踏步声',
    icon: Footprints,
    onPreview: previewFootstep,
  },
  {
    key: 'uiClicks',
    label: '界面点击',
    subtitle: 'UI Clicks',
    description: '按钮交互、纸质档案翻页、2d6 骰子检定与核验印章音效',
    icon: MousePointerClick,
    onPreview: previewUiClick,
  },
];

interface AudioPreset {
  id: string;
  label: string;
  values: Pick<AudioSettings, 'ambientRain' | 'footsteps' | 'uiClicks'>;
}

const PRESETS: AudioPreset[] = [
  {
    id: 'balanced',
    label: '均衡默认',
    values: {
      ambientRain: DEFAULT_AUDIO_SETTINGS.ambientRain,
      footsteps: DEFAULT_AUDIO_SETTINGS.footsteps,
      uiClicks: DEFAULT_AUDIO_SETTINGS.uiClicks,
    },
  },
  {
    id: 'rain-immersive',
    label: '夜雨沉浸',
    values: { ambientRain: 1, footsteps: 0.65, uiClicks: 0.45 },
  },
  {
    id: 'quiet-deduction',
    label: '静谧推演',
    values: { ambientRain: 0.25, footsteps: 0.35, uiClicks: 0.85 },
  },
];

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  settings,
  onChange,
  onReset,
  onClose,
}) => {
  // Remember each channel's last non-zero level so quick mute/restore feels natural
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
      <div className="w-full max-w-xl print-paper border-2 border-[#191714] shadow-[8px_8px_0_#191714] ring-1 ring-[#c59b45]/40 text-[#191714] flex flex-col overflow-hidden animate-fade-slide">
        {/* Header */}
        <div className="bg-[#161310] text-[#f1e7d2] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b-2 border-[#8c2e26]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 shrink-0 bg-[#251f19] border border-[#c59b45]/60 flex items-center justify-center text-[#d9b66c] shadow-[inset_0_0_8px_rgba(0,0,0,0.5)]">
              {settings.muted ? (
                <VolumeX className="w-5 h-5 text-[#ef8e85]" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="audio-settings-title"
                className="font-display italic text-xl font-bold tracking-wide truncate"
              >
                音频设置
              </h2>
              <p className="text-xs text-[#c2b8a3] mt-0.5 truncate">
                独立调节夜雨环境、脚步声与界面点击音量，修改即刻生效并自动保存
              </p>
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

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Master Mute Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#b8ac95]">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-[#191714] flex items-center gap-2">
                {settings.muted ? (
                  <VolumeX className="w-4 h-4 text-[#8c2e26]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#2b5941]" />
                )}
                <span>总音频开关</span>
              </div>
              <p className="text-xs text-[#544d42]">
                {settings.muted
                  ? '当前状态：已静音 · 全部声道暂时关闭'
                  : '当前状态：已开启 · 三个声道独立输出'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextMuted = !settings.muted;
                onChange({ muted: nextMuted });
                if (!nextMuted) {
                  window.setTimeout(() => previewUiClick(), 25);
                }
              }}
              className={`min-h-10 px-4 py-2 text-xs font-bold border-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#8c2e26] ${
                settings.muted
                  ? 'vermilion-ribbon border-[#191714] hover:brightness-110'
                  : 'bg-[#191714] text-[#f1e7d2] border-[#191714] hover:bg-[#2c2721]'
              }`}
            >
              {settings.muted ? '取消静音' : '全部静音'}
            </button>
          </div>

          {/* Three Independent Volume Channels */}
          <div className="divide-y divide-[#b8ac95]">
            {CHANNELS.map((ch) => {
              const Icon = ch.icon;
              const pct = Math.round(settings[ch.key] * 100);
              const effectivelySilent = settings.muted || pct === 0;
              const sliderId = `audio-slider-${ch.key}`;

              return (
                <div key={ch.key} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <label
                        htmlFor={sliderId}
                        className="text-sm font-bold text-[#191714] inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Icon className="w-4 h-4 text-[#8c2e26] shrink-0" />
                        <span>{ch.label}</span>
                        <span className="text-xs font-normal text-[#655d50]">
                          · {ch.subtitle}
                        </span>
                      </label>
                      <p className="text-xs text-[#544d42] mt-0.5">{ch.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono-num text-sm font-bold w-12 text-right ${
                          effectivelySilent ? 'text-[#7a705f]' : 'text-[#191714]'
                        }`}
                      >
                        {settings.muted ? '静音' : `${pct}%`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleChannelMute(ch.key)}
                      aria-label={pct === 0 ? `恢复${ch.label}音量` : `静音${ch.label}`}
                      title={pct === 0 ? `恢复${ch.label}音量` : `静音${ch.label}`}
                      className={`w-10 h-10 shrink-0 flex items-center justify-center border border-[#191714] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8c2e26] ${
                        effectivelySilent
                          ? 'bg-[#d4c8ae] text-[#655d50] hover:bg-[#c8baa0]'
                          : 'bg-[#f3ead8] text-[#191714] hover:bg-[#e7dcc3]'
                      }`}
                    >
                      {effectivelySilent ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>

                    <div className="flex-1 flex items-center">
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
                    </div>

                    <button
                      type="button"
                      disabled={effectivelySilent}
                      onClick={ch.onPreview}
                      className="min-h-10 px-3 py-2 text-xs font-bold border border-[#191714] bg-[#f3ead8] text-[#191714] hover:bg-[#191714] hover:text-[#f1e7d2] disabled:opacity-45 disabled:hover:bg-[#f3ead8] disabled:hover:text-[#191714] disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#8c2e26]"
                    >
                      <Play className="w-3 h-3" />
                      <span>试听</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Balance Presets */}
          <div className="pt-4 border-t border-[#b8ac95] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#433d35]">快捷混音方案</span>
            <div className="flex items-center gap-1.5 flex-wrap">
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
                    className={`min-h-9 px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#8c2e26] ${
                      active
                        ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                        : 'bg-[#f3ead8] text-[#191714] border-[#7a705f] hover:border-[#191714] hover:bg-[#e5d8bc]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#dcd0b6] border-t-2 border-[#191714] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onReset();
              window.setTimeout(() => previewUiClick(), 25);
            }}
            className="min-h-10 px-4 py-2 text-xs font-bold bg-[#f3ead8] text-[#191714] border border-[#191714] hover:bg-[#e5d8bc] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#8c2e26]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>恢复默认</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-10 px-5 py-2 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#191714]"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
