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
    className={`w-full max-w-[164px] h-auto ${className}`}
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
 * Density scales smoothly with viewport area so ultrawide and mobile feel equally balanced.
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

    let drops: Array<{
      x: number;
      y: number;
      len: number;
      speed: number;
      alpha: number;
      w: number;
    }> = [];
    let motes: Array<{
      x: number;
      y: number;
      r: number;
      vx: number;
      vy: number;
      phase: number;
      alpha: number;
    }> = [];

    const seedParticles = (w: number, h: number) => {
      const areaRatio = Math.max(0.45, Math.min(1.65, (w * h) / (1440 * 900)));
      const dropCount = Math.round(76 * areaRatio);
      const moteCount = Math.round(28 * areaRatio);

      drops = Array.from({ length: dropCount }, (_, i) => {
        const s1 = Math.sin(i * 12.9898) * 43758.5453;
        const s2 = Math.sin(i * 78.233) * 19341.1234;
        const r1 = s1 - Math.floor(s1);
        const r2 = s2 - Math.floor(s2);
        return {
          x: r1 * w,
          y: r2 * h,
          len: 26 + (i % 5) * 10,
          speed: 195 + (i % 7) * 44,
          alpha: 0.08 + (i % 4) * 0.03,
          w: i % 3 === 0 ? 1.15 : 0.75,
        };
      });

      motes = Array.from({ length: moteCount }, (_, i) => {
        const r1 = Math.abs(Math.sin(i * 45.164));
        const r2 = Math.abs(Math.cos(i * 23.719));
        return {
          x: r1 * w,
          y: r2 * h,
          r: 1.3 + (i % 4) * 0.85,
          vx: -8 - (i % 5) * 4.2,
          vy: -4.5 + (i % 3) * 3.8,
          phase: i * 0.85,
          alpha: 0.16 + (i % 4) * 0.055,
        };
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles(width, height);
    };
    resize();

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const fogBands = [
      { baseY: 0.28, speed: 0.15, amp: 0.07, rx: 0.42, ry: 0.23, alpha: 0.22, color: '242,228,204' },
      { baseY: 0.56, speed: -0.11, amp: 0.09, rx: 0.48, ry: 0.26, alpha: 0.18, color: '188,194,184' },
      { baseY: 0.78, speed: 0.13, amp: 0.08, rx: 0.38, ry: 0.21, alpha: 0.15, color: '226,206,174' },
    ];

    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < fogBands.length; i++) {
        const f = fogBands[i];
        const cx = width * (0.52 + Math.sin(t * f.speed + i * 2.1) * 0.24);
        const cy = height * (f.baseY + Math.cos(t * f.speed * 0.8 + i) * f.amp * 0.32);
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

      ctx.lineCap = 'round';
      for (const d of drops) {
        if (!prefersReduced) {
          d.x -= d.speed * 0.22 * dt;
          d.y += d.speed * dt;
          if (d.y > height + d.len) {
            d.y = -d.len;
            d.x = (d.x + width * 1.3) % (width * 1.25);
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

      for (const m of motes) {
        if (!prefersReduced) {
          m.x += m.vx * dt;
          m.y += (m.vy + Math.sin(t * 1.1 + m.phase) * 8) * dt;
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
      className={`w-full flex flex-col items-center ${compact ? 'gap-1.5' : 'gap-1'}`}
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
                ? 'min-h-[44px] px-5 py-2.5 text-[16px]'
                : 'min-h-[34px] xl:min-h-[38px] px-4 py-2 text-[clamp(13.5px,1.05vw,16.5px)]'
            } ${
              isPrimary
                ? 'woodcut-stamp-static-btn text-[#f3ead6]'
                : 'woodcut-link-static-btn text-[#e8dcc4] bg-transparent'
            }`}
          >
            <span>{entry.label}</span>
            {entry.suffix && (
              <span className="text-[10.5px] tracking-[0.1em] text-[#e6c580] font-normal">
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
      {/* ================================================================= */}
      {/* DESKTOP & LANDSCAPE: Viewport-Adaptive Layout (No Clipping Ever)  */}
      {/* ================================================================= */}
      <div className="hidden md:block absolute inset-0 overflow-hidden bg-[#191714]">
        {/* LAYER 1: Full-Viewport Live Animated Atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden woodcut-bg-fade-in"
        >
          <div
            className="absolute -inset-[8%] woodcut-bg-drift"
            style={{
              background:
                'radial-gradient(circle at 72% 18%, #c79647 0%, #687369 27%, #e4d1b6 57%, #191714 100%)',
            }}
          />

          {/* Soft feathered parchment lift behind the upper-left title across all aspect ratios */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 46% 52% at 18% 30%, rgba(238,223,196,0.44) 0%, rgba(228,209,182,0.14) 55%, transparent 80%)',
            }}
          />

          {/* Breathing golden orb anchored proportionally to the upper-right sky */}
          <div
            className="absolute rounded-full woodcut-orb-live"
            style={{
              right: 'clamp(4%, 13vw, 18%)',
              top: 'clamp(1%, 4vh, 9%)',
              width: 'clamp(220px, 28vw, 480px)',
              height: 'clamp(220px, 28vw, 480px)',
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

        {/* LAYER 2 + 3: Responsive Safe-Zone Foreground (Zero Overflow on 4:3, 16:9, 21:9, Short Laptops) */}
        <div
          className="relative z-10 h-full w-full flex flex-col justify-between pointer-events-none"
          style={{
            paddingInline: 'clamp(36px, 6.2vw, 112px)',
            paddingBlock: 'clamp(24px, 5.5vh, 64px)',
          }}
        >
          {/* Animated Title Lockup (upper-left parchment field) */}
          <header
            className="self-start max-w-full"
            style={{ marginTop: 'clamp(8px, 12vh, 140px)' }}
          >
            <div className="woodcut-title-live">
              <h1 className="font-display font-semibold tracking-[0.22em] text-[clamp(16px,1.45vw,22px)] whitespace-nowrap leading-none woodcut-title-shimmer">
                无名者 · 雾钟档案 · 1948
              </h1>
            </div>

            {latestSave && savedDistrictName && (
              <p className="mt-3 font-mono-num text-[clamp(11px,0.85vw,12.5px)] tracking-[0.06em] text-[#3a3026]/88 whitespace-nowrap woodcut-title-enter">
                {savedDistrictName} · 线索 {savedCluesCount}/{totalClues}
              </p>
            )}
          </header>

          {/* Bottom Row: 100% Static Menu Panel + Quiet Atmospheric Colophon */}
          <div className="flex items-end justify-between gap-8 mt-auto pt-4">
            {/* Static Dark Woodcut Menu Panel — mask & backing concentrically locked */}
            <div className="relative pointer-events-auto shrink-0">
              {/* Feathered dark halo mask mathematically centered around the menu card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute woodcut-menu-mask-ring"
              />

              <main
                className="relative flex flex-col items-center justify-between bg-[#12120f] rounded-[2px] border border-[#d6c8ad]/10"
                style={{
                  width: 'clamp(204px, 16vw, 248px)',
                  paddingInline: 'clamp(12px, 1vw, 18px)',
                  paddingBlock: 'clamp(14px, 2vh, 22px)',
                  gap: 'clamp(10px, 1.8vh, 18px)',
                }}
              >
                {renderMenuButtons(false)}
                <WoodcutFiligree className="text-[#d6c8ad]/76 shrink-0" />
              </main>
            </div>

            {/* Quiet Edition Imprint balancing wide & ultrawide viewports */}
            <div
              aria-hidden="true"
              className="hidden lg:block pb-1 text-right font-display tracking-[0.26em] text-[#efe3cc]/58 text-[11px] leading-relaxed whitespace-nowrap"
            >
              <div>FOGBELL ARCHIVE</div>
              <div className="opacity-70 text-[10px]">THE NAMELESS · 1948</div>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MOBILE / PORTRAIT: Dynamic Safe-Area Layout (100dvh, Thumb-Ready) */}
      {/* ================================================================= */}
      <div className="flex md:hidden absolute inset-0 h-[100dvh] flex-col bg-[#141310] overflow-hidden">
        <div className="relative flex-1 min-h-[32vh] w-full overflow-hidden woodcut-bg-fade-in">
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
              right: '6%',
              top: '6%',
              width: 'clamp(140px, 42vw, 240px)',
              height: 'clamp(140px, 42vw, 240px)',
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
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#141310] via-[#141310]/78 to-transparent"
          />
        </div>

        <main
          className="relative z-10 shrink-0 flex flex-col items-center justify-center px-6 pt-2 gap-4 bg-[#141310]"
          style={{ paddingBottom: 'max(22px, env(safe-area-inset-bottom))' }}
        >
          <div className="text-center woodcut-title-live">
            <h1 className="font-display font-semibold text-[clamp(15px,4.4vw,18px)] tracking-[0.2em] whitespace-nowrap leading-none woodcut-title-shimmer-light">
              无名者 · 雾钟档案 · 1948
            </h1>
            {latestSave && savedDistrictName && (
              <p className="mt-2 font-mono-num text-[11px] tracking-[0.06em] text-[#cbb896]/85 whitespace-nowrap">
                {savedDistrictName} · 线索 {savedCluesCount}/{totalClues}
              </p>
            )}
          </div>

          <div className="w-full max-w-[260px]">{renderMenuButtons(true)}</div>
          <WoodcutFiligree className="text-[#c9b99b]/70 mt-0.5" />
        </main>
      </div>
    </div>
  );
};
