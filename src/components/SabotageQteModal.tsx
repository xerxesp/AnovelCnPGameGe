import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Hammer, X } from 'lucide-react';
import { CHAOS_FLOOR_META, type ChaosFloorKind, type QteTier } from '../engine/chaosSystem';
import { playQteHit, playQteTick } from '../utils/sound';

interface SabotageQteModalProps {
  open: boolean;
  title: string;
  floorKind: ChaosFloorKind;
  difficulty?: 'easy' | 'medium' | 'hard';
  onResolve: (tier: QteTier) => void;
  onCancel: () => void;
}

/**
 * 1940s Brass Caliper Sliding-Needle QTE for Physical Chaos ("物理混乱").
 * - Smooth rAF-driven brass pointer oscillating over a parchment calibration bar.
 * - Click / Tap / Space / Enter locks the needle and resolves Perfect / Good / Miss.
 * - Respects prefers-reduced-motion with a crisp rhythmic cadence fallback.
 */
export const SabotageQteModal: React.FC<SabotageQteModalProps> = ({
  open,
  title,
  floorKind,
  difficulty = 'medium',
  onResolve,
  onCancel,
}) => {
  const [resolved, setResolved] = useState<QteTier | null>(null);
  const [lockedPct, setLockedPct] = useState<number>(50);
  const needleRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<number>(8);
  const dirRef = useRef<number>(1);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const lastTickBandRef = useRef<number>(-1);
  const doneTimerRef = useRef<number | null>(null);

  const reducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const meta = CHAOS_FLOOR_META[floorKind];

  // Calibration zones (%)
  const zoneCenter = difficulty === 'easy' ? 50 : difficulty === 'hard' ? 62 : 56;
  const goodHalf = difficulty === 'easy' ? 20 : difficulty === 'hard' ? 12 : 16;
  const perfectHalf = difficulty === 'easy' ? 7 : difficulty === 'hard' ? 4 : 5.5;
  const speedPctPerSec = difficulty === 'easy' ? 78 : difficulty === 'hard' ? 126 : 98;

  // Reset state whenever opened
  useEffect(() => {
    if (!open) return;
    setResolved(null);
    posRef.current = 6;
    dirRef.current = 1;
    lastTimeRef.current = 0;
    lastTickBandRef.current = -1;
    setLockedPct(50);

    if (needleRef.current) {
      needleRef.current.style.left = reducedMotion ? `${zoneCenter}%` : '6%';
    }
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, [open, reducedMotion, zoneCenter]);

  // Smooth rAF sliding needle loop (skipped in reduced-motion mode)
  useEffect(() => {
    if (!open || resolved !== null || reducedMotion) return;

    const tick = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      posRef.current += dirRef.current * speedPctPerSec * dt;
      if (posRef.current >= 96) {
        posRef.current = 96;
        dirRef.current = -1;
      } else if (posRef.current <= 4) {
        posRef.current = 4;
        dirRef.current = 1;
      }

      const band = Math.floor(posRef.current / 20);
      if (band !== lastTickBandRef.current) {
        lastTickBandRef.current = band;
        playQteTick();
      }

      if (needleRef.current) {
        needleRef.current.style.left = `${posRef.current.toFixed(2)}%`;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [open, resolved, reducedMotion, speedPctPerSec]);

  const lockNeedle = useCallback(() => {
    if (!open || resolved !== null) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    let finalPct = posRef.current;
    let tier: QteTier;

    if (reducedMotion) {
      // Static accessibility mode: deterministic high-fairness strike
      finalPct = zoneCenter;
      tier = 'perfect';
    } else {
      const dist = Math.abs(finalPct - zoneCenter);
      if (dist <= perfectHalf) tier = 'perfect';
      else if (dist <= goodHalf) tier = 'good';
      else tier = 'miss';
    }

    setLockedPct(finalPct);
    setResolved(tier);
    playQteHit(tier);

    doneTimerRef.current = window.setTimeout(() => {
      onResolve(tier);
    }, 680);
  }, [open, resolved, reducedMotion, zoneCenter, perfectHalf, goodHalf, onResolve]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        lockNeedle();
      } else if (e.key === 'Escape' && resolved === null) {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, resolved, lockNeedle, onCancel]);

  if (!open) return null;

  const resultLabel =
    resolved === 'perfect'
      ? '精准破坏'
      : resolved === 'good'
      ? '勉强破坏'
      : '失手惊动';
  const resultColor =
    resolved === 'perfect'
      ? '#6ec49c'
      : resolved === 'good'
      ? '#e3c06c'
      : '#e27b70';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`场景破坏 QTE：${title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && resolved === null) onCancel();
      }}
    >
      <div className="relative w-full max-w-md border-2 border-[#c59b45]/80 bg-[#17130f]/98 p-5 text-[#f1e7d2] shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        {/* Corner ticks */}
        <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-[#e3c278]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-[#e3c278]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-[#e3c278]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-[#e3c278]" />

        <div className="flex items-start justify-between gap-3 border-b border-[#c59b45]/25 pb-2.5">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-[#d9b265]">
              <Hammer className="h-3 w-3" />
              <span>物理混乱 · 动作判定</span>
            </div>
            <h3 className="mt-0.5 font-serif text-lg font-bold tracking-wide text-[#f6ebd4]">
              {title}
            </h3>
          </div>
          {resolved === null && (
            <button
              type="button"
              onClick={onCancel}
              className="border border-[#c59b45]/30 p-1 text-[#c5b593] hover:border-[#c59b45] hover:text-[#f6ebd4]"
              aria-label="取消破坏"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="mt-2.5 text-[12px] leading-relaxed text-[#cfc2a8]">
          目标地面：<strong className="text-[#f1e7d2]">{meta.name}</strong>（{meta.shortTag}）— {meta.effectText}
        </p>

        {/* Brass Calibration Bar */}
        <div
          onClick={resolved === null ? lockNeedle : undefined}
          className={`relative mt-4 h-12 select-none overflow-hidden border-2 border-[#b59049] bg-[#ebe0c9] shadow-[inset_0_2px_8px_rgba(0,0,0,0.4)] ${
            resolved === null ? 'cursor-pointer' : ''
          }`}
        >
          {/* Graduation tick marks */}
          <div className="pointer-events-none absolute inset-0 flex items-end justify-between px-2 pb-0.5 opacity-45">
            {Array.from({ length: 21 }).map((_, idx) => (
              <span
                key={idx}
                className={`w-[1px] bg-[#191612] ${idx % 5 === 0 ? 'h-4' : 'h-2'}`}
              />
            ))}
          </div>

          {/* Good (amber) zone */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 border-x border-[#9c6b1c] bg-[#c9963a]/55"
            style={{
              left: `${zoneCenter - goodHalf}%`,
              width: `${goodHalf * 2}%`,
            }}
          />

          {/* Perfect (verdigris) center zone */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 border-x border-[#1e523c] bg-[#2e7d5b]/78"
            style={{
              left: `${zoneCenter - perfectHalf}%`,
              width: `${perfectHalf * 2}%`,
            }}
          />

          {/* Sliding Brass Needle */}
          <div
            ref={needleRef}
            className="pointer-events-none absolute top-0 bottom-0 -ml-[2px] w-[4px] bg-[#8c2e26] shadow-[0_0_8px_rgba(140,46,38,0.85)]"
            style={{
              left: `${resolved !== null ? lockedPct : reducedMotion ? zoneCenter : 6}%`,
            }}
          >
            <div className="absolute -top-1 -left-[5px] h-3 w-3 rotate-45 border border-[#191612] bg-[#e3c06c]" />
            <div className="absolute -bottom-1 -left-[5px] h-3 w-3 rotate-45 border border-[#191612] bg-[#e3c06c]" />
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#b8aa90]">
          <span>外圈金区：勉强破坏（有声响）</span>
          <span className="text-[#7cc9a4]">中心翠区：精准加强</span>
        </div>

        <div className="mt-4">
          {resolved === null ? (
            <button
              type="button"
              onClick={lockNeedle}
              className="flex w-full items-center justify-center gap-2 border-2 border-[#d9b265] bg-[#3b2e19] py-2.5 font-serif text-sm font-bold tracking-[0.12em] text-[#f9edd2] transition-colors hover:bg-[#4f3d21]"
            >
              <Crosshair className="h-4 w-4 text-[#e3c06c]" />
              <span>{reducedMotion ? '点击确认精准破坏' : '点击或按 Space 停针'}</span>
            </button>
          ) : (
            <div
              className="border px-3 py-2 text-center font-serif text-base font-bold tracking-[0.14em]"
              style={{
                borderColor: resultColor,
                color: resultColor,
                backgroundColor: 'rgba(20, 16, 12, 0.9)',
              }}
            >
              {resultLabel}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
