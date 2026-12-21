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
import fogbellCrestUrl from '../assets/images/fogbell_crpg_crest_1797850763937.jpg';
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
 * Pure geometric 1948 letterpress registration crosshair mark — zero text.
 */
const RegistrationCorner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 18 18"
    className={`w-[13px] h-[13px] text-[#d4ad5c]/40 ${className}`}
    aria-hidden="true"
  >
    <path d="M9 0 V18 M0 9 H18" stroke="currentColor" strokeWidth="0.85" />
    <circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" strokeWidth="0.85" />
  </svg>
);

/**
 * Classic CRPG Sculpted Crest & Monumental Letterpress Title Lockup:
 * Custom bronze copperplate fogbell crest dissolved seamlessly into the nocturnal painting,
 * crowned with restrained engraved typography (zero boxy frames, zero clip-art clutter).
 */
const ClassicCrpgTitleLockup: React.FC = () => {
  const [crestFailed, setCrestFailed] = useState(false);

  return (
    <header className="relative flex flex-col items-center text-center select-none">
      {/* Bespoke Engraved Antique Bronze Fogbell Crest */}
      <div className="relative w-[166px] h-[166px] sm:w-[198px] sm:h-[198px] lg:w-[218px] lg:h-[218px] flex items-center justify-center">
        {/* Soft warm gaslamp halo behind the crest for seamless figure-ground depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(202,158,76,0.22)_0%,rgba(140,46,38,0.08)_42%,transparent_72%)]"
        />
        {!crestFailed ? (
          <img
            src={fogbellCrestUrl}
            alt="雾钟镇青铜古钟徽章"
            referrerPolicy="no-referrer"
            onError={() => setCrestFailed(true)}
            className="relative w-full h-full object-contain crpg-crest-blend pointer-events-none"
          />
        ) : (
          <CrpgFogbellIcon className="w-24 h-24 text-[#d8b468]/85" />
        )}
      </div>

      {/* Engraved Eyebrow — 无 名 者 */}
      <div className="-mt-2 sm:-mt-3 flex items-center justify-center gap-3.5 w-full max-w-[260px]">
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-gradient-to-r from-transparent to-[#d4b370]/72"
        />
        <span className="crpg-title-kicker text-[13px] sm:text-[14.5px] font-semibold tracking-[0.58em] pl-[0.58em] whitespace-nowrap">
          无名者
        </span>
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-gradient-to-l from-transparent to-[#d4b370]/72"
        />
      </div>

      {/* Monumental Carved Serif Title — 雾钟档案 */}
      <h1 className="mt-2 sm:mt-2.5 leading-none">
        <span className="crpg-title-monument block text-[48px] sm:text-[58px] lg:text-[64px] tracking-[0.2em] pl-[0.2em] whitespace-nowrap">
          雾钟档案
        </span>
      </h1>

      {/* Hairline Rule & Whisper-Quiet Classic CRPG Colophon */}
      <div className="mt-3 sm:mt-3.5 flex flex-col items-center gap-2 w-full max-w-[304px]">
        <div className="flex items-center gap-2.5 w-full" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#c9a864]/45 to-[#d8b774]/85" />
          <span className="w-[5px] h-[5px] rotate-45 bg-[#a8382c] ring-1 ring-[#e2c278]/70 shrink-0" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#c9a864]/45 to-[#d8b774]/85" />
        </div>
        <span className="font-crpg-latin text-[9.5px] sm:text-[10.5px] font-medium tracking-[0.38em] pl-[0.38em] text-[#cbb07a]/82 whitespace-nowrap">
          THE NAMELESS · 1948
        </span>
      </div>
    </header>
  );
};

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
            icon: <CrpgFogbellIcon className="w-[15px] h-[15px] text-[#cfa758] shrink-0" />,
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
      icon: (
        <Save className="w-[15px] h-[15px] text-[#b9a478] group-hover:text-[#ead08f] shrink-0 transition-colors" />
      ),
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
        <Volume2 className="w-[15px] h-[15px] text-[#b9a478] group-hover:text-[#ead08f] shrink-0 transition-colors" />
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
      icon: (
        <FileJson className="w-[15px] h-[15px] text-[#b9a478] group-hover:text-[#ead08f] shrink-0 transition-colors" />
      ),
      onClick: () => {
        playClick(540);
        onOpenConfigStudio();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#0a0806] text-[#f3ead8] select-none"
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
        <div className="crpg-rain-layer pointer-events-none absolute -inset-y-12 inset-x-0 opacity-60" />

        {/* Organic Seamless Vignette Scrim — Zero Boxy Slab Cutoffs */}
        <div className="crpg-atmospheric-scrim pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080604]/72 via-transparent via-24% to-[#080604]/42" />

        {/* Whisper-Subtle Outer Hairline Frame with Pure Geometric Registration Marks */}
        <div className="pointer-events-none absolute inset-3 sm:inset-5 border border-[#c59b45]/18">
          <RegistrationCorner className="absolute -top-[6.5px] -left-[6.5px]" />
          <RegistrationCorner className="absolute -top-[6.5px] -right-[6.5px]" />
          <RegistrationCorner className="absolute -bottom-[6.5px] -left-[6.5px]" />
          <RegistrationCorner className="absolute -bottom-[6.5px] -right-[6.5px]" />
        </div>
      </div>

      {/* Foreground Seamless Left-Aligned Monumental CRPG Composition — Zero Corner Clutter */}
      <div className="relative z-10 h-full w-full px-6 sm:px-14 lg:px-20 py-7 sm:py-10 flex flex-col items-center sm:items-start justify-between">
        {/* Top Vertical Balance */}
        <div className="hidden sm:block h-1 shrink-0" aria-hidden="true" />

        {/* Perfectly Centered Symmetrical Axis: Crest → Title → Primary CTA → Ruled Index */}
        <main className="my-auto w-full max-w-[368px] sm:max-w-[392px] lg:max-w-[420px] flex flex-col items-center gap-7 sm:gap-8 animate-fade-slide">
          <ClassicCrpgTitleLockup />

          <nav aria-label="主菜单目录" className="w-full max-w-[328px] sm:max-w-[344px] flex flex-col">
            {/* Tier 1: Oxidized Oxblood Lacquer Lead Action (echoing crimson bell clapper) */}
            {latestSave ? (
              <button
                type="button"
                onClick={() => {
                  playClick(600);
                  onResumeSave();
                }}
                className="group crpg-lead-cta w-full min-h-[56px] px-4 py-2.5 border border-[#e3c072]/72 hover:border-[#fff1cc] text-left flex items-center justify-between gap-3 cursor-pointer hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e6c478]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-crpg-latin text-[11px] font-semibold tracking-[0.1em] text-[#f2d694]/90 w-5 shrink-0">
                    I.
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-[20px] font-bold tracking-[0.18em] text-[#fff7e6] leading-tight whitespace-nowrap truncate">
                      继续夜行
                    </div>
                    <div className="text-[11px] font-mono-num font-medium tracking-[0.06em] text-[#f2dfb0]/88 mt-0.5 whitespace-nowrap truncate tabular-nums">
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
                className="group crpg-lead-cta w-full min-h-[52px] px-4 py-2.5 border border-[#e3c072]/72 hover:border-[#fff1cc] text-left flex items-center justify-between gap-3 cursor-pointer hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e6c478]"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="font-crpg-latin text-[11px] font-semibold tracking-[0.1em] text-[#f2d694]/90 w-5 shrink-0">
                    I.
                  </span>
                  <span className="font-display text-[20px] font-bold tracking-[0.2em] text-[#fff7e6] leading-tight whitespace-nowrap truncate">
                    步入雾钟之夜
                  </span>
                </span>
                <CrpgFogbellIcon className="w-[17px] h-[17px] text-[#fae3aa] shrink-0 transition-transform duration-150 group-hover:scale-110" />
              </button>
            )}

            {/* Tier 2: Clean Ruled CRPG Table-of-Contents Rail */}
            <div className="mt-2.5 divide-y divide-[#c59b45]/[0.14] border-y border-[#c59b45]/24">
              {secondaryItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="group crpg-menu-item w-full min-h-[44px] px-2.5 py-2 text-left flex items-center gap-3 cursor-pointer hover:bg-gradient-to-r hover:from-[#c59b45]/14 hover:via-[#c59b45]/[0.05] hover:to-transparent focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#e3be6e]"
                >
                  <span className="font-crpg-latin text-[10.5px] font-medium tracking-[0.06em] text-[#c3a362]/82 group-hover:text-[#eed18d] w-5 shrink-0 transition-colors">
                    {item.numeral}.
                  </span>
                  {item.icon}
                  <span className="font-display text-[15.5px] font-semibold tracking-[0.15em] text-[#eae0c8] group-hover:text-[#fff7e6] whitespace-nowrap shrink-0 transition-colors">
                    {item.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className="crpg-toc-leader h-[8px] flex-1 min-w-[12px] opacity-32 group-hover:opacity-78 transition-opacity"
                  />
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
                      className="text-[10px] text-[#d8b05c]/60 group-hover:text-[#fae3aa] group-hover:translate-x-0.5 transition-all shrink-0"
                    >
                      ◆
                    </span>
                  )}
                </button>
              ))}
            </div>
          </nav>
        </main>

        {/* Quiet Engraved Bottom Gramophone Autoplay Toggle Aligned with Left Axis */}
        <footer className="w-full max-w-[328px] sm:max-w-[344px] sm:ml-[24px] lg:ml-[38px] pt-3 shrink-0">
          <button
            type="button"
            onClick={handleToggleAutoplay}
            aria-pressed={isGramophoneOn}
            title="开关主菜单1948雨夜环境声与留声机配乐自动播放"
            className={`group w-full min-h-[40px] px-3 py-1.5 border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#e3be6e] ${
              isGramophoneOn
                ? 'border-[#c59b45]/45 bg-[#16110c]/76 text-[#edd398] hover:border-[#e6c478]'
                : 'border-[#c59b45]/18 bg-[#0f0c08]/64 text-[#998e7a] hover:text-[#dfd3ba] hover:border-[#c59b45]/38'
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
              <span className="font-display text-[13px] font-medium tracking-[0.12em] truncate">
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
      </div>
    </div>
  );
};
