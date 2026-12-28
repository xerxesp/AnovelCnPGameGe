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

/**
 * Full-bleed lightweight ambient atmosphere canvas:
 * drifting fog wisps, slanted fine rain streaks, and slow warm floating dust motes.
 * Runs completely behind the static menu panel.
 */
const AtmosphericRainCanvas: React.FC<{ className?: string }> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const drops = Array.from({ length: 78 }, (_, i) => {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 19341.1234;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      return {
        x: r1 * width,
        y: r2 * height,
        len: 26 + (i % 5) * 11,
        speed: 190 + (i % 7) * 48,
        alpha: 0.08 + (i % 4) * 0.032,
        w: i % 3 === 0 ? 1.15 : 0.75,
      };
    });

    const motes = Array.from({ length: 28 }, (_, i) => {
      const r1 = Math.abs(Math.sin(i * 45.164));
      const r2 = Math.abs(Math.cos(i * 23.719));
      return {
        x: r1 * width,
        y: r2 * height,
        r: 1.4 + (i % 4) * 0.9,
        vx: -8 - (i % 5) * 4.5,
        vy: -5 + (i % 3) * 4,
        phase: i * 0.85,
        alpha: 0.16 + (i % 4) * 0.06,
      };
    });

    const fogBands = [
      { baseY: 0.3, speed: 0.16, amp: 0.08, rx: 0.44, ry: 0.24, alpha: 0.22, color: '240,226,202' },
      { baseY: 0.56, speed: -0.11, amp: 0.1, rx: 0.48, ry: 0.26, alpha: 0.18, color: '188,194,184' },
      { baseY: 0.76, speed: 0.14, amp: 0.09, rx: 0.4, ry: 0.22, alpha: 0.15, color: '226,206,174' },
    ];

    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      // Slow drifting atmospheric fog puffs
      for (let i = 0; i < fogBands.length; i++) {
        const f = fogBands[i];
        const cx = width * (0.5 + Math.sin(t * f.speed + i * 2.1) * 0.26);
        const cy = height * (f.baseY + Math.cos(t * f.speed * 0.8 + i) * f.amp * 0.35);
        const rx = width * f.rx;
        const ry = height * f.ry;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
        g.addColorStop(0, `rgba(${f.color}, ${f.alpha})`);
        g.addColorStop(0.55, `rgba(${f.color}, ${f.alpha * 0.35})`);
        g.addColorStop(1, `rgba(${f.color}, 0)`);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / Math.max(1, rx));
        ctx.translate(-cx, -cy);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Soft angled rain streaks
      ctx.lineCap = 'round';
      for (const d of drops) {
        if (!prefersReduced) {
          d.x -= d.speed * 0.22 * dt;
          d.y += d.speed * dt;
          if (d.y > height + d.len) {
            d.y = -d.len;
            d.x = ((d.x + width * 1.3) % (width * 1.25));
          }
          if (d.x < -d.len) {
            d.x = width + d.len * 0.5;
          }
        }
        ctx.strokeStyle = `rgba(248, 236, 210, ${d.alpha})`;
        ctx.lineWidth = d.w;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
        ctx.stroke();
      }

      // Floating warm dust/pollen motes drifting through the ochre haze
      for (const m of motes) {
        if (!prefersReduced) {
          m.x += m.vx * dt;
          m.y += (m.vy + Math.sin(t * 1.1 + m.phase) * 9) * dt;
          if (m.x < -12) m.x = width + 12;
          if (m.y < -12) m.y = height + 12;
          if (m.y > height + 12) m.y = -12;
        }
        const twinkle = 0.62 + 0.38 * Math.sin(t * 1.8 + m.phase);
        ctx.fillStyle = `rgba(255, 236, 188, ${m.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
};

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
      {/* DESKTOP & LANDSCAPE: Live Animated Backdrop + Completely Static Menu */}
      {/* ================================================================= */}
      <div className="hidden md:flex absolute inset-0 items-center justify-start overflow-hidden bg-[#191714]">
        {/* LAYER 1: Full-Viewport Animated Background (always moving smoothly from frame 1) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden woodcut-bg-fade-in"
        >
          {/* Drifting radial parchment/ochre/slate gradient canvas */}
          <div
            className="absolute -inset-[8%] woodcut-bg-drift"
            style={{
              background:
                'radial-gradient(circle at 72% 18%, #c79647 0%, #687369 27%, #e4d1b6 57%, #191714 100%)',
            }}
          />

          {/* Breathing golden orb in upper-right sky */}
          <div
            className="absolute rounded-full woodcut-orb-live"
            style={{
              right: '14%',
              top: '3%',
              width: '28vw',
              height: '28vw',
              maxWidth: '460px',
              maxHeight: '460px',
              background:
                'radial-gradient(circle, rgba(244,200,104,0.68) 0%, rgba(196,144,64,0.28) 46%, transparent 74%)',
            }}
          />

          {/* Live 60fps fog wisps, slanted fine rain streaks & drifting warm motes */}
          <AtmosphericRainCanvas className="absolute inset-0 w-full h-full" />

          {/* Archival printmaking texture */}
          <div className="absolute inset-0 woodcut-paper-overlay opacity-45" />
          <div className="absolute -inset-[4%] crpg-archival-grain" />
        </div>

        {/* LAYER 2: Title Only (independent gentle float + smooth traveling ink sheen) */}
        <div
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2"
          style={stageStyle}
        >
          <div
            className="absolute flex items-center woodcut-title-live"
            style={{ left: '6.1%', top: '28.2%' }}
          >
            <h1 className="font-display font-semibold tracking-[0.24em] text-[clamp(15px,1.48vw,22px)] whitespace-nowrap leading-none woodcut-title-shimmer">
              无名者 · 雾钟档案 · 1948
            </h1>
          </div>

          {latestSave && savedDistrictName && (
            <div
              className="absolute text-[#3a3026]/88 font-mono-num text-[clamp(10px,0.82vw,12.5px)] tracking-[0.06em] whitespace-nowrap woodcut-title-enter"
              style={{ left: '6.2%', top: '33.1%' }}
            >
              {savedDistrictName} · 线索 {savedCluesCount}/{totalClues}
            </div>
          )}
        </div>

        {/* LAYER 3: 100% Static Menu Panel & Buttons (ZERO animation, ZERO transform) */}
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
      {/* MOBILE / PORTRAIT: Vertical Layout (Backdrop + Title Animated, Menu Still) */}
      {/* ================================================================= */}
      <div className="flex md:hidden absolute inset-0 flex-col bg-[#141310] overflow-hidden">
        <div className="relative h-[46%] w-full overflow-hidden shrink-0 woodcut-bg-fade-in">
          <div
            aria-hidden="true"
            className="absolute -inset-[10%] woodcut-bg-drift"
            style={{
              background:
                'radial-gradient(circle at 70% 22%, #c79647 0%, #687369 34%, #e4d1b6 68%, #191714 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full woodcut-orb-live"
            style={{
              right: '8%',
              top: '6%',
              width: '44vw',
              height: '44vw',
              background:
                'radial-gradient(circle, rgba(244,200,104,0.64) 0%, rgba(196,144,64,0.24) 52%, transparent 74%)',
            }}
          />
          <AtmosphericRainCanvas className="absolute inset-0 w-full h-full" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 woodcut-paper-overlay opacity-45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#141310] via-[#141310]/70 to-transparent"
          />
        </div>

        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-8 pt-2 gap-5 bg-[#141310]">
          <div className="text-center woodcut-title-live">
            <h1 className="font-display font-semibold text-[17px] tracking-[0.24em] whitespace-nowrap leading-none woodcut-title-shimmer-light">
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
