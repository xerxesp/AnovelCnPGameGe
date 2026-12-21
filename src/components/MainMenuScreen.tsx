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
 * Pure geometric 1948 letterpress registration crosshair mark (裁切准星),
 * zero text — keeps all four viewport corners clean while framing the folio plate.
 */
const RegistrationCorner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 18 18"
    className={`w-[14px] h-[14px] text-[#d4ad5c]/55 ${className}`}
    aria-hidden="true"
  >
    <path d="M9 0 V18 M0 9 H18" stroke="currentColor" strokeWidth="0.9" />
    <circle cx="9" cy="9" r="3.4" fill="none" stroke="currentColor" strokeWidth="0.9" />
  </svg>
);

/**
 * Unified 1948 Special-Edition Broadsheet Masthead Emblem:
 * Art-Deco double-ruled header + sunburst bronze fogbell crest + engraved edition bar
 * + monumental gold-foil letterpress logotype + floral scrollwork rule + pressed vermilion seal.
 */
const BroadsheetTitleMasthead: React.FC = () => (
  <header className="relative w-full select-none text-center">
    {/* Top Broadsheet Double Rule */}
    <div className="flex flex-col gap-[3px] mb-3.5" aria-hidden="true">
      <div className="h-[1.5px] bg-gradient-to-r from-transparent via-[#d8b05c]/80 to-transparent" />
      <div className="h-px bg-gradient-to-r from-transparent via-[#d8b05c]/38 to-transparent" />
    </div>

    {/* Compact Crest Arch & Bronze Fogbell Engraving */}
    <div className="relative flex justify-center -mt-1 mb-1">
      <svg
        viewBox="0 0 280 54"
        className="w-[230px] sm:w-[272px] h-auto overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="fogbellBrassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff4d2" />
            <stop offset="42%" stopColor="#dbb360" />
            <stop offset="78%" stopColor="#9e7127" />
            <stop offset="100%" stopColor="#5d3f12" />
          </linearGradient>
          <linearGradient id="fogbellWingRule" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="rgba(216,176,92,0)" />
            <stop offset="60%" stopColor="rgba(216,176,92,0.52)" />
            <stop offset="100%" stopColor="rgba(246,227,172,0.9)" />
          </linearGradient>
        </defs>

        {/* Sunburst rays behind the bell */}
        <g stroke="#d8b05c" strokeOpacity="0.28" strokeWidth="0.9">
          <line x1="140" y1="30" x2="140" y2="2" />
          <line x1="140" y1="30" x2="115" y2="7" />
          <line x1="140" y1="30" x2="165" y2="7" />
          <line x1="140" y1="30" x2="94" y2="18" />
          <line x1="140" y1="30" x2="186" y2="18" />
        </g>

        {/* Symmetric crest hairlines */}
        <line x1="6" y1="44" x2="104" y2="44" stroke="url(#fogbellWingRule)" strokeWidth="1.2" />
        <line x1="28" y1="48" x2="98" y2="48" stroke="url(#fogbellWingRule)" strokeWidth="0.7" opacity="0.6" />
        <g transform="translate(280 0) scale(-1 1)">
          <line x1="6" y1="44" x2="104" y2="44" stroke="url(#fogbellWingRule)" strokeWidth="1.2" />
          <line x1="28" y1="48" x2="98" y2="48" stroke="url(#fogbellWingRule)" strokeWidth="0.7" opacity="0.6" />
        </g>

        {/* Inner Arch Medallion */}
        <path
          d="M110 48 A30 30 0 0 1 170 48"
          fill="rgba(14, 10, 7, 0.72)"
          stroke="url(#fogbellBrassGrad)"
          strokeWidth="1.4"
        />
        <path
          d="M115 48 A25 25 0 0 1 165 48"
          fill="none"
          stroke="#d8b05c"
          strokeWidth="0.7"
          strokeOpacity="0.52"
          strokeDasharray="2.5 2"
        />

        {/* Flanking brass diamonds */}
        <polygon points="103,44 106,41 109,44 106,47" fill="#d8b05c" />
        <polygon points="171,44 174,41 177,44 174,47" fill="#d8b05c" />

        {/* Hanging bronze fogbell */}
        <g transform="translate(140 29)">
          <circle cx="0" cy="-13.5" r="2.9" fill="none" stroke="url(#fogbellBrassGrad)" strokeWidth="1.3" />
          <rect x="-6.5" y="-10" width="13" height="2.8" rx="0.8" fill="url(#fogbellBrassGrad)" />
          <path
            d="M-4.4 -7.2 C-9.5 -4.6, -11 4.2, -15.5 13 L15.5 13 C11 4.2, 9.5 -4.6, 4.4 -7.2 Z"
            fill="url(#fogbellBrassGrad)"
            stroke="#16100a"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <rect x="-16.5" y="11.5" width="33" height="3" rx="1" fill="#fff0c6" stroke="#16100a" strokeWidth="0.8" />
          <path d="M-7.2 6.5 H7.2" stroke="#5c3e10" strokeWidth="0.8" strokeOpacity="0.68" />
          <circle cx="0" cy="16" r="2.3" fill="#b84236" stroke="#16100a" strokeWidth="0.75" />
        </g>
      </svg>
    </div>

    {/* Integrated 1948 Special-Edition Subtitle Bar */}
    <div className="flex items-center justify-center gap-3 mb-2">
      <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-transparent to-[#c59b45]/55" />
      <span className="font-mono-num text-[10.5px] tracking-[0.26em] pl-[0.26em] text-[#d6b775] whitespace-nowrap">
        特刊 · 一九四八
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-transparent to-[#c59b45]/55" />
    </div>

    {/* Monumental Two-Tier Gold-Foil Broadsheet Title */}
    <h1 className="font-display font-bold leading-none text-center">
      <span className="crpg-title-sub-foil block text-[19px] sm:text-[22px] tracking-[0.46em] pl-[0.46em] mb-1.5">
        无名者
      </span>
      <span className="crpg-title-gold-foil block text-[46px] sm:text-[56px] lg:text-[60px] tracking-[0.16em] pl-[0.16em] py-0.5 whitespace-nowrap">
        雾钟档案
      </span>
    </h1>

    {/* Vintage Floral Scrollwork Rule with Pressed Vermilion Edition Seal */}
    <div className="relative mt-3 pt-1">
      <BroadsheetFlourishRule tone="gold-on-dark" compact />
      <div className="pointer-events-none absolute right-0 -top-2.5 sm:-right-1 sm:-top-3">
        <LetterpressStampMark
          label="雾钟"
          year="1948"
          variant="square"
          tone="vermilion"
          size="sm"
          tiltDeg={-10}
          className="!mix-blend-normal opacity-95 drop-shadow-[0_4px_10px_rgba(0,0,0,0.72)]"
        />
      </div>
    </div>

    {/* Bottom Broadsheet Double Rule */}
    <div className="flex flex-col gap-[3px] mt-3" aria-hidden="true">
      <div className="h-px bg-gradient-to-r from-transparent via-[#d8b05c]/38 to-transparent" />
      <div className="h-[1.5px] bg-gradient-to-r from-transparent via-[#d8b05c]/75 to-transparent" />
    </div>
  </header>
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
  const isGramophoneOn = autoplayEnabled && !audioMuted;

  // Editorial table-of-contents style secondary CRPG menu entries
  const secondaryItems: Array<{
    numeral: string;
    label: string;
    meta?: string;
    icon: React.ReactNode;
    onClick: () => void;
    tone?: 'default' | 'alert';
  }> = [
    ...(latestSave
      ? [
          {
            numeral: 'II',
            label: '新开调查夜',
            icon: <CrpgFogbellIcon className="w-[15px] h-[15px] text-[#c59b45] shrink-0" />,
            onClick: () => {
              playClick(560);
              onStartNewGame();
            },
          },
        ]
      : []),
    {
      numeral: latestSave ? 'III' : 'II',
      label: '档案存读档',
      icon: <Save className="w-[15px] h-[15px] text-[#b9a478] group-hover:text-[#e5c273] shrink-0 transition-colors" />,
      onClick: () => {
        playClick(500);
        onOpenSaves();
      },
    },
    {
      numeral: latestSave ? 'IV' : 'III',
      label: '音频与留声机',
      meta: audioMuted ? '静音' : undefined,
      tone: audioMuted ? 'alert' : 'default',
      icon: audioMuted ? (
        <VolumeX className="w-[15px] h-[15px] text-[#c84b3e] shrink-0" />
      ) : (
        <Volume2 className="w-[15px] h-[15px] text-[#b9a478] group-hover:text-[#e5c273] shrink-0 transition-colors" />
      ),
      onClick: () => {
        playClick(540);
        onOpenAudio();
      },
    },
    {
      numeral: latestSave ? 'V' : 'IV',
      label: '配置工坊',
      meta: hasCustomConfig ? '覆写' : undefined,
      icon: <FileJson className="w-[15px] h-[15px] text-[#b9a478] group-hover:text-[#e5c273] shrink-0 transition-colors" />,
      onClick: () => {
        playClick(540);
        onOpenConfigStudio();
      },
    },
  ];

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
            className="w-full h-full object-cover object-[74%_center] sm:object-right crpg-keyart-breathe block"
          />
        ) : (
          <div className="w-full h-full bg-[radial-gradient(ellipse_at_72%_38%,rgba(148,108,48,0.28)_0%,rgba(22,26,30,0.92)_46%,#0c0a08_85%)]" />
        )}

        {/* Ambient Swirling Mist Veil (Compositor-Only) */}
        <div className="crpg-mist-drift pointer-events-none absolute -inset-x-16 bottom-0 h-[55%] bg-[radial-gradient(ellipse_at_35%_85%,rgba(168,176,174,0.16)_0%,rgba(30,36,38,0.08)_42%,transparent_72%)]" />

        {/* Subtle Rain Streaks Overlay */}
        <div className="crpg-rain-layer pointer-events-none absolute -inset-y-12 inset-x-0 opacity-65" />

        {/* Measured Scrim for Left Folio Legibility Without Dimming Right Key Art */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0a0806]/82 via-[#0d0a07]/38 via-48% to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090705]/62 via-transparent via-22% to-[#0b0907]/34" />

        {/* Engraved Double Brass Outer Frame + Pure Geometric Print Registration Marks */}
        <div className="pointer-events-none absolute inset-3 sm:inset-5 border border-[#c59b45]/28">
          <RegistrationCorner className="absolute -top-[7px] -left-[7px]" />
          <RegistrationCorner className="absolute -top-[7px] -right-[7px]" />
          <RegistrationCorner className="absolute -bottom-[7px] -left-[7px]" />
          <RegistrationCorner className="absolute -bottom-[7px] -right-[7px]" />
        </div>
        <div className="pointer-events-none absolute inset-[16px] sm:inset-[25px] border border-[#f5e7c4]/[0.08]" />
      </div>

      {/* Foreground 1948 Special-Edition Folio Cover Column — Clean Corner Perimeter */}
      <div className="relative z-10 h-full w-full p-3 sm:p-5 flex items-stretch justify-center sm:justify-start">
        <aside className="crpg-folio-plate relative w-full max-w-[420px] sm:w-[400px] lg:w-[448px] h-full flex flex-col justify-between px-6 sm:px-9 py-8 sm:py-10 lg:py-12 sm:border-r border-[#c59b45]/32 animate-fade-slide">
          {/* Inner delicate double vertical spine rule on the folio's right edge */}
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute top-4 bottom-4 right-[5px] w-px bg-gradient-to-b from-transparent via-[#d4ad5c]/32 to-transparent"
          />
          {/* Subtle brass diamond anchor centered on the folio divider */}
          <div
            aria-hidden="true"
            className="hidden sm:flex pointer-events-none absolute top-1/2 -right-[5px] -translate-y-1/2 w-[9px] h-[9px] rotate-45 border border-[#d8b05c]/65 bg-[#120e0a]"
          />

          {/* Top Vertical Balance Spacer */}
          <div className="hidden sm:block h-2 shrink-0" aria-hidden="true" />

          {/* Core Unified Folio Composition: Broadsheet Masthead + CRPG Directory Rail */}
          <main className="my-auto w-full flex flex-col gap-7 sm:gap-8">
            <BroadsheetTitleMasthead />

            <nav aria-label="主菜单目录" className="flex flex-col">
              {/* Tier 1: Dominant Vermilion Letterpress Lead Action */}
              {latestSave ? (
                <button
                  type="button"
                  onClick={() => {
                    playClick(600);
                    onResumeSave();
                  }}
                  className="group crpg-lead-cta w-full min-h-[58px] px-4 py-3 border border-[#e3be6e]/70 hover:border-[#fff0c4] text-left flex items-center justify-between gap-3 cursor-pointer hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e6c478]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-[11px] font-medium tracking-[0.08em] text-[#f2d694]/85 w-5 shrink-0 tabular-nums">
                      I.
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-[21px] font-bold tracking-[0.16em] text-[#fff6e3] leading-tight whitespace-nowrap truncate">
                        继续夜行
                      </div>
                      <div className="text-[11px] font-mono-num font-medium tracking-[0.08em] text-[#f3dfb0]/90 mt-0.5 whitespace-nowrap truncate tabular-nums">
                        {savedDistrictName} · {savedCluesCount}/{totalClues}
                      </div>
                    </div>
                  </div>
                  <Play className="w-4 h-4 text-[#fae3aa] fill-[#fae3aa]/25 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playClick(600);
                    onStartNewGame();
                  }}
                  className="group crpg-lead-cta w-full min-h-[54px] px-4 py-3 border border-[#e3be6e]/70 hover:border-[#fff0c4] text-left flex items-center justify-between gap-3 cursor-pointer hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e6c478]"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-[11px] font-medium tracking-[0.08em] text-[#f2d694]/85 w-5 shrink-0 tabular-nums">
                      I.
                    </span>
                    <span className="font-display text-[21px] font-bold tracking-[0.18em] text-[#fff6e3] leading-tight whitespace-nowrap truncate">
                      步入雾钟之夜
                    </span>
                  </span>
                  <CrpgFogbellIcon className="w-[18px] h-[18px] text-[#fae3aa] shrink-0 transition-transform duration-150 group-hover:scale-110" />
                </button>
              )}

              {/* Tier 2: Ruled 1948 Special-Edition Table-of-Contents Ledger */}
              <div className="mt-3 border-t border-[#c59b45]/30 divide-y divide-[#c59b45]/[0.16] border-b border-b-[#c59b45]/30">
                {secondaryItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="group crpg-menu-item w-full min-h-[46px] px-3 py-2.5 text-left flex items-center gap-3 cursor-pointer hover:bg-gradient-to-r hover:from-[#c59b45]/16 hover:via-[#c59b45]/[0.06] hover:to-transparent focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#e3be6e]"
                  >
                    <span className="font-mono-num text-[10.5px] tracking-[0.06em] text-[#b99854]/80 group-hover:text-[#e5c273] w-5 shrink-0 tabular-nums transition-colors">
                      {item.numeral}.
                    </span>
                    {item.icon}
                    <span className="font-display text-[16px] font-semibold tracking-[0.14em] text-[#e8dcc2] group-hover:text-[#fff6e1] whitespace-nowrap shrink-0 transition-colors">
                      {item.label}
                    </span>
                    <span aria-hidden="true" className="crpg-toc-leader h-[8px] flex-1 min-w-[12px] opacity-40 group-hover:opacity-85 transition-opacity" />
                    {item.meta ? (
                      <span
                        className={`text-[10.5px] font-mono-num tracking-[0.08em] whitespace-nowrap shrink-0 ${
                          item.tone === 'alert' ? 'text-[#d96255]' : 'text-[#dfc07a]'
                        }`}
                      >
                        {item.meta}
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="text-[11px] text-[#d8b05c]/65 group-hover:text-[#fae3aa] group-hover:translate-x-0.5 transition-all shrink-0"
                      >
                        ◆
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </nav>
          </main>

          {/* Anchored Bottom Folio Strip: Compact 1948 Rain & Gramophone Autoplay Control */}
          <footer className="pt-5 border-t border-[#c59b45]/24 shrink-0">
            <button
              type="button"
              onClick={handleToggleAutoplay}
              aria-pressed={isGramophoneOn}
              title="开关主菜单1948雨夜环境声与留声机配乐自动播放"
              className={`group w-full min-h-[42px] px-3 py-2 border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#e3be6e] ${
                isGramophoneOn
                  ? 'border-[#c59b45]/52 bg-[#1c150f]/88 text-[#f2d89d] hover:border-[#e6c478]'
                  : 'border-[#c59b45]/22 bg-[#120e0a]/72 text-[#9c917d] hover:text-[#dfd3ba] hover:border-[#c59b45]/44'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Disc3
                  className={`w-4 h-4 shrink-0 ${
                    isGramophoneOn && isAudioLive
                      ? 'text-[#e0bd6f] crpg-vinyl-spin'
                      : isGramophoneOn
                      ? 'text-[#e0bd6f]'
                      : 'text-[#7c7262]'
                  }`}
                />
                <span className="font-display text-[13.5px] font-medium tracking-[0.12em] truncate">
                  雨夜留声机 · 自动播放
                </span>
              </span>
              <span
                className={`font-mono-num text-[10.5px] tracking-[0.14em] shrink-0 ${
                  isGramophoneOn ? 'text-[#f2d694]' : 'text-[#8c8170]'
                }`}
              >
                {isGramophoneOn ? '开启' : '关闭'}
              </span>
            </button>
          </footer>
        </aside>
      </div>
    </div>
  );
};
