import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Disc3,
  FileJson,
  Play,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import crpgMainMenuKeyArtUrl from '../assets/images/crpg_main_menu_keyart_1797849549732.jpg';
import { CRPG_MAPS } from '../data/crpgWorld';
import type { SavedCrpgSnapshot } from '../engine/rpgSystems';
import {
  isAmbienceRunning,
  playClick,
  setAmbienceEnabled,
  setSceneMusicContext,
  startBgmSequencer,
  stopBgmSequencer,
} from '../utils/sound';
import { CrpgFogbellIcon } from './CrpgIcons';
import { BroadsheetFlourishRule, LetterpressStampMark } from './BroadsheetShell';

const TITLE_AUTOPLAY_STORAGE_KEY = 'fogbell_title_autoplay_v1';

function readTitleAutoplayPref(): boolean {
  try {
    const raw = window.localStorage.getItem(TITLE_AUTOPLAY_STORAGE_KEY);
    if (raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

function writeTitleAutoplayPref(enabled: boolean): void {
  try {
    window.localStorage.setItem(TITLE_AUTOPLAY_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage failures in private iframes
  }
}

/**
 * Stylized 1948 engraved brass & woodcut CRPG title logo emblem:
 * Stepped Art-Deco arch + hanging bronze fogbell crest + metallic gold-foil calligraphy plaque
 * + tilted vermilion seal stamp.
 */
const TitleLogoEmblem: React.FC = () => (
  <div className="relative inline-flex flex-col items-start select-none">
    {/* Upper Art-Deco Arch & Hanging Bronze Fogbell Crest */}
    <svg
      viewBox="0 0 320 68"
      className="w-[260px] sm:w-[320px] h-auto -mb-1.5 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fogbellBrassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff3cf" />
          <stop offset="40%" stopColor="#d8b05c" />
          <stop offset="78%" stopColor="#9c7026" />
          <stop offset="100%" stopColor="#5e4012" />
        </linearGradient>
        <linearGradient id="fogbellWingGrad" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="rgba(216,176,92,0)" />
          <stop offset="55%" stopColor="rgba(216,176,92,0.55)" />
          <stop offset="100%" stopColor="rgba(246,227,172,0.92)" />
        </linearGradient>
      </defs>

      {/* Stepped Art-Deco Sunburst Rays behind the bell */}
      <g stroke="#d8b05c" strokeOpacity="0.32" strokeWidth="1">
        <line x1="160" y1="36" x2="160" y2="4" />
        <line x1="160" y1="36" x2="132" y2="9" />
        <line x1="160" y1="36" x2="188" y2="9" />
        <line x1="160" y1="36" x2="108" y2="20" />
        <line x1="160" y1="36" x2="212" y2="20" />
      </g>

      {/* Symmetric Brass Crest Wings */}
      <line x1="8" y1="52" x2="122" y2="52" stroke="url(#fogbellWingGrad)" strokeWidth="1.4" />
      <line x1="28" y1="57" x2="112" y2="57" stroke="url(#fogbellWingGrad)" strokeWidth="0.8" opacity="0.65" />
      <g transform="translate(320 0) scale(-1 1)">
        <line x1="8" y1="52" x2="122" y2="52" stroke="url(#fogbellWingGrad)" strokeWidth="1.4" />
        <line x1="28" y1="57" x2="112" y2="57" stroke="url(#fogbellWingGrad)" strokeWidth="0.8" opacity="0.65" />
      </g>

      {/* Engraved Double Arch Framing the Bell */}
      <path
        d="M124 58 A36 36 0 0 1 196 58"
        fill="rgba(16, 12, 9, 0.72)"
        stroke="url(#fogbellBrassGrad)"
        strokeWidth="1.6"
      />
      <path
        d="M130 58 A30 30 0 0 1 190 58"
        fill="none"
        stroke="#d8b05c"
        strokeWidth="0.7"
        strokeOpacity="0.55"
        strokeDasharray="3 2"
      />

      {/* Tiny Flanking Rivets / Stars */}
      <polygon points="116,52 119.2,48.8 122.4,52 119.2,55.2" fill="#d8b05c" />
      <polygon points="197.6,52 200.8,48.8 204,52 200.8,55.2" fill="#d8b05c" />

      {/* Central Carved Bronze Fogbell */}
      <g transform="translate(160 35)">
        {/* Suspension beam & ring */}
        <circle cx="0" cy="-16" r="3.4" fill="none" stroke="url(#fogbellBrassGrad)" strokeWidth="1.5" />
        <rect x="-8" y="-12" width="16" height="3.2" rx="1" fill="url(#fogbellBrassGrad)" />
        {/* Bell dome */}
        <path
          d="M-5 -9 C-11 -6, -12.5 5, -18 15 L18 15 C12.5 5, 11 -6, 5 -9 Z"
          fill="url(#fogbellBrassGrad)"
          stroke="#18120c"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        {/* Rim band */}
        <rect x="-19" y="13.5" width="38" height="3.4" rx="1.2" fill="#fff0c4" stroke="#18120c" strokeWidth="0.9" />
        {/* Engraved hairline inside bell */}
        <path d="M-8.5 7.5 H8.5" stroke="#5e4012" strokeWidth="0.9" strokeOpacity="0.7" />
        {/* Clapper */}
        <circle cx="0" cy="18.8" r="2.7" fill="#c84b3e" stroke="#18120c" strokeWidth="0.8" />
      </g>
    </svg>

    {/* Sculpted Double-Plaque Title Box */}
    <div className="relative px-4 sm:px-5 pt-3 pb-4 border border-[#c59b45]/45 bg-[linear-gradient(180deg,rgba(19,15,11,0.88)_0%,rgba(12,9,7,0.78)_100%)] shadow-[0_14px_38px_rgba(0,0,0,0.72),inset_0_0_0_1px_rgba(248,228,176,0.08)]">
      {/* Art-Deco Stepped Corner Brackets */}
      <span aria-hidden="true" className="absolute -top-[3px] -left-[3px] w-3.5 h-3.5 border-t-2 border-l-2 border-[#e3be6e]" />
      <span aria-hidden="true" className="absolute -top-[3px] -right-[3px] w-3.5 h-3.5 border-t-2 border-r-2 border-[#e3be6e]" />
      <span aria-hidden="true" className="absolute -bottom-[3px] -left-[3px] w-3.5 h-3.5 border-b-2 border-l-2 border-[#e3be6e]" />
      <span aria-hidden="true" className="absolute -bottom-[3px] -right-[3px] w-3.5 h-3.5 border-b-2 border-r-2 border-[#e3be6e]" />

      <h1 className="font-display font-bold text-center leading-none">
        {/* Top Engraved Ribbon Subtitle: 无 名 者 */}
        <span className="flex items-center justify-center gap-3 mb-2.5">
          <span aria-hidden="true" className="h-px w-8 sm:w-10 bg-gradient-to-r from-transparent to-[#d8b05c]/80" />
          <span className="crpg-title-sub-foil text-[19px] sm:text-[22px] tracking-[0.42em] pl-[0.42em]">
            无名者
          </span>
          <span aria-hidden="true" className="h-px w-8 sm:w-10 bg-gradient-to-l from-transparent to-[#d8b05c]/80" />
        </span>

        {/* Monumental Gold-Foil Display Logotype: 雾钟档案 */}
        <span className="crpg-title-gold-foil block text-[46px] sm:text-[58px] tracking-[0.16em] pl-[0.16em] py-0.5 whitespace-nowrap">
          雾钟档案
        </span>
      </h1>

      {/* Bottom Vintage Flourish Rule */}
      <BroadsheetFlourishRule tone="gold-on-dark" compact className="mt-2.5" />

      {/* Tilted Vermilion Woodcut Corner Seal */}
      <div className="pointer-events-none absolute -bottom-4 -right-4 sm:-right-5">
        <LetterpressStampMark
          label="雾钟"
          year="1948"
          variant="square"
          tone="vermilion"
          size="md"
          tiltDeg={-9}
          className="!mix-blend-normal drop-shadow-[0_4px_12px_rgba(0,0,0,0.72)]"
        />
      </div>
    </div>
  </div>
);

interface MainMenuScreenProps {
  latestSave: SavedCrpgSnapshot | null;
  totalClues: number;
  audioMuted: boolean;
  hasCustomConfig: boolean;
  isTopInteractive: boolean;
  onResumeSave: () => void;
  onStartNewGame: () => void;
  onOpenSaves: () => void;
  onOpenAudio: () => void;
  onOpenConfigStudio: () => void;
  onEnsureUnmutedForAutoplay: () => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  latestSave,
  totalClues,
  audioMuted,
  hasCustomConfig,
  isTopInteractive,
  onResumeSave,
  onStartNewGame,
  onOpenSaves,
  onOpenAudio,
  onOpenConfigStudio,
  onEnsureUnmutedForAutoplay,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [autoplayEnabled, setAutoplayEnabled] = useState<boolean>(() => readTitleAutoplayPref());
  const [isAudioLive, setIsAudioLive] = useState<boolean>(() => isAmbienceRunning());
  const unlockedRef = useRef(false);

  const activateRainyGramophone = useCallback(() => {
    setSceneMusicContext('rainy_title');
    setAmbienceEnabled(true, 0.88);
    startBgmSequencer('rainy_title');
    setIsAudioLive(true);
    unlockedRef.current = true;
  }, []);

  const stopRainyGramophone = useCallback(() => {
    stopBgmSequencer();
    setAmbienceEnabled(false);
    setIsAudioLive(false);
  }, []);

  // Autoplay 1948 rain ambience + gramophone BGM when enabled, with graceful browser unlock fallback
  useEffect(() => {
    if (!autoplayEnabled || audioMuted) {
      stopRainyGramophone();
      return;
    }

    // Try immediately (works if user returned from inside the game or browser allows autoplay)
    try {
      setSceneMusicContext('rainy_title');
      setAmbienceEnabled(true, 0.88);
      startBgmSequencer('rainy_title');
      if (isAmbienceRunning()) {
        setIsAudioLive(true);
        unlockedRef.current = true;
      }
    } catch {
      setIsAudioLive(false);
    }

    // Ensure first pointer/key gesture unlocks Web Audio immediately if suspended
    const handleFirstGesture = () => {
      if (unlockedRef.current && isAmbienceRunning()) return;
      if (!autoplayEnabled || audioMuted) return;
      activateRainyGramophone();
    };

    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [autoplayEnabled, audioMuted, activateRainyGramophone, stopRainyGramophone]);

  const handleToggleAutoplay = () => {
    const next = !autoplayEnabled;
    setAutoplayEnabled(next);
    writeTitleAutoplayPref(next);
    if (next) {
      if (audioMuted) {
        onEnsureUnmutedForAutoplay();
      }
      activateRainyGramophone();
      playClick(560);
    } else {
      stopRainyGramophone();
    }
  };

  // Enter key launches primary action when no modal covers the title
  useEffect(() => {
    if (!isTopInteractive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        playClick(580);
        if (latestSave) onResumeSave();
        else onStartNewGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTopInteractive, latestSave, onResumeSave, onStartNewGame]);

  const savedDistrictName = latestSave
    ? CRPG_MAPS[latestSave.currentMap]?.name.split('与')[0] ?? latestSave.currentMap
    : null;
  const savedCluesCount = latestSave?.collectedClues?.length ?? 0;

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#0c0a08] text-[#f3ead8] select-none"
      role="region"
      aria-label="无名者：雾钟档案 主菜单"
    >
      {/* Full-Bleed Painterly Woodcut Key Art Layer */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        {!imgFailed ? (
          <img
            src={crpgMainMenuKeyArtUrl}
            alt="雾钟镇雨夜钟楼与孤灯调查员主视觉"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-[72%_center] sm:object-right crpg-keyart-breathe block"
          />
        ) : (
          <div className="w-full h-full bg-[radial-gradient(ellipse_at_72%_38%,rgba(148,108,48,0.28)_0%,rgba(22,26,30,0.92)_46%,#0c0a08_85%)]" />
        )}

        {/* Ambient Swirling Mist Veil (Compositor-Only) */}
        <div className="crpg-mist-drift pointer-events-none absolute -inset-x-16 bottom-0 h-[55%] bg-[radial-gradient(ellipse_at_35%_85%,rgba(168,176,174,0.16)_0%,rgba(30,36,38,0.08)_42%,transparent_72%)]" />

        {/* Subtle Rain Streaks Overlay */}
        <div className="crpg-rain-layer pointer-events-none absolute -inset-y-12 inset-x-0 opacity-65" />

        {/* Asymmetric Scrim Guaranteeing Crisp Left-Column Contrast While Preserving Right Key Art */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0907]/96 via-[#0c0a08]/76 via-40% to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090806]/78 via-transparent via-24% to-[#0b0907]/40" />

        {/* Engraved Brass Outer Viewport Hairline Frame */}
        <div className="pointer-events-none absolute inset-3 sm:inset-5 border border-[#c59b45]/22" />
        <div className="pointer-events-none absolute inset-[15px] sm:inset-[23px] border border-[#f5e7c4]/[0.07]" />
      </div>

      {/* Foreground Asymmetric CRPG Menu Rail — Zero Corner Clutter */}
      <div className="relative z-10 h-full w-full flex flex-col justify-center px-7 sm:px-14 lg:px-20">
        <main className="w-full max-w-[430px] space-y-9 sm:space-y-10 animate-fade-slide">
          {/* Stylized 1948 Engraved Brass & Woodcut Title Emblem */}
          <TitleLogoEmblem />

          {/* Classic Vertical Single-Column CRPG Navigation Rail */}
          <nav
            aria-label="主菜单选项"
            className="flex flex-col items-stretch divide-y divide-[#c59b45]/[0.14] border-y border-[#c59b45]/28 max-w-[332px]"
          >
            {latestSave ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playClick(600);
                    onResumeSave();
                  }}
                  className="group crpg-menu-item py-3.5 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#8c2e26]/34 hover:to-transparent"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Play className="w-4 h-4 text-[#e0bd6f] shrink-0 transition-transform group-hover:scale-110" />
                    <div className="min-w-0">
                      <div className="font-display text-lg font-bold tracking-[0.14em] text-[#faf1dd] group-hover:text-[#fff6e3]">
                        继续夜行
                      </div>
                      <div className="text-[11px] font-mono-num font-medium tracking-[0.06em] text-[#d6be86]/90 truncate mt-0.5 tabular-nums">
                        {savedDistrictName} · {savedCluesCount}/{totalClues}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#e0bd6f] opacity-85 group-hover:opacity-100 shrink-0">
                    ◆
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClick(560);
                    onStartNewGame();
                  }}
                  className="group crpg-menu-item py-3 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer text-[#e6dac0] hover:text-[#faf1dd] hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#c59b45]/16 hover:to-transparent"
                >
                  <span className="flex items-center gap-3 font-display text-[15.5px] font-semibold tracking-[0.14em]">
                    <CrpgFogbellIcon className="w-4 h-4 text-[#c59b45] shrink-0" />
                    <span>新开调查夜</span>
                  </span>
                  <span className="text-[9px] text-[#c59b45] opacity-0 group-hover:opacity-90 transition-opacity">
                    ◆
                  </span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playClick(600);
                  onStartNewGame();
                }}
                className="group crpg-menu-item py-3.5 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#8c2e26]/38 hover:to-transparent"
              >
                <span className="flex items-center gap-3">
                  <CrpgFogbellIcon className="w-[18px] h-[18px] text-[#e0bd6f] shrink-0 transition-transform group-hover:scale-110" />
                  <span className="font-display text-xl font-bold tracking-[0.16em] text-[#faf1dd] group-hover:text-[#fff6e3]">
                    步入雾钟之夜
                  </span>
                </span>
                <span className="text-[10px] text-[#e0bd6f] opacity-85 group-hover:opacity-100">
                  ◆
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playClick(500);
                onOpenSaves();
              }}
              className="group crpg-menu-item py-3 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer text-[#d8ccb2] hover:text-[#faf1dd] hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#c59b45]/14 hover:to-transparent"
            >
              <span className="flex items-center gap-3 font-display text-[15px] font-medium tracking-[0.12em]">
                <Save className="w-4 h-4 text-[#b8a57d] group-hover:text-[#e0bd6f] shrink-0 transition-colors" />
                <span>档案存读档</span>
              </span>
              <span className="text-[9px] text-[#c59b45] opacity-0 group-hover:opacity-90 transition-opacity">
                ◆
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(540);
                onOpenAudio();
              }}
              className="group crpg-menu-item py-3 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer text-[#d8ccb2] hover:text-[#faf1dd] hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#c59b45]/14 hover:to-transparent"
            >
              <span className="flex items-center gap-3 font-display text-[15px] font-medium tracking-[0.12em]">
                {audioMuted ? (
                  <VolumeX className="w-4 h-4 text-[#c84b3e] shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#b8a57d] group-hover:text-[#e0bd6f] shrink-0 transition-colors" />
                )}
                <span>音频与留声机</span>
              </span>
              <span className="text-[9px] text-[#c59b45] opacity-0 group-hover:opacity-90 transition-opacity">
                ◆
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(540);
                onOpenConfigStudio();
              }}
              className="group crpg-menu-item py-3 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer text-[#d8ccb2] hover:text-[#faf1dd] hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#c59b45]/14 hover:to-transparent"
            >
              <span className="flex items-center gap-3 font-display text-[15px] font-medium tracking-[0.12em]">
                <FileJson className="w-4 h-4 text-[#b8a57d] group-hover:text-[#e0bd6f] shrink-0 transition-colors" />
                <span>配置工坊{hasCustomConfig ? ' · 覆' : ''}</span>
              </span>
              <span className="text-[9px] text-[#c59b45] opacity-0 group-hover:opacity-90 transition-opacity">
                ◆
              </span>
            </button>
          </nav>

          {/* Compact 1948 Rain & Gramophone BGM Autoplay Toggle */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleToggleAutoplay}
              aria-pressed={autoplayEnabled && !audioMuted}
              className={`group inline-flex items-center gap-2.5 px-3 py-1.5 border text-xs font-medium tracking-[0.1em] transition-colors cursor-pointer whitespace-nowrap ${
                autoplayEnabled && !audioMuted
                  ? 'border-[#c59b45]/55 bg-[#1b150f]/82 text-[#efd59a] hover:border-[#e6c478]'
                  : 'border-[#c59b45]/22 bg-[#14100c]/70 text-[#9c917d] hover:text-[#d8ccb2] hover:border-[#c59b45]/45'
              }`}
              title="开关主菜单1948雨夜环境声与留声机配乐自动播放"
            >
              <Disc3
                className={`w-4 h-4 shrink-0 ${
                  autoplayEnabled && !audioMuted && isAudioLive
                    ? 'text-[#dfb868] crpg-vinyl-spin'
                    : autoplayEnabled && !audioMuted
                    ? 'text-[#dfb868]'
                    : 'text-[#7f7565]'
                }`}
              />
              <span>
                {autoplayEnabled && !audioMuted ? '雨夜留声机 · 自动播放' : '雨夜留声机 · 已关闭'}
              </span>
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};
