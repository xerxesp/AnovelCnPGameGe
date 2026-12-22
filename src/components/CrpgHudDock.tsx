import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileJson,
  LogOut,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CRPG_MAPS,
  DOSSIERS,
  TRAITS,
  type BranchQuestDef,
  type MapId,
  type TraitId,
} from '../data/crpgWorld';
import { CLUES, CORE_TRUTH_NODES } from '../data/gameData';
import { PROTAGONIST_PORTRAIT } from '../data/portraits';
import {
  CrpgCharacterIcon,
  CrpgChronicleIcon,
  CrpgClueIcon,
  CrpgCoinIcon,
  CrpgDistrictIcon,
  CrpgDossierIcon,
  CrpgQuestIcon,
  CrpgRosterIcon,
  CrpgSatchelIcon,
  CrpgTraitIcon,
  CrpgTruthWebIcon,
} from './CrpgIcons';

const TRAIT_ORDER: TraitId[] = ['order', 'doubt', 'economy', 'innovation'];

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

/** Precision nautical brass pocket-chronometer dial synced to nocturnal game minutes. */
const MiniChronometer: React.FC<MiniChronometerProps> = ({ minutes, day, size = 34 }) => {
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
      <svg width={size} height={size} viewBox="0 0 36 36" className="block">
        {/* Outer double brass bezel */}
        <circle cx="18" cy="18" r="16.5" fill="rgba(9, 10, 12, 0.85)" stroke="#c7a359" strokeWidth="1.15" />
        <circle cx="18" cy="18" r="14.2" fill="none" stroke="rgba(216, 183, 112, 0.32)" strokeWidth="0.65" />

        {/* 12 dial graduation ticks */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * 30 * Math.PI) / 180;
          const major = i % 3 === 0;
          const r1 = major ? 11.1 : 12.2;
          const r2 = 13.7;
          const x1 = 18 + Math.sin(angle) * r1;
          const y1 = 18 - Math.cos(angle) * r1;
          const x2 = 18 + Math.sin(angle) * r2;
          const y2 = 18 - Math.cos(angle) * r2;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={major ? '#e8ca86' : 'rgba(196, 162, 92, 0.5)'}
              strokeWidth={major ? 1.1 : 0.65}
            />
          );
        })}

        {/* Hour hand */}
        <line
          x1="18"
          y1="18"
          x2="18"
          y2="11"
          stroke="#f3e7cb"
          strokeWidth="1.5"
          strokeLinecap="round"
          transform={`rotate(${hourDeg} 18 18)`}
        />
        {/* Minute hand */}
        <line
          x1="18"
          y1="19.5"
          x2="18"
          y2="7.5"
          stroke="#dfb868"
          strokeWidth="1.05"
          strokeLinecap="round"
          transform={`rotate(${minuteDeg} 18 18)`}
        />
        {/* Center ruby jewel cap */}
        <circle cx="18" cy="18" r="1.7" fill="#8c2e26" stroke="#ecd090" strokeWidth="0.65" />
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
  onJumpToMap: (mapId: MapId) => void;
  onOpenTasks: () => void;
  onOpenCanvas: () => void;
  onOpenDossiers: () => void;
}

/**
 * Ultra-slim top-right collapsible obsidian-glass & brass tracking tab.
 * Starts collapsed to preserve maximum viewport canvas breathing room.
 */
