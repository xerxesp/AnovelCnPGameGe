import React, { useState } from 'react';
import {
  CheckCircle2,
  CornerDownRight,
  KeyRound,
  Layers,
  Sparkles,
  Stamp,
  X,
} from 'lucide-react';

export type AcquisitionAlertKind =
  | 'clue'
  | 'truth_unlock'
  | 'truth_verified'
  | 'truth_spawn_sub'
  | 'truth_spawn_ext'
  | 'chain_complete';

export interface AcquisitionAlertItem {
  id: string;
  kind: AcquisitionAlertKind;
  eyebrow: string;
  title: string;
  detail?: string;
  rewardText?: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs: number;
}

interface AcquisitionAlertBannerProps {
  alerts: AcquisitionAlertItem[];
  onDismiss: (id: string) => void;
}

const ALERT_THEME: Record<
  AcquisitionAlertKind,
  {
    backing: string;
    card: string;
    ribbon: string;
    accent: string;
    bar: string;
    sealText: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  clue: {
    backing: 'bg-[#d8c49a] border-[#8f6319]',
    card: 'bg-[#fbf4e3] border-2 border-[#191714] text-[#191714] shadow-[7px_7px_0_rgba(25,21,16,0.72)]',
    ribbon: 'bg-[#8f6319] text-[#faf3e3]',
    accent: 'text-[#755013]',
    bar: 'bg-[#c59b45]',
    sealText: '物证入册',
    icon: KeyRound,
  },
  truth_unlock: {
    backing: 'bg-[#8c2e26] border-[#191714]',
    card: 'bg-[#1a1511] border-2 border-[#c59b45] text-[#f5ecd9] shadow-[8px_8px_0_#8c2e26]',
    ribbon: 'vermilion-ribbon',
    accent: 'text-[#e2be70]',
    bar: 'bg-[#c59b45]',
    sealText: '新卷挂板',
    icon: Stamp,
  },
  truth_verified: {
    backing: 'bg-[#1a3c2a] border-[#0f2419]',
    card: 'bg-[#eaf3ed] border-2 border-[#2b5941] text-[#142d20] shadow-[8px_8px_0_rgba(20,45,32,0.72)]',
    ribbon: 'bg-[#2b5941] text-[#ecfaf1]',
    accent: 'text-[#2b5941]',
    bar: 'bg-[#2b5941]',
    sealText: '火漆核验',
    icon: CheckCircle2,
  },
  truth_spawn_sub: {
    backing: 'bg-[#b58735] border-[#5c3e0d]',
    card: 'sub-truth-card text-[#2b1e08] shadow-[8px_8px_0_rgba(94,63,13,0.68)]',
    ribbon: 'bg-[#7b5412] text-[#fbf5e6]',
    accent: 'text-[#7b5412]',
    bar: 'bg-[#8f6319]',
    sealText: '附卷派生',
    icon: CornerDownRight,
  },
  truth_spawn_ext: {
    backing: 'bg-[#4f140f] border-[#191714]',
    card: 'woodcut-extra-frame border-2 border-[#8c2e26] text-[#2c120f] shadow-[8px_8px_0_#8c2e26]',
    ribbon: 'vermilion-ribbon',
    accent: 'text-[#8c2e26]',
    bar: 'bg-[#8c2e26]',
    sealText: '号外延申',
    icon: Sparkles,
  },
  chain_complete: {
    backing: 'bg-[#c59b45] border-[#191714]',
    card: 'bg-[#16261d] border-2 border-[#c59b45] text-[#f3ead6] shadow-[8px_8px_0_rgba(12,24,18,0.82)]',
    ribbon: 'bg-[#c59b45] text-[#191511]',
    accent: 'text-[#e2be70]',
    bar: 'bg-[#6bd196]',
    sealText: '闭环达成',
    icon: Layers,
  },
};

