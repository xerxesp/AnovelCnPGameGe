import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileJson,
  LogOut,
  Map as MapIcon,
  Save,
  Scale,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CRPG_MAPS,
  DOSSIERS,
  type BranchQuestDef,
  type MapId,
} from '../data/crpgWorld';
import { CLUES, CORE_TRUTH_NODES } from '../data/gameData';
import { PROTAGONIST_PORTRAIT } from '../data/portraits';
import {
  CrpgCharacterIcon,
  CrpgClueIcon,
  CrpgCoinIcon,
  CrpgDistrictIcon,
  CrpgDossierIcon,
  CrpgQuestIcon,
  CrpgRosterIcon,
  CrpgTruthWebIcon,
} from './CrpgIcons';

interface BrassCornerTicksProps {
  size?: number;
}

/** Delicate 1px hairline brass reticle ticks on instrument corners. */
const BrassCornerTicks: React.FC<BrassCornerTicksProps> = ({ size = 7 }) => (
  <>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-px -left-px border-t border-l border-[#d8b770]/75"
      style={{ width: size, height: size }}
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-px -right-px border-t border-r border-[#d8b770]/75"
      style={{ width: size, height: size }}
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-px -left-px border-b border-l border-[#d8b770]/75"
      style={{ width: size, height: size }}
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-px -right-px border-b border-r border-[#d8b770]/75"
      style={{ width: size, height: size }}
    />
  </>
);

interface MiniProgressRingProps {
  done: number;
  total: number;
  size?: number;
}

const MiniProgressRing: React.FC<MiniProgressRingProps> = ({ done, total, size = 18 }) => {
  const stroke = 1.6;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const ratio = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0;
  const dashOffset = circ * (1 - ratio);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90" aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="rgba(196, 162, 92, 0.24)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#dfc07b"
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      />
    </svg>
  );
};

interface MiniChronometerProps {
  minutes: number;
  day: number;
  size?: number;
}

/** Build a crisp trapezoidal spur-gear outline centered at (0, 0). */
function buildGearPath(
  teeth: number,
  outerR: number,
  rootR: number
): string {
  const step = (Math.PI * 2) / teeth;
  const parts: string[] = [];
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.14;
    const a2 = a0 + step * 0.3;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.68;
    const p = (r: number, a: number) =>
      `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
    parts.push(
      `${i === 0 ? 'M' : 'L'}${p(rootR, a0)} L${p(rootR, a1)} L${p(outerR, a2)} L${p(outerR, a3)} L${p(rootR, a4)}`
    );
  }
  parts.push('Z');
  return parts.join(' ');
}

const DRIVE_GEAR_PATH = buildGearPath(12, 8.2, 5.85);
const PINION_GEAR_PATH = buildGearPath(8, 5.8, 3.6);

/** Precision nautical brass pocket-chronometer dial with dual meshing slow-rotating gears. */
const MiniChronometer: React.FC<MiniChronometerProps> = ({ minutes, day, size = 40 }) => {
  const safeMinutes = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const minuteDeg = (safeMinutes % 60) * 6;
  const hourDeg = ((safeMinutes / 60) % 12) * 30;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
      title={`第 ${day} 夜 · 航海钟表`}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox="0 0 40 40" className="block drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
        <defs>
          <radialGradient id="crpg-dial-cavity" cx="46%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#161411" />
            <stop offset="68%" stopColor="#090a0c" />
            <stop offset="100%" stopColor="#040507" />
          </radialGradient>
          <linearGradient id="crpg-gear-bronze" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b88f47" />
            <stop offset="50%" stopColor="#85632a" />
            <stop offset="100%" stopColor="#4f3915" />
          </linearGradient>
          <linearGradient id="crpg-gear-champagne" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ecd090" />
            <stop offset="55%" stopColor="#b99049" />
            <stop offset="100%" stopColor="#6a4f1f" />
          </linearGradient>
          <clipPath id="crpg-dial-clip">
            <circle cx="20" cy="20" r="15.8" />
          </clipPath>
        </defs>

        {/* Outer multi-stepped brass bezel */}
        <circle cx="20" cy="20" r="18.6" fill="url(#crpg-dial-cavity)" stroke="#060709" strokeWidth="1.2" />
        <circle cx="20" cy="20" r="17.8" fill="none" stroke="#c8a359" strokeWidth="1.15" />
        <circle cx="20" cy="20" r="15.9" fill="none" stroke="rgba(232, 202, 134, 0.34)" strokeWidth="0.65" />

        {/* Dual meshing horological gear train clipped inside recessed watch plate */}
        <g clipPath="url(#crpg-dial-clip)" opacity="0.62">
          {/* Primary 12-tooth antique bronze drive wheel (CW, 39s/rev) */}
          <g transform="translate(15.6 16.0)">
            <g className="crpg-gear-cw" style={{ transformOrigin: '0px 0px' }}>
              <path
                d={DRIVE_GEAR_PATH}
                fill="url(#crpg-gear-bronze)"
                stroke="#f2dca6"
                strokeOpacity="0.28"
                strokeWidth="0.35"
              />
              <circle cx="0" cy="0" r="4.6" fill="#090a0c" stroke="#a6803b" strokeWidth="0.55" />
              {/* Skeletonized spokes */}
              {[0, 120, 240].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="-4.6"
                  stroke="#b88f47"
                  strokeWidth="1.05"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="1.3" fill="#d8b770" stroke="#3b2a0f" strokeWidth="0.35" />
            </g>
          </g>

          {/* Secondary 8-tooth champagne-brass meshing pinion (CCW, 26s/rev) */}
          <g transform="translate(24.75 23.35)">
            <g transform="rotate(16)">
              <g className="crpg-gear-ccw" style={{ transformOrigin: '0px 0px' }}>
                <path
                  d={PINION_GEAR_PATH}
                  fill="url(#crpg-gear-champagne)"
                  stroke="#fff0c8"
                  strokeOpacity="0.32"
                  strokeWidth="0.3"
                />
                <circle cx="0" cy="0" r="2.25" fill="#0a0b0d" stroke="#c8a359" strokeWidth="0.45" />
                <circle cx="0" cy="0" r="0.95" fill="#8c2e26" stroke="#f0d596" strokeWidth="0.35" />
              </g>
            </g>
          </g>

          {/* Subtle recessed depth shadow over gear train */}
          <circle cx="20" cy="20" r="15.8" fill="url(#crpg-dial-cavity)" opacity="0.24" />
        </g>

        {/* 12 dial graduation ticks */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * 30 * Math.PI) / 180;
          const major = i % 3 === 0;
          const r1 = major ? 12.6 : 13.7;
          const r2 = 15.2;
          const x1 = 20 + Math.sin(angle) * r1;
          const y1 = 20 - Math.cos(angle) * r1;
          const x2 = 20 + Math.sin(angle) * r2;
          const y2 = 20 - Math.cos(angle) * r2;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={major ? '#f2d89a' : 'rgba(204, 170, 98, 0.56)'}
              strokeWidth={major ? 1.15 : 0.65}
            />
          );
        })}

        {/* Hour hand */}
        <line
          x1="20"
          y1="20"
          x2="20"
          y2="12"
          stroke="#060709"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.6"
          transform={`rotate(${hourDeg} 20 20)`}
        />
        <line
          x1="20"
          y1="20"
          x2="20"
          y2="12"
          stroke="#f7edd6"
          strokeWidth="1.55"
          strokeLinecap="round"
          transform={`rotate(${hourDeg} 20 20)`}
        />
        {/* Minute hand */}
        <line
          x1="20"
          y1="22"
          x2="20"
          y2="8.4"
          stroke="#060709"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.58"
          transform={`rotate(${minuteDeg} 20 20)`}
        />
        <line
          x1="20"
          y1="22"
          x2="20"
          y2="8.4"
          stroke="#e8c675"
          strokeWidth="1.15"
          strokeLinecap="round"
          transform={`rotate(${minuteDeg} 20 20)`}
        />
        {/* Center ruby jewel cap */}
        <circle cx="20" cy="20" r="1.85" fill="#8c2e26" stroke="#f5dfa8" strokeWidth="0.7" />
        {/* Subtle convex sapphire glass catchlight arc */}
        <path
          d="M 10.5 11.5 A 13.5 13.5 0 0 1 28.5 10.5"
          fill="none"
          stroke="rgba(255, 248, 228, 0.22)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
      <span className="sr-only">
        第 {day} 夜 ({cx}x{cy})
      </span>
    </div>
  );
};

interface CrpgCaseTrackerProps {
  visible: boolean;
  activeBranchQuests: BranchQuestDef[];
  completedBranchKeys: Set<string>;
  recordedCoreCount: number;
  verifiedCoreCount: number;
  pendingDossierPassages: number;
  truthGuidance: import('../engine/truthGuidance').TruthGuidancePlan;
  onJumpToMap: (mapId: MapId) => void;
  onOpenTasks: () => void;
  onOpenCanvas: () => void;
  onOpenDossiers: () => void;
}

/**
 * Top-right obsidian-glass & brass case tracker.
 * Kept expanded by default so the 4-truth handoff guidance stays clearly readable.
 */
export const CrpgCaseTracker: React.FC<CrpgCaseTrackerProps> = ({
  visible,
  activeBranchQuests,
  completedBranchKeys,
  recordedCoreCount,
  verifiedCoreCount,
  pendingDossierPassages,
  truthGuidance,
  onJumpToMap,
  onOpenTasks,
  onOpenCanvas,
  onOpenDossiers,
}) => {
  const [expanded, setExpanded] = useState(true);
  const lastStageRef = React.useRef(truthGuidance.stage);

  // Automatically re-expand whenever the player advances to the next truth stage
  React.useEffect(() => {
    if (lastStageRef.current !== truthGuidance.stage) {
      lastStageRef.current = truthGuidance.stage;
      setExpanded(true);
    }
  }, [truthGuidance.stage]);

  if (!visible) return null;

  const nextQuest =
    activeBranchQuests.find((q) => !completedBranchKeys.has(q.completeByKey)) ?? null;

  const compactHeadline = truthGuidance.headline;

  return (
    <aside
      aria-label="当前案情"
      className="hidden md:flex flex-col items-end absolute top-3.5 right-3.5 z-20 pointer-events-auto animate-fade-slide"
    >
      {/* Brass-trimmed obsidian header bar */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="relative crpg-hud-glass-bar h-9 pl-2.5 pr-2.5 flex items-center gap-2 text-[#efe5d0] hover:border-[#dfc07b]/65 transition-colors w-[292px] cursor-pointer"
      >
        <span aria-hidden="true" className="crpg-brass-rim-sheen crpg-brass-rim-sheen-delayed" />
        <BrassCornerTicks size={5} />
        <MiniProgressRing done={verifiedCoreCount} total={CORE_TRUTH_NODES.length} size={17} />
        <span className="font-mono-num text-[11px] font-semibold text-[#e6c985] shrink-0">
          {verifiedCoreCount}/{CORE_TRUTH_NODES.length}
        </span>
        <span aria-hidden="true" className="w-px h-3.5 bg-[#c59b45]/28 shrink-0" />
        <span className="text-[11.5px] font-medium tracking-[0.04em] text-[#efe5d0] truncate flex-1 text-left">
          {compactHeadline}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#c7a359] shrink-0 transition-transform duration-150 ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Always-accessible expanded guidance drawer */}
      <div
        className={`crpg-tracker-panel w-[292px] mt-1.5 ${
          expanded
            ? 'max-h-[440px] opacity-100 translate-y-0 pointer-events-auto'
            : 'max-h-0 opacity-0 -translate-y-1 pointer-events-none'
        }`}
      >
        <div className="relative crpg-hud-plate px-3 py-2.5 space-y-2.5 text-xs text-[#ece2ce]">
          <BrassCornerTicks size={6} />

          {/* Header row */}
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#c59b45]/22 text-[10.5px] tracking-[0.08em]">
            <span className="inline-flex items-center gap-1.5 text-[#dfc07b] font-semibold">
              <CrpgQuestIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{truthGuidance.badge}</span>
            </span>
            <span className="font-mono-num text-[#b5aa95]">
              已录 {recordedCoreCount} · 已核 {verifiedCoreCount}/{CORE_TRUTH_NODES.length}
            </span>
          </div>

          {/* 4-Truth Sequential Handoff Chain */}
          <div className="grid grid-cols-4 gap-1" aria-label="四份真相进度">
            {truthGuidance.steps.map((step, idx) => {
              const isDone = step.status === 'verified';
              const isCurr = step.isCurrent;
              const isOpen = step.status === 'unlocked';
              return (
                <button
                  key={step.id}
                  type="button"
                  title={`${step.code} ${step.shortTitle}（${step.districtLabel}）`}
                  onClick={() =>
                    isCurr && truthGuidance.primaryAction === 'canvas'
                      ? onOpenCanvas()
                      : onJumpToMap(step.mapId)
                  }
                  className={`relative flex flex-col items-center py-1 px-0.5 border text-center transition-colors cursor-pointer ${
                    isDone
                      ? 'border-[#6da882]/70 bg-[#1e3125]/80 text-[#a9dfc0]'
                      : isCurr
                      ? 'border-[#e6c985] bg-[#3b2e19]/90 text-[#fff1cf]'
                      : isOpen
                      ? 'border-[#c59b45]/45 bg-[#231d15]/75 text-[#d9c79e]'
                      : 'border-[#c59b45]/16 bg-[#14120f]/60 text-[#867c6a]'
                  }`}
                >
                  <span className="font-mono-num text-[10px] font-bold leading-none">
                    {isDone ? `${step.code}✓` : step.code}
                  </span>
                  <span className="mt-0.5 text-[9.5px] leading-none whitespace-nowrap">
                    {step.districtLabel}
                  </span>
                  {idx < truthGuidance.steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-[5px] top-1/2 -translate-y-1/2 z-10 text-[9px] text-[#c59b45]/75 font-bold"
                    >
                      ›
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Primary Sequential Truth Guidance */}
          <div className="space-y-1.5">
            <div className="font-semibold text-[#f6eedc] text-[12.5px] leading-snug">
              {truthGuidance.headline}
            </div>
            <p className="text-[11px] text-[#c7bca7] leading-relaxed">
              {truthGuidance.detail}
            </p>
            <div className="text-[10px] font-mono text-[#d9b265]/90">
              {truthGuidance.handoffHint}
            </div>
          </div>

          {/* Optional Active Branch Quest Sub-Block */}
          {nextQuest && (
            <div className="pt-2 border-t border-[#c59b45]/18 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] text-[#d9b265]">
                <span className="truncate font-semibold">支线 · {nextQuest.title}</span>
                <button
                  type="button"
                  onClick={() => onJumpToMap(nextQuest.targetMap)}
                  className="shrink-0 text-[#e6c985] hover:text-[#fff3d6] underline underline-offset-2 cursor-pointer"
                >
                  {CRPG_MAPS[nextQuest.targetMap].name.split('与')[0]}
                </button>
              </div>
              {nextQuest.objective && (
                <p className="text-[10.5px] text-[#b3a894] leading-snug line-clamp-2">
                  {nextQuest.objective}
                </p>
              )}
            </div>
          )}

          {/* Optional Pending Document Hint -> opens Character Inventory */}
          {pendingDossierPassages > 0 && (
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#c59b45]/14 text-[10.5px]">
              <span className="text-[#d9c79e]">{pendingDossierPassages} 处纸质文档待划证</span>
              <button
                type="button"
                onClick={onOpenDossiers}
                className="text-[#e6c985] hover:text-[#fff3d6] inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
              >
                <span>物品栏</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#c59b45]/20">
            <button
              type="button"
              onClick={() =>
                truthGuidance.primaryAction === 'canvas'
                  ? onOpenCanvas()
                  : onJumpToMap(truthGuidance.targetMap)
              }
              className="text-[11px] font-semibold text-[#f3dfb0] hover:text-[#fff6dc] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              {truthGuidance.primaryAction === 'map' ? (
                <CrpgDistrictIcon mapId={truthGuidance.targetMap} className="w-3 h-3" />
              ) : (
                <CrpgQuestIcon className="w-3 h-3" />
              )}
              <span>{truthGuidance.actionLabel}</span>
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenCanvas}
                className="text-[10.5px] text-[#c7bca7] hover:text-[#f6eedc] whitespace-nowrap cursor-pointer"
              >
                图谱
              </button>
              <button
                type="button"
                onClick={onOpenTasks}
                className="text-[10.5px] text-[#c7bca7] hover:text-[#f6eedc] inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
              >
                <span>详单</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

interface CrpgHudDockProps {
  coins: number;
  day?: number;
  minutes?: number;
  collectedCluesCount: number;
  collectedDossiersCount: number;
  pendingDossierPassages: number;
  unverifiedCanvasCount: number;
  uncompletedBranchCount: number;
  availableSkillPoints?: number;
  audioMuted: boolean;
  customConfigActive: boolean;
  onOpenCanvas: () => void;
  onOpenWorldMap: () => void;
  onOpenDossiers: () => void;
  onOpenCharacter: () => void;
  onOpenSkillArchive: () => void;
  onOpenTasks: () => void;
  onOpenDictionary: () => void;
  onOpenSaves: () => void;
  onOpenAudio: () => void;
  onOpenConfigStudio: () => void;
  onOpenTutorial?: () => void;
  onReturnTitle: () => void;
}

/**
 * Unified Bottom-Center Floating Instrument Console:
 * Precision nautical brass horological dials & obsidian glass housing combining
 * portrait bezel, 4-trait readouts, live pocket chronometer + micro-ledger,
 * primary engraved action keys, and quiet utility icons.
 */
export const CrpgHudDock: React.FC<CrpgHudDockProps> = ({
  coins,
  day = 1,
  minutes = 1320,
  collectedCluesCount,
  collectedDossiersCount,
  pendingDossierPassages,
  unverifiedCanvasCount,
  uncompletedBranchCount,
  availableSkillPoints = 0,
  audioMuted,
  customConfigActive,
  onOpenCanvas,
  onOpenWorldMap,
  onOpenDossiers,
  onOpenCharacter,
  onOpenSkillArchive,
  onOpenTasks,
  onOpenDictionary,
  onOpenSaves,
  onOpenAudio,
  onOpenConfigStudio,
  onOpenTutorial,
  onReturnTitle,
}) => {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-4 z-20 px-3 flex justify-center">
      <div className="pointer-events-auto relative crpg-hud-plate max-w-full">
        <span aria-hidden="true" className="crpg-brass-rim-sheen" />
        <BrassCornerTicks size={7} />
        <div className="px-2.5 sm:px-3 py-1.5 flex items-center gap-2 sm:gap-3 overflow-x-auto max-w-full">

        {/* Left Wing: Circular Brass-Bezel Portrait Medallion */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCharacter}
            title="角色与装备 [C]"
            className="group relative w-[46px] h-[46px] rounded-full shrink-0 p-[2px] border border-[#c8a359]/80 bg-[#0d0e10] shadow-[inset_0_0_0_1px_rgba(246,232,196,0.2),0_2px_10px_rgba(0,0,0,0.55)] focus-visible:outline-2 focus-visible:outline-[#dfc07b] cursor-pointer"
          >
            <img
              src={PROTAGONIST_PORTRAIT.src}
              alt={PROTAGONIST_PORTRAIT.alt}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover object-top block group-hover:scale-105 transition-transform duration-150"
            />
          </button>
        </div>

        {/* Hairline Divider */}
        <div aria-hidden="true" className="hidden sm:block w-px h-9 bg-gradient-to-b from-transparent via-[#c7a359]/40 to-transparent shrink-0" />

        {/* Center Horological Anchor: Live Mini Brass Chronometer + Micro-Ledger */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0 pr-0.5">
          <MiniChronometer day={day} minutes={minutes} size={40} />
          <div className="flex flex-col gap-0.5 font-mono-num text-[10.5px] text-[#ded3be] leading-tight">
            <div
              title="持有铜币 · 需与线索商人沟通开启商铺"
              className="inline-flex items-center gap-1 whitespace-nowrap"
            >
              <CrpgCoinIcon className="w-3 h-3 text-[#d5b166] shrink-0" />
              <span className="font-semibold text-[#f3e9d4]">{coins}</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-[#b9ae98]">
              <button
                type="button"
                onClick={onOpenCanvas}
                title="已收录线索 · 打开图谱"
                className="inline-flex items-center gap-0.5 hover:text-[#f2d694] transition-colors whitespace-nowrap cursor-pointer"
              >
                <CrpgClueIcon className="w-2.5 h-2.5 text-[#c7a359] shrink-0" />
                <span>
                  {collectedCluesCount}/{CLUES.length}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenDossiers}
                title="已收入角色物品栏的纸质文档"
                className={`inline-flex items-center gap-0.5 transition-colors whitespace-nowrap cursor-pointer ${
                  pendingDossierPassages > 0
                    ? 'text-[#f2d694] font-semibold hover:text-[#fff3d6]'
                    : 'hover:text-[#f2d694]'
                }`}
              >
                <CrpgDossierIcon className="w-2.5 h-2.5 text-[#c7a359] shrink-0" />
                <span>
                  {collectedDossiersCount}/{DOSSIERS.length}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Hairline Divider */}
        <div aria-hidden="true" className="hidden md:block w-px h-9 bg-gradient-to-b from-transparent via-[#c7a359]/40 to-transparent shrink-0" />

        {/* Right Wing: Disciplined Horological Action Keys */}
        <nav aria-label="主行动栏" className="flex items-center gap-1 shrink-0">
          <DockKey
            label="图谱"
            hotkey="T"
            dotCount={unverifiedCanvasCount}
            primary
            title="真相图谱 [T]"
            onClick={onOpenCanvas}
            icon={<CrpgTruthWebIcon className="w-[17px] h-[17px]" />}
          />
          <DockKey
            label="地图"
            hotkey="M"
            title="雾钟镇地图 [M]"
            onClick={onOpenWorldMap}
            icon={<MapIcon className="w-[17px] h-[17px] text-[#d5b166]" />}
          />
          <DockKey
            label="角色"
            hotkey="C"
            dotCount={pendingDossierPassages}
            highlight={pendingDossierPassages > 0}
            title="角色装备与物品栏（含纸质文档）[C]"
            onClick={onOpenCharacter}
            icon={<CrpgCharacterIcon className="w-[17px] h-[17px] text-[#dcd0b6]" />}
          />
          <DockKey
            label="技艺"
            hotkey="K"
            dotCount={availableSkillPoints}
            highlight={availableSkillPoints > 0}
            title="技艺档案 [K]"
            onClick={onOpenSkillArchive}
            icon={<Scale className="w-[17px] h-[17px] text-[#e0bd6f]" />}
          />
          <DockKey
            label="任务"
            hotkey="J"
            dotCount={uncompletedBranchCount}
            title="分歧任务 [J]"
            onClick={onOpenTasks}
            icon={<CrpgQuestIcon className="w-[17px] h-[17px] text-[#dcd0b6]" />}
          />
          <DockKey
            label="人物"
            hotkey="N"
            title="人物日程与档案 [N]"
            onClick={onOpenDictionary}
            icon={<CrpgRosterIcon className="w-[17px] h-[17px] text-[#dcd0b6]" />}
          />
        </nav>

        {/* Hairline Divider */}
        <div aria-hidden="true" className="w-px h-7 bg-[#c7a359]/25 mx-0.5 shrink-0" />

        {/* Utility Icons Cluster */}
        <div className="flex items-center gap-0.5 shrink-0">
          {onOpenTutorial && (
            <UtilIconBtn title="新手调查手册" onClick={onOpenTutorial}>
              <BookOpen className="w-3.5 h-3.5 text-[#d9b66c]" />
            </UtilIconBtn>
          )}
          <UtilIconBtn title="存读档" onClick={onOpenSaves}>
            <Save className="w-3.5 h-3.5 text-[#c7a359]" />
          </UtilIconBtn>
          <UtilIconBtn title={audioMuted ? '音频（已静音）' : '音频设置'} onClick={onOpenAudio}>
            {audioMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#d0665c]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#c7a359]" />
            )}
          </UtilIconBtn>
          <UtilIconBtn
            title="配置工坊"
            highlight={customConfigActive}
            onClick={onOpenConfigStudio}
          >
            <FileJson className="w-3.5 h-3.5 text-[#c7a359]" />
          </UtilIconBtn>
          <UtilIconBtn title="返回标题" onClick={onReturnTitle}>
            <LogOut className="w-3.5 h-3.5 text-[#9c9280]" />
          </UtilIconBtn>
        </div>
        </div>
      </div>
    </div>
  );
};

interface DockKeyProps {
  label: string;
  hotkey: string;
  icon: React.ReactNode;
  title: string;
  dotCount?: number;
  dotCrimson?: boolean;
  primary?: boolean;
  highlight?: boolean;
  active?: boolean;
  onClick: () => void;
}

const DockKey: React.FC<DockKeyProps> = ({
  label,
  hotkey,
  icon,
  title,
  dotCount = 0,
  dotCrimson,
  primary,
  highlight,
  active,
  onClick,
}) => {
  const shellClass = primary
    ? 'crpg-hud-lacquer-key text-[#faf0d8]'
    : active
    ? 'bg-[#c7a359]/22 border border-[#dfc07b]/70 text-[#fff3d6]'
    : highlight
    ? 'crpg-dock-btn border-[#c7a359]/55 text-[#f4dfb0]'
    : 'crpg-dock-btn text-[#ddd2bc]';

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`relative h-[46px] min-w-[44px] sm:min-w-[50px] px-1.5 sm:px-2 flex flex-col items-center justify-center gap-0.5 shrink-0 cursor-pointer ${shellClass}`}
    >
      <span
        className={`hidden sm:block absolute top-[2px] left-[4px] text-[8px] font-mono-num leading-none ${
          primary ? 'text-[#f8ead0]/60' : active ? 'text-[#f0d8a0]/85' : 'text-[#8e826d]'
        }`}
      >
        {hotkey}
      </span>
      {dotCount > 0 && (
        <span
          className={`absolute top-[4px] right-[4px] w-[6px] h-[6px] rounded-full ${
            dotCrimson
              ? 'bg-[#d05248] shadow-[0_0_6px_rgba(208,82,72,0.8)]'
              : primary
              ? 'bg-[#f6dca0] shadow-[0_0_6px_rgba(246,220,160,0.8)]'
              : 'bg-[#dfc07b] shadow-[0_0_5px_rgba(223,192,123,0.75)]'
          }`}
          aria-label={`${dotCount} 项待处理`}
        />
      )}
      {icon}
      <span className="hidden sm:block text-[10px] font-medium tracking-[0.04em] whitespace-nowrap leading-none">
        {label}
      </span>
    </button>
  );
};

const UtilIconBtn: React.FC<{
  title: string;
  highlight?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ title, highlight, onClick, children }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    className={`h-[30px] w-[28px] flex items-center justify-center border transition-colors cursor-pointer ${
      highlight
        ? 'bg-[#c7a359]/18 border-[#c7a359]/60'
        : 'bg-transparent border-transparent hover:bg-[#c7a359]/12 hover:border-[#c7a359]/35'
    }`}
  >
    {children}
  </button>
);
