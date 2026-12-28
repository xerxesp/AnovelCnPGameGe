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

const POSTER_ART_URL = '/assets/aistudio/image_f684317a.png';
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
 * Delicate symmetric 1940s woodcut botanical filigree flourish anchoring the menu column.
 */
const WoodcutFiligree: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 180 28"
    className={`w-full max-w-[148px] h-auto ${className}`}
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
  const [imgFailed, setImgFailed] = useState(false);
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

  const renderPosterMenuButtons = (compact: boolean) => (
    <nav
      aria-label="主菜单目录"
      className={`w-full flex flex-col items-center ${compact ? 'gap-1' : 'gap-[2px] xl:gap-[3px]'}`}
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
            className={`w-full max-w-[168px] md:max-w-none flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2be74] ${
              compact
                ? 'min-h-[44px] px-5 py-2 text-[17px]'
                : 'px-2.5 py-[4px] xl:py-[6px] min-h-[24px] xl:min-h-[34px] text-[clamp(12px,1.15vw,17px)]'
            } font-display font-semibold tracking-[0.2em] leading-none rounded-[1px] ${
              isPrimary
                ? 'woodcut-stamp-btn text-[#f3e7cf]'
                : 'woodcut-link-btn text-[#e8dcc4] bg-transparent'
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

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#141310] text-[#efe3cc] select-none"
      role="region"
      aria-label="无名者：雾钟档案 主菜单"
    >
      <h1 className="sr-only">无名者：雾钟档案</h1>

      {/* ================================================================= */}
      {/* DESKTOP / LANDSCAPE: Pixel-Locked 16:9 Woodcut Lithograph Poster  */}
      {/* ================================================================= */}
      <div className="hidden md:flex absolute inset-0 items-center justify-start overflow-hidden bg-[#dfc7a6]">
        <div
          className="relative shrink-0 woodcut-poster-breathe"
          style={{
            width: 'max(100vw, 177.7778vh)',
            height: 'max(100vh, 56.25vw)',
          }}
        >
          {!imgFailed ? (
            <img
              src={POSTER_ART_URL}
              alt="1940年代欧洲木刻版画风格海报：无名者红围巾主角凝望穹顶市政厅与金色落日"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-fill block"
            />
          ) : (
            <div className="w-full h-full bg-[radial-gradient(circle_at_72%_18%,#bb8d46_0%,#687369_28%,#e4d1b6_58%,#191714_100%)]" />
          )}

          {/* Subtle breathing ochre sun halo directly over the golden disc */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full woodcut-sun-glow"
            style={{
              left: '64.5%',
              top: '5%',
              width: '15.5%',
              height: '27.5%',
              background:
                'radial-gradient(circle, rgba(226,178,86,0.52) 0%, rgba(187,141,70,0.18) 54%, transparent 74%)',
            }}
          />

          {/* Subtle printmaking paper grain unifying live menu ink with poster stock */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 woodcut-paper-overlay opacity-45" />

          {/* Quiet woodcut subtitle beneath the authentic hand-inked "无名者" title */}
          <div
            className="pointer-events-none absolute flex items-center gap-2 text-[#1d1914]/88"
            style={{
              left: '6.1%',
              top: '28.8%',
            }}
          >
            <span className="font-display font-semibold tracking-[0.26em] text-[clamp(11px,1.02vw,15px)] whitespace-nowrap">
              雾钟档案 · 1948
            </span>
          </div>

          {/* Quiet unboxed save summary line tucked neatly below subtitle when a save exists */}
          {latestSave && savedDistrictName && (
            <div
              className="pointer-events-none absolute text-[#3a3026]/85 font-mono-num text-[clamp(10px,0.78vw,12px)] tracking-[0.06em] whitespace-nowrap"
              style={{
                left: '6.2%',
                top: '32.4%',
              }}
            >
              {savedDistrictName} · 线索 {savedCluesCount}/{totalClues}
            </div>
          )}

          {/* Seamless feathered woodcut-ink mask covering baked bottom-left menu text only */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute woodcut-poster-menu-mask"
            style={{
              left: '4.0%',
              top: '59.2%',
              width: '19.8%',
              height: '37.2%',
            }}
          />
          {/* Solid interior ink core ensuring zero ghost bleed under live labels */}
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

          {/* Interactive woodcut menu column locked directly inside the left foliage shadow */}
          <main
            className="absolute flex flex-col items-center justify-between"
            style={{
              left: '6.6%',
              top: '62.2%',
              width: '14.8%',
              height: '32.2%',
            }}
          >
            <div className="w-full my-auto">{renderPosterMenuButtons(false)}</div>
            <WoodcutFiligree className="text-[#d6c8ad]/78 shrink-0 mt-1" />
          </main>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MOBILE / PORTRAIT: Vertical Woodcut Poster Edition                */}
      {/* ================================================================= */}
      <div className="flex md:hidden absolute inset-0 flex-col bg-[#141310]">
        <div className="relative h-[48%] w-full overflow-hidden shrink-0">
          {!imgFailed ? (
            <img
              src={POSTER_ART_URL}
              alt="无名者：雾钟档案海报"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-[28%_22%]"
            />
          ) : (
            <div className="w-full h-full bg-[radial-gradient(circle_at_70%_22%,#bb8d46_0%,#687369_34%,#e4d1b6_68%,#191714_100%)]" />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#141310] via-[#141310]/70 to-transparent"
          />
        </div>

        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-8 pt-2 gap-4 bg-[#141310]">
          <div className="text-center">
            <div className="font-display text-[36px] font-bold tracking-[0.22em] text-[#efe3cc] leading-none">
              无名者
            </div>
            <div className="mt-2 font-display text-[12px] tracking-[0.24em] text-[#cbb896]">
              雾钟档案 · 1948
              {latestSave && savedDistrictName ? ` · ${savedDistrictName} ${savedCluesCount}/${totalClues}` : ''}
            </div>
          </div>

          <div className="w-full max-w-[220px]">{renderPosterMenuButtons(true)}</div>
          <WoodcutFiligree className="text-[#c9b99b]/70 mt-1" />
        </main>
      </div>
    </div>
  );
};