export const AcquisitionAlertBanner: React.FC<AcquisitionAlertBannerProps> = ({
  alerts,
  onDismiss,
}) => {
  const [pausedId, setPausedId] = useState<string | null>(null);

  if (alerts.length === 0) return null;

  return (
    <div
      aria-live="assertive"
      aria-label="重要线索与真相获取提醒"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-3 w-[calc(100%-2rem)] max-w-xl pointer-events-none"
    >
      {alerts.map((alert) => {
        const theme = ALERT_THEME[alert.kind];
        const Icon = theme.icon;
        const isPaused = pausedId === alert.id;

        return (
          <div
            key={alert.id}
            role="status"
            onMouseEnter={() => setPausedId(alert.id)}
            onMouseLeave={() => setPausedId((prev) => (prev === alert.id ? null : prev))}
            className="pointer-events-auto relative w-full animate-dispatch-enter"
          >
            {/* Subtle tilted collage backing sheet for dramatic 1940s extra-edition silhouette */}
            <div
              aria-hidden="true"
              className={`absolute inset-0 border -rotate-[1.1deg] translate-x-1 translate-y-1 ${theme.backing}`}
            />

            {/* Upright foreground dispatch banner (0deg so text stays razor sharp!) */}
            <div
              className={`relative overflow-hidden ${theme.card} animate-dispatch-flash ${
                alert.kind === 'truth_verified' || alert.kind === 'chain_complete' || alert.kind === 'clue'
                  ? 'animate-stamp-impact-shake'
                  : ''
              }`}
            >
              {/* Subtle one-shot gold sheen sweep */}
              <span
                className="pointer-events-none absolute inset-0 overflow-hidden z-10"
                aria-hidden="true"
              >
                <span className="block w-1/2 h-full bg-gradient-to-r from-transparent via-[#fff5cf]/50 to-transparent animate-unlock-sheen" />
              </span>
              {/* Top stamped newsprint header strip */}
              <div className={`px-3.5 py-1 flex items-center justify-between gap-2 ${theme.ribbon}`}>
                <div className="flex items-center gap-2 text-[11px] font-mono-num font-bold tracking-[0.14em] min-w-0">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{alert.eyebrow}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDismiss(alert.id)}
                  aria-label="关闭此提醒"
                  className="p-0.5 opacity-80 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Main announcement body */}
              <div className="px-4 py-3 flex items-center justify-between gap-3.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-base sm:text-lg font-display font-bold leading-snug tracking-tight">
                    {alert.title}
                  </div>
                  {alert.detail && (
                    <p className="text-xs opacity-85 leading-relaxed line-clamp-2">
                      {alert.detail}
                    </p>
                  )}
                  {alert.rewardText && (
                    <div className={`text-[11px] font-mono-num font-bold ${theme.accent}`}>
                      {alert.rewardText}
                    </div>
                  )}
                </div>

                {/* Right Stamp Seal + Optional Action */}
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div
                    className={`px-2 py-1 border-2 text-[11px] font-bold tracking-wider whitespace-nowrap animate-wax-slam ${
                      alert.kind === 'truth_unlock' || alert.kind === 'chain_complete'
                        ? 'border-[#e2be70] text-[#e2be70] bg-[#14100c]/85'
                        : alert.kind === 'truth_verified'
                        ? 'border-[#2b5941] text-[#1a3c2a] bg-[#dcece2]'
                        : 'border-[#8c2e26] text-[#8c2e26] bg-[#fff5f2]'
                    }`}
                  >
                    {theme.sealText}
                  </div>
                  {alert.actionLabel && alert.onAction && (
                    <button
                      type="button"
                      onClick={() => {
                        alert.onAction?.();
                        onDismiss(alert.id);
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold bg-[#191511] text-[#f3ead6] border border-[#c59b45] hover:bg-[#8c2e26] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {alert.actionLabel}
                    </button>
                  )}
                </div>
              </div>

              {/* Smooth Ink Timer Drain Bar */}
              <div className="h-1 w-full bg-black/15 overflow-hidden">
                <div
                  className={`h-full origin-left ${theme.bar} ${isPaused ? '' : 'animate-alert-drain'}`}
                  style={{
                    animationDuration: `${alert.durationMs}ms`,
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
