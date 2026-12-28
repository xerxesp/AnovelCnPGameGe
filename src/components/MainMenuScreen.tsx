import React, { useCallback, useEffect, useRef, useState } from 'react';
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
 * Delicate symmetric 1940s woodcut botanical filigree flourish anchoring the bottom of the menu column.
 */
const WoodcutFiligree: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 180 28"
    className={`w-full max-w-[168px] h-auto ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M90 14 C86 6, 78 4, 72 8 C66 12, 60 14, 48 14 C36 14, 28 11, 22 14 C28 17, 36 14, 48 14 C60 14, 66 16, 72 20 C78 24, 86 22, 90 14 Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M90 14 C94 6, 102 4, 108 8 C114 12, 120 14, 132 14 C144 14, 152 11, 158 14 C152 17, 144 14, 132 14 C120 14, 114 16, 108 20 C102 24, 94 22, 90 14 Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M90 4 V24 M76 7 C72 5, 68 7, 68 10 M104 7 C108 5, 112 7, 112 10 M76 21 C72 23, 68 21, 68 18 M104 21 C108 23, 112 21, 112 18"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
    />
    <path
      d="M16 14 H10 M170 14 H164 M42 10 C38 7, 32 7, 30 10 M138 10 C142 7, 148 7, 150 10 M42 18 C38 21, 32 21, 30 18 M138 18 C142 21, 148 21, 150 18"
      stroke="currentColor"
      strokeWidth="0.95"
      strokeLinecap="round"
    />
    <circle cx="90" cy="14" r="2.2" fill="currentColor" />
    <circle cx="6" cy="14" r="1.4" fill="currentColor" />
    <circle cx="174" cy="14" r="1.4" fill="currentColor" />
  </svg>
);

interface MainMenuScreenProps {
  latestSave: SavedCrpgSnapshot | null;
  totalClues: number;
  audioMuted: boolean;
  hasCustomConfig: boolean;
  isTopInteractive: boolean;
  onResumeSave: () => void;
  onStartNewGame: () => void;
  onReplayPrologue?: () => void;
  onOpenSaves: () => void;
  onOpenAudio: () => void;
  onOpenConfigStudio: () => void;
  onEnsureUnmutedForAutoplay: () => void;
}

interface MenuEntry {
  key: string;
  label: string;
  suffix?: string;
  title?: string;
  isPrimary?: boolean;
  onClick: () => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  latestSave,
  totalClues,
  audioMuted,
  hasCustomConfig,
  isTopInteractive,
  onResumeSave,
  onStartNewGame,
  onReplayPrologue,
  onOpenSaves,
  onOpenAudio,
  onOpenConfigStudio,
  onEnsureUnmutedForAutoplay,
}) => {
  const [autoplayEnabled, setAutoplayEnabled] = useState<boolean>(() => readTitleAutoplayPref());
  const unlockedRef = useRef(false);

  const activateRainyGramophone = useCallback(() => {
    setSceneMusicContext('rainy_title');
    setAmbienceEnabled(true, 0.88);
    startBgmSequencer('rainy_title');
    unlockedRef.current = true;
  }, []);

  const stopRainyGramophone = useCallback(() => {
    stopBgmSequencer();
    setAmbienceEnabled(false);
  }, []);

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
        unlockedRef.current = true;
      }
    } catch {
      // browser autoplay policy will unlock on first user gesture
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

  const menuEntries: MenuEntry[] = [
    ...(latestSave
      ? [
          {
            key: 'continue',
            label: '继续旅程',
            isPrimary: true,
            title: `${savedDistrictName} · 线索 ${savedCluesCount}/${totalClues}`,
            onClick: () => {
              playClick(600);
              onResumeSave();
            },
          },
          {
            key: 'new-game',
            label: '开启新章',
            onClick: () => {
              playClick(560);
              onStartNewGame();
            },
          },
        ]
      : [
          {
            key: 'new-game',
            label: '开启新章',
            isPrimary: true,
            onClick: () => {
              playClick(600);
              onStartNewGame();
            },
          },
        ]),
    {
      key: 'saves',
      label: '篇章档案',
      onClick: () => {
        playClick(500);
        onOpenSaves();
      },
    },
    ...(onReplayPrologue
      ? [
          {
            key: 'prologue',
            label: '重看序幕',
            onClick: () => {
              playClick(540);
              onReplayPrologue();
            },
          },
        ]
      : []),
    {
      key: 'config',
      label: '系统配置',
      suffix: hasCustomConfig ? '覆写' : undefined,
      onClick: () => {
        playClick(540);
        onOpenConfigStudio();
      },
    },
    {
      key: 'audio',
      label: '音频留声',
      suffix: audioMuted ? '静音' : undefined,
      onClick: () => {
        playClick(540);
        onOpenAudio();
      },
    },
    {
      key: 'gramophone',
      label: isGramophoneOn ? '雨声已启' : '雨声已关',
      title: '开关主菜单雨夜环境声与留声机配乐自动播放',
      onClick: handleToggleAutoplay,
    },
  ];

  const renderMenuButtons = (compact: boolean) => (
    <nav
      aria-label="主菜单目录"
      className={`w-full flex flex-col items-center ${
        compact ? 'gap-1.5' : 'gap-[3px] xl:gap-[5px]'
      }`}
    >
      {menuEntries.map((entry) => {
        const isPrimary = Boolean(entry.isPrimary);
        return (
          <button
            key={entry.key}
            type="button"
            title={entry.title}
            aria-pressed={entry.key === 'gramophone' ? isGramophoneOn : undefined}
            onClick={entry.onClick}
            className={`w-full flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2be74] font-display font-semibold tracking-[0.2em] leading-none rounded-[1px] ${
              compact
                ? 'min-h-[42px] px-5 py-2 text-[16px]'
                : 'px-2.5 py-[5px] xl:py-[7px] min-h-[26px] xl:min-h-[34px] text-[clamp(12px,1.15vw,17px)]'
            } ${
              isPrimary
                ? 'woodcut-stamp-static-btn text-[#f3ead6]'
                : 'woodcut-link-static-btn text-[#e8dcc4] bg-transparent'
            }`}
          >
            <span>{entry.label}</span>
            {entry.suffix && (
              <span className="text-[10px] tracking-[0.1em] text-[#e6c580] font-normal">
                ·{entry.suffix}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const stageStyle: React.CSSProperties = {
    width: 'max(100vw, 177.7778vh)',
    height: 'max(100vh, 56.25vw)',
  };

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#141310] text-[#efe3cc] select-none"
      role="region"
      aria-label="无名者：雾钟档案 主菜单"
    >
      {/* ================================================================= */}
      {/* DESKTOP & LANDSCAPE: Decoupled Animated Backdrop + Static Menu    */}
      {/* ================================================================= */}
      <div className="hidden md:flex absolute inset-0 items-center justify-start overflow-hidden bg-[#191714]">
        {/* LAYER 1: Animated Atmospheric Backdrop (entrance settle + continuous breath/mist/rain) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 overflow-hidden woodcut-backdrop-enter"
          style={stageStyle}
        >
          <div className="relative w-full h-full woodcut-poster-breathe">
            <div className="w-full h-full bg-[radial-gradient(circle_at_72%_18%,#bb8d46_0%,#687369_28%,#e4d1b6_58%,#191714_100%)]" />

            {/* Ambient sun halo fading in softly then pulsing */}
            <div
              className="absolute rounded-full woodcut-sun-entrance"
              style={{
                left: '64.5%',
                top: '5%',
                width: '15.5%',
                height: '27.5%',
                background:
                  'radial-gradient(circle, rgba(226,178,86,0.52) 0%, rgba(187,141,70,0.18) 54%, transparent 74%)',
              }}
            />

            {/* Soft parchment bloom settling behind the title band during intro */}
            <div
              className="absolute inset-0 woodcut-veil-settle"
              style={{
                background:
                  'radial-gradient(ellipse 56% 68% at 24% 34%, rgba(244,230,204,0.42) 0%, rgba(228,209,182,0.14) 50%, transparent 78%)',
              }}
            />

            {/* Layered fog drifting naturally across the horizon */}
            <div
              className="absolute -inset-x-[10%] top-[12%] h-[52%] crpg-mist-drift"
              style={{
                background:
                  'radial-gradient(ellipse 42% 68% at 62% 48%, rgba(235,222,196,0.3) 0%, rgba(164,172,162,0.15) 48%, transparent 76%)',
              }}
            />
            <div
              className="absolute -inset-x-[10%] bottom-[8%] h-[46%] crpg-mist-drift-alt"
              style={{
                background:
                  'radial-gradient(ellipse 48% 64% at 38% 58%, rgba(212,196,168,0.24) 0%, rgba(92,102,94,0.12) 52%, transparent 78%)',
              }}
            />

            {/* Faint diagonal rain sheen matching rainy gramophone ambience */}
            <div className="absolute -inset-y-[12%] inset-x-0 crpg-rain-layer opacity-65" />

            {/* Archival printmaking paper texture & drifting grain */}
            <div className="absolute inset-0 woodcut-paper-overlay opacity-45" />
            <div className="absolute -inset-[4%] crpg-archival-grain" />
          </div>
        </div>

        {/* Soft intro fog curtain dissolving naturally right after mount */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 woodcut-curtain-lift"
          style={{
            background:
              'radial-gradient(ellipse 90% 85% at 68% 24%, rgba(18,16,13,0.46) 0%, rgba(20,18,14,0.86) 72%, rgba(16,14,12,0.96) 100%)',
          }}
        />

        {/* LAYER 2: Title Only (independent gentle entrance + soft breathing drift) */}
        <div
          className="pointer-events-none relative shrink-0"
          style={stageStyle}
        >
          <div
            className="absolute flex items-center gap-2 text-[#1d1914]/90 woodcut-title-motion"
            style={{ left: '6.1%', top: '28.2%' }}
          >
            <h1 className="font-display font-semibold tracking-[0.24em] text-[clamp(15px,1.48vw,22px)] whitespace-nowrap leading-none">
              无名者 · 雾钟档案 · 1948
            </h1>
          </div>

          {latestSave && savedDistrictName && (
            <div
              className="absolute text-[#3a3026]/85 font-mono-num text-[clamp(10px,0.82vw,12.5px)] tracking-[0.06em] whitespace-nowrap woodcut-title-enter"
              style={{ left: '6.2%', top: '33.1%', animationDelay: '180ms' }}
            >
              {savedDistrictName} · 线索 {savedCluesCount}/{totalClues}
            </div>
          )}
        </div>

        {/* LAYER 3: Completely Static Menu Panel & Buttons (zero transform/animation) */}
        <div
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2"
          style={stageStyle}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute woodcut-poster-menu-mask"
            style={{ left: '4.0%', top: '59.2%', width: '19.8%', height: '37.2%' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bg-[#12120f]"
            style={{
              left: '6.4%',
              top: '61.5%',
              width: '15.2%',
              height: '32.6%',
              borderRadius: '2px',
            }}
          />

          <main
            className="pointer-events-auto absolute flex flex-col items-center justify-between"
            style={{ left: '6.6%', top: '62.2%', width: '14.8%', height: '32.2%' }}
          >
            <div className="w-full my-auto">{renderMenuButtons(false)}</div>
            <WoodcutFiligree className="text-[#d6c8ad]/78 shrink-0 mt-1" />
          </main>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MOBILE / PORTRAIT: Vertical Layout (Backdrop Animated, Menu Still) */}
      {/* ================================================================= */}
      <div className="flex md:hidden absolute inset-0 flex-col bg-[#141310] overflow-hidden">
        <div className="relative h-[46%] w-full overflow-hidden shrink-0">
          <div className="w-full h-full woodcut-backdrop-enter">
            <div
              aria-hidden="true"
              className="w-full h-full woodcut-poster-breathe bg-[radial-gradient(circle_at_70%_22%,#bb8d46_0%,#687369_34%,#e4d1b6_68%,#191714_100%)]"
            />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full woodcut-sun-entrance"
            style={{
              right: '8%',
              top: '6%',
              width: '44vw',
              height: '44vw',
              background:
                'radial-gradient(circle, rgba(226,178,86,0.5) 0%, rgba(187,141,70,0.18) 54%, transparent 74%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-[10%] top-[20%] h-[60%] crpg-mist-drift"
            style={{
              background:
                'radial-gradient(ellipse 52% 64% at 58% 52%, rgba(235,222,196,0.28) 0%, transparent 76%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 crpg-rain-layer opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 woodcut-paper-overlay opacity-45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 woodcut-curtain-lift"
            style={{
              background:
                'linear-gradient(180deg, rgba(16,14,12,0.72) 0%, rgba(20,18,14,0.4) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#141310] via-[#141310]/70 to-transparent"
          />
        </div>

        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-8 pt-2 gap-5 bg-[#141310]">
          <div className="text-center woodcut-title-motion">
            <h1 className="font-display font-semibold text-[17px] tracking-[0.24em] text-[#efe3cc] whitespace-nowrap leading-none">
              无名者 · 雾钟档案 · 1948
            </h1>
            {latestSave && savedDistrictName && (
              <div className="mt-2 font-mono-num text-[11px] tracking-[0.06em] text-[#cbb896]/85">
                {savedDistrictName} · 线索 {savedCluesCount}/{totalClues}
              </div>
            )}
          </div>

          <div className="w-full max-w-[220px]">{renderMenuButtons(true)}</div>
          <WoodcutFiligree className="text-[#c9b99b]/70 mt-1" />
        </main>
      </div>
    </div>
  );
};
