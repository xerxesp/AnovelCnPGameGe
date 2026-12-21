import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Cog,
  Compass,
  Droplets,
  Moon,
  Plus,
  RotateCcw,
  Save,
  Shield,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import menuMannequinUrl from '../assets/images/menu_character_mannequin_1797332635556.jpg';
import menuBlackmarketUrl from '../assets/images/menu_blackmarket_counter_1797332637035.jpg';
import menuCasefileDeskUrl from '../assets/images/menu_casefile_desk_1797332638815.jpg';
import {
  CrpgCharacterIcon,
  CrpgClueIcon,
  CrpgCoinIcon,
  CrpgDistrictIcon,
  CrpgDossierIcon,
  CrpgPhaseIcon,
  CrpgQuestIcon,
  CrpgRosterIcon,
  CrpgSatchelIcon,
  CrpgTraitIcon,
  CrpgTruthWebIcon,
} from './CrpgIcons';
import {
  BRANCH_QUESTS,
  CRPG_MAPS,
  DOSSIERS,
  TRAITS,
  type MapId,
  type TraitId,
} from '../data/crpgWorld';
import {
  CLUES,
  CLUE_MAP,
  CORE_TRUTH_NODES,
  FOUNTAIN_NPC_META,
  RELATION_LINKS,
  RELATION_TYPES,
  TRUTH_NODES,
  type RelationDraftState,
  type SynthesizedEnding,
  type TruthDraftState,
  type TruthId,
} from '../data/gameData';
import {
  PROTAGONIST_PORTRAIT,
  resolveSpeakerPortrait,
  type PortraitAsset,
} from '../data/portraits';
import {
  DERIVED_SKILLS,
  GEAR_ITEMS,
  GEAR_MAP,
  GEAR_SLOTS,
  SAVE_SLOT_META,
  THOUGHT_DOCTRINES,
  THOUGHT_MAP,
  WORLD_FACTIONS,
  computeEffectiveTraits,
  formatSavedTimestamp,
  getStandingLabel,
  type EquippedGearMap,
  type FactionStandingRecord,
  type GearSlotId,
  type SaveSlotId,
  type SavedCrpgSnapshot,
} from '../engine/rpgSystems';
import {
  ENTITY_SCHEDULES,
  SCHEDULED_NPC_META,
  TIME_PHASES,
  TIME_PHASE_ORDER,
  formatNocturnalClock,
  resolveEntityScheduleSlot,
  type TimePhaseId,
} from '../engine/clockSchedule';
import type { NpcAttitudeResult, WorldEchoBullet } from '../engine/worldEchoEngine';
import { playClick, playErrorTone, playStampVerify } from '../utils/sound';
import {
  BroadsheetFlourishRule,
  LetterpressStampMark,
  MastheadOrnamentStrip,
} from './BroadsheetShell';

const DISTRICT_SHORT_LABEL: Record<MapId, string> = {
  yard: '旧院北巷',
  cellar: '无名者地库',
  park: '钟楼公园',
  harbor: '雾海码头',
};

const PortraitFrame: React.FC<{
  portrait: PortraitAsset;
  sizeClass?: string;
  darkFrame?: boolean;
}> = ({ portrait, sizeClass = 'w-14 h-[74px]', darkFrame = false }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={`${sizeClass} shrink-0 overflow-hidden border-2 relative ${
        darkFrame
          ? 'border-[#f1e7d2] bg-[#8c2e26] shadow-[3px_3px_0_#8c2e26]'
          : 'border-[#191714] bg-[#8c2e26]/15 shadow-[3px_3px_0_#8c2e26]'
      }`}
    >
      {portrait.src && !failed ? (
        <img
          src={portrait.src}
          alt={portrait.alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover object-top ${
            portrait.harmonizePrint ? 'woodcut-tone' : ''
          }`}
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center text-[#f3ede0] font-display text-lg font-bold"
          style={{
            background: `radial-gradient(circle at 50% 35%, ${portrait.accent}77 0%, #191714 85%)`,
          }}
        >
          {portrait.monogram}
        </div>
      )}
    </div>
  );
};

/** 4-Axis Engraved Brass Trait Compass for the Character Sheet */
const TraitCompassSvg: React.FC<{
  base: Record<TraitId, number>;
  effective: Record<TraitId, number>;
}> = ({ base, effective }) => {
  const cx = 100;
  const cy = 96;
  const maxR = 64;
  const maxVal = 8;

  const pt = (axis: 'top' | 'right' | 'bottom' | 'left', val: number) => {
    const r = (Math.min(maxVal, Math.max(0.5, val)) / maxVal) * maxR;
    if (axis === 'top') return `${cx},${(cy - r).toFixed(1)}`;
    if (axis === 'right') return `${(cx + r).toFixed(1)},${cy}`;
    if (axis === 'bottom') return `${cx},${(cy + r).toFixed(1)}`;
    return `${(cx - r).toFixed(1)},${cy}`;
  };

  const basePoly = [
    pt('top', base.order),
    pt('right', base.economy),
    pt('bottom', base.doubt),
    pt('left', base.innovation),
  ].join(' ');

  const effPoly = [
    pt('top', effective.order),
    pt('right', effective.economy),
    pt('bottom', effective.doubt),
    pt('left', effective.innovation),
  ].join(' ');

  return (
    <svg
      viewBox="0 0 200 192"
      className="w-full max-w-[205px] mx-auto block select-none"
      role="img"
      aria-label="四维特质罗盘图"
    >
      {/* Concentric engraved diamond rings */}
      {[2, 4, 6, 8].map((lvl) => {
        const ring = [
          pt('top', lvl),
          pt('right', lvl),
          pt('bottom', lvl),
          pt('left', lvl),
        ].join(' ');
        return (
          <polygon
            key={lvl}
            points={ring}
            fill="none"
            stroke={lvl === 8 ? '#8c7a5b' : '#bfb39a'}
            strokeWidth={lvl === 8 ? 1.2 : 0.75}
            strokeDasharray={lvl === 4 ? '2 2' : undefined}
          />
        );
      })}
      {/* Cross axes */}
      <line x1={cx} y1={cy - maxR - 4} x2={cx} y2={cy + maxR + 4} stroke="#9c8d71" strokeWidth="0.9" />
      <line x1={cx - maxR - 4} y1={cy} x2={cx + maxR + 4} y2={cy} stroke="#9c8d71" strokeWidth="0.9" />
      {/* Effective trait polygon (with gear + thoughts) */}
      <polygon
        points={effPoly}
        fill="rgba(140, 46, 38, 0.22)"
        stroke="#8c2e26"
        strokeWidth="1.8"
      />
      {/* Base trait polygon */}
      <polygon
        points={basePoly}
        fill="rgba(22, 19, 16, 0.22)"
        stroke="#191714"
        strokeWidth="1.3"
        strokeDasharray="3 2"
      />
      {/* Tip nodes */}
      {(
        [
          ['top', effective.order, TRAITS.order.color],
          ['right', effective.economy, TRAITS.economy.color],
          ['bottom', effective.doubt, TRAITS.doubt.color],
          ['left', effective.innovation, TRAITS.innovation.color],
        ] as const
      ).map(([axis, val, color]) => {
        const [x, y] = pt(axis, val).split(',').map(Number);
        return (
          <circle
            key={axis}
            cx={x}
            cy={y}
            r="3.2"
            fill={color}
            stroke="#f4ecda"
            strokeWidth="1.2"
          />
        );
      })}
      {/* Axis labels */}
      <text x={cx} y="16" textAnchor="middle" className="fill-[#191714] text-[10px] font-bold">
        秩序 {effective.order}
      </text>
      <text x={cx + maxR + 9} y={cy + 3} textAnchor="start" className="fill-[#191714] text-[10px] font-bold">
        利害 {effective.economy}
      </text>
      <text x={cx} y="182" textAnchor="middle" className="fill-[#191714] text-[10px] font-bold">
        疑虑 {effective.doubt}
      </text>
      <text x={cx - maxR - 9} y={cy + 3} textAnchor="end" className="fill-[#191714] text-[10px] font-bold">
        变局 {effective.innovation}
      </text>
    </svg>
  );
};