export const CrpgCaseTracker: React.FC<CrpgCaseTrackerProps> = ({
  visible,
  activeBranchQuests,
  completedBranchKeys,
  recordedCoreCount,
  verifiedCoreCount,
  pendingDossierPassages,
  onJumpToMap,
  onOpenTasks,
  onOpenCanvas,
  onOpenDossiers,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!visible) return null;

  const nextQuest =
    activeBranchQuests.find((q) => !completedBranchKeys.has(q.completeByKey)) ?? null;

  const compactHeadline = nextQuest
    ? nextQuest.title
    : pendingDossierPassages > 0
    ? `${pendingDossierPassages} 处档案待提取`
    : recordedCoreCount === 0
    ? '勘查院落触发首案'
    : `已录 ${recordedCoreCount}/${CORE_TRUTH_NODES.length} 卷`;

  return (
    <aside
      aria-label="当前案情"
      className="hidden md:flex flex-col items-end absolute top-3.5 right-3.5 z-20 pointer-events-auto animate-fade-slide"
    >
      {/* Ultra-slim collapsible brass-trimmed obsidian bar */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="relative crpg-hud-glass-bar h-9 pl-2.5 pr-2.5 flex items-center gap-2.5 text-[#efe5d0] hover:border-[#dfc07b]/65 transition-colors max-w-[260px] cursor-pointer"
      >
        <BrassCornerTicks size={5} />
        <MiniProgressRing done={verifiedCoreCount} total={CORE_TRUTH_NODES.length} size={17} />
        <span className="font-mono-num text-[11px] font-semibold text-[#e6c985] shrink-0">
          {verifiedCoreCount}/{CORE_TRUTH_NODES.length}
        </span>
        <span aria-hidden="true" className="w-px h-3.5 bg-[#c59b45]/28 shrink-0" />
        <span className="text-[11.5px] font-medium tracking-[0.04em] text-[#efe5d0] truncate">
          {compactHeadline}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#c7a359] shrink-0 transition-transform duration-150 ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Expandable drawer */}
      <div
        className={`crpg-tracker-panel w-[260px] mt-1.5 ${
          expanded
            ? 'max-h-[220px] opacity-100 translate-y-0 pointer-events-auto'
            : 'max-h-0 opacity-0 -translate-y-1 pointer-events-none'
        }`}
      >
        <div className="relative crpg-hud-plate px-3 py-2.5 space-y-2.5 text-xs text-[#ece2ce]">
          <BrassCornerTicks size={6} />

          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#c59b45]/22 text-[10.5px] tracking-[0.08em]">
            <span className="inline-flex items-center gap-1.5 text-[#dfc07b] font-semibold">
              <CrpgQuestIcon className="w-3.5 h-3.5 shrink-0" />
              <span>当前追踪</span>
            </span>
            <span className="font-mono-num text-[#b5aa95]">
              案卷 {recordedCoreCount}/{CORE_TRUTH_NODES.length}
            </span>
          </div>

          {nextQuest ? (
            <div className="space-y-2">
              <div>
                <div className="font-semibold text-[#f6eedc] text-[12.5px] leading-snug">
                  {nextQuest.title}
                </div>
                {nextQuest.objective && (
                  <p className="text-[11px] text-[#b9ae99] leading-relaxed mt-1 line-clamp-2">
                    {nextQuest.objective}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#c59b45]/16">
                <button
                  type="button"
                  onClick={() => onJumpToMap(nextQuest.targetMap)}
                  className="text-[11px] text-[#e6c985] hover:text-[#fff3d6] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <CrpgDistrictIcon mapId={nextQuest.targetMap} className="w-3 h-3" />
                  <span>前往{CRPG_MAPS[nextQuest.targetMap].name.split('与')[0]}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTasks}
                  className="text-[11px] text-[#c7bca7] hover:text-[#f6eedc] inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
                >
                  <span>详单</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : pendingDossierPassages > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-[#e8d9bb]">
                {pendingDossierPassages} 处纸质档案待划证
              </span>
              <button
                type="button"
                onClick={onOpenDossiers}
                className="text-[11px] font-semibold text-[#e6c985] hover:text-[#fff3d6] inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
              >
                <span>检视</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-[#cfc4ae]">
                {recordedCoreCount === 0
                  ? '探索院落搜集首条线索'
                  : '在真相图谱中连线核证'}
              </span>
              <button
                type="button"
                onClick={recordedCoreCount > 0 ? onOpenCanvas : onOpenTasks}
                className="text-[11px] font-semibold text-[#e6c985] hover:text-[#fff3d6] inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
              >
                <span>{recordedCoreCount > 0 ? '图谱' : '详单'}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}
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
  traitPoints: number;
  effectiveTraits: Record<TraitId, number>;
  gearBonuses: Record<TraitId, number>;
  chronicleActive: boolean;
  audioMuted: boolean;
  customConfigActive: boolean;
  onOpenCanvas: () => void;
  onOpenDossiers: () => void;
  onOpenCharacter: () => void;
  onOpenTasks: () => void;
  onOpenShop: () => void;
  onOpenDictionary: () => void;
  onToggleChronicle: () => void;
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
  traitPoints,
  effectiveTraits,
  gearBonuses,
  chronicleActive,
  audioMuted,
  customConfigActive,
  onOpenCanvas,
  onOpenDossiers,
  onOpenCharacter,
  onOpenTasks,
  onOpenShop,
  onOpenDictionary,
  onToggleChronicle,
  onOpenSaves,
  onOpenAudio,
  onOpenConfigStudio,
  onOpenTutorial,
  onReturnTitle,
}) => {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-4 z-20 px-3 flex justify-center">
      <div className="pointer-events-auto relative crpg-hud-plate px-2.5 sm:px-3 py-1.5 flex items-center gap-2 sm:gap-3 max-w-full overflow-x-auto">
        <BrassCornerTicks size={7} />

        {/* Left Wing: Circular Brass-Bezel Portrait Medallion + 4 Trait Instrument Dials */}
        <div className="flex items-center gap-2.5 shrink-0">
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
            {traitPoints > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#8c2e26] border border-[#f3dfb6] text-[#fff6e3] text-[9.5px] font-mono-num font-bold leading-[14px] text-center"
                title={`${traitPoints} 点未分配`}
              >
                {traitPoints}
              </span>
            )}
          </button>

          <div className="hidden xl:flex items-center divide-x divide-[#c59b45]/18">
            {TRAIT_ORDER.map((tid) => {
              const tDef = TRAITS[tid];
              const val = effectiveTraits[tid];
              const bonus = gearBonuses[tid] ?? 0;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={onOpenCharacter}
                  title={`${tDef.name} ${val}${bonus > 0 ? ` (+${bonus})` : ''}`}
                  className="px-2 flex flex-col items-center gap-0.5 text-[#c7a359] hover:text-[#f2d694] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1">
                    <CrpgTraitIcon trait={tid} className="w-3 h-3 shrink-0" />
                    <span
                      className={`font-mono-num text-[12px] font-bold leading-none ${
                        bonus > 0 ? 'text-[#f2d694]' : 'text-[#f2e8d4]'
                      }`}
                    >
                      {val}
                    </span>
                  </div>
                  <span className="text-[9.5px] tracking-[0.06em] text-[#9b907c] leading-none">
                    {tDef.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline Divider */}
        <div aria-hidden="true" className="hidden sm:block w-px h-9 bg-gradient-to-b from-transparent via-[#c7a359]/40 to-transparent shrink-0" />

        {/* Center Horological Anchor: Live Mini Brass Chronometer + Micro-Ledger */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0 pr-0.5">
          <MiniChronometer day={day} minutes={minutes} size={34} />
          <div className="flex flex-col gap-0.5 font-mono-num text-[10.5px] text-[#ded3be] leading-tight">
            <button
              type="button"
              onClick={onOpenShop}
              title="铜币 · 打开商铺"
              className="inline-flex items-center gap-1 hover:text-[#f2d694] transition-colors whitespace-nowrap cursor-pointer"
            >
              <CrpgCoinIcon className="w-3 h-3 text-[#d5b166] shrink-0" />
              <span className="font-semibold text-[#f3e9d4]">{coins}</span>
            </button>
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
                title="纸质档案 · 打开检视"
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
            hotkey="M"
            dotCount={unverifiedCanvasCount}
            primary
            title="真相图谱 [M]"
            onClick={onOpenCanvas}
            icon={<CrpgTruthWebIcon className="w-[17px] h-[17px]" />}
          />
          <DockKey
            label="档案"
            hotkey="D"
            dotCount={pendingDossierPassages}
            highlight={pendingDossierPassages > 0}
            title="资料检视 [D]"
            onClick={onOpenDossiers}
            icon={<CrpgDossierIcon className="w-[17px] h-[17px] text-[#d5b166]" />}
          />
          <DockKey
            label="角色"
            hotkey="C"
            dotCount={traitPoints}
            dotCrimson
            title="角色与声望 [C]"
            onClick={onOpenCharacter}
            icon={<CrpgCharacterIcon className="w-[17px] h-[17px] text-[#dcd0b6]" />}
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
            label="商铺"
            hotkey="B"
            title="装备与黑市情报 [B]"
            onClick={onOpenShop}
            icon={<CrpgSatchelIcon className="w-[17px] h-[17px] text-[#dcd0b6]" />}
          />
          <DockKey
            label="人物"
            hotkey="N"
            title="人物日程与档案 [N]"
            onClick={onOpenDictionary}
            icon={<CrpgRosterIcon className="w-[17px] h-[17px] text-[#dcd0b6]" />}
          />
          <DockKey
            label="行记"
            hotkey="L"
            active={chronicleActive}
            title="深夜行记 [L]"
            onClick={onToggleChronicle}
            icon={
              <CrpgChronicleIcon
                className={`w-[17px] h-[17px] ${chronicleActive ? 'text-[#f3dfb6]' : 'text-[#dcd0b6]'}`}
              />
            }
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
