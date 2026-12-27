import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Disc3,
  FileJson,
  Film,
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

interface RainStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
  layer: 0 | 1 | 2;
}

interface RainRipple {
  x: number;
  y: number;
  rx: number;
  maxRx: number;
  alpha: number;
  speed: number;
}

interface MistMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

/**
 * Lightweight DPR-scaled 1948 nocturnal rain canvas:
 * Three parallax rain planes that catch warm amber gaslamp light over the right harbor
 * while dimming into cool sepia mist on the left, paired with wet-cobble micro-ripples
 * and drifting gaslamp drizzle motes. Honors prefers-reduced-motion.
 */
const NocturnalRainCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastTime = 0;

    const streaks: RainStreak[] = [];
    const ripples: RainRipple[] = [];
    const motes: MistMote[] = [];

    const seedScene = (w: number, h: number) => {
      streaks.length = 0;
      ripples.length = 0;
      motes.length = 0;

      const areaFactor = Math.min(1.35, Math.max(0.65, (w * h) / (1440 * 900)));
      const farCount = Math.round(68 * areaFactor);
      const midCount = Math.round(46 * areaFactor);
      const nearCount = Math.round(12 * areaFactor);

      for (let i = 0; i < farCount; i++) {
        streaks.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 14 + Math.random() * 14,
          speed: 360 + Math.random() * 140,
          alpha: 0.06 + Math.random() * 0.08,
          width: 0.65,
          layer: 0,
        });
      }
      for (let i = 0; i < midCount; i++) {
        streaks.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 26 + Math.random() * 24,
          speed: 580 + Math.random() * 220,
          alpha: 0.1 + Math.random() * 0.13,
          width: 0.95,
          layer: 1,
        });
      }
      for (let i = 0; i < nearCount; i++) {
        streaks.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 46 + Math.random() * 34,
          speed: 880 + Math.random() * 260,
          alpha: 0.12 + Math.random() * 0.12,
          width: 1.35,
          layer: 2,
        });
      }

      for (let i = 0; i < 14; i++) {
        motes.push({
          x: w * (0.48 + Math.random() * 0.44),
          y: h * (0.16 + Math.random() * 0.62),
          r: 1.1 + Math.random() * 2.1,
          vx: -7 + Math.random() * 14,
          vy: -4 - Math.random() * 8,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.14 + Math.random() * 0.24,
        });
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedScene(width, height);
    };

    const windRatio = -0.22; // ~12.4° wind slant matching the stormy night art

    const drawFrame = (dt: number, elapsedSec: number) => {
      ctx.clearRect(0, 0, width, height);

      // Harbor gaslamp cone coordinates (aligns with key art lantern on right two-thirds)
      const lampX = width * 0.72;
      const lampY = height * 0.43;
      const lampRadius = Math.max(width, height) * 0.34;

      // 1. Subtle warm drifting mist motes catching gaslamp backlight
      for (const m of motes) {
        if (dt > 0) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.y < height * 0.08 || m.x < width * 0.4 || m.x > width * 0.98) {
            m.x = width * (0.56 + Math.random() * 0.34);
            m.y = height * (0.64 + Math.random() * 0.24);
          }
        }
        const flicker = 0.65 + 0.35 * Math.sin(elapsedSec * 1.4 + m.phase);
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.8);
        grad.addColorStop(0, `rgba(250, 218, 146, ${(m.alpha * flicker).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(218, 162, 76, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Three-plane parallax rain streaks with dynamic amber gaslamp scattering
      ctx.lineCap = 'round';
      for (const s of streaks) {
        if (dt > 0) {
          s.y += s.speed * dt;
          s.x += s.speed * windRatio * dt;
          if (s.y - s.len > height + 20 || s.x < -80) {
            s.x = Math.random() * (width + 180) - 40;
            s.y = -20 - Math.random() * 140;
          }
        }

        const dx = s.x - lampX;
        const dy = s.y - lampY;
        const distSq = dx * dx + dy * dy;
        const lampBoost = Math.max(0, 1 - Math.sqrt(distSq) / lampRadius);

        const tailX = s.x - s.len * windRatio;
        const tailY = s.y - s.len;

        const r = Math.round(212 + lampBoost * 42);
        const g = Math.round(206 + lampBoost * 14);
        const b = Math.round(190 - lampBoost * 44);
        const alpha = Math.min(0.46, s.alpha + lampBoost * (s.layer === 1 ? 0.18 : 0.1));

        const grad = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.55).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      // 3. Occasional subtle wet-pavement splash ripples in lower harbor strip
      if (dt > 0 && ripples.length < 7 && Math.random() < dt * 4.2) {
        ripples.push({
          x: width * (0.36 + Math.random() * 0.58),
          y: height * (0.8 + Math.random() * 0.16),
          rx: 2,
          maxRx: 14 + Math.random() * 16,
          alpha: 0.24 + Math.random() * 0.14,
          speed: 22 + Math.random() * 14,
        });
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        if (dt > 0) {
          rp.rx += rp.speed * dt;
          if (rp.rx >= rp.maxRx) {
            ripples.splice(i, 1);
            continue;
          }
        }
        const progress = rp.rx / rp.maxRx;
        const fade = (1 - progress) * rp.alpha;
        ctx.strokeStyle = `rgba(232, 206, 152, ${fade.toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.rx, rp.rx * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    resize();
    window.addEventListener('resize', resize);

    if (prefersReduced) {
      drawFrame(0, 0);
    } else {
      const start = performance.now();
      lastTime = start;
      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        drawFrame(dt, (now - start) / 1000);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    />
  );
};

/**
 * Hidden inline SVG filter bank imparting subtle 1948 letterpress edge distress,
 * horizontal brushed-brass micro-pitting, and aged patina strictly within glyph silhouettes.
 */
const LetterpressMetalFilterDefs: React.FC = () => (
  <svg
    width="0"
    height="0"
    className="absolute pointer-events-none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <filter
        id="crpg-lead-patina"
        x="-8%"
        y="-14%"
        width="116%"
        height="128%"
        colorInterpolationFilters="sRGB"
      >
        {/* Brushed metal horizontal pitting & letterpress ink grain */}
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.065 0.78"
          numOctaves="3"
          seed="48"
          result="brushedNoise"
        />
        <feColorMatrix
          in="brushedNoise"
          type="matrix"
          values="0 0 0 0 0.14
                  0 0 0 0 0.09
                  0 0 0 0 0.05
                  0 0 0 0.42 -0.14"
          result="patinaGrain"
        />
        {/* Subtle organic 1948 cast-lead ink edge wobble */}
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.34"
          numOctaves="2"
          seed="19"
          result="edgeNoise"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="edgeNoise"
          scale="0.72"
          xChannelSelector="R"
          yChannelSelector="G"
          result="roughened"
        />
        {/* Clip micro-pitting strictly inside the letterforms */}
        <feComposite
          in="patinaGrain"
          in2="roughened"
          operator="in"
          result="clippedPatina"
        />
        <feMerge>
          <feMergeNode in="roughened" />
          <feMergeNode in="clippedPatina" />
        </feMerge>
      </filter>
    </defs>
  </svg>
);

/**
 * Tapered 1948 copperplate burin engraving ticks flanking the monumental wordmark.
 */
const EngravingFlankTicks: React.FC<{ mirrored?: boolean }> = ({ mirrored = false }) => (
  <svg
    viewBox="0 0 36 32"
    className={`hidden sm:block w-[26px] lg:w-[32px] h-auto shrink-0 text-[#c9a35d]/70 ${
      mirrored ? '-scale-x-100' : ''
    }`}
    aria-hidden="true"
  >
    <line x1="2" y1="16" x2="34" y2="16" stroke="currentColor" strokeWidth="1.15" />
    <line x1="12" y1="10" x2="34" y2="10" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.62" />
    <line x1="12" y1="22" x2="34" y2="22" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.62" />
    <polygon points="34,16 30,13.2 26,16 30,18.8" fill="#8f2f26" stroke="#e2be72" strokeWidth="0.65" />
  </svg>
);

/**
 * Classic CRPG Sculpted Crest & 1948 Letterpress Forged-Metal Title Lockup:
 * 4-strata stacked typography (cast cavity shadow → oxidized bronze chamfer bevel
 * → horizon-reflection brushed brass + woodcut crosshatch + SVG patina pitting
 * → top-edge specular catchlight + slow gaslamp sheen sweep).
 */
const ClassicCrpgTitleLockup: React.FC = () => {
  const [crestFailed, setCrestFailed] = useState(false);

  return (
    <header className="relative flex flex-col items-center text-center select-none w-full">
      <LetterpressMetalFilterDefs />

      {/* Bespoke Engraved Antique Bronze Fogbell Crest */}
      <div className="relative w-[158px] h-[158px] sm:w-[190px] sm:h-[190px] lg:w-[208px] lg:h-[208px] flex items-center justify-center">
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

      {/* Engraved Open Chamfered Eyebrow — 无 名 者 */}
      <div className="-mt-2.5 sm:-mt-3 flex items-center justify-center gap-3 w-full max-w-[276px]">
        <svg viewBox="0 0 64 10" className="h-[8px] flex-1 max-w-[68px]" aria-hidden="true">
          <line x1="0" y1="5" x2="54" y2="5" stroke="url(#eyebrowFadeL)" strokeWidth="0.9" />
          <polygon points="56,5 60,2 64,5 60,8" fill="none" stroke="#d5b36e" strokeWidth="0.85" />
          <defs>
            <linearGradient id="eyebrowFadeL" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(213,179,110,0)" />
              <stop offset="100%" stopColor="rgba(213,179,110,0.85)" />
            </linearGradient>
          </defs>
        </svg>

        <span className="crpg-title-kicker text-[13.5px] sm:text-[15px] font-bold tracking-[0.6em] pl-[0.6em] whitespace-nowrap">
          无名者
        </span>

        <svg viewBox="0 0 64 10" className="h-[8px] flex-1 max-w-[68px] -scale-x-100" aria-hidden="true">
          <line x1="0" y1="5" x2="54" y2="5" stroke="url(#eyebrowFadeR)" strokeWidth="0.9" />
          <polygon points="56,5 60,2 64,5 60,8" fill="none" stroke="#d5b36e" strokeWidth="0.85" />
          <defs>
            <linearGradient id="eyebrowFadeR" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(213,179,110,0)" />
              <stop offset="100%" stopColor="rgba(213,179,110,0.85)" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Monumental 4-Layer Forged Bronze & 1948 Woodcut Title Wordmark */}
      <div className="mt-1.5 sm:mt-2 flex items-center justify-center gap-2 sm:gap-3 w-full">
        <EngravingFlankTicks />

        <h1
          className="relative inline-grid crpg-wordmark-stack text-[44px] sm:text-[56px] lg:text-[64px] tracking-[0.16em] sm:tracking-[0.2em] whitespace-nowrap"
          style={{ padding: '0.06em 0 0.08em 0.18em' }}
        >
          {/* Stratum 1: Cast Deep Cavity Shadow */}
          <span
            aria-hidden="true"
            className="col-start-1 row-start-1 crpg-metal-shadow translate-y-[2.5px] pointer-events-none"
          >
            雾钟档案
          </span>

          {/* Stratum 2: Oxidized Cast-Bronze Chamfer Rim */}
          <span
            aria-hidden="true"
            className="col-start-1 row-start-1 crpg-metal-bevel translate-y-[0.8px] pointer-events-none"
          >
            雾钟档案
          </span>

          {/* Stratum 3: Horizon-Reflection Aged Brass + Woodcut Crosshatch + SVG Lead Patina */}
          <span className="col-start-1 row-start-1 crpg-metal-face">
            雾钟档案
          </span>

          {/* Stratum 4a: Crisp Upper-Bevel Specular Catchlight */}
          <span
            aria-hidden="true"
            className="col-start-1 row-start-1 crpg-metal-catchlight -translate-y-[0.7px] pointer-events-none"
          >
            雾钟档案
          </span>

          {/* Stratum 4b: Slow Swaying Gaslamp Metallic Sheen Sweep */}
          <span
            aria-hidden="true"
            className="col-start-1 row-start-1 crpg-metal-sheen pointer-events-none"
          >
            雾钟档案
          </span>
        </h1>

        <EngravingFlankTicks mirrored />
      </div>

      {/* Engraved Blade Rule + Specimen Colophon */}
      <div className="mt-2.5 sm:mt-3 flex flex-col items-center gap-2 w-full max-w-[336px]">
        <div className="flex items-center gap-2 w-full" aria-hidden="true">
          <div className="flex-1 flex flex-col gap-[2px]">
            <div className="h-[1px] bg-gradient-to-r from-transparent via-[#c7a158]/50 to-[#e3c278]/92" />
            <div className="h-[0.5px] bg-gradient-to-r from-transparent to-[#a58142]/45" />
          </div>
          <svg viewBox="0 0 18 14" className="w-[15px] h-[12px] shrink-0" aria-hidden="true">
            <polygon points="9,1 16,7 9,13 2,7" fill="none" stroke="#d8b56c" strokeWidth="1" />
            <polygon points="9,3.6 13,7 9,10.4 5,7" fill="#8f2f26" />
          </svg>
          <div className="flex-1 flex flex-col gap-[2px]">
            <div className="h-[1px] bg-gradient-to-l from-transparent via-[#c7a158]/50 to-[#e3c278]/92" />
            <div className="h-[0.5px] bg-gradient-to-l from-transparent to-[#a58142]/45" />
          </div>
        </div>

        <div className="flex items-center justify-center gap-2.5">
          <span aria-hidden="true" className="text-[7px] text-[#b99552]/70">
            ◆
          </span>
          <span className="crpg-colophon-metal text-[9.5px] sm:text-[10.5px] font-semibold tracking-[0.4em] pl-[0.4em] whitespace-nowrap">
            THE NAMELESS · 1948
          </span>
          <span aria-hidden="true" className="text-[7px] text-[#b99552]/70">
            ◆
          </span>
        </div>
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
  onReplayPrologue?: () => void;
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
  onReplayPrologue,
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

  const romanNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const rawSecondaryItems: Array<{
    label: string;
    meta?: string;
    icon: React.ReactNode;
    onClick: () => void;
    tone?: 'default' | 'alert';
  }> = [
    ...(latestSave
      ? [
          {
            label: '新开调查夜',
            icon: <CrpgFogbellIcon className="w-[15px] h-[15px] text-[#cfa758] shrink-0" />,
            onClick: () => {
              playClick(560);
              onStartNewGame();
            },
          },
        ]
      : []),
    ...(onReplayPrologue
      ? [
          {
            label: '重看序幕',
            icon: (
              <Film className="w-[15px] h-[15px] text-[#b9a478] group-hover:text-[#ead08f] shrink-0 transition-colors" />
            ),
            onClick: () => {
              playClick(540);
              onReplayPrologue();
            },
          },
        ]
      : []),
    {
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
  const secondaryItems = rawSecondaryItems.map((item, idx) => ({
    ...item,
    numeral: romanNumerals[idx + 1] ?? String(idx + 2),
  }));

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

        {/* Layered Harbor Mist Banks (Compositor-Only Counter-Drift) */}
        <div className="crpg-mist-drift-alt pointer-events-none absolute -inset-x-20 top-[18%] h-[42%] bg-[radial-gradient(ellipse_at_68%_45%,rgba(196,176,136,0.12)_0%,rgba(42,38,34,0.06)_44%,transparent_72%)]" />
        <div className="crpg-mist-drift pointer-events-none absolute -inset-x-16 bottom-0 h-[56%] bg-[radial-gradient(ellipse_at_35%_85%,rgba(168,176,174,0.16)_0%,rgba(30,36,38,0.08)_42%,transparent_72%)]" />

        {/* Subtle Breathing Warm Gaslamp Volumetric Glow */}
        <div className="crpg-gaslamp-pulse pointer-events-none absolute inset-0" />

        {/* Atmospheric Base Rain Haze + Live Three-Plane Gaslamp-Lit Rain Canvas */}
        <div className="crpg-rain-layer pointer-events-none absolute -inset-y-12 inset-x-0 opacity-75" />
        <NocturnalRainCanvas />

        {/* Organic Left Scrim + 1948 Copperplate Edge-Burn Vignette */}
        <div className="crpg-atmospheric-scrim pointer-events-none absolute inset-0" />
        <div className="crpg-vintage-vignette pointer-events-none absolute inset-0" />

        {/* Subtle 1948 Archival Silver-Gelatin Film Grain */}
        <div className="crpg-archival-grain pointer-events-none absolute -inset-8" />

        {/* Whisper-Subtle Outer Hairline Frame with Pure Geometric Registration Marks */}
        <div className="pointer-events-none absolute inset-3 sm:inset-5 border border-[#c59b45]/20 shadow-[inset_0_0_0_1px_rgba(248,228,176,0.05)]">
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