interface ModalShellProps {
  title: string;
  subtitle?: string;
  editionLabel?: string;
  stampLabel?: string;
  icon?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  editionLabel,
  stampLabel,
  icon,
  onClose,
  children,
  maxWidthClass = 'max-w-4xl',
}) => (
  <div
    className="fixed inset-0 z-40 bg-[#100e0b]/85 backdrop-blur-[2px] flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-label={title}
    onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <section
      className={`w-full ${maxWidthClass} max-h-[89vh] broadsheet-surface flex flex-col overflow-hidden animate-fade-slide`}
    >
      <header className="px-5 sm:px-6 py-3.5 broadsheet-masthead text-[#f1e7d2] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {icon && (
            <div className="w-9 h-9 shrink-0 bg-[#251f19] border border-[#c59b45]/50 flex items-center justify-center text-[#dfb868]">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-[#f6eedb] tracking-wide truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs font-medium tracking-[0.06em] leading-[1.45] text-[#c4b89f] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-2.5 py-1.5 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/35 text-[#e6dac3] hover:bg-[#8c2e26] hover:border-[#dfb868] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <span>关闭</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </header>
      <MastheadOrnamentStrip
        editionLabel={editionLabel ?? `${title} · 一九四八`}
        stampLabel={stampLabel ?? title.slice(0, 2)}
      />
      <div className="p-6 sm:p-7 overflow-y-auto flex-1">{children}</div>
    </section>
  </div>
);

// --- 1. Tasks & Branch Quests Modal (Corkboard, Ruled Ledger & 1948 Broadsheet Gazette) ---
interface TasksModalProps {
  currentMap: MapId;
  unlockedMaps: Set<MapId>;
  collectedClues: Set<number>;
  collectedDossiers: Set<string>;
  unlockedTruths: Set<TruthId>;
  truthDrafts: Record<TruthId, TruthDraftState>;
  relationDrafts: Record<string, RelationDraftState>;
  completedBranchKeys: Set<string>;
  worldEchoes?: WorldEchoBullet[];
  onJumpToMap: (mapId: MapId) => void;
  onOpenCanvas: () => void;
  onClose: () => void;
}

export const TasksModal: React.FC<TasksModalProps> = ({
  currentMap,
  unlockedMaps,
  collectedClues,
  collectedDossiers,
  unlockedTruths,
  truthDrafts,
  relationDrafts,
  completedBranchKeys,
  worldEchoes = [],
  onJumpToMap,
  onOpenCanvas,
  onClose,
}) => {
  const [expandedQuestId, setExpandedQuestId] = useState<string | null>(null);
  const [expandedEchoId, setExpandedEchoId] = useState<string | null>(
    worldEchoes[0]?.id ?? null
  );

  const verifiedTargetIds = new Set(
    Object.values(truthDrafts)
      .filter((d) => d.status === 'verified' && d.verifiedTargetId)
      .map((d) => d.verifiedTargetId as string)
  );

  const activeBranchQuests = BRANCH_QUESTS.filter((q) => verifiedTargetIds.has(q.triggerTargetId));
  const unlockedCoreNodes = CORE_TRUTH_NODES.filter((n) => unlockedTruths.has(n.id));
  const verifiedCoreCount = unlockedCoreNodes.filter(
    (n) => truthDrafts[n.id]?.status === 'verified'
  ).length;
  const unlockedExpandedNodes = TRUTH_NODES.filter(
    (n) => n.kind !== 'core' && unlockedTruths.has(n.id)
  );
  const visibleLinkCount = RELATION_LINKS.filter(
    (l) => unlockedTruths.has(l.from) && unlockedTruths.has(l.to)
  ).length;
  const consistentLinks = RELATION_LINKS.filter(
    (l) =>
      unlockedTruths.has(l.from) &&
      unlockedTruths.has(l.to) &&
      relationDrafts[l.id]?.status === 'consistent'
  ).length;

  return (
    <ModalShell
      title="案件追踪"
      subtitle={CRPG_MAPS[currentMap].name}
      editionLabel="雾钟晚报 · 案件追踪 · 一九四八"
      stampLabel="案卷"
      icon={<CrpgQuestIcon className="w-4 h-4" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-7">
        {/* Compact 4-Metric Broadsheet Ribbon */}
        <div className="border-y border-[#191612]/28 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2.5 text-xs font-mono-num tabular-nums">
            <span className="inline-flex items-baseline gap-2">
              <span className="text-[#6d6354] broadsheet-kicker">核心定论</span>
              <strong className="text-sm text-[#191612] tracking-[0.04em]">
                {verifiedCoreCount}/{unlockedCoreNodes.length || CORE_TRUTH_NODES.length}
              </strong>
            </span>
            <span className="inline-flex items-baseline gap-2">
              <span className="text-[#6d6354] broadsheet-kicker">关联闭环</span>
              <strong className="text-sm text-[#191612] tracking-[0.04em]">
                {consistentLinks}/{visibleLinkCount}
              </strong>
            </span>
            <span className="inline-flex items-baseline gap-2">
              <span className="text-[#6d6354] broadsheet-kicker">纸质档案</span>
              <strong className="text-sm text-[#191612] tracking-[0.04em]">
                {collectedDossiers.size}/{DOSSIERS.length}
              </strong>
            </span>
            <span className="inline-flex items-baseline gap-2">
              <span className="text-[#6d6354] broadsheet-kicker">收录线索</span>
              <strong className="text-sm text-[#234d37] tracking-[0.04em]">
                {collectedClues.size}/{CLUES.length}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCanvas();
            }}
            className="px-4 py-1.5 text-xs font-bold tracking-[0.08em] vermilion-ribbon hover:brightness-110 transition-all inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <CrpgTruthWebIcon className="w-3.5 h-3.5" />
            <span>打开真相图谱</span>
          </button>
        </div>

        {/* Double-Column Broadsheet Split: Branch Quests (Left) + Truth Ledger Index (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-10 items-start">
          {/* Left (7 cols): Clean Hairline Branch Quests */}
          <section className="lg:col-span-7 space-y-3">
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-base font-bold text-[#191612] broadsheet-heading">
                  分歧追查
                </h3>
                <span className="text-[11px] font-mono-num text-[#6d6354] tabular-nums tracking-[0.08em]">
                  {activeBranchQuests.length} 项
                </span>
              </div>
              <BroadsheetFlourishRule tone="ink-on-paper" compact />
            </div>

            {activeBranchQuests.length === 0 ? (
              <p className="py-7 text-[13px] text-[#615748] broadsheet-prose border-b border-dashed border-[#bfb198]">
                在真相图谱中锁定任一核心定论后，此处将列出对应追查目标。
              </p>
            ) : (
              <div className="divide-y divide-dashed divide-[#b8aa90]">
                {activeBranchQuests.map((q) => {
                  const done = completedBranchKeys.has(q.completeByKey);
                  const canTravel = unlockedMaps.has(q.targetMap);
                  const isOpen = expandedQuestId === q.id;
                  return (
                    <article key={q.id} className="editorial-row py-4 px-1.5 space-y-2">
                      <div className="flex items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            playClick(470);
                            setExpandedQuestId(isOpen ? null : q.id);
                          }}
                          title={q.summary}
                          className="flex-1 min-w-0 text-left space-y-1.5 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span
                              className={`text-[10px] font-mono-num font-bold tracking-[0.12em] ${
                                done ? 'text-[#234d37]' : 'text-[#8c2e26]'
                              }`}
                            >
                              {done ? '已结' : '进行中'}
                            </span>
                            <span className="font-display text-[15.5px] font-bold text-[#191612] broadsheet-heading">
                              {q.title}
                            </span>
                            <span className="text-[10px] text-[#756956] tracking-[0.08em]">
                              {q.tag}
                            </span>
                            {isOpen ? (
                              <ChevronUp className="w-3 h-3 text-[#6d6354]" />
                            ) : (
                              <ChevronDown className="w-3 h-3 text-[#9a8e7a]" />
                            )}
                          </div>
                          <div className="text-xs text-[#3f382e] leading-[1.7] tracking-[0.03em] truncate">
                            {q.objective}
                          </div>
                        </button>

                        {!done && canTravel && currentMap !== q.targetMap && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onJumpToMap(q.targetMap);
                            }}
                            className="px-3 py-1.5 text-[11px] font-bold tracking-[0.08em] bg-[#191612] text-[#f5eedc] hover:bg-[#8c2e26] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                          >
                            <Compass className="w-3 h-3 text-[#dfb868]" />
                            <span>前往</span>
                          </button>
                        )}
                      </div>
                      {isOpen && (
                        <p className="text-xs text-[#4f473a] broadsheet-prose pt-1.5 max-w-[56ch]">
                          {q.summary}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right (5 cols): Dot-Leader Core & Extended Truth Index */}
          <section className="lg:col-span-5 lg:border-l lg:border-[#191612]/16 lg:pl-10 space-y-6">
            <div className="space-y-2.5">
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-bold text-[#191612] broadsheet-heading">
                    核心卷宗
                  </h3>
                  <span className="text-[11px] font-mono-num text-[#6d6354] tabular-nums tracking-[0.08em]">
                    {verifiedCoreCount}/{unlockedCoreNodes.length}
                  </span>
                </div>
                <BroadsheetFlourishRule tone="ink-on-paper" compact />
              </div>

              {unlockedCoreNodes.length === 0 ? (
                <p className="py-5 text-xs text-[#655b4c] leading-[1.85] tracking-[0.03em]">
                  尚未解锁核心卷宗。
                </p>
              ) : (
                <ol className="divide-y divide-dotted divide-[#bfb198]">
                  {unlockedCoreNodes.map((node) => {
                    const draft = truthDrafts[node.id];
                    const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                    const isVerified = draft.status === 'verified';
                    return (
                      <li
                        key={node.id}
                        className="py-2.5 flex items-baseline justify-between gap-3 text-xs broadsheet-ledger-row"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-mono-num text-[10px] font-bold text-[#8c2e26] tracking-[0.08em] mr-2">
                            {node.caseCode}
                          </span>
                          <span className="font-semibold text-[#191612] tracking-[0.03em]">
                            {node.title}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] shrink-0 font-semibold tracking-[0.05em] ${
                            isVerified ? 'text-[#234d37]' : 'text-[#7c7262]'
                          }`}
                        >
                          {isVerified && target ? target.label : '推演中'}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {unlockedExpandedNodes.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[#191612]/22">
                <div className="flex items-baseline justify-between text-xs font-bold text-[#191612] broadsheet-heading">
                  <span>衍生附卷</span>
                  <span className="text-[11px] font-mono-num text-[#6d6354] tabular-nums tracking-[0.08em]">
                    {unlockedExpandedNodes.length}
                  </span>
                </div>
                <ul className="divide-y divide-dotted divide-[#bfb198]">
                  {unlockedExpandedNodes.map((node) => {
                    const draft = truthDrafts[node.id];
                    const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                    return (
                      <li
                        key={node.id}
                        className="py-2 text-xs flex items-baseline justify-between gap-3 broadsheet-ledger-row"
                      >
                        <span className="truncate text-[#2d2720] tracking-[0.03em]">
                          <span className="text-[10px] text-[#8c2e26] tracking-[0.08em] mr-2">
                            {node.kind === 'sub' ? '子真相' : '新增'}
                          </span>
                          {node.title}
                        </span>
                        <span className="text-[11px] text-[#234d37] shrink-0 tracking-[0.04em]">
                          {draft.status === 'verified' && target ? target.label : '待验'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* Fogbell Evening Gazette — 1948 Double-Column Broadsheet Bulletins */}
        <section className="pt-5 space-y-3.5">
          <BroadsheetFlourishRule tone="vermilion-on-paper" label="雾钟晚报 · 1948" compact />
          <div className="flex items-center justify-between gap-3 pt-0.5">
            <div className="flex items-center gap-2.5">
              <LetterpressStampMark
                label="号外"
                year="1948"
                variant="oval"
                tone="vermilion"
                size="xs"
                tiltDeg={-4}
              />
              <h3 className="font-display text-base font-bold text-[#191612] tracking-[0.1em] leading-[1.4]">
                局势简讯
              </h3>
            </div>
            <span className="text-[11px] font-mono-num text-[#8c2e26] tabular-nums tracking-[0.1em]">
              {worldEchoes.length} 则
            </span>
          </div>

          {worldEchoes.length === 0 ? (
            <p className="text-xs text-[#655b4c] leading-[1.85] tracking-[0.03em]">
              暂无局势号外。
            </p>
          ) : (
            <div className="relative grid grid-cols-1 md:grid-cols-2 gap-x-12">
              <div
                className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-[#191612]/16"
                aria-hidden="true"
              />
              {worldEchoes.map((echo) => {
                const isOpen = expandedEchoId === echo.id;
                return (
                  <article
                    key={echo.id}
                    className="py-3.5 border-b border-dashed border-[#bfb198]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playClick(460);
                        setExpandedEchoId(isOpen ? null : echo.id);
                      }}
                      className="w-full text-left flex items-baseline justify-between gap-3 cursor-pointer"
                    >
                      <h4
                        className={`font-display text-[14.5px] font-bold leading-[1.48] tracking-[0.045em] ${
                          echo.tone === 'verdigris'
                            ? 'text-[#234d37]'
                            : echo.tone === 'crimson'
                            ? 'text-[#8c2e26]'
                            : 'text-[#191612]'
                        }`}
                      >
                        {echo.title}
                      </h4>
                      <span className="text-[10px] font-mono-num text-[#6d6354] tracking-[0.08em] shrink-0">
                        {echo.sourceLabel}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="text-xs text-[#3f382e] broadsheet-prose mt-2">
                        {echo.effectText}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </ModalShell>
  );
};

// --- 2. People Dossier & Cross-District Nocturnal Schedule Tracker (Brass Watch Dial + Curved Patrol Trails) ---
interface DictionaryModalProps {
  encounteredNpcs: Record<string, string>;
  currentMap: MapId;
  unlockedMaps: Set<MapId>;
  timePhase: TimePhaseId;
  npcAttitudesMap?: Record<string, NpcAttitudeResult>;
  onJumpToMap?: (mapId: MapId) => void;
  onJumpToPhase?: (phase: TimePhaseId) => void;
  onClose: () => void;
}

const PHASE_HAND_DEG: Record<TimePhaseId, number> = {
  dusk: -55,
  evening: -18,
  midnight: 20,
  predawn: 56,
};

/** Hand-drawn dotted nocturnal trail across 4 organic undulating district stops */
const NocturnalTrailSvg: React.FC<{
  npcName: string;
  homeMap: MapId;
  currentPhase: TimePhaseId;
  slots: Record<TimePhaseId, { mapId: MapId; statusNote?: string }> | undefined;
}> = ({ npcName, homeMap, currentPhase, slots }) => {
  const xs = [36, 128, 222, 314];
  const ys = [26, 15, 31, 19];

  return (
    <div className="pt-2.5 border-t border-dashed border-[#c2b59e]">
      <svg
        viewBox="0 0 350 76"
        className="w-full h-auto block select-none overflow-visible"
        role="img"
        aria-label={`${npcName}夜间巡行轨迹`}
      >
        {/* Undulating dotted fountain-pen trail */}
        <path
          d={`M ${xs[0]} ${ys[0]} C 70 ${ys[0] - 8}, 94 ${ys[1] + 4}, ${xs[1]} ${ys[1]} C 162 ${ys[1] - 4}, 188 ${ys[2] + 6}, ${xs[2]} ${ys[2]} C 254 ${ys[2] - 4}, 282 ${ys[3] + 5}, ${xs[3]} ${ys[3]}`}
          fill="none"
          stroke="#7a6d59"
          strokeWidth="1.4"
          strokeDasharray="3.5 3"
        />

        {TIME_PHASE_ORDER.map((pid, i) => {
          const slot = slots?.[pid];
          const isCur = pid === currentPhase;
          const dest = slot?.mapId ?? homeMap;
          const isAway = dest !== homeMap;
          const cx = xs[i];
          const cy = ys[i];

          return (
            <g key={pid}>
              {isCur && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="13"
                  fill="none"
                  stroke="#8c2e26"
                  strokeWidth="1.2"
                  strokeDasharray="2 2"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isCur ? 9 : 7.5}
                fill={isCur ? '#8c2e26' : isAway ? '#2b5941' : '#f4ead2'}
                stroke="#191714"
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                className={`text-[7.5px] font-mono-num font-bold ${
                  isCur || isAway ? 'fill-[#faf3e3]' : 'fill-[#191714]'
                }`}
              >
                {i + 1}
              </text>
              <text
                x={cx}
                y={52}
                textAnchor="middle"
                className={`text-[9px] font-mono-num ${
                  isCur ? 'fill-[#8c2e26] font-bold' : 'fill-[#686257]'
                }`}
              >
                {TIME_PHASES[pid].label}
              </text>
              <text
                x={cx}
                y={66}
                textAnchor="middle"
                className={`text-[10px] font-bold ${
                  isCur ? 'fill-[#191714]' : 'fill-[#433d35]'
                }`}
              >
                {DISTRICT_SHORT_LABEL[dest]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const DictionaryModal: React.FC<DictionaryModalProps> = ({
  encounteredNpcs,
  currentMap,
  unlockedMaps,
  timePhase,
  npcAttitudesMap = {},
  onJumpToMap,
  onJumpToPhase,
  onClose,
}) => {
  const [tab, setTab] = useState<'schedule' | 'dossier'>('schedule');
  const entries = Object.entries(encounteredNpcs);
  const currentPhaseDef = TIME_PHASES[timePhase];
  const handDeg = PHASE_HAND_DEG[timePhase];
  const handRad = ((handDeg - 90) * Math.PI) / 180;
  const handX = 64 + 34 * Math.cos(handRad);
  const handY = 58 + 34 * Math.sin(handRad);

  return (
    <ModalShell
      title="人物名录"
      subtitle={`${currentPhaseDef.label} · ${currentPhaseDef.rangeLabel}`}
      editionLabel="人物志 · 夜间行踪 · 一九四八"
      stampLabel="名册"
      icon={<CrpgRosterIcon className="w-4 h-4" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Compact Dark Horology Dial Bar */}
        <div className="broadsheet-sidebar border border-[#191612] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c59b45]/20 pb-2.5">
            <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  playClick(520);
                  setTab('schedule');
                }}
                className={`pb-1 font-bold border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  tab === 'schedule'
                    ? 'border-[#dfb868] text-[#f6eedb]'
                    : 'border-transparent text-[#b8ae99] hover:text-[#f6eedb]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-[#dfb868]" />
                <span>夜间行踪 ({SCHEDULED_NPC_META.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick(520);
                  setTab('dossier');
                }}
                className={`pb-1 font-bold border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  tab === 'dossier'
                    ? 'border-[#dfb868] text-[#f6eedb]'
                    : 'border-transparent text-[#b8ae99] hover:text-[#f6eedb]'
                }`}
              >
                <CrpgRosterIcon className="w-3.5 h-3.5" />
                <span>已遇名录 ({entries.length})</span>
              </button>
            </div>
            <span className="text-[11px] text-[#b8ae99]">切换时辰静候人物现身</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="shrink-0 w-32 bg-[#efe4c8] border border-[#c59b45]/75 p-1.5">
              <svg viewBox="0 0 128 70" className="w-full h-auto block select-none" aria-hidden="true">
                <path d="M 16 58 A 48 48 0 0 1 112 58" fill="none" stroke="#3b3228" strokeWidth="1.8" />
                <path d="M 22 58 A 42 42 0 0 1 106 58" fill="none" stroke="#8c2e26" strokeWidth="0.9" strokeDasharray="2 2" />
                {TIME_PHASE_ORDER.map((pid) => {
                  const deg = PHASE_HAND_DEG[pid];
                  const rad = ((deg - 90) * Math.PI) / 180;
                  const dotX = 64 + 48 * Math.cos(rad);
                  const dotY = 58 + 48 * Math.sin(rad);
                  const active = pid === timePhase;
                  return (
                    <circle
                      key={pid}
                      cx={dotX}
                      cy={dotY}
                      r={active ? 4 : 2.4}
                      fill={active ? '#8c2e26' : '#574c3d'}
                      stroke="#efe4c8"
                      strokeWidth="1"
                    />
                  );
                })}
                <line x1="64" y1="58" x2={handX} y2={handY} stroke="#8c2e26" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="64" cy="58" r="4.5" fill="#191714" stroke="#c59b45" strokeWidth="1.3" />
                <text x="64" y="32" textAnchor="middle" className="fill-[#191714] text-[8px] font-mono-num font-bold">
                  {currentPhaseDef.label}
                </text>
              </svg>
            </div>

            <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TIME_PHASE_ORDER.map((pid) => {
                const pDef = TIME_PHASES[pid];
                const active = pid === timePhase;
                return (
                  <button
                    key={pid}
                    type="button"
                    disabled={active || !onJumpToPhase}
                    onClick={() => {
                      if (!active && onJumpToPhase) {
                        playClick(560);
                        onJumpToPhase(pid);
                      }
                    }}
                    className={`px-3 py-2 border text-left transition-colors flex items-center gap-2 ${
                      active
                        ? 'bg-[#8c2e26] border-[#e6c478] text-[#faf3e3] cursor-default'
                        : 'bg-[#231d17] border-[#52483b] text-[#d6ccb8] hover:border-[#d9b66c]'
                    }`}
                  >
                    <CrpgPhaseIcon phase={pid} className="w-3.5 h-3.5 shrink-0 text-[#dfb868]" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{pDef.label}</div>
                      <div className="text-[10px] font-mono-num opacity-75 truncate">{pDef.rangeLabel}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* TAB 1: Clean Broadsheet Patrol Directory */}
        {tab === 'schedule' && (
          <div className="relative grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-1 divide-y md:divide-y-0">
            <div
              className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-[#191612]/16"
              aria-hidden="true"
            />
            {SCHEDULED_NPC_META.map((npc) => {
              const live = resolveEntityScheduleSlot(
                npc.entityId,
                npc.homeMap,
                timePhase,
                unlockedMaps
              );
              const portrait = resolveSpeakerPortrait(npc.entityId, npc.npcName, npc.npcName);
              const att = npcAttitudesMap[npc.entityId];
              const isHere = live.activeMap === currentMap;
              const canTravel = unlockedMaps.has(live.activeMap) && !isHere && Boolean(onJumpToMap);
              const slots = ENTITY_SCHEDULES[npc.entityId];

              return (
                <article
                  key={npc.entityId}
                  className="py-4.5 border-b border-dashed border-[#b8aa90] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5">
                    <PortraitFrame portrait={portrait} sizeClass="w-12 h-16" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#191612] broadsheet-heading">
                          {npc.npcName}
                        </h3>
                        {att && (
                          <span
                            className="text-[10px] font-bold tracking-[0.08em] shrink-0"
                            style={{
                              color:
                                att.level === 'hostile'
                                  ? '#8c2e26'
                                  : att.level === 'allied'
                                  ? '#234d37'
                                  : '#686051',
                            }}
                          >
                            {att.label}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] font-mono-num text-[#8c2e26] font-semibold tracking-[0.055em]">
                        <CrpgDistrictIcon mapId={live.activeMap} className="w-3 h-3 shrink-0" />
                        <span>{DISTRICT_SHORT_LABEL[live.activeMap]}</span>
                        {isHere && <span className="text-[#8c2e26]">· 同区</span>}
                        {live.isVisiting && <span className="text-[#234d37]">· 跨区</span>}
                        {!unlockedMaps.has(live.activeMap) && <span className="text-[#6d6354]">· 未解锁</span>}
                      </div>

                      <p
                        className="text-xs text-[#4f473c] leading-[1.82] tracking-[0.036em]"
                        title={npc.scheduleHint}
                      >
                        {live.statusNote ?? npc.scheduleHint}
                      </p>
                    </div>
                  </div>

                  <NocturnalTrailSvg
                    npcName={npc.npcName}
                    homeMap={npc.homeMap}
                    currentPhase={timePhase}
                    slots={slots}
                  />

                  {canTravel && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          playClick(580);
                          onJumpToMap?.(live.activeMap);
                          onClose();
                        }}
                        className="px-3 py-1 text-[11px] font-bold tracking-[0.08em] bg-[#191612] text-[#f3ead8] hover:bg-[#8c2e26] transition-colors inline-flex items-center gap-1"
                      >
                        <Compass className="w-3 h-3 text-[#dfb868]" />
                        <span>前往{DISTRICT_SHORT_LABEL[live.activeMap]}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* TAB 2: Clean Editorial Encountered Roster */}
        {tab === 'dossier' &&
          (entries.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#5c5345] tracking-[0.04em]">
              尚未收录任何人物证词。
            </p>
          ) : (
            <div className="relative grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-1 divide-y md:divide-y-0">
              <div
                className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-[#191612]/16"
                aria-hidden="true"
              />
              {entries.map(([name, recent], idx) => {
                const meta = FOUNTAIN_NPC_META[name] || {
                  intro: '雾钟镇涉案人员。',
                  past: '尚待核查。',
                  monogram: name.slice(0, 1),
                };
                const portrait = resolveSpeakerPortrait(undefined, name, name);

                return (
                  <article
                    key={name}
                    className="py-4 border-b border-dashed border-[#b8aa90] flex items-start gap-3.5"
                  >
                    <PortraitFrame portrait={portrait} sizeClass="w-11 h-14" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-[15px] font-bold text-[#191612] broadsheet-heading truncate">
                          {name}
                        </h3>
                        <span className="text-[10px] font-mono-num text-[#8c2e26] tabular-nums tracking-[0.08em] shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <p
                        className="text-xs text-[#4a4236] leading-[1.82] tracking-[0.036em]"
                        title={meta.past}
                      >
                        {meta.intro}
                      </p>
                      <p
                        className="text-[11px] text-[#6d221c] italic leading-[1.72] tracking-[0.035em] truncate"
                        title={recent}
                      >
                        “{recent}”
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          ))}
      </div>
    </ModalShell>
  );
};

// --- 3. Full CRPG Character Sheet Modal (Mannequin Atelier, Ruled Skill Notebook & Mechanical Scales) ---
interface CharacterModalProps {
  coins: number;
  traits: Record<TraitId, number>;
  traitPoints: number;
  items: string[];
  ownedGearIds: string[];
  equippedGear: EquippedGearMap;
  activeThoughts: string[];
  factions: FactionStandingRecord;
  onUpgradeTrait: (t: TraitId) => void;
  onEquipGear: (slot: GearSlotId, gearId: string | null) => void;
  onToggleThought: (thoughtId: string) => void;
  onClose: () => void;
}

const MANNEQUIN_PIN_POS: Record<GearSlotId, { posClass: string; short: string }> = {
  coat: { posClass: 'top-[10%] left-2.5', short: '外套' },
  credential: { posClass: 'top-[28%] right-2.5', short: '证件' },
  timepiece: { posClass: 'top-[47%] left-2.5', short: '怀表' },
  tool: { posClass: 'top-[62%] right-2.5', short: '工具' },
};

/** Physical Brass Balance Scale SVG that visibly tilts left or right by faction score */
const FactionBalanceScaleSvg: React.FC<{ score: number; color: string }> = ({ score, color }) => {
  const clamped = Math.max(-100, Math.min(100, score));
  // Positive score tips right pan down (+deg), negative tips left pan down (-deg)
  const tiltDeg = (clamped / 100) * 14;
  return (
    <svg viewBox="0 0 180 68" className="w-full max-w-[200px] h-auto mx-auto block select-none" aria-hidden="true">
      {/* Pedestal base */}
      <line x1="90" y1="12" x2="90" y2="58" stroke="#4c4438" strokeWidth="2.5" />
      <polygon points="74,62 106,62 98,55 82,55" fill="#191714" />
      <circle cx="90" cy="14" r="3.5" fill="#c59b45" stroke="#191714" strokeWidth="1.2" />

      {/* Tilting Beam + Hanging Pans */}
      <g transform={`rotate(${tiltDeg} 90 16)`}>
        <line x1="26" y1="16" x2="154" y2="16" stroke="#191714" strokeWidth="2.6" strokeLinecap="round" />
        {/* Left Pan (Hostile) */}
        <line x1="28" y1="16" x2="18" y2="40" stroke="#7a705f" strokeWidth="1" />
        <line x1="28" y1="16" x2="38" y2="40" stroke="#7a705f" strokeWidth="1" />
        <path
          d="M 14 40 Q 28 50 42 40 Z"
          fill={clamped < 0 ? '#8c2e26' : '#d6cab2'}
          stroke="#191714"
          strokeWidth="1.2"
        />
        {/* Right Pan (Allied) */}
        <line x1="152" y1="16" x2="142" y2="40" stroke="#7a705f" strokeWidth="1" />
        <line x1="152" y1="16" x2="162" y2="40" stroke="#7a705f" strokeWidth="1" />
        <path
          d="M 138 40 Q 152 50 166 40 Z"
          fill={clamped > 0 ? color : '#d6cab2'}
          stroke="#191714"
          strokeWidth="1.2"
        />
      </g>
    </svg>
  );
};

export const CharacterModal: React.FC<CharacterModalProps> = ({
  coins,
  traits,
  traitPoints,
  items,
  ownedGearIds,
  equippedGear,
  activeThoughts,
  factions,
  onUpgradeTrait,
  onEquipGear,
  onToggleThought,
  onClose,
}) => {
  const [tab, setTab] = useState<'traits' | 'gear' | 'factions'>('traits');
  const [selectedSlot, setSelectedSlot] = useState<GearSlotId>('coat');
  const [expandedTrait, setExpandedTrait] = useState<TraitId | null>(null);
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);
  const [expandedFaction, setExpandedFaction] = useState<string | null>(null);

  const { effective, gearBonus, thoughtBonus, activeTags } = computeEffectiveTraits(
    traits,
    equippedGear,
    activeThoughts
  );

  const selectedSlotMeta = GEAR_SLOTS[selectedSlot];
  const selectedEquippedId = equippedGear[selectedSlot];
  const selectedEquipped = selectedEquippedId ? GEAR_MAP[selectedEquippedId] : null;
  const selectedCandidates = ownedGearIds
    .map((id) => GEAR_MAP[id])
    .filter((g): g is NonNullable<typeof g> => Boolean(g && g.slot === selectedSlot));

  const leftTraits: TraitId[] = ['order', 'economy'];
  const rightTraits: TraitId[] = ['doubt', 'innovation'];

  return (
    <ModalShell
      title="调查员"
      subtitle={`金币 ${coins} · 特质点 ${traitPoints}`}
      editionLabel="雾钟档案局 · 调查员录 · 一九四八"
      stampLabel="探印"
      icon={<CrpgCharacterIcon className="w-4 h-4" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-6">
        {/* Flat Broadsheet Underline Tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-[#191612]/28">
          <nav aria-label="角色分页" className="flex items-center gap-7">
            {(
              [
                { id: 'traits', label: '属性' },
                { id: 'gear', label: `行囊 ${ownedGearIds.length}` },
                { id: 'factions', label: '阵营' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playClick(520);
                  setTab(t.id);
                }}
                className={`pb-3 text-xs font-bold tracking-[0.12em] border-b-2 transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'border-[#8c2e26] text-[#191612]'
                    : 'border-transparent text-[#655b4c] hover:text-[#191612]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="pb-2.5 flex items-center gap-5 text-xs font-mono-num tabular-nums tracking-[0.05em]">
            <span className="font-bold text-[#8c2e26] inline-flex items-center gap-1.5">
              <CrpgCoinIcon className="w-3.5 h-3.5 text-[#9a6b1f]" />
              <span>{coins}</span>
            </span>
            <span className="font-bold text-[#191612]">点数 {traitPoints}</span>
          </div>
        </div>

        {/* TABS 1 & 2: Left Tailor Mannequin + Right Minimal Instrument Panel */}
        {(tab === 'traits' || tab === 'gear') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-9 items-start">
            {/* Left (5 cols): Clean Woodcut Mannequin Paper-Doll */}
            <aside className="lg:col-span-5 border border-[#191612]/40 bg-[#14110e] overflow-hidden">
              <div className="relative aspect-[3/4] w-full bg-[#120f0c] overflow-hidden">
                <img
                  src={menuMannequinUrl}
                  alt="裁缝假人"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center opacity-90"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#120f0c] via-transparent to-[#120f0c]/20"
                  aria-hidden="true"
                />

                {(Object.keys(GEAR_SLOTS) as GearSlotId[]).map((slotId) => {
                  const pin = MANNEQUIN_PIN_POS[slotId];
                  const eqId = equippedGear[slotId];
                  const eqItem = eqId ? GEAR_MAP[eqId] : null;
                  const isFocused = tab === 'gear' && selectedSlot === slotId;
                  return (
                    <button
                      key={slotId}
                      type="button"
                      onClick={() => {
                        playClick(540);
                        setSelectedSlot(slotId);
                        setTab('gear');
                      }}
                      className={`absolute ${pin.posClass} max-w-[46%] text-left px-2.5 py-1.5 border transition-colors ${
                        isFocused
                          ? 'bg-[#8c2e26]/95 border-[#f3d48a] text-[#faf3e3]'
                          : 'bg-[#161310]/85 border-[#c59b45]/55 text-[#f1e7d2] hover:border-[#f3d48a]'
                      }`}
                    >
                      <div className="text-[9px] font-mono-num text-[#dfb868] broadsheet-kicker">
                        {pin.short}
                      </div>
                      <div className="text-[11px] font-semibold truncate mt-0.5 tracking-[0.04em] leading-[1.45]">
                        {eqItem ? eqItem.name : '未穿戴'}
                      </div>
                    </button>
                  );
                })}

                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#120f0c] via-[#120f0c]/88 to-transparent flex items-end gap-3.5">
                  <PortraitFrame portrait={PROTAGONIST_PORTRAIT} sizeClass="w-11 h-14" darkFrame />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-display text-base font-bold text-[#f5eedc] tracking-[0.12em] leading-[1.35] truncate">
                      无名调查员
                    </h3>
                    <div className="text-[11px] font-mono-num font-medium text-[#dfb868] tracking-[0.06em] leading-[1.6] truncate">
                      {activeTags.length > 0 ? activeTags.join(' · ') : '暂无标签'}
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right (7 cols): Broadsheet Instrument Panel with Hairline Divider */}
            <div className="lg:col-span-7 lg:border-l lg:border-[#191612]/16 lg:pl-9 space-y-7">
              {tab === 'traits' ? (
                <>
                  {/* Trait Compass + 4 Minimal Gauges (Hover/Click for description) */}
                  <section className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center pb-6 border-b border-[#191612]/22">
                    <div className="md:col-span-5 flex flex-col items-center justify-center">
                      <TraitCompassSvg base={traits} effective={effective} />
                    </div>

                    <div className="md:col-span-7 divide-y divide-dotted divide-[#bfb198]">
                      {(Object.keys(TRAITS) as TraitId[]).map((tid) => {
                        const def = TRAITS[tid];
                        const baseVal = traits[tid];
                        const bonus = gearBonus[tid] + thoughtBonus[tid];
                        const total = effective[tid];
                        const isOpen = expandedTrait === tid;
                        return (
                          <div key={tid} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setExpandedTrait(isOpen ? null : tid)}
                                title={def.desc}
                                className="inline-flex items-center gap-2 min-w-0 cursor-pointer"
                              >
                                <span style={{ color: def.color }}>
                                  <CrpgTraitIcon trait={tid} className="w-3.5 h-3.5 shrink-0" />
                                </span>
                                <span
                                  className="text-xs font-bold tracking-[0.1em] leading-[1.45]"
                                  style={{ color: def.color }}
                                >
                                  {def.name}
                                </span>
                              </button>

                              <div className="flex items-center gap-2.5 shrink-0">
                                <span className="font-mono-num text-xs font-bold text-[#191612] tabular-nums tracking-[0.04em]">
                                  {total}
                                  {bonus > 0 && (
                                    <span className="text-[11px] text-[#234d37] ml-1">
                                      ({baseVal}+{bonus})
                                    </span>
                                  )}
                                </span>
                                <button
                                  type="button"
                                  disabled={traitPoints <= 0 || baseVal >= 6}
                                  onClick={() => onUpgradeTrait(tid)}
                                  className="w-5 h-5 flex items-center justify-center bg-[#191612] text-[#f3ead8] hover:bg-[#8c2e26] disabled:opacity-30 disabled:cursor-not-allowed"
                                  title={`提升${def.name}`}
                                  aria-label={`提升${def.name}`}
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5, 6, 7, 8].map((pip) => (
                                <span
                                  key={pip}
                                  className={`h-1 flex-1 ${
                                    pip <= baseVal
                                      ? 'bg-[#191612]'
                                      : pip <= total
                                      ? 'bg-[#8c2e26]'
                                      : 'bg-[#d0c4ad]'
                                  }`}
                                />
                              ))}
                            </div>
                            {isOpen && (
                              <p className="text-[11px] text-[#4f473a] broadsheet-prose pt-1">
                                {def.desc}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* 8 Derived Skills: Double-Column Broadsheet Dot-Leader Directory */}
                  <section className="space-y-3.5 pb-6 border-b border-[#191612]/22">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-display text-sm font-bold text-[#191612] broadsheet-heading">
                            衍生本领
                          </h4>
                          <LetterpressStampMark
                            label="探录"
                            year="1948"
                            variant="square"
                            tone="vermilion"
                            size="xs"
                            tiltDeg={-5}
                          />
                        </div>
                        <span className="text-[10px] text-[#756956] tracking-[0.08em]">
                          点击本领看用途
                        </span>
                      </div>
                      <BroadsheetFlourishRule tone="ink-on-paper" compact />
                    </div>

                    <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-x-11 gap-y-5">
                      <div
                        className="hidden sm:block absolute left-1/2 top-0 bottom-0 w-px bg-[#191612]/14"
                        aria-hidden="true"
                      />
                      {[leftTraits, rightTraits].map((colTraits, colIdx) => (
                        <div key={colIdx} className="space-y-4">
                          {colTraits.map((tid) => {
                            const pDef = TRAITS[tid];
                            const rating = effective[tid];
                            const groupSkills = DERIVED_SKILLS.filter((s) => s.parentTrait === tid);
                            return (
                              <div key={tid} className="space-y-1.5">
                                <div
                                  className="text-[10px] font-bold broadsheet-kicker pb-1 border-b border-[#191612]/14"
                                  style={{ color: pDef.color }}
                                >
                                  {pDef.name}
                                </div>
                                {groupSkills.map((sk) => {
                                  const skOpen = expandedSkill === sk.id;
                                  return (
                                    <div key={sk.id}>
                                      <button
                                        type="button"
                                        title={sk.desc}
                                        onClick={() => setExpandedSkill(skOpen ? null : sk.id)}
                                        className="w-full flex items-baseline gap-2 text-xs py-1 tracking-[0.045em] leading-[1.6] hover:text-[#8c2e26] transition-colors cursor-pointer"
                                      >
                                        <span className="font-semibold text-[#191612] shrink-0">
                                          {sk.name}
                                        </span>
                                        <span
                                          className="flex-1 border-b border-dotted border-[#a69880] -translate-y-1"
                                          aria-hidden="true"
                                        />
                                        <span
                                          className="font-mono-num font-bold shrink-0 tabular-nums tracking-[0.03em]"
                                          style={{ color: pDef.color }}
                                        >
                                          +{rating}
                                        </span>
                                      </button>
                                      {skOpen && (
                                        <p className="text-[11px] text-[#544c3f] leading-[1.82] tracking-[0.03em] pt-0.5 pb-2">
                                          {sk.desc}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Thought Cabinet: Minimal Bookmark Strips */}
                  <section className="space-y-3">
                    <div className="flex items-baseline justify-between pb-1.5 border-b border-[#191612]/35">
                      <h4 className="font-display text-sm font-bold text-[#191612] broadsheet-heading">
                        思维信条
                      </h4>
                      <span className="text-[11px] font-mono-num text-[#6d6354] tabular-nums tracking-[0.08em]">
                        {activeThoughts.length}/2
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {THOUGHT_DOCTRINES.map((th) => {
                        const isActive = activeThoughts.includes(th.id);
                        const bonusText = (Object.entries(th.bonuses) as [TraitId, number][])
                          .map(([k, v]) => `${TRAITS[k].name}+${v}`)
                          .join(' · ');
                        return (
                          <button
                            key={th.id}
                            type="button"
                            title={th.motto}
                            onClick={() => onToggleThought(th.id)}
                            className={`text-left px-3.5 py-2.5 border transition-colors ${
                              isActive
                                ? 'bg-[#191612] text-[#f6eedb] border-[#8c2e26]'
                                : 'bg-[#f4ebd8] text-[#191612] border-[#191612]/25 hover:border-[#191612]/65'
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-2 text-xs">
                              <span className="font-display font-bold tracking-[0.055em] leading-[1.45] truncate">
                                {th.name}
                              </span>
                              <span
                                className={`font-mono-num text-[10px] font-bold tracking-[0.04em] shrink-0 ${
                                  isActive ? 'text-[#e5c176]' : 'text-[#234d37]'
                                }`}
                              >
                                {bonusText}
                              </span>
                            </div>
                            {isActive && (
                              <p className="text-[11px] text-[#d2c8b4] italic mt-1.5 leading-[1.78] tracking-[0.03em]">
                                “{th.motto}”
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </>
              ) : (
                /* Gear Tab: Flat Slot Strip + Ledger Candidate Rows */
                <div className="space-y-5">
                  <div className="flex items-center gap-6 border-b border-[#191612]/22 overflow-x-auto">
                    {(Object.keys(GEAR_SLOTS) as GearSlotId[]).map((slotId) => {
                      const active = selectedSlot === slotId;
                      return (
                        <button
                          key={slotId}
                          type="button"
                          onClick={() => {
                            playClick(500);
                            setSelectedSlot(slotId);
                          }}
                          className={`pb-2.5 text-xs font-bold tracking-[0.1em] border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'border-[#8c2e26] text-[#191612]'
                              : 'border-transparent text-[#6a6050] hover:text-[#191612]'
                          }`}
                        >
                          {GEAR_SLOTS[slotId].label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-3.5">
                    <div className="flex items-baseline justify-between gap-3 pb-2.5 border-b border-dashed border-[#b8aa90]">
                      <div className="space-y-0.5">
                        <h4 className="font-display text-lg font-bold text-[#191612] broadsheet-heading">
                          {selectedEquipped ? selectedEquipped.name : '未穿戴'}
                        </h4>
                        <span className="text-[11px] text-[#6d6354] tracking-[0.03em] leading-[1.6]">
                          {selectedSlotMeta.hint}
                        </span>
                      </div>
                      {selectedEquipped && (
                        <span className="text-xs font-mono-num font-bold text-[#234d37] tracking-[0.04em] shrink-0">
                          {(Object.entries(selectedEquipped.bonuses) as [TraitId, number][])
                            .map(([k, v]) => `${TRAITS[k].name}+${v}`)
                            .join(' · ')}
                        </span>
                      )}
                    </div>

                    <div className="divide-y divide-dashed divide-[#bfb198]">
                      {selectedCandidates.map((item) => {
                        const isWorn = item.id === selectedEquippedId;
                        return (
                          <div
                            key={item.id}
                            title={item.desc}
                            className="py-3 flex items-center justify-between gap-3 broadsheet-ledger-row"
                          >
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-2.5 flex-wrap">
                                <span className="text-sm font-bold text-[#191612] tracking-[0.04em]">
                                  {item.name}
                                </span>
                                <span className="text-[11px] font-mono-num text-[#234d37] tracking-[0.04em]">
                                  {(Object.entries(item.bonuses) as [TraitId, number][])
                                    .map(([k, v]) => `${TRAITS[k].name}+${v}`)
                                    .join(' · ')}
                                </span>
                                {item.tag && (
                                  <span className="text-[10px] text-[#8c2e26] tracking-[0.06em]">
                                    「{item.tag}」
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onEquipGear(selectedSlot, isWorn ? null : item.id)}
                              className={`px-3.5 py-1 text-xs font-bold tracking-[0.08em] shrink-0 transition-colors ${
                                isWorn
                                  ? 'bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e]'
                                  : 'bg-[#191612] text-[#f3ead8] hover:bg-[#8c2e26]'
                              }`}
                            >
                              {isWorn ? '卸下' : '穿戴'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Story Keepsakes: Clean Inline Text List */}
                  <div className="pt-4 border-t border-[#191612]/22 space-y-2">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-bold text-[#191612] tracking-[0.08em] inline-flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-[#8c2e26]" />
                        <span>随身信物</span>
                      </span>
                      <span className="text-[10px] text-[#756956] tracking-[0.06em]">
                        更多装备见暗巷商铺
                      </span>
                    </div>
                    <p className="text-xs text-[#433c32] leading-[1.95] tracking-[0.04em]">
                      {items.length > 0 ? items.join(' · ') : '暂无信物'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Minimal Four-Faction Brass Balance Scales */}
        {tab === 'factions' && (
          <div className="relative grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
            <div
              className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-[#191612]/16"
              aria-hidden="true"
            />
            {WORLD_FACTIONS.map((fac) => {
              const score = factions[fac.id];
              const standing = getStandingLabel(score);
              const isOpen = expandedFaction === fac.id;

              return (
                <article
                  key={fac.id}
                  className="py-3.5 border-b border-dashed border-[#b8aa90] space-y-2.5"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedFaction(isOpen ? null : fac.id)}
                    title={fac.desc}
                    className="w-full text-left flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Shield className="w-4 h-4 shrink-0" style={{ color: fac.color }} />
                      <h4 className="font-display text-base font-bold text-[#191612] tracking-[0.06em] leading-[1.42] truncate">
                        {fac.name}
                      </h4>
                    </div>
                    <div className="flex items-baseline gap-2.5 shrink-0 font-mono-num tabular-nums">
                      <span className="text-xs text-[#686051] tracking-[0.08em]">
                        {standing.label}
                      </span>
                      <span className="text-sm font-bold text-[#8c2e26] tracking-[0.03em]">
                        {score > 0 ? `+${score}` : score}
                      </span>
                    </div>
                  </button>

                  <FactionBalanceScaleSvg score={score} color={fac.color} />

                  {isOpen && (
                    <p className="text-xs text-[#4f473a] broadsheet-prose pt-1.5">{fac.desc}</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};

// --- 4. Clue & Gear Shop Modal (Velvet Curio Tray + Wax-Sealed Envelopes) ---
interface ClueShopModalProps {
  coins: number;
  collectedClues: Set<number>;
  ownedGearIds: string[];
  onBuyClue: (clueId: number, cost: number) => void;
  onBuyGear: (gearId: string, cost: number) => void;
  onClose: () => void;
}

export const ClueShopModal: React.FC<ClueShopModalProps> = ({
  coins,
  collectedClues,
  ownedGearIds,
  onBuyClue,
  onBuyGear,
  onClose,
}) => {
  const [tab, setTab] = useState<'gear' | 'clues'>('gear');
  const availableClues = CLUES.filter((c) => !collectedClues.has(c.id));
  const shopGear = GEAR_ITEMS.filter((g) => !g.starter);

  return (
    <ModalShell
      title="暗巷情报行与黑市装备柜"
      subtitle={`持有 ${coins} 金币 · 购置夜间勘查装束提升检定，或重金买断流落黑市的火漆密函`}
      icon={<CrpgSatchelIcon className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Illustrated Candlelit Black-Market Counter Hero */}
        <div className="relative overflow-hidden border-2 border-[#191714] bg-[#14110e] shadow-[4px_4px_0_rgba(25,23,20,0.28)]">
          <img
            src={menuBlackmarketUrl}
            alt="1940 年代雾钟镇暗巷情报铺柜台，绿罩台灯照亮古董怀表、风灯与火漆密函"
            referrerPolicy="no-referrer"
            className="w-full h-36 sm:h-40 object-cover object-center opacity-75"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#120f0c]/95 via-[#161310]/65 to-[#120f0c]/85"
            aria-hidden="true"
          />
          <div className="absolute inset-0 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-lg">
              <div className="text-[10px] font-mono-num tracking-[0.2em] text-[#d9b66c] uppercase">
                FOGBELL BACK-ALLEY BROKER · 雾钟镇地下典当与线人行
              </div>
              <h3 className="font-display italic text-xl font-bold text-[#f5eedc]">
                “雨夜不问来路，只认金币与分量。”
              </h3>
              <p className="text-xs text-[#cfc5b2] leading-relaxed">
                购入的装备将自动收入行囊并穿戴，买断的火漆情报会直接送入真相图谱线索库。
              </p>
            </div>

            <div className="bg-[#f4ead2] border-2 border-[#191714] px-4 py-2 text-right shadow-[3px_3px_0_#0d0b09]">
              <div className="text-[10px] font-mono-num text-[#686257]">钱袋余额</div>
              <div className="font-mono-num text-xl font-bold text-[#8c2e26] inline-flex items-center gap-1.5 mt-0.5">
                <CrpgCoinIcon className="w-5 h-5 text-[#9a6b1f]" />
                <span>{coins} 金币</span>
              </div>
            </div>
          </div>
        </div>

        {/* Display Case Switcher */}
        <div className="flex items-center gap-2 border-b-2 border-[#191714]/70 pb-3">
          <button
            type="button"
            onClick={() => {
              playClick(520);
              setTab('gear');
            }}
            className={`px-3.5 py-2 text-xs font-bold border-2 transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              tab === 'gear'
                ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                : 'bg-[#f3ead8] text-[#433d35] border-[#8c8374] hover:border-[#191714] hover:bg-[#e5dac2]'
            }`}
          >
            <CrpgSatchelIcon className="w-3.5 h-3.5" />
            <span>
              天鹅绒装备陈列盘 ({shopGear.filter((g) => !ownedGearIds.includes(g.id)).length} 件待售)
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              playClick(520);
              setTab('clues');
            }}
            className={`px-3.5 py-2 text-xs font-bold border-2 transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              tab === 'clues'
                ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                : 'bg-[#f3ead8] text-[#433d35] border-[#8c8374] hover:border-[#191714] hover:bg-[#e5dac2]'
            }`}
          >
            <CrpgClueIcon className="w-3.5 h-3.5" />
            <span>火漆密函匣 ({availableClues.length} 封可买断)</span>
          </button>
        </div>

        {tab === 'gear' ? (
          /* Deep Bottle-Green Velvet Display Tray with Brass Price Tags */
          <div className="velvet-display border-4 border-[#36291a] p-4 sm:p-5 shadow-[inset_0_0_32px_rgba(0,0,0,0.65),5px_5px_0_rgba(25,23,20,0.25)] grid grid-cols-1 md:grid-cols-2 gap-5">
            {shopGear.map((item) => {
              const owned = ownedGearIds.includes(item.id);
              const canAfford = coins >= item.price;
              const bonusLabel = (Object.entries(item.bonuses) as [TraitId, number][])
                .map(([k, v]) => `${TRAITS[k].name} +${v}`)
                .join(' · ');
              return (
                <article
                  key={item.id}
                  className="relative bg-[#131d17]/85 border border-[#c59b45]/45 p-4 pt-5 flex flex-col justify-between gap-3.5 shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                >
                  {/* Aged-Parchment Hanging Price Tag */}
                  <div className="absolute -top-2.5 right-3 bg-[#f4ead2] border border-[#191714] px-2.5 py-0.5 shadow-[2px_2px_0_#0b0f0c] inline-flex items-center gap-1 text-xs font-mono-num font-bold text-[#8c2e26]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#191714]" aria-hidden="true" />
                    <span>{item.price} 金币</span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono-num tracking-widest text-[#d9b66c] uppercase">
                      {GEAR_SLOTS[item.slot].label}
                    </div>
                    <h4 className="font-display text-lg font-bold text-[#f5eedc]">
                      {item.name}
                    </h4>
                    <div className="text-xs font-mono-num font-bold text-[#98d6b3]">
                      {bonusLabel}
                      {item.tag ? ` · 标签「${item.tag}」` : ''}
                    </div>
                    <p className="text-xs text-[#cfc8b8] leading-relaxed pt-1">{item.desc}</p>
                  </div>

                  <div className="pt-2.5 border-t border-[#c59b45]/25 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono-num text-[#a69d8b]">
                      {owned ? '已在随身行囊' : canAfford ? '钱袋充足 · 可立即交割' : '金币不足'}
                    </span>
                    <button
                      type="button"
                      disabled={owned || !canAfford}
                      onClick={() => onBuyGear(item.id, item.price)}
                      className={`px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 border ${
                        owned
                          ? 'bg-[#2b5941] border-[#98d6b3]/60 text-[#f3ead8] cursor-default'
                          : 'bg-[#8c2e26] border-[#f1e7d2]/45 text-[#faf3e3] hover:bg-[#a6372e] disabled:opacity-40 disabled:cursor-not-allowed'
                      }`}
                    >
                      {owned ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>已收入行囊</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5 text-[#f3d48a]" />
                          <span>购入并穿戴</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : availableClues.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-[#a59b89] bg-[#efe6d2] text-sm text-[#544d42]">
            全部 {CLUES.length} 条雾钟档案情报已尽数收录，暗巷密函匣已售罄。
          </div>
        ) : (
          /* Crimson Wax-Sealed Envelopes */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {availableClues.map((clue) => {
              const canAfford = coins >= clue.price;
              return (
                <article
                  key={clue.id}
                  className="relative border-2 border-[#191714] bg-[#efe1c2] shadow-[4px_5px_0_rgba(25,23,20,0.22)] flex flex-col justify-between overflow-hidden"
                >
                  {/* Folded Envelope Triangle Flap SVG */}
                  <div className="relative bg-[#e3d1a9] pt-3 pb-4 px-4 border-b border-[#b59f75]">
                    <svg
                      viewBox="0 0 320 34"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-7 opacity-40"
                      aria-hidden="true"
                    >
                      <polyline points="0,0 160,30 320,0" fill="none" stroke="#8c734b" strokeWidth="1.4" />
                    </svg>
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono-num font-bold text-[#6d221c] tracking-wider uppercase">
                        SECRET DISPATCH · {clue.category}
                      </span>
                      <span className="w-7 h-7 rounded-full bg-[#8c2e26] border-2 border-[#191714] text-[#f5eedc] font-mono-num text-[11px] font-bold flex items-center justify-center shadow-[1px_2px_0_#191714]">
                        {clue.chapter + 1}
                      </span>
                    </div>
                    <h4 className="relative z-10 font-display text-base font-bold text-[#191714] mt-1">
                      {clue.name}
                    </h4>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-[#f7efdc]">
                    <p className="text-xs text-[#4a4236] leading-relaxed">
                      <strong className="text-[#191714]">线人密递：</strong>
                      {clue.source}（买断拆封后立即送入真相图谱）
                    </p>
                    <div className="flex items-center justify-between pt-2.5 border-t border-dashed border-[#c2b59e]">
                      <span className="text-sm font-mono-num font-bold text-[#8c2e26] inline-flex items-center gap-1">
                        <CrpgCoinIcon className="w-4 h-4 text-[#9a6b1f]" />
                        <span>{clue.price} 金币</span>
                      </span>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyClue(clue.id, clue.price)}
                        className="px-3.5 py-1.5 text-xs font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-[2px_2px_0_#191714]"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>买断并拆封</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};

// --- 4B. Multi-Slot Save & Load Modal (2x2 Mahogany Archive Drawers with Brass Pulls & Bookmark Ribbons) ---
interface SaveLoadModalProps {
  slots: Record<SaveSlotId, SavedCrpgSnapshot | null>;
  canSaveCurrent: boolean;
  onSaveToSlot: (slotId: SaveSlotId) => void;
  onLoadFromSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onClose: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  slots,
  canSaveCurrent,
  onSaveToSlot,
  onLoadFromSlot,
  onDeleteSlot,
  onClose,
}) => (
  <ModalShell
    title="档案柜"
    subtitle="本地多槽位卷宗归档"
    editionLabel="档案柜 · 封存索引 · 一九四八"
    stampLabel="归档"
    icon={<Save className="w-4 h-4" />}
    onClose={onClose}
    maxWidthClass="max-w-4xl"
  >
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {SAVE_SLOT_META.map((meta, idx) => {
        const snap = slots[meta.id];
        const isAuto = meta.id === 'auto';
        const verifiedCount = snap
          ? CORE_TRUTH_NODES.filter((n) => snap.truthDrafts?.[n.id]?.status === 'verified').length
          : 0;
        const clockText = snap ? formatNocturnalClock(snap.day ?? 1, snap.minutes ?? 1140).fullLabel : '';
        const cluePct = snap
          ? Math.round((snap.collectedClues.length / Math.max(1, CLUES.length)) * 100)
          : 0;

        return (
          <section
            key={meta.id}
            className="border border-[#191612]/28 bg-[#f4ebd8] p-5 flex flex-col justify-between gap-3.5"
          >
            <div className="flex items-center justify-between text-[10px] font-mono-num text-[#6d6354] border-b border-dashed border-[#bfb198] pb-2 broadsheet-kicker">
              <span>槽位 0{idx + 1} · {isAuto ? '自动' : '手动'}</span>
              <span className="tabular-nums tracking-[0.05em]">
                {snap?.savedAt ? formatSavedTimestamp(snap.savedAt) : '空置'}
              </span>
            </div>

            <div className="space-y-3.5 flex-1 flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 shrink-0 bg-[#1a1612] border border-[#c59b45]/60 flex items-center justify-center text-[#d9b66c]">
                  {snap ? (
                    <CrpgDistrictIcon mapId={snap.currentMap} className="w-5 h-5" />
                  ) : (
                    <Save className="w-4 h-4 opacity-50" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-bold text-[#191612] broadsheet-heading">
                      {meta.label}
                    </span>
                  </div>

                  {snap ? (
                    <div className="space-y-2">
                      <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold tracking-[0.05em] leading-[1.55]">
                        {CRPG_MAPS[snap.currentMap]?.name ?? snap.currentMap} · {clockText}
                      </div>
                      <div className="font-mono-num text-[11px] text-[#544d42] tracking-[0.045em] leading-[1.6] tabular-nums">
                        线索 {snap.collectedClues.length}/{CLUES.length} · 真相 {verifiedCount}/
                        {CORE_TRUTH_NODES.length} · {snap.coins ?? 0} 金币
                      </div>
                      <div className="h-1.5 w-full bg-[#dfd3bb] overflow-hidden">
                        <div className="h-full bg-[#2b5941]" style={{ width: `${cluePct}%` }} />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#7c7467] italic broadsheet-prose">
                      抽屉内尚无卷宗，可随时封存当前夜色调查进度。
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-dashed border-[#c2b59e] flex-wrap">
                {!isAuto && canSaveCurrent && (
                  <button
                    type="button"
                    onClick={() => onSaveToSlot(meta.id)}
                    className="px-3 py-1.5 text-xs font-bold bg-[#161310] text-[#f3ead8] hover:bg-[#8c2e26] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5 text-[#d9b66c]" />
                    <span>{snap ? '覆盖封存' : '封存进度'}</span>
                  </button>
                )}

                {snap && (
                  <button
                    type="button"
                    onClick={() => onLoadFromSlot(meta.id)}
                    className="px-3 py-1.5 text-xs font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>取出读档</span>
                  </button>
                )}

                {snap && (
                  <button
                    type="button"
                    onClick={() => onDeleteSlot(meta.id)}
                    className="p-1.5 text-xs bg-[#e7dcc4] border border-[#9e917b] text-[#5c5345] hover:text-[#8c2e26] hover:border-[#8c2e26] transition-colors cursor-pointer"
                    title="清空该存档抽屉"
                    aria-label={`清空${meta.label}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  </ModalShell>
);

// --- 5. Sewer Valve Puzzle Modal (Cast-Iron Pipe Handwheels) ---
interface SewerPuzzleModalProps {
  onSolved: () => void;
  onClose: () => void;
}

export const SewerPuzzleModal: React.FC<SewerPuzzleModalProps> = ({ onSolved, onClose }) => {
  const [seq, setSeq] = useState<string[]>([]);
  const [error, setError] = useState('');

  const handlePress = (symbol: string) => {
    playClick(540);
    setError('');
    const next = [...seq, symbol];
    setSeq(next);
    if (next.length === 3) {
      if (next.join('-') === '水滴-齿轮-月亮') {
        playStampVerify();
        setTimeout(() => onSolved(), 240);
      } else {
        playErrorTone();
        setError('阀门卡死了——顺序与管壁刻痕不符（提示：水滴 → 齿轮 → 月亮）。');
        setSeq([]);
      }
    }
  };

  return (
    <ModalShell
      title="下水道检修闸"
      subtitle="按维修工刻在管壁上的顺序依次扳动三枚铸铁手轮，开启通往雾海码头的暗渠"
      editionLabel="市政暗渠 · 检修图 · 一九四八"
      stampLabel="闸印"
      icon={<Cog className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5 text-center">
        <p className="text-xs text-[#4c473e] border-b border-dashed border-[#a69880] pb-2.5">
          管壁旧刻痕：<strong className="text-[#8c2e26]">水滴 → 齿轮 → 月亮</strong>
        </p>

        {/* Horizontal Riveted Cast-Iron Pipe behind 3 Circular Spoke Handwheels */}
        <div className="relative py-3">
          <div
            className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-3 bg-[#36312a] border-y border-[#191714]"
            aria-hidden="true"
          />
          <div className="relative z-10 flex items-center justify-center gap-4">
            {[
              { name: '齿轮', icon: Cog },
              { name: '月亮', icon: Moon },
              { name: '水滴', icon: Droplets },
            ].map(({ name, icon: Icon }) => (
              <button
                key={name}
                type="button"
                onClick={() => handlePress(name)}
                className="w-24 h-24 rounded-full border-4 border-[#191714] bg-[#d6c9ae] hover:bg-[#e8dcc2] active:scale-95 transition-transform shadow-[3px_4px_0_#191714] flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <Icon className="w-6 h-6 text-[#8c2e26]" />
                <span className="text-xs font-bold text-[#191714]">{name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs font-mono-num text-[#3b352d] bg-[#ede2ca] border border-[#a69880] py-2 px-3">
          手轮顺序：{seq.length > 0 ? seq.join(' → ') : '尚未扳动'}
        </div>

        {error && (
          <p className="text-xs text-[#7a2e29] bg-[#f8ecea] border border-[#d3a7a2] p-2">
            {error}
          </p>
        )}
      </div>
    </ModalShell>
  );
};

// --- 6. Multi-Dimensional Archival Ending Broadsheet & Closing Scroll ---
interface EndingScreenProps {
  ending: SynthesizedEnding;
  truthDrafts: Record<TruthId, TruthDraftState>;
  relationDrafts: Record<string, RelationDraftState>;
  completedBranchKeys: Set<string>;
  factions?: FactionStandingRecord;
  worldScars?: string[];
  equippedGear?: EquippedGearMap;
  activeThoughts?: string[];
  day?: number;
  collectedCluesCount?: number;
  collectedDossiersCount?: number;
  onReturnToCanvas: () => void;
  onRestart: () => void;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({
  ending,
  truthDrafts,
  relationDrafts,
  completedBranchKeys,
  factions,
  worldScars = [],
  equippedGear,
  activeThoughts = [],
  day = 1,
  collectedCluesCount = 0,
  collectedDossiersCount = 0,
  onReturnToCanvas,
  onRestart,
}) => {
  const completedQuests = BRANCH_QUESTS.filter((q) => completedBranchKeys.has(q.completeByKey));
  const wornGearNames = equippedGear
    ? (Object.keys(GEAR_SLOTS) as GearSlotId[])
        .map((slotId) => (equippedGear[slotId] ? GEAR_MAP[equippedGear[slotId]!]?.name : null))
        .filter((n): n is string => Boolean(n))
    : [];
  const activeThoughtNames = activeThoughts
    .map((id) => THOUGHT_MAP[id]?.name)
    .filter((n): n is string => Boolean(n));

  const verifiedSubNodes = TRUTH_NODES.filter(
    (n) => n.kind === 'sub' && truthDrafts[n.id]?.status === 'verified'
  );
  const verifiedExtNodes = TRUTH_NODES.filter(
    (n) => n.kind === 'extended' && truthDrafts[n.id]?.status === 'verified'
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#14120f] text-[#f1e7d2] overflow-y-auto flex items-start justify-center p-5 md:p-8">
      <div className="w-full max-w-4xl border border-[#c59b45]/45 bg-[#161310] shadow-[0_24px_64px_rgba(0,0,0,0.82)] p-6 md:p-10 space-y-7 animate-fade-slide my-auto">
        {/* Top Broadsheet Proclamation Masthead with Protagonist Woodblock Portrait */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 border-b border-[#8c2e26]/70 pb-6">
          <PortraitFrame
            portrait={PROTAGONIST_PORTRAIT}
            sizeClass="w-24 h-[128px]"
            darkFrame
          />
          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="inline-block vermilion-ribbon px-2.5 py-0.5 text-[11px] font-mono-num tracking-[0.12em] font-bold">
              {ending.code} · {ending.coherenceGrade} · 历经 {day} 夜
            </div>
            <h1 className="font-display italic text-3xl md:text-4xl text-[#f4ede0] text-balance">
              {ending.title}
            </h1>
            <p className="text-sm font-medium tracking-[0.06em] leading-[1.7] text-[#cfc5b1]">
              {ending.subtitle}
            </p>
            <div className="text-[11px] font-mono-num text-[#b8ae99] pt-1 flex flex-wrap justify-center sm:justify-start gap-x-3 gap-y-1">
              <span>线索 {collectedCluesCount}/{CLUES.length}</span>
              <span aria-hidden="true">/</span>
              <span>档案 {collectedDossiersCount}/{DOSSIERS.length}</span>
              <span aria-hidden="true">/</span>
              <span>稳固联动 {ending.verifiedLinksCount}/{RELATION_LINKS.length}</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#e2be70]">子真相 {ending.verifiedSubCount}/3</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#ef8e85]">延申真相 {ending.verifiedExtendedCount}/2</span>
            </div>
          </div>
        </div>

        <p className="text-sm md:text-[15.5px] leading-[2.05] tracking-[0.04em] text-[#e4dac3] first-letter:float-left first-letter:font-display first-letter:font-bold first-letter:text-4xl first-letter:leading-none first-letter:mr-2.5 first-letter:text-[#d9b66c]">
          {ending.epilogue}
        </p>

        {/* Aged Newsprint Broadsheet Verdict Proclamation (No 4-box KPI grid) */}
        <section className="print-paper text-[#191714] border-2 border-[#c59b45]/75 p-5 sm:p-7 space-y-5 shadow-[4px_4px_0_#0c0a08]">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-display italic text-lg font-bold tracking-[0.08em]">
                雾钟镇终审定论号外 · 结案公告
              </span>
              <LetterpressStampMark
                label="结案"
                year="1948"
                variant="square"
                tone="vermilion"
                size="sm"
                tiltDeg={-6}
              />
            </div>
            <BroadsheetFlourishRule tone="vermilion-on-paper" compact />
          </div>

          <div className="md:columns-2 md:gap-11 broadsheet-columns space-y-4">
            {CORE_TRUTH_NODES.map((node) => {
              const draft = truthDrafts[node.id];
              const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
              return (
                <article
                  key={node.id}
                  className="break-inside-avoid pb-3 border-b border-dashed border-[#9e917b] space-y-1"
                >
                  <div className="flex items-baseline justify-between gap-2 tracking-[0.05em]">
                    <span className="text-[10px] font-mono-num font-bold text-[#8c2e26]">
                      {node.caseCode} · {node.title}
                    </span>
                    <span className="text-xs font-bold text-[#2b5941]">
                      {target ? target.label : '未定论'}
                    </span>
                  </div>
                  <p className="text-xs text-[#3a352d] leading-[1.88] tracking-[0.036em] italic">
                    {target?.verdictTitle ?? '尚待进一步复核。'}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Discovered Sub-Truths & Extended New Truths */}
        {(verifiedSubNodes.length > 0 || verifiedExtNodes.length > 0) && (
          <div className="border-t-2 border-b-2 border-[#8c2e26]/65 py-4 space-y-3">
            <div className="text-xs font-bold text-[#f1e7d2] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#c59b45]" />
              <span>交叉线索扩展卷宗 · 已核验的子真相与新增延申真相</span>
            </div>
            <div className="md:columns-2 md:gap-6 space-y-3">
              {verifiedSubNodes.map((node) => {
                const target = node.targets.find((t) => t.id === truthDrafts[node.id]?.verifiedTargetId);
                return (
                  <div
                    key={node.id}
                    className="break-inside-avoid border-b border-dashed border-[#8f6319]/60 pb-2.5 space-y-0.5"
                  >
                    <div className="text-[10px] font-mono-num text-[#e2be70] font-bold">
                      ↳ 子真相 · {node.caseCode} · {node.title}
                    </div>
                    <div className="text-xs text-[#f5eedc] font-semibold">{target?.label}</div>
                    <div className="text-[11px] text-[#cfc2a8] leading-snug">{target?.verdictTitle}</div>
                  </div>
                );
              })}
              {verifiedExtNodes.map((node) => {
                const target = node.targets.find((t) => t.id === truthDrafts[node.id]?.verifiedTargetId);
                return (
                  <div
                    key={node.id}
                    className="break-inside-avoid border-b border-dashed border-[#8c2e26]/70 pb-2.5 space-y-0.5"
                  >
                    <div className="text-[10px] font-mono-num text-[#ef8e85] font-bold">
                      ✦ 新增延申真相 · {node.caseCode} · {node.title}
                    </div>
                    <div className="text-xs text-[#f5eedc] font-semibold">{target?.label}</div>
                    <div className="text-[11px] text-[#e0c7c4] leading-snug">{target?.verdictTitle}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Four-Faction Final Balance (Inline Editorial Divider Strip) */}
        {factions && (
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#f1e7d2] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#c59b45]" />
              <span>雾钟镇四方阵营最终格局</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 border-y border-[#524a3e] py-3">
              {WORLD_FACTIONS.map((fac) => {
                const val = factions[fac.id];
                const standing = getStandingLabel(val);
                return (
                  <div key={fac.id} className="space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#f3ede0] truncate">{fac.name}</span>
                      <span className="font-mono-num text-xs font-bold text-[#d9b66c]">
                        {val > 0 ? `+${val}` : val}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#b8ae99] italic">{standing.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* World Scars & Investigator Build */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 border-b border-[#524a3e] pb-6">
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#e5b96c] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>不可逆红检定留痕（{worldScars.length}）</span>
            </div>
            {worldScars.length === 0 ? (
              <p className="text-xs text-[#a99e8a] leading-relaxed italic">
                你在这一夜始终克制锋芒，未留下不可挽回的红检定冲突疤痕。
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#dfd5c4]">
                {worldScars.map((scar, idx) => (
                  <li key={idx} className="leading-relaxed">
                    · {scar}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-[#f1e7d2] flex items-center gap-1.5">
              <CrpgSatchelIcon className="w-3.5 h-3.5 text-[#c59b45]" />
              <span>夜行调查员最终配置</span>
            </div>
            <div className="text-xs text-[#c7bdac] leading-relaxed space-y-1.5">
              <p>
                <strong className="text-[#f3ede0]">随身装备：</strong>
                {wornGearNames.length > 0 ? wornGearNames.join(' · ') : '轻装夜行'}
              </p>
              <p>
                <strong className="text-[#f3ede0]">内化信条：</strong>
                {activeThoughtNames.length > 0 ? activeThoughtNames.join(' · ') : '未固化信条'}
              </p>
              {completedQuests.length > 0 && (
                <p>
                  <strong className="text-[#f3ede0]">已完成分歧任务：</strong>
                  {completedQuests.map((q) => q.title).join(' / ')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Maintained Cross-Truth Links Dotted Ledger */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#b3a895]">
            <span className="font-bold text-[#f1e7d2] inline-flex items-center gap-1.5">
              <CrpgTruthWebIcon className="w-3.5 h-3.5 text-[#c59b45]" />
              <span>多真相联动闭环</span>
            </span>
            <span className="font-mono-num">
              稳固关系 {ending.verifiedLinksCount}/{RELATION_LINKS.length}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-11 gap-y-2.5 text-xs">
            {RELATION_LINKS.map((link) => {
              const rel = relationDrafts[link.id];
              const bridgeName = rel.bridgeClueId !== null ? CLUE_MAP[rel.bridgeClueId]?.name : null;
              return (
                <div
                  key={link.id}
                  className="flex items-baseline justify-between gap-2 py-1 border-b border-dotted border-[#463f35]"
                >
                  <span className="text-[#d9d0bf]">
                    {link.title}
                    {rel.relationType ? `（${RELATION_TYPES[rel.relationType].label}）` : ''}
                  </span>
                  <span className="text-[11px] font-mono-num text-[#a39886] shrink-0">
                    {rel.status === 'consistent' ? (
                      <span className="text-[#7bc29a] inline-flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        {bridgeName}
                      </span>
                    ) : (
                      '未稳固'
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onReturnToCanvas}
            className="px-5 py-2.5 text-xs font-bold bg-[#251f19] border border-[#c59b45]/55 text-[#f1e7d2] hover:bg-[#332a20] transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <CrpgTruthWebIcon className="w-4 h-4 text-[#d9b66c]" />
            <span>返回真相图谱重审关系</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="px-5 py-2.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重新开始调查</span>
          </button>
        </div>
      </div>
    </div>
  );
};

