import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Check,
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
  icon?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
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
      className={`w-full ${maxWidthClass} max-h-[88vh] print-paper border-2 border-[#191714] shadow-[8px_8px_0_#191714] ring-1 ring-[#c59b45]/40 flex flex-col overflow-hidden animate-fade-slide`}
    >
      <header className="px-5 sm:px-6 py-4 bg-[#161310] text-[#f1e7d2] border-b-2 border-[#8c2e26] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          {icon && (
            <div className="w-10 h-10 shrink-0 bg-[#251f19] border border-[#c59b45]/60 flex items-center justify-center text-[#d9b66c] shadow-[inset_0_0_8px_rgba(0,0,0,0.5)]">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-display italic text-xl font-bold text-[#f1e7d2] tracking-wide truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#c2b8a3] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 text-xs font-bold bg-[#251f19] border border-[#c59b45]/45 text-[#f1e7d2] hover:bg-[#8c2e26] hover:border-[#f1e7d2] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>关闭</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </header>
      <div className="p-5 sm:p-6 overflow-y-auto flex-1">{children}</div>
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
      title="侦缉案桌与分歧追踪"
      subtitle={`驻地：${CRPG_MAPS[currentMap].name} · 已录核心 ${verifiedCoreCount}/${unlockedCoreNodes.length} · 闭环关联 ${consistentLinks}/${visibleLinkCount}`}
      icon={<CrpgQuestIcon className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-6">
        {/* Illustrated Detective Case Desk Hero Banner with Pinned Handwritten Tally Slip */}
        <div className="relative overflow-hidden border-2 border-[#191714] bg-[#161310] shadow-[4px_4px_0_rgba(25,23,20,0.28)]">
          <img
            src={menuCasefileDeskUrl}
            alt="1948 年雾钟镇侦探木案桌，铺陈蓝图、红线照片与火漆印章"
            referrerPolicy="no-referrer"
            className="w-full h-44 sm:h-48 object-cover object-center opacity-70"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#13100d] via-[#161310]/70 to-[#161310]/25"
            aria-hidden="true"
          />
          <div className="absolute inset-0 p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-xl">
                <div className="text-[11px] font-mono-num tracking-[0.18em] text-[#d9b66c] uppercase flex items-center gap-2">
                  <CrpgDistrictIcon mapId={currentMap} className="w-3.5 h-3.5" />
                  <span>雾钟档案侦查总览 · {CRPG_MAPS[currentMap].name}</span>
                </div>
                <h3 className="font-display italic text-xl sm:text-2xl font-bold text-[#f5eedc]">
                  夜色案卷拼图与分歧追查板
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCanvas();
                }}
                className="px-4 py-2 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-2 shadow-[3px_3px_0_#100e0b]"
              >
                <CrpgTruthWebIcon className="w-4 h-4" />
                <span>展开真相图谱推演</span>
              </button>
            </div>

            {/* Pinned Paper Tally Strip instead of 4-box metric table */}
            <div className="relative self-start bg-[#f4ead2] border border-[#191714] px-4 py-2 shadow-[3px_3px_0_#0f0d0a] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#191714]">
              <span
                className="collage-tape absolute -top-2 left-5 w-12 h-3 rotate-2 pointer-events-none"
                aria-hidden="true"
              />
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <CrpgTruthWebIcon className="w-3.5 h-3.5 text-[#8c2e26]" />
                <span className="text-[#5c5345]">核心定论</span>
                <strong className="text-[#191714]">
                  {verifiedCoreCount}/{unlockedCoreNodes.length || CORE_TRUTH_NODES.length}
                </strong>
              </span>
              <span className="text-[#9e917b]" aria-hidden="true">/</span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Sparkles className="w-3.5 h-3.5 text-[#8c2e26]" />
                <span className="text-[#5c5345]">交叉扩展</span>
                <strong className="text-[#8c2e26]">{unlockedExpandedNodes.length} 项</strong>
              </span>
              <span className="text-[#9e917b]" aria-hidden="true">/</span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <CrpgDossierIcon className="w-3.5 h-3.5 text-[#6b4d1b]" />
                <span className="text-[#5c5345]">纸质资料</span>
                <strong>
                  {collectedDossiers.size}/{DOSSIERS.length}
                </strong>
              </span>
              <span className="text-[#9e917b]" aria-hidden="true">/</span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <CrpgClueIcon className="w-3.5 h-3.5 text-[#2b5941]" />
                <span className="text-[#5c5345]">收录线索</span>
                <strong className="text-[#2b5941]">
                  {collectedClues.size}/{CLUES.length}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Asymmetric Split: Left Tactile Corkboard + Right Ruled Handwritten Case Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left (7 cols): Red-String Corkboard with Pinned Tilted Evidence Slips */}
          <div className="lg:col-span-7 relative cork-board border-4 border-[#3a2b1c] p-4 sm:p-5 space-y-4 shadow-[inset_0_0_28px_rgba(32,20,8,0.34),4px_4px_0_rgba(25,23,20,0.24)] overflow-hidden">
            {/* Subtle Red-String Thread Web behind pinned notes */}
            <svg
              viewBox="0 0 400 260"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
              aria-hidden="true"
            >
              <line x1="95" y1="68" x2="295" y2="85" stroke="#8c2e26" strokeWidth="1.4" />
              <line x1="295" y1="85" x2="120" y2="210" stroke="#8c2e26" strokeWidth="1.2" strokeDasharray="4 3" />
              <line x1="95" y1="68" x2="270" y2="215" stroke="#8c2e26" strokeWidth="1.1" />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2 border-b-2 border-[#3a2b1c]/35 pb-2.5">
              <div>
                <div className="text-[11px] font-mono-num text-[#6d1f18] font-bold tracking-wider">
                  RED-STRING PINBOARD · 红线追查软木板
                </div>
                <h3 className="font-display text-lg font-bold text-[#191714] mt-0.5">
                  已由真相裁决触发的后续行动
                </h3>
              </div>
              <span className="text-xs font-mono-num font-bold text-[#3d3222] bg-[#f4ead2]/80 px-2 py-0.5 border border-[#786549]">
                {activeBranchQuests.length} 纸在案
              </span>
            </div>

            {activeBranchQuests.length === 0 ? (
              <div className="relative z-10 p-5 border border-dashed border-[#6e5a3e] bg-[#f7eed9]/95 text-xs text-[#4f483d] leading-relaxed space-y-2 shadow-[3px_3px_0_rgba(25,23,20,0.16)]">
                <p className="font-bold text-[#191714]">软木板上尚未钉入分歧追查令。</p>
                <p>
                  请先在等距街区搜集纸质资料与目击证词，打开「真相图谱」为任意核心真相锁定裁决——不同的归罪与推理路线，将把你引向截然不同的夜访目标与隐藏对峙。
                </p>
              </div>
            ) : (
              <div className="relative z-10 columns-1 sm:columns-2 gap-4 space-y-4">
                {activeBranchQuests.map((q) => {
                  const done = completedBranchKeys.has(q.completeByKey);
                  const canTravel = unlockedMaps.has(q.targetMap);
                  return (
                    <article
                      key={q.id}
                      className={`break-inside-avoid relative pt-5 pb-3.5 px-3.5 border border-[#6e604b] flex flex-col justify-between gap-2.5 shadow-[3px_4px_0_rgba(25,23,20,0.24)] ${
                        done ? 'bg-[#ecf3ed]' : 'bg-[#fbf4e4]'
                      }`}
                    >
                      {/* Brass or Crimson Thumbtack Pin */}
                      <span
                        className={`absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[#191714] shadow-sm ${
                          done ? 'bg-[#2b5941]' : 'bg-[#8c2e26]'
                        }`}
                        aria-hidden="true"
                      />

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono-num font-bold text-[#8c2e26] tracking-wide">
                            {q.tag}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold border ${
                              done
                                ? 'border-[#2b5941] text-[#2b5941]'
                                : 'border-[#9a6b1f] text-[#8a5d14]'
                            }`}
                          >
                            {done ? '已结案' : '追查中'}
                          </span>
                        </div>
                        <h4 className="font-display text-sm font-bold text-[#191714] leading-snug">
                          {q.title}
                        </h4>
                        <p className="text-xs text-[#4c473e] leading-relaxed">{q.summary}</p>
                      </div>

                      <div className="pt-2 border-t border-dashed border-[#b8aa90] flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#24221d] font-medium leading-snug">
                          {q.objective}
                        </span>
                        {!done && canTravel && currentMap !== q.targetMap && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onJumpToMap(q.targetMap);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold bg-[#161310] text-[#f3ead8] hover:bg-[#8c2e26] transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                          >
                            <Compass className="w-3 h-3 text-[#d9b66c]" />
                            <span>前往</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right (5 cols): Continuous Ruled Fountain-Pen Case Ledger (No Spreadsheet Row Cards) */}
          <div className="lg:col-span-5 notebook-ruled border-2 border-[#191714] pl-11 pr-5 py-5 shadow-[4px_4px_0_rgba(25,23,20,0.2)] flex flex-col justify-between gap-4 relative">
            <span
              className="collage-tape absolute -top-2 right-8 w-14 h-3.5 -rotate-2 pointer-events-none"
              aria-hidden="true"
            />
            <div className="space-y-4">
              <div className="border-b-2 border-[#191714] pb-2.5">
                <div className="text-[10px] font-mono-num text-[#8c2e26] font-bold tracking-widest">
                  CASE LEDGER · 手写案件索引簿
                </div>
                <h3 className="font-display italic text-lg font-bold text-[#191714] mt-0.5">
                  核心与交叉扩展卷宗
                </h3>
              </div>

              {unlockedCoreNodes.length === 0 ? (
                <p className="text-xs text-[#5d564b] italic leading-[28px]">
                  尚未触发核心案卷。先在旧院北巷勘查损毁脚踏车，触发后将自动书写建档于此。
                </p>
              ) : (
                <ol className="divide-y divide-dashed divide-[#b0a289]">
                  {unlockedCoreNodes.map((node) => {
                    const draft = truthDrafts[node.id];
                    const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                    const isVerified = draft.status === 'verified';
                    return (
                      <li
                        key={node.id}
                        className="py-2.5 first:pt-0 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono-num font-bold text-[#8c2e26]">
                            {node.caseCode}
                          </div>
                          <div className="text-[13px] font-display font-bold text-[#191714] truncate">
                            {node.title}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold border shrink-0 ${
                            isVerified
                              ? 'border-[#2b5941] text-[#2b5941] bg-[#e6f0e9]/80'
                              : 'border-[#8c8374] text-[#5c5345] border-dashed'
                          }`}
                        >
                          {isVerified && target ? target.label : '推演中'}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}

              {unlockedExpandedNodes.length > 0 && (
                <div className="pt-2 space-y-1.5 border-t border-[#8c7d66]">
                  <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold">
                    交叉派生附卷（{unlockedExpandedNodes.length}）
                  </div>
                  <ul className="divide-y divide-dotted divide-[#bfb298]">
                    {unlockedExpandedNodes.map((node) => {
                      const draft = truthDrafts[node.id];
                      const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                      const isSub = node.kind === 'sub';
                      return (
                        <li
                          key={node.id}
                          className="py-2 text-xs flex items-center justify-between gap-2"
                        >
                          <div className="truncate">
                            <span
                              className={`font-mono-num font-bold mr-1.5 text-[10px] ${
                                isSub ? 'text-[#8f6319]' : 'text-[#8c2e26]'
                              }`}
                            >
                              [{isSub ? '子真相' : '新增真相'}]
                            </span>
                            <span className="font-bold text-[#191714]">{node.title}</span>
                          </div>
                          <span className="text-[10px] font-bold text-[#2b5941] shrink-0">
                            {draft.status === 'verified' && target ? target.label : '待核验'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-2.5 border-t border-[#191714]/40 flex items-center justify-between text-[11px] font-mono-num text-[#4f473b]">
              <span>跨案闭环关联</span>
              <span className="font-bold text-[#191714]">
                {consistentLinks} / {visibleLinkCount} 条稳固
              </span>
            </div>
          </div>
        </div>

        {/* 1948 Fogbell Evening Gazette: Genuine Multi-Column Broadsheet Spread (No Box-in-Box Cards) */}
        <section className="border-2 border-[#191714] bg-[#efe6d2] p-5 sm:p-6 space-y-4 shadow-[4px_4px_0_rgba(25,23,20,0.16)]">
          <div className="border-y-2 border-[#191714] py-2 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono-num tracking-[0.26em] text-[#686257] uppercase">
                THE FOGBELL EVENING GAZETTE · VOL. 1948 · EXTRA EDITION
              </div>
              <h3 className="font-display italic text-xl font-bold text-[#191714]">
                《雾钟晚报》局势回响与街区震荡
              </h3>
            </div>
            <div className="text-xs font-mono-num font-bold text-[#8c2e26]">
              已见报 {worldEchoes.length} 则
            </div>
          </div>

          {worldEchoes.length === 0 ? (
            <p className="text-xs text-[#544d42] leading-relaxed italic py-1">
              今夜雾钟镇报摊尚未印出号外。当你在「真相图谱」中锁定定论、闭环跨案关联或触发不可逆红检定后，街区风向与人物立场的改写将第一时间排印见诸此栏。
            </p>
          ) : (
            <div className="md:columns-2 md:gap-7 broadsheet-columns space-y-4">
              {worldEchoes.map((echo) => (
                <article
                  key={echo.id}
                  className="break-inside-avoid pb-3 border-b border-dashed border-[#bfb298] space-y-1.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h4
                      className={`font-display text-base font-bold leading-snug ${
                        echo.tone === 'verdigris'
                          ? 'text-[#234d37]'
                          : echo.tone === 'crimson'
                          ? 'text-[#8c2e26]'
                          : 'text-[#191714]'
                      }`}
                    >
                      {echo.title}
                    </h4>
                    <span className="text-[10px] font-mono-num text-[#686257] shrink-0">
                      {echo.sourceLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#3a352d] leading-relaxed first-letter:float-left first-letter:font-display first-letter:font-bold first-letter:text-2xl first-letter:leading-none first-letter:mr-1.5 first-letter:text-[#8c2e26]">
                    {echo.effectText}
                  </p>
                </article>
              ))}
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
      title="人物卷宗与夜间巡行钟盘"
      subtitle={`当前时辰：${currentPhaseDef.label}（${currentPhaseDef.rangeLabel}）· 拨动怀表指针静候涉案人物跨区现身`}
      icon={<CrpgRosterIcon className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-6">
        {/* Engraved Brass Pocket-Watch Horology Dial + Mode Switcher */}
        <div className="bakelite-console border-2 border-[#191714] p-4 sm:p-5 shadow-[5px_5px_0_rgba(25,23,20,0.28)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c59b45]/25 pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playClick(520);
                  setTab('schedule');
                }}
                className={`px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  tab === 'schedule'
                    ? 'bg-[#8c2e26] text-[#f5eedc] border-[#d9b66c]'
                    : 'bg-[#262019] text-[#cfc5b2] border-[#52483b] hover:border-[#d9b66c] hover:text-[#f5eedc]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-[#d9b66c]" />
                <span>夜间轨迹图 ({SCHEDULED_NPC_META.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick(520);
                  setTab('dossier');
                }}
                className={`px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  tab === 'dossier'
                    ? 'bg-[#8c2e26] text-[#f5eedc] border-[#d9b66c]'
                    : 'bg-[#262019] text-[#cfc5b2] border-[#52483b] hover:border-[#d9b66c] hover:text-[#f5eedc]'
                }`}
              >
                <CrpgRosterIcon className="w-3.5 h-3.5" />
                <span>已遇人物拍立得 ({entries.length})</span>
              </button>
            </div>
            <div className="text-[11px] font-mono-num text-[#d9b66c]">
              拨动下方黄铜时辰轮盘，蹲守涉案人物现身
            </div>
          </div>

          {/* Semicircular Pocket-Watch Escapement + Interactive Curved Stops */}
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {/* Brass Pocket Watch Dial SVG */}
            <div className="shrink-0 w-36 bg-[#efe4c8] border-2 border-[#c59b45] p-2 shadow-[inset_0_2px_10px_rgba(32,20,8,0.3)]">
              <svg viewBox="0 0 128 70" className="w-full h-auto block select-none" aria-hidden="true">
                <path
                  d="M 16 58 A 48 48 0 0 1 112 58"
                  fill="none"
                  stroke="#3b3228"
                  strokeWidth="2"
                />
                <path
                  d="M 22 58 A 42 42 0 0 1 106 58"
                  fill="none"
                  stroke="#8c2e26"
                  strokeWidth="0.9"
                  strokeDasharray="2 2"
                />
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
                      r={active ? 4.2 : 2.6}
                      fill={active ? '#8c2e26' : '#574c3d'}
                      stroke="#efe4c8"
                      strokeWidth="1"
                    />
                  );
                })}
                <line
                  x1="64"
                  y1="58"
                  x2={handX}
                  y2={handY}
                  stroke="#8c2e26"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="64" cy="58" r="5" fill="#191714" stroke="#c59b45" strokeWidth="1.5" />
                <text
                  x="64"
                  y="32"
                  textAnchor="middle"
                  className="fill-[#191714] text-[8px] font-mono-num font-bold"
                >
                  {currentPhaseDef.label}
                </text>
              </svg>
            </div>

            {/* Connected Horology Rail with Staggered Watch Stops */}
            <div className="flex-1 w-full relative py-1">
              <div
                className="hidden sm:block absolute left-6 right-6 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-[#6b5d47] via-[#c59b45] to-[#6b5d47]"
                aria-hidden="true"
              />
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 relative z-10">
                {TIME_PHASE_ORDER.map((pid, idx) => {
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
                      className={`flex-1 min-w-[120px] px-3 py-2 border text-left transition-all flex items-center gap-2.5 ${
                        idx % 2 === 1 ? 'sm:translate-y-1' : 'sm:-translate-y-1'
                      } ${
                        active
                          ? 'bg-[#8c2e26] border-[#f3d48a] text-[#faf3e3] shadow-[0_0_16px_rgba(197,155,69,0.32)] cursor-default'
                          : 'bg-[#231d17] border-[#6b5d47] text-[#d6ccb8] hover:border-[#d9b66c] hover:bg-[#2e261d] cursor-pointer'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full shrink-0 border flex items-center justify-center ${
                          active
                            ? 'bg-[#161310]/60 border-[#f3d48a] text-[#f3d48a]'
                            : 'bg-[#14110d] border-[#8c7959] text-[#c59b45]'
                        }`}
                      >
                        <CrpgPhaseIcon phase={pid} className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{pDef.label}</div>
                        <div className="text-[10px] font-mono-num opacity-80 truncate">
                          {pDef.rangeLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* TAB 1: Pinned Polaroid Suspect Slips with Undulating Ink Patrol Trails */}
        {tab === 'schedule' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {SCHEDULED_NPC_META.map((npc, idx) => {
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
                  className={`relative border-2 p-4 pt-5 flex flex-col justify-between gap-3 shadow-[4px_4px_0_rgba(25,23,20,0.2)] ${
                    live.isVisiting
                      ? 'border-[#2b5941] bg-[#edf4ee]'
                      : isHere
                      ? 'border-[#8c2e26] bg-[#faf4e8]'
                      : 'border-[#5c5345] bg-[#f4ecda]'
                  }`}
                >
                  {/* Masking tape holding the suspect card onto the desk */}
                  <span
                    className={`collage-tape absolute -top-2.5 ${
                      idx % 2 === 0 ? 'left-8 -rotate-2' : 'right-8 rotate-2'
                    } w-16 h-4 pointer-events-none`}
                    aria-hidden="true"
                  />

                  <div className="flex items-start gap-3.5">
                    <div className="shrink-0">
                      <PortraitFrame portrait={portrait} sizeClass="w-14 h-[74px]" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h3 className="font-display text-base font-bold text-[#191714]">
                          {npc.npcName}
                        </h3>
                        {att && (
                          <span
                            className="px-1.5 py-0.5 text-[10px] font-bold border shrink-0"
                            style={{
                              borderColor:
                                att.level === 'hostile'
                                  ? '#8c2e26'
                                  : att.level === 'allied'
                                  ? '#2b5941'
                                  : '#7a705f',
                              color:
                                att.level === 'hostile'
                                  ? '#8c2e26'
                                  : att.level === 'allied'
                                  ? '#2b5941'
                                  : '#4c4438',
                            }}
                          >
                            {att.label}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] font-mono-num text-[#8c2e26] font-bold">
                        <CrpgDistrictIcon mapId={live.activeMap} className="w-3.5 h-3.5 shrink-0" />
                        <span>{DISTRICT_SHORT_LABEL[live.activeMap]}</span>
                        {isHere && <span className="text-[#8c2e26]">· 同街区</span>}
                        {live.isVisiting && <span className="text-[#2b5941]">· 跨区现身</span>}
                        {!unlockedMaps.has(live.activeMap) && (
                          <span className="text-[#686257]">· 尚未解锁</span>
                        )}
                      </div>

                      <p className="text-xs text-[#3b352d] leading-relaxed">
                        {live.statusNote ?? '按雾钟镇夜间节律巡行中'}
                      </p>
                      <p className="text-[11px] text-[#756b5c] italic leading-snug">
                        线报：{npc.scheduleHint}
                      </p>
                    </div>
                  </div>

                  {/* Continuous Dotted Ink Nocturnal Route Trail */}
                  <NocturnalTrailSvg
                    npcName={npc.npcName}
                    homeMap={npc.homeMap}
                    currentPhase={timePhase}
                    slots={slots}
                  />

                  {canTravel && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          playClick(580);
                          onJumpToMap?.(live.activeMap);
                          onClose();
                        }}
                        className="px-3 py-1.5 text-[11px] font-bold bg-[#161310] text-[#f3ead8] hover:bg-[#8c2e26] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Compass className="w-3.5 h-3.5 text-[#d9b66c]" />
                        <span>立即前往 {DISTRICT_SHORT_LABEL[live.activeMap]}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* TAB 2: Tilted Suspect Polaroid Cards & Typewriter Margin Notes */}
        {tab === 'dossier' &&
          (entries.length === 0 ? (
            <div className="py-12 px-6 text-center border-2 border-dashed border-[#a59b89] bg-[#efe6d2] text-sm text-[#5d564b]">
              尚未收录任何人物证词。请在等距街区走近涉案人物展开对话。
            </div>
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
              {entries.map(([name, recent], idx) => {
                const meta = FOUNTAIN_NPC_META[name] || {
                  intro: '雾钟镇相关涉案人员。',
                  past: '尚待进一步核查。',
                  monogram: name.slice(0, 1),
                };
                const portrait = resolveSpeakerPortrait(undefined, name, name);

                return (
                  <article
                    key={name}
                    className="break-inside-avoid relative border-2 border-[#191714] bg-[#f8f1e1] p-4 pt-5 shadow-[4px_4px_0_rgba(25,23,20,0.2)] space-y-3"
                  >
                    <span
                      className="collage-tape absolute -top-2 left-1/2 -translate-x-1/2 w-16 h-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <div className="flex items-center gap-3 border-b border-[#191714]/25 pb-3">
                      <PortraitFrame portrait={portrait} sizeClass="w-12 h-16" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono-num text-[#8c2e26] font-bold">
                          RECORD #{String(idx + 1).padStart(2, '0')}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#191714] truncate">
                          {name}
                        </h3>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs leading-relaxed">
                      <p className="text-[#3b352d]">
                        <strong className="text-[#191714]">档案简介：</strong>
                        {meta.intro}
                      </p>
                      <p className="text-[#544d42]">
                        <strong className="text-[#191714]">旧事背景：</strong>
                        {meta.past}
                      </p>
                      <blockquote className="pt-2 border-t border-dashed border-[#c2b59e] text-[#6d221c] italic">
                        <span className="not-italic font-mono-num text-[10px] font-bold block text-[#8c2e26] mb-0.5">
                          最近交锋摘录
                        </span>
                        “{recent}”
                      </blockquote>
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
      title="调查员角色卡 · 裁缝假人与特质罗盘"
      subtitle={`特质构筑 · 纸娃娃换装 · 思维信条 · 四方阵营天平（持有 ${coins} 金币 · 特质点 ${traitPoints}）`}
      icon={<CrpgCharacterIcon className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Top Segmented Atelier Tabs + Ink Telemetry */}
        <div className="flex items-center justify-between gap-3 flex-wrap border-b-2 border-[#191714]/70 pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                {
                  id: 'traits',
                  label: '特质罗盘与思维殿堂',
                  icon: <CrpgTraitIcon trait="doubt" className="w-3.5 h-3.5" />,
                },
                {
                  id: 'gear',
                  label: `随身装备与行囊 (${ownedGearIds.length})`,
                  icon: <CrpgSatchelIcon className="w-3.5 h-3.5" />,
                },
                {
                  id: 'factions',
                  label: '四方阵营天平',
                  icon: <Shield className="w-3.5 h-3.5" />,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playClick(520);
                  setTab(t.id);
                }}
                className={`px-3.5 py-2 text-xs font-bold border-2 transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  tab === t.id
                    ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                    : 'bg-[#f3ead8] text-[#433d35] border-[#8c8374] hover:border-[#191714] hover:bg-[#e5dac2]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs font-mono-num">
            <span className="font-bold text-[#8c2e26] inline-flex items-center gap-1">
              <CrpgCoinIcon className="w-4 h-4 text-[#9a6b1f]" />
              <span>{coins} 金币</span>
            </span>
            <span className="text-[#7a7163]" aria-hidden="true">
              /
            </span>
            <span className="font-bold text-[#191714]">特质点 {traitPoints}</span>
          </div>
        </div>

        {/* TABS 1 & 2: Split Interactive Mannequin Paper-Doll + Right Workspace */}
        {(tab === 'traits' || tab === 'gear') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left (5 cols): Tailor Mannequin Paper-Doll with Clickable Equipment Pins */}
            <aside className="lg:col-span-5 border-2 border-[#191714] bg-[#161310] shadow-[5px_5px_0_rgba(25,23,20,0.28)] overflow-hidden">
              <div className="relative aspect-[3/4] w-full bg-[#120f0c] overflow-hidden">
                <img
                  src={menuMannequinUrl}
                  alt="1940 年代裁缝假人，披挂侦探风衣、怀表、证件与勘查皮包"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center opacity-90"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#120f0c] via-[#120f0c]/25 to-[#120f0c]/35"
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
                      className={`absolute ${pin.posClass} max-w-[46%] text-left px-2.5 py-1.5 border transition-all cursor-pointer ${
                        isFocused
                          ? 'bg-[#8c2e26]/95 border-[#f3d48a] text-[#faf3e3] shadow-[0_0_14px_rgba(217,182,108,0.45)]'
                          : 'bg-[#161310]/85 border-[#c59b45]/65 text-[#f1e7d2] hover:border-[#f3d48a] hover:bg-[#241e18]/95'
                      }`}
                    >
                      <div className="text-[9px] font-mono-num tracking-wider text-[#d9b66c] uppercase">
                        {pin.short}
                      </div>
                      <div className="text-[11px] font-bold truncate leading-tight mt-0.5">
                        {eqItem ? eqItem.name : '未穿戴'}
                      </div>
                    </button>
                  );
                })}

                <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-[#120f0c] via-[#120f0c]/92 to-transparent">
                  <div className="flex items-end gap-3">
                    <PortraitFrame portrait={PROTAGONIST_PORTRAIT} sizeClass="w-12 h-16" darkFrame />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="font-display italic text-base font-bold text-[#f5eedc] truncate">
                        无名调查员 · 雾钟持卷人
                      </h3>
                      <div className="text-[11px] font-mono-num text-[#d9b66c] truncate">
                        {activeTags.length > 0
                          ? `生效标签：${activeTags.join(' · ')}`
                          : '点击假人槽位穿戴夜间装束'}
                      </div>
                      <div className="text-[10px] text-[#b8ae99]">
                        点击人台上的黄铜槽位，即可随时更换对应随身装备
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right (7 cols): Trait Compass + Tilted Doctrine Slips + Ruled Notebook Skills */}
            <div className="lg:col-span-7 space-y-5">
              {tab === 'traits' ? (
                <>
                  {/* Trait Compass + Ink-Rule Calibration Gauges (No Box-Row Table) */}
                  <div className="border-2 border-[#191714]/85 bg-[#f4ecda] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-5 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-dashed border-[#a69880] pb-3 md:pb-0 md:pr-3">
                      <div className="text-[10px] font-mono-num tracking-widest text-[#8c2e26] font-bold mb-1">
                        TRAIT COMPASS · 四维罗盘
                      </div>
                      <TraitCompassSvg base={traits} effective={effective} />
                      <div className="text-[10px] text-[#686257] mt-1 font-mono-num">
                        虚线基础值 · 朱红线含装备与信条
                      </div>
                    </div>

                    <div className="md:col-span-7 divide-y divide-dashed divide-[#c2b59e]">
                      {(Object.keys(TRAITS) as TraitId[]).map((tid) => {
                        const def = TRAITS[tid];
                        const baseVal = traits[tid];
                        const bonus = gearBonus[tid] + thoughtBonus[tid];
                        const total = effective[tid];
                        return (
                          <div key={tid} className="py-2 first:pt-0 last:pb-0 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="inline-flex items-center gap-1.5 min-w-0">
                                <span style={{ color: def.color }}>
                                  <CrpgTraitIcon trait={tid} className="w-4 h-4 shrink-0" />
                                </span>
                                <span className="text-xs font-bold" style={{ color: def.color }}>
                                  {def.name}
                                </span>
                                <span className="text-[10px] font-mono-num text-[#787063] hidden sm:inline">
                                  {def.en}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono-num text-xs font-bold text-[#191714]">
                                  {total}
                                  {bonus > 0 && (
                                    <span className="text-[11px] text-[#2b5941] ml-1">
                                      ({baseVal}+{bonus})
                                    </span>
                                  )}
                                </span>
                                <button
                                  type="button"
                                  disabled={traitPoints <= 0 || baseVal >= 6}
                                  onClick={() => onUpgradeTrait(tid)}
                                  className="p-1 bg-[#161310] text-[#f3ead8] hover:bg-[#8c2e26] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                  title={`提升基础${def.name}`}
                                  aria-label={`提升基础${def.name}`}
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            {/* Ink-notch gauge */}
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5, 6, 7, 8].map((pip) => (
                                <span
                                  key={pip}
                                  className={`h-1.5 flex-1 ${
                                    pip <= baseVal
                                      ? 'bg-[#191714]'
                                      : pip <= total
                                      ? 'bg-[#8c2e26]'
                                      : 'bg-[#d5cab4]'
                                  }`}
                                />
                              ))}
                            </div>
                            <p className="text-[11px] text-[#575045] leading-snug">{def.desc}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Thought Cabinet: Tilted Wax-Pinned Doctrine Slips */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-[#8c7d66] pb-1.5">
                      <span className="font-display text-sm font-bold text-[#191714]">
                        思维殿堂 · 蜡封信条残页（已内化 {activeThoughts.length}/2）
                      </span>
                      <span className="text-[10px] font-mono-num text-[#686257]">
                        点击残页启用或卸下
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {THOUGHT_DOCTRINES.map((th) => {
                        const isActive = activeThoughts.includes(th.id);
                        const bonusText = (Object.entries(th.bonuses) as [TraitId, number][])
                          .map(([k, v]) => `${TRAITS[k].name} +${v}`)
                          .join(' · ');
                        return (
                          <button
                            key={th.id}
                            type="button"
                            onClick={() => onToggleThought(th.id)}
                            className={`relative text-left p-3.5 pt-4 border transition-all cursor-pointer space-y-1 ${
                              isActive
                                ? 'bg-[#1a1612] text-[#f5eedc] border-[#8c2e26] shadow-[3px_3px_0_#8c2e26]'
                                : 'bg-[#fbf4e3] text-[#191714] border-[#8c8374] hover:border-[#191714] shadow-[2px_2px_0_rgba(25,23,20,0.14)]'
                            }`}
                          >
                            <span
                              className={`absolute -top-1.5 left-4 w-3 h-3 rounded-full border border-[#191714] ${
                                isActive ? 'bg-[#8c2e26]' : 'bg-[#c59b45]'
                              }`}
                              aria-hidden="true"
                            />
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-display font-bold">{th.name}</span>
                              <span
                                className={`font-mono-num text-[10px] font-bold ${
                                  isActive ? 'text-[#e5c176]' : 'text-[#2b5941]'
                                }`}
                              >
                                {bonusText}
                              </span>
                            </div>
                            <p
                              className={`text-[11px] leading-snug italic ${
                                isActive ? 'text-[#cfc5b2]' : 'text-[#5c5345]'
                              }`}
                            >
                              “{th.motto}”
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 8 Derived Skills: Continuous Ruled Investigator Notebook Spread (ZERO 4x2 Box Grid!) */}
                  <div className="notebook-ruled border-2 border-[#191714] pl-11 pr-5 py-4 space-y-3 shadow-[3px_3px_0_rgba(25,23,20,0.16)]">
                    <div className="flex items-center justify-between border-b border-[#191714]/45 pb-1.5">
                      <span className="font-display italic text-sm font-bold text-[#191714]">
                        手抄八项衍生探案本领
                      </span>
                      <span className="text-[10px] font-mono-num text-[#8c2e26] font-bold">
                        随特质与装备实时浮动
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                      {[leftTraits, rightTraits].map((colTraits, colIdx) => (
                        <div key={colIdx} className="space-y-3">
                          {colTraits.map((tid) => {
                            const pDef = TRAITS[tid];
                            const rating = effective[tid];
                            const groupSkills = DERIVED_SKILLS.filter((s) => s.parentTrait === tid);
                            return (
                              <div key={tid} className="space-y-1.5">
                                <div
                                  className="text-[10px] font-mono-num font-bold tracking-wider uppercase border-b border-dotted border-[#8c7d66] pb-0.5 flex items-center justify-between"
                                  style={{ color: pDef.color }}
                                >
                                  <span>{pDef.name}系 · {pDef.en}</span>
                                  <span>基础加成 +{rating}</span>
                                </div>
                                {groupSkills.map((sk) => (
                                  <div key={sk.id} title={sk.desc} className="space-y-0.5">
                                    <div className="flex items-baseline gap-1.5 text-xs">
                                      <span className="font-bold text-[#191714] shrink-0">
                                        {sk.name}
                                      </span>
                                      <span
                                        className="flex-1 border-b border-dotted border-[#9e917b] -translate-y-1"
                                        aria-hidden="true"
                                      />
                                      <span
                                        className="font-mono-num font-bold shrink-0"
                                        style={{ color: pDef.color }}
                                      >
                                        +{rating}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-[#5e564a] leading-snug">
                                      {sk.desc}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Gear Tab: Hanging Brass Tailor Baggage Tags + Stitched Cloth Swatches */}
                  <div className="space-y-4">
                    {/* Hanging Brass Wardrobe Rail */}
                    <div className="relative pt-2">
                      <div
                        className="absolute left-3 right-3 top-2 h-0.5 bg-[#8c723f]"
                        aria-hidden="true"
                      />
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                        {(Object.keys(GEAR_SLOTS) as GearSlotId[]).map((slotId) => {
                          const active = selectedSlot === slotId;
                          const eq = equippedGear[slotId] ? GEAR_MAP[equippedGear[slotId]!] : null;
                          return (
                            <button
                              key={slotId}
                              type="button"
                              onClick={() => {
                                playClick(500);
                                setSelectedSlot(slotId);
                              }}
                              className={`relative px-3 py-2.5 text-left border-2 transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#8c2e26] text-[#faf3e3] border-[#191714] shadow-[3px_3px_0_#191714]'
                                  : 'bg-[#f4ead2] text-[#191714] border-[#6e604b] hover:border-[#191714]'
                              }`}
                            >
                              <span
                                className="absolute -top-2 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#c59b45] border border-[#191714]"
                                aria-hidden="true"
                              />
                              <div
                                className={`text-[10px] font-mono-num ${
                                  active ? 'text-[#f3d48a]' : 'text-[#8c2e26] font-bold'
                                }`}
                              >
                                {GEAR_SLOTS[slotId].label}
                              </div>
                              <div className="text-xs font-bold truncate mt-0.5">
                                {eq ? eq.name : '空槽位'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active Slot Showcase & Candidate Tailor Swatches */}
                    <div className="border-2 border-[#191714] bg-[#f4ecda] p-4 space-y-4 shadow-[3px_3px_0_rgba(25,23,20,0.18)]">
                      <div className="flex items-start justify-between gap-3 flex-wrap border-b border-dashed border-[#a69880] pb-3">
                        <div>
                          <div className="text-[10px] font-mono-num text-[#8c2e26] font-bold">
                            TAILOR INSPECTION · {selectedSlotMeta.label}
                          </div>
                          <h4 className="font-display text-lg font-bold text-[#191714]">
                            {selectedEquipped ? selectedEquipped.name : '尚未穿戴任何装备'}
                          </h4>
                          <p className="text-xs text-[#544d42] mt-0.5">{selectedSlotMeta.hint}</p>
                        </div>
                        {selectedEquipped && (
                          <div className="text-right font-mono-num">
                            <div className="text-xs font-bold text-[#2b5941]">
                              {(Object.entries(selectedEquipped.bonuses) as [TraitId, number][])
                                .map(([k, v]) => `${TRAITS[k].name} +${v}`)
                                .join(' · ')}
                            </div>
                            {selectedEquipped.tag && (
                              <div className="text-[11px] text-[#8c2e26] font-bold mt-0.5">
                                对话标签「{selectedEquipped.tag}」
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {selectedEquipped && (
                        <p className="text-xs text-[#3f3a32] italic leading-relaxed">
                          “{selectedEquipped.desc}”
                        </p>
                      )}

                      <div className="space-y-2.5">
                        <div className="text-xs font-bold text-[#191714] flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-[#8c2e26]" />
                          <span>备选布样与随身物（{selectedCandidates.length} 件）</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {selectedCandidates.map((item) => {
                            const isWorn = item.id === selectedEquippedId;
                            return (
                              <div
                                key={item.id}
                                className={`p-3 border-2 border-dashed flex flex-col justify-between gap-2 ${
                                  isWorn
                                    ? 'bg-[#1a1612] text-[#f5eedc] border-[#d9b66c]'
                                    : 'bg-[#fbf6ea] text-[#191714] border-[#8c7d66]'
                                }`}
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold">{item.name}</span>
                                    <span
                                      className={`text-[10px] font-mono-num font-bold ${
                                        isWorn ? 'text-[#e5c176]' : 'text-[#2b5941]'
                                      }`}
                                    >
                                      {(Object.entries(item.bonuses) as [TraitId, number][])
                                        .map(([k, v]) => `${TRAITS[k].name}+${v}`)
                                        .join(' ')}
                                    </span>
                                  </div>
                                  <p
                                    className={`text-[11px] leading-snug ${
                                      isWorn ? 'text-[#cfc5b2]' : 'text-[#575045]'
                                    }`}
                                  >
                                    {item.desc}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-current/15">
                                  <span className="text-[10px] font-mono-num opacity-80">
                                    {item.tag ? `标签「${item.tag}」` : '常规装束'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onEquipGear(selectedSlot, isWorn ? null : item.id)}
                                    className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                                      isWorn
                                        ? 'bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e]'
                                        : 'bg-[#161310] text-[#f3ead8] hover:bg-[#8c2e26]'
                                    }`}
                                  >
                                    {isWorn ? '卸下' : '立即穿戴'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Key Story Keepsakes as Brass-Eyelet Pocket Tags */}
                    <div className="border-t-2 border-dashed border-[#8c7d66] pt-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#191714]">
                          随身贴袋信物
                        </span>
                        <span className="text-[10px] font-mono-num text-[#686257]">
                          高阶装备可前往「暗巷情报行」购置
                        </span>
                      </div>
                      {items.length > 0 ? (
                        <div className="flex flex-wrap gap-2.5 pt-1">
                          {items.map((it) => (
                            <span
                              key={it}
                              className="px-3 py-1 text-xs font-bold bg-[#fbf4e3] border border-[#7a6f5e] text-[#191714] inline-flex items-center gap-1.5 shadow-[2px_2px_0_rgba(25,23,20,0.14)]"
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[#8c2e26]"
                                aria-hidden="true"
                              />
                              <span>{it}</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#686257] italic">尚未拾得额外剧情信物。</p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Mechanical Brass Four-Faction Balance Scales */}
        {tab === 'factions' && (
          <div className="space-y-4">
            <p className="text-xs text-[#4c473e] leading-relaxed italic border-b border-dashed border-[#a69880] pb-2.5">
              你在「真相图谱」中锁定的每一份裁决、交出的证据与完成的追查，都会直接撬动雾钟镇四方势力的政治天平与对你态度。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {WORLD_FACTIONS.map((fac) => {
                const score = factions[fac.id];
                const standing = getStandingLabel(score);

                return (
                  <article
                    key={fac.id}
                    className="border-2 border-[#191714] bg-[#f6efe0] shadow-[4px_4px_0_rgba(25,23,20,0.18)] flex flex-col justify-between p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#191714]/25 pb-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 shrink-0 border border-[#191714] flex items-center justify-center bg-[#191714]"
                          style={{ color: fac.color }}
                        >
                          <Shield className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-display text-base font-bold text-[#191714] truncate">
                            {fac.name}
                          </h4>
                          <div className="text-[10px] font-mono-num text-[#686257] truncate">
                            {fac.en}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-base font-bold text-[#8c2e26]">
                          {score > 0 ? `+${score}` : score}
                        </div>
                        <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold border border-[#191714] text-[#191714]">
                          {standing.label}
                        </span>
                      </div>
                    </div>

                    {/* SVG Mechanical Tilting Brass Balance Scale */}
                    <div className="py-1">
                      <FactionBalanceScaleSvg score={score} color={fac.color} />
                      <div className="flex items-center justify-between text-[10px] font-mono-num text-[#686257] px-3">
                        <span>敌视 -100</span>
                        <span>中立支点</span>
                        <span>结盟 +100</span>
                      </div>
                    </div>

                    <p className="text-xs text-[#433d35] leading-relaxed border-t border-dotted border-[#bfb298] pt-2">
                      {fac.desc}
                    </p>
                  </article>
                );
              })}
            </div>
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
    title="红木档案柜 · 存读档抽屉"
    subtitle="本地多槽位卷宗归档（1 格自动归档 + 3 格手动封存抽屉，离线持久保存）"
    icon={<Save className="w-5 h-5" />}
    onClose={onClose}
    maxWidthClass="max-w-4xl"
  >
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#1a140f] border-2 border-[#191714] p-4 shadow-[inset_0_0_24px_rgba(0,0,0,0.55)]">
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
            className="relative border-2 border-[#3b2c1d] bg-[#2a1f16] p-3.5 shadow-[inset_0_1px_0_rgba(217,182,108,0.18),4px_4px_0_#0d0a08] flex flex-col justify-between gap-3"
          >
            {/* Hanging Silk Bookmark Ribbon when Occupied */}
            {snap && (
              <span
                className={`absolute -top-1 right-4 w-3.5 h-7 border-x border-b border-[#191714] shadow-sm ${
                  isAuto ? 'bg-[#2b5941]' : 'bg-[#8c2e26]'
                }`}
                aria-hidden="true"
              />
            )}

            {/* Drawer Top Nameplate + Sculpted Brass Handle Pull */}
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num text-[#d9b66c] pr-5">
              <span className="tracking-widest uppercase font-bold">
                DRAWER 0{idx + 1} · {isAuto ? 'AUTO' : 'MANUAL'}
              </span>
              <span
                className="w-16 h-2 border-2 border-[#c59b45] bg-[#16110c] shadow-[0_2px_0_#0d0a08]"
                aria-hidden="true"
              />
            </div>

            {/* Protruding Cream Manila Folio Face inside the Mahogany Drawer */}
            <div className="bg-[#f6eedb] border border-[#8c7d66] p-3.5 space-y-3 flex-1 flex flex-col justify-between shadow-[inset_0_0_12px_rgba(120,96,60,0.12)]">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 shrink-0 bg-[#1a1612] border border-[#c59b45]/60 flex items-center justify-center text-[#d9b66c]">
                  {snap ? (
                    <CrpgDistrictIcon mapId={snap.currentMap} className="w-5 h-5" />
                  ) : (
                    <Save className="w-4 h-4 opacity-50" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-bold text-[#191714]">
                      {meta.label}
                    </span>
                    <span className="text-[10px] font-mono-num text-[#686257] shrink-0">
                      {snap?.savedAt ? formatSavedTimestamp(snap.savedAt) : '空置'}
                    </span>
                  </div>

                  {snap ? (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold">
                        {CRPG_MAPS[snap.currentMap]?.name ?? snap.currentMap} · {clockText}
                      </div>
                      <div className="font-mono-num text-[11px] text-[#544d42]">
                        线索 {snap.collectedClues.length}/{CLUES.length} · 真相 {verifiedCount}/
                        {CORE_TRUTH_NODES.length} · {snap.coins ?? 0} 金币
                      </div>
                      <div className="h-1.5 w-full bg-[#dfd3bb] overflow-hidden">
                        <div className="h-full bg-[#2b5941]" style={{ width: `${cluePct}%` }} />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#7c7467] italic leading-relaxed">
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
      <div className="w-full max-w-4xl border-2 border-[#8c2e26] bg-[#161310] shadow-[8px_8px_0_#8c2e26] ring-1 ring-[#c59b45]/35 p-6 md:p-10 space-y-7 animate-fade-slide my-auto">
        {/* Top 1940s Printmaking Masthead with Protagonist Woodblock Portrait */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 border-b-2 border-[#8c2e26]/60 pb-6">
          <PortraitFrame
            portrait={PROTAGONIST_PORTRAIT}
            sizeClass="w-24 h-[128px]"
            darkFrame
          />
          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="inline-block vermilion-ribbon px-2.5 py-0.5 text-[11px] font-mono-num tracking-[0.18em] font-bold">
              {ending.code} · {ending.coherenceGrade} · 历经 {day} 夜
            </div>
            <h1 className="font-display italic text-3xl md:text-4xl text-[#f4ede0] text-balance">
              {ending.title}
            </h1>
            <p className="text-sm text-[#c7bca7]">{ending.subtitle}</p>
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

        <p className="text-sm md:text-base leading-8 text-[#e4dac3] first-letter:float-left first-letter:font-display first-letter:font-bold first-letter:text-4xl first-letter:leading-none first-letter:mr-2 first-letter:text-[#d9b66c]">
          {ending.epilogue}
        </p>

        {/* Aged Newsprint Broadsheet Verdict Proclamation (No 4-box KPI grid) */}
        <section className="print-paper text-[#191714] border-2 border-[#c59b45]/75 p-5 sm:p-6 space-y-4 shadow-[4px_4px_0_#0c0a08]">
          <div className="border-y-2 border-[#191714] py-2 flex items-baseline justify-between gap-2">
            <span className="font-display italic text-lg font-bold">
              雾钟镇终审定论号外 · 结案公告
            </span>
            <span className="text-[10px] font-mono-num text-[#8c2e26] font-bold">
              CASE VERDICT PROCLAMATION
            </span>
          </div>

          <div className="md:columns-2 md:gap-7 broadsheet-columns space-y-3.5">
            {CORE_TRUTH_NODES.map((node) => {
              const draft = truthDrafts[node.id];
              const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
              return (
                <article
                  key={node.id}
                  className="break-inside-avoid pb-2.5 border-b border-dashed border-[#9e917b] space-y-0.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[10px] font-mono-num font-bold text-[#8c2e26]">
                      {node.caseCode} · {node.title}
                    </span>
                    <span className="text-xs font-bold text-[#2b5941]">
                      {target ? target.label : '未定论'}
                    </span>
                  </div>
                  <p className="text-xs text-[#3a352d] leading-relaxed italic">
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-[#524a3e] pb-5">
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-xs">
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

