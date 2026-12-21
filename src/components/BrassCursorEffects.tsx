import React, { useEffect, useState } from 'react';

interface InkRipple {
  id: number;
  x: number;
  y: number;
  kind: 'default' | 'accent';
}

/**
 * Lightweight global compositor-only brass ink click ripple.
 * Automatically disabled on coarse/touch pointers and respects prefers-reduced-motion.
 */
export const BrassCursorEffects: React.FC = () => {
  const [ripples, setRipples] = useState<InkRipple[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (isCoarse || reduced) return;

    let nextId = 1;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest('button, a, [role="button"], [data-cursor="pointer"], [data-cursor="aim"], [data-cursor="inspect"]')
      );
      const id = nextId++;
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY, kind: isInteractive ? 'accent' : 'default' }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 260);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  if (ripples.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className={`brass-click-ripple ${r.kind === 'accent' ? 'brass-click-ripple-accent' : ''}`}
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
        />
      ))}
    </div>
  );
};
