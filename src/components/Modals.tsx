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

// --- 1. Tasks & Branch Quests Modal (Detective Investigation Desk & Corkboard Folio) ---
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
        {/* Illustrated Detective Case Desk Hero Banner */}
        <div className="relative overflow-hidden border-2 border-[#191714] bg-[#161310] shadow-[4px_4px_0_rgba(25,23,20,0.28)]">
          <img
            src={menuCasefileDeskUrl}
            alt="1948 年雾钟镇侦探木案桌，铺陈蓝图、红线照片与火漆印章"
            referrerPolicy="no-referrer"
            className="w-full h-44 sm:h-48 object-cover object-center opacity-70"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#13100d] via-[#161310]/75 to-[#161310]/30"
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

            {/* 4 Brass-Framed Case Seal Readouts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {[
                {
                  label: '核心定论',
                  value: `${verifiedCoreCount}/${unlockedCoreNodes.length || CORE_TRUTH_NODES.length}`,
                  accent: 'text-[#e5c176]',
                  icon: <CrpgTruthWebIcon className="w-4 h-4 text-[#d9b66c]" />,
                },
                {
                  label: '交叉扩展',
                  value: `${unlockedExpandedNodes.length} 项`,
                  accent: 'text-[#ef9b92]',
                  icon: <Sparkles className="w-4 h-4 text-[#ef9b92]" />,
                },
                {
                  label: '收集资料',
                  value: `${collectedDossiers.size}/${DOSSIERS.length} 份`,
                  accent: 'text-[#f1e7d2]',
                  icon: <CrpgDossierIcon className="w-4 h-4 text-[#d9b66c]" />,
                },
                {
                  label: '收录线索',
                  value: `${collectedClues.size}/${CLUES.length} 条`,
                  accent: 'text-[#9bd1b2]',
                  icon: <CrpgClueIcon className="w-4 h-4 text-[#9bd1b2]" />,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#161310]/85 border border-[#c59b45]/45 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-[10px] font-mono-num text-[#b8ae99]">{stat.label}</div>
                    <div className={`text-sm font-mono-num font-bold ${stat.accent}`}>
                      {stat.value}
                    </div>
                  </div>
                  {stat.icon}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Two-Column Corkboard + Manila Index Folio */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left (7 cols): Pinned Corkboard Branch Missions */}
          <div className="lg:col-span-7 border-2 border-[#191714]/85 bg-[#dfd3bb] p-4 sm:p-5 space-y-4 shadow-[inset_0_0_24px_rgba(64,48,28,0.14)]">
            <div className="flex items-center justify-between gap-2 border-b border-[#9e917b] pb-2.5">
              <div>
                <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold tracking-wider">
                  RED-STRING BOARD · 红线分歧追查板
                </div>
                <h3 className="font-display text-lg font-bold text-[#191714] mt-0.5">
                  已由真相裁决触发的后续行动
                </h3>
              </div>
              <span className="text-xs font-mono-num text-[#5c5345]">
                共 {activeBranchQuests.length} 项在案
              </span>
            </div>

            {activeBranchQuests.length === 0 ? (
              <div className="p-5 border-2 border-dashed border-[#9c8f78] bg-[#efe6d2] text-xs text-[#4f483d] leading-relaxed space-y-2">
                <p className="font-bold text-[#191714]">案板上尚未钉入分歧追查令。</p>
                <p>
                  请先在等距街区搜集纸质资料与目击证词，打开「真相图谱」为任意核心真相锁定裁决——不同的归罪与推理路线，将把你引向截然不同的夜访目标与隐藏对峙。
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activeBranchQuests.map((q) => {
                  const done = completedBranchKeys.has(q.completeByKey);
                  const canTravel = unlockedMaps.has(q.targetMap);
                  return (
                    <article
                      key={q.id}
                      className={`relative pt-4 pb-3.5 px-3.5 border-2 flex flex-col justify-between gap-2.5 shadow-[3px_3px_0_rgba(25,23,20,0.2)] ${
                        done
                          ? 'bg-[#eef4ef] border-[#2b5941]'
                          : 'bg-[#fbf6ea] border-[#191714]'
                      }`}
                    >
                      {/* Brass thumbtack rivet */}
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
                                ? 'border-[#2b5941] text-[#2b5941] -rotate-2'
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

                      <div className="pt-2 border-t border-dashed border-[#c2b59e] flex items-center justify-between gap-2 text-xs">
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

          {/* Right (5 cols): Manila Index Dossier Stack */}
          <div className="lg:col-span-5 border-2 border-[#191714]/85 bg-[#f2e8d4] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="border-b border-[#b7aa92] pb-2.5">
                <div className="text-[11px] font-mono-num text-[#686257] tracking-wider">
                  CASE INDEX · 归档真相目录
                </div>
                <h3 className="font-display text-lg font-bold text-[#191714] mt-0.5">
                  核心与交叉扩展卷宗
                </h3>
              </div>

              <div className="space-y-2">
                {unlockedCoreNodes.length === 0 ? (
                  <div className="p-3.5 border border-dashed border-[#a59b89] bg-[#e9dfca] text-xs text-[#5d564b] leading-relaxed">
                    尚未触发核心案卷。先在旧院北巷勘查损毁脚踏车，触发后将自动建档入册。
                  </div>
                ) : (
                  unlockedCoreNodes.map((node) => {
                    const draft = truthDrafts[node.id];
                    const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                    const isVerified = draft.status === 'verified';
                    return (
                      <div
                        key={node.id}
                        className={`p-3 border transition-colors flex items-center justify-between gap-2 ${
                          isVerified
                            ? 'bg-[#e6f0e9] border-[#2b5941] text-[#1b3d2b]'
                            : 'bg-[#fbf6ea] border-[#786e5e] text-[#191714]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono-num font-bold text-[#8c2e26]">
                            {node.caseCode}
                          </div>
                          <div className="text-xs font-bold truncate mt-0.5">{node.title}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold border shrink-0 ${
                            isVerified
                              ? 'border-[#2b5941] bg-[#2b5941] text-[#f3ead8]'
                              : 'border-[#8c8374] text-[#5c5345]'
                          }`}
                        >
                          {isVerified && target ? target.label : '推演中'}
                        </span>
                      </div>
                    );
                  })
                )}

                {unlockedExpandedNodes.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold">
                      交叉线索派生卷宗（{unlockedExpandedNodes.length}）
                    </div>
                    {unlockedExpandedNodes.map((node) => {
                      const draft = truthDrafts[node.id];
                      const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                      const isSub = node.kind === 'sub';
                      return (
                        <div
                          key={node.id}
                          className={`p-2.5 border text-xs flex items-center justify-between gap-2 ${
                            isSub
                              ? 'bg-[#f4e8c9] border-[#8f6319] text-[#5c3c09]'
                              : 'bg-[#f8e7e4] border-[#8c2e26] text-[#6d1f18]'
                          }`}
                        >
                          <div className="truncate">
                            <span className="font-mono-num font-bold mr-1.5 text-[10px]">
                              {isSub ? '子真相' : '新增真相'}
                            </span>
                            <span className="font-bold">{node.title}</span>
                          </div>
                          <span className="text-[10px] font-bold shrink-0">
                            {draft.status === 'verified' && target ? target.label : '待核验'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-[#c4b8a1] flex items-center justify-between text-[11px] font-mono-num text-[#5c5345]">
              <span>跨案闭环关联</span>
              <span className="font-bold text-[#191714]">
                {consistentLinks} / {visibleLinkCount} 条稳固
              </span>
            </div>
          </div>
        </div>

        {/* 1948 Fogbell Evening Gazette World Echoes Clippings */}
        <div className="border-2 border-[#191714] bg-[#efe6d2] p-4 sm:p-5 space-y-3.5 shadow-[4px_4px_0_rgba(25,23,20,0.16)]">
          <div className="border-y-2 border-[#191714] py-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono-num tracking-[0.24em] text-[#686257] uppercase">
                THE FOGBELL EVENING GAZETTE · 1948 号外剪报栏
              </div>
              <h3 className="font-display italic text-lg font-bold text-[#191714]">
                《雾钟晚报》局势回响与街区震荡
              </h3>
            </div>
            <div className="text-xs font-mono-num font-bold text-[#8c2e26]">
              已见报回响 {worldEchoes.length} 则
            </div>
          </div>

          {worldEchoes.length === 0 ? (
            <p className="text-xs text-[#544d42] leading-relaxed italic py-2">
              今夜雾钟镇报摊尚未印出号外。当你在「真相图谱」中锁定定论、闭环跨案关联或触发不可逆红检定后，街区风向与人物立场的改写将第一时间见诸此栏。
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {worldEchoes.map((echo) => (
                <article
                  key={echo.id}
                  className="bg-[#f8f2e4] border border-[#8c8374] p-3.5 space-y-1.5 shadow-[2px_2px_0_rgba(25,23,20,0.12)]"
                >
                  <div className="flex items-baseline justify-between gap-2 border-b border-[#cfc4ae] pb-1.5">
                    <h4
                      className={`font-display text-sm font-bold ${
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
                  <p className="text-xs text-[#3f3a32] leading-relaxed">{echo.effectText}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

// --- 2. People Dossier & Cross-District Nocturnal Schedule Tracker (Brass Horology Pinboard) ---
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

  return (
    <ModalShell
      title="人物卷宗与夜间巡行钟盘"
      subtitle={`当前时辰：${currentPhaseDef.label}（${currentPhaseDef.rangeLabel}）· 拨动时辰钟盘静候涉案人物跨街区现身`}
      icon={<CrpgRosterIcon className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Engraved Brass 4-Phase Horology Dial Strip */}
        <div className="bg-[#181410] border-2 border-[#191714] p-4 shadow-[4px_4px_0_rgba(25,23,20,0.25)] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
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
                <span>夜间行踪图 ({SCHEDULED_NPC_META.length})</span>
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
                <span>已遇人物卷宗 ({entries.length})</span>
              </button>
            </div>
            <div className="text-[11px] font-mono-num text-[#c8bda6]">
              点击下方黄铜时辰拨盘，直接静候至目标时段蹲守
            </div>
          </div>

          {/* Connected 4-Stop Horology Dial */}
          <div className="relative pt-1">
            <div
              className="hidden sm:block absolute left-10 right-10 top-1/2 -translate-y-1/2 h-px bg-[#c59b45]/45"
              aria-hidden="true"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 relative z-10">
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
                    className={`px-3 py-2.5 border text-left transition-all flex items-center gap-2.5 ${
                      active
                        ? 'bg-[#8c2e26] border-[#e5c176] text-[#faf3e3] shadow-[0_0_14px_rgba(197,155,69,0.28)] cursor-default'
                        : 'bg-[#231d17] border-[#574c3d] text-[#d6ccb8] hover:border-[#d9b66c] hover:bg-[#2d251d] cursor-pointer'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 shrink-0 border flex items-center justify-center ${
                        active
                          ? 'bg-[#161310]/45 border-[#e5c176] text-[#f3d48a]'
                          : 'bg-[#161310] border-[#6b5d47] text-[#c59b45]'
                      }`}
                    >
                      <CrpgPhaseIcon phase={pid} className="w-4 h-4" />
                    </div>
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

        {/* TAB 1: Suspect Pinboard with Visual 4-Stop Route Tracks */}
        {tab === 'schedule' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  className={`border-2 flex flex-col justify-between shadow-[3px_3px_0_rgba(25,23,20,0.18)] overflow-hidden ${
                    live.isVisiting
                      ? 'border-[#2b5941] bg-[#eef4ef]'
                      : isHere
                      ? 'border-[#8c2e26] bg-[#faf4e8]'
                      : 'border-[#5c5345] bg-[#f4ecda]'
                  }`}
                >
                  {/* Top Suspect Dossier Strip */}
                  <div className="px-3.5 py-2 bg-[#1c1814] text-[#f1e7d2] flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 font-mono-num truncate">
                      <CrpgDistrictIcon mapId={live.activeMap} className="w-3.5 h-3.5 text-[#d9b66c] shrink-0" />
                      <span className="font-bold text-[#f3d48a]">
                        {DISTRICT_SHORT_LABEL[live.activeMap]}
                      </span>
                      {isHere && <span className="text-[#ef9b92]">· 同街区</span>}
                      {live.isVisiting && <span className="text-[#94d1ae]">· 跨区现身</span>}
                      {!unlockedMaps.has(live.activeMap) && (
                        <span className="text-[#9e9482]">· 未解锁</span>
                      )}
                    </div>
                    {att && (
                      <span
                        className="px-1.5 py-0.5 text-[10px] font-bold border shrink-0"
                        style={{
                          borderColor:
                            att.level === 'hostile'
                              ? '#d96b62'
                              : att.level === 'allied'
                              ? '#7bc29a'
                              : '#a69a86',
                          color:
                            att.level === 'hostile'
                              ? '#f29d96'
                              : att.level === 'allied'
                              ? '#98d6b3'
                              : '#d9d0bf',
                        }}
                      >
                        {att.label}
                      </span>
                    )}
                  </div>

                  {/* Body: Portrait + Current Note */}
                  <div className="p-3.5 space-y-3">
                    <div className="flex items-start gap-3">
                      <PortraitFrame portrait={portrait} sizeClass="w-14 h-[74px]" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="font-display text-base font-bold text-[#191714]">
                          {npc.npcName}
                        </h3>
                        <p className="text-xs text-[#433d35] leading-relaxed">
                          {live.statusNote ?? '按雾钟镇夜间节律巡行中'}
                        </p>
                        <p className="text-[11px] text-[#756b5c] leading-snug">
                          线报：{npc.scheduleHint}
                        </p>
                      </div>
                    </div>

                    {/* Visual 4-Stop Nocturnal Route Track */}
                    <div className="pt-2.5 border-t border-dashed border-[#c2b59e]">
                      <div className="relative">
                        <div
                          className="absolute left-5 right-5 top-3 h-px border-t border-dashed border-[#8c7d66]"
                          aria-hidden="true"
                        />
                        <div className="grid grid-cols-4 gap-1 relative z-10">
                          {TIME_PHASE_ORDER.map((pid) => {
                            const slot = slots?.[pid];
                            const isCur = pid === timePhase;
                            const dest = slot?.mapId ?? npc.homeMap;
                            const isAway = dest !== npc.homeMap;
                            return (
                              <div key={pid} className="flex flex-col items-center text-center gap-1">
                                <span
                                  className={`w-6 h-6 border-2 flex items-center justify-center text-[10px] font-bold ${
                                    isCur
                                      ? 'bg-[#8c2e26] border-[#191714] text-[#f5eedc]'
                                      : isAway
                                      ? 'bg-[#2b5941] border-[#191714] text-[#f3ead8]'
                                      : 'bg-[#e7dcc4] border-[#7a6f5e] text-[#3d362d]'
                                  }`}
                                >
                                  <CrpgDistrictIcon mapId={dest} className="w-3.5 h-3.5" />
                                </span>
                                <span
                                  className={`text-[10px] font-mono-num ${
                                    isCur ? 'font-bold text-[#8c2e26]' : 'text-[#686257]'
                                  }`}
                                >
                                  {TIME_PHASES[pid].label}
                                </span>
                                <span className="text-[10px] font-bold text-[#191714] truncate max-w-full">
                                  {DISTRICT_SHORT_LABEL[dest]}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {canTravel && (
                    <div className="px-3.5 pb-3 pt-0 flex justify-end">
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

        {/* TAB 2: Mugshot-Style Encountered People Dossier */}
        {tab === 'dossier' &&
          (entries.length === 0 ? (
            <div className="py-12 px-6 text-center border-2 border-dashed border-[#a59b89] bg-[#efe6d2] text-sm text-[#5d564b]">
              尚未收录任何人物证词。请在等距街区走近涉案人物展开对话。
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {entries.map(([name, recent]) => {
                const meta = FOUNTAIN_NPC_META[name] || {
                  intro: '雾钟镇相关涉案人员。',
                  past: '尚待进一步核查。',
                  monogram: name.slice(0, 1),
                };
                const portrait = resolveSpeakerPortrait(undefined, name, name);
                return (
                  <article
                    key={name}
                    className="border-2 border-[#191714] bg-[#f7f0e0] flex flex-col overflow-hidden shadow-[3px_3px_0_rgba(25,23,20,0.18)]"
                  >
                    <div className="bg-[#1b1713] p-3 flex items-center gap-3 border-b-2 border-[#8c2e26]">
                      <PortraitFrame portrait={portrait} sizeClass="w-12 h-16" darkFrame />
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-[#f5eedc] truncate">
                          {name}
                        </h3>
                        <p className="text-[11px] font-mono-num text-[#d9b66c] mt-0.5">
                          雾钟镇建档人物
                        </p>
                      </div>
                    </div>
                    <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#3b352d] leading-relaxed">
                          <strong className="text-[#191714]">档案简介：</strong>
                          {meta.intro}
                        </p>
                        <p className="text-xs text-[#4f483d] leading-relaxed">
                          <strong className="text-[#191714]">旧事背景：</strong>
                          {meta.past}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-dashed border-[#c2b59e] text-xs text-[#6d221c] leading-relaxed">
                        <strong className="font-mono-num text-[11px] block text-[#8c2e26] mb-0.5">
                          最近交锋笔录
                        </strong>
                        “{recent}”
                      </div>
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

// --- 3. Full CRPG Character Sheet Modal (Tailor Mannequin Atelier, Trait Compass & Heraldic Factions) ---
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

  return (
    <ModalShell
      title="调查员角色卡 · 裁缝假人与特质罗盘"
      subtitle={`特质构筑 · 纸娃娃换装 · 思维信条 · 四方阵营天平（持有 ${coins} 金币 · 特质点 ${traitPoints}）`}
      icon={<CrpgCharacterIcon className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Top Segmented Atelier Tabs + Coin / Tag Telemetry */}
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
              ·
            </span>
            <span className="font-bold text-[#191714]">可分配特质点 {traitPoints}</span>
          </div>
        </div>

        {/* TABS 1 & 2: Split Interactive Mannequin Paper-Doll + Right Workspace */}
        {(tab === 'traits' || tab === 'gear') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left (5 cols): Bespoke Tailor Mannequin Paper-Doll with Clickable Equipment Pins */}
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

                {/* 4 Clickable Brass Equipment Plaques Pinned to the Mannequin */}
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
                      className={`absolute ${pin.posClass} max-w-[46%] text-left px-2.5 py-1.5 border transition-all cursor-pointer backdrop-blur-[2px] ${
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

                {/* Bottom Dossier Identity Overlay */}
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

            {/* Right (7 cols): Trait Compass + Skills + Thoughts OR Selected Slot Wardrobe */}
            <div className="lg:col-span-7 space-y-4">
              {tab === 'traits' ? (
                <>
                  {/* 4-Axis SVG Trait Compass + Interactive Upgrade Gauges */}
                  <div className="border-2 border-[#191714]/85 bg-[#f4ecda] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-5 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-[#c8bca4] pb-3 md:pb-0 md:pr-3">
                      <div className="text-[10px] font-mono-num tracking-widest text-[#8c2e26] font-bold mb-1">
                        TRAIT COMPASS · 四维罗盘
                      </div>
                      <TraitCompassSvg base={traits} effective={effective} />
                      <div className="text-[10px] text-[#686257] mt-1 font-mono-num">
                        虚线基础值 · 朱红线含装备与信条
                      </div>
                    </div>

                    <div className="md:col-span-7 space-y-2.5">
                      {(Object.keys(TRAITS) as TraitId[]).map((tid) => {
                        const def = TRAITS[tid];
                        const baseVal = traits[tid];
                        const bonus = gearBonus[tid] + thoughtBonus[tid];
                        const total = effective[tid];
                        return (
                          <div key={tid} className="space-y-1">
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
                            <div className="flex gap-1">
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

                  {/* Thought Cabinet Wax-Seal Plates */}
                  <div className="border-2 border-[#191714]/85 bg-[#ebe1cc] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#191714]">
                        思维殿堂 · 内化信条（已激活 {activeThoughts.length}/2）
                      </span>
                      <span className="text-[10px] font-mono-num text-[#686257]">
                        点击铭牌启用或卸下
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                            className={`text-left p-3 border-2 transition-all cursor-pointer space-y-1 ${
                              isActive
                                ? 'bg-[#1a1612] text-[#f5eedc] border-[#8c2e26] shadow-[3px_3px_0_#8c2e26]'
                                : 'bg-[#f7f0e0] text-[#191714] border-[#8c8374] hover:border-[#191714] hover:bg-[#efe6d2]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold">{th.name}</span>
                              <span
                                className={`font-mono-num text-[10px] font-bold ${
                                  isActive ? 'text-[#e5c176]' : 'text-[#2b5941]'
                                }`}
                              >
                                {bonusText}
                              </span>
                            </div>
                            <p
                              className={`text-[11px] leading-snug ${
                                isActive ? 'text-[#cfc5b2]' : 'text-[#5c5345]'
                              }`}
                            >
                              {th.motto}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 8 Derived Detective Skills Engraved Grid */}
                  <div className="border-2 border-[#191714]/80 bg-[#f4ecda] p-4 space-y-2.5">
                    <div className="text-xs font-bold text-[#191714]">
                      八项衍生侦探技能（实时同步特质与装备加成）
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {DERIVED_SKILLS.map((sk) => {
                        const pDef = TRAITS[sk.parentTrait];
                        const rating = effective[sk.parentTrait];
                        return (
                          <div
                            key={sk.id}
                            className="p-2.5 border border-[#b5a994] bg-[#fbf6ea] space-y-1"
                            title={sk.desc}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-[#191714] truncate">
                                {sk.name}
                              </span>
                              <span
                                className="font-mono-num text-xs font-bold shrink-0"
                                style={{ color: pDef.color }}
                              >
                                +{rating}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#5e564a] leading-snug line-clamp-2">
                              {sk.desc}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Gear Tab: Focused Slot Dressing Table synced with Mannequin */}
                  <div className="border-2 border-[#191714] bg-[#f4ecda] overflow-hidden shadow-[3px_3px_0_rgba(25,23,20,0.18)]">
                    {/* 4-Slot Selector Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 bg-[#1a1612] border-b-2 border-[#8c2e26]">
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
                            className={`px-3 py-2.5 text-left border-r border-[#332b22] last:border-r-0 transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#8c2e26] text-[#faf3e3]'
                                : 'bg-[#1a1612] text-[#cfc5b2] hover:bg-[#272019]'
                            }`}
                          >
                            <div className="text-[10px] font-mono-num opacity-80">
                              {GEAR_SLOTS[slotId].label}
                            </div>
                            <div className="text-xs font-bold truncate mt-0.5">
                              {eq ? eq.name : '空槽位'}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Slot Showcase & Candidate Wardrobe */}
                    <div className="p-4 space-y-4">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <div className="text-[10px] font-mono-num text-[#8c2e26] font-bold">
                            当前检视槽位 · {selectedSlotMeta.label}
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
                        <p className="text-xs text-[#3f3a32] bg-[#ebe1cc] border border-[#bfb29b] p-3 leading-relaxed">
                          {selectedEquipped.desc}
                        </p>
                      )}

                      <div className="space-y-2">
                        <div className="text-xs font-bold text-[#191714] flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-[#8c2e26]" />
                          <span>该槽位已持有装备（{selectedCandidates.length} 件）</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {selectedCandidates.map((item) => {
                            const isWorn = item.id === selectedEquippedId;
                            return (
                              <div
                                key={item.id}
                                className={`p-3 border-2 flex flex-col justify-between gap-2 ${
                                  isWorn
                                    ? 'bg-[#1a1612] text-[#f5eedc] border-[#8c2e26]'
                                    : 'bg-[#fbf6ea] text-[#191714] border-[#8c8374]'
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
                  </div>

                  {/* Key Story Keepsakes Satchel */}
                  <div className="border-2 border-[#191714]/80 bg-[#ebe1cc] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#191714]">
                        关键剧情信物与行囊
                      </span>
                      <span className="text-[10px] font-mono-num text-[#686257]">
                        更多高阶装备可在「暗巷情报行」购入
                      </span>
                    </div>
                    {items.length > 0 ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {items.map((it) => (
                          <span
                            key={it}
                            className="px-2.5 py-1 text-xs font-bold bg-[#fbf6ea] border border-[#7a6f5e] text-[#191714]"
                          >
                            {it}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#686257]">尚未拾得额外剧情信物。</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Heraldic Four-Faction Tug-of-War Balance Scales */}
        {tab === 'factions' && (
          <div className="space-y-4">
            <p className="text-xs text-[#4c473e] leading-relaxed">
              你在「真相图谱」中锁定的每一份裁决、交出的证据与完成的追查，都会直接撬动雾钟镇四方势力的政治天平与对你态度。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WORLD_FACTIONS.map((fac) => {
                const score = factions[fac.id];
                const standing = getStandingLabel(score);
                const clamped = Math.max(-100, Math.min(100, score));
                const absHalfPct = Math.abs(clamped) / 2; // 0..50% from center fulcrum
                const isPos = clamped >= 0;

                return (
                  <article
                    key={fac.id}
                    className="border-2 border-[#191714] bg-[#f6efe0] shadow-[4px_4px_0_rgba(25,23,20,0.18)] overflow-hidden flex flex-col"
                  >
                    <div className="px-4 py-3 bg-[#1a1612] text-[#f5eedc] border-b-2 border-[#8c2e26] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 shrink-0 border border-[#c59b45]/60 flex items-center justify-center bg-[#251f19]"
                          style={{ color: fac.color }}
                        >
                          <Shield className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-display text-sm font-bold truncate">{fac.name}</h4>
                          <div className="text-[10px] font-mono-num text-[#b8ae99] truncate">
                            {fac.en}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-sm font-bold text-[#e5c176]">
                          {score > 0 ? `+${score}` : score}
                        </div>
                        <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold border border-[#c59b45]/70 text-[#f3d48a]">
                          {standing.label}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      {/* Center-Fulcrum Tug-of-War Scale (-100 .. 0 .. +100) */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono-num text-[#686257]">
                          <span>敌视 -100</span>
                          <span>中立支点</span>
                          <span>结盟 +100</span>
                        </div>
                        <div className="relative h-3 bg-[#dfd4be] border border-[#8c8374]">
                          <div
                            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-[#191714] z-20"
                            aria-hidden="true"
                          />
                          <div
                            className="absolute top-0 bottom-0 transition-all"
                            style={{
                              left: isPos ? '50%' : `${50 - absHalfPct}%`,
                              width: `${absHalfPct}%`,
                              backgroundColor: isPos ? fac.color : '#8c2e26',
                            }}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-[#433d35] leading-relaxed">{fac.desc}</p>
                    </div>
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

// --- 4. Clue & Gear Shop Modal (Candlelit Black-Market Curiosity Counter) ---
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

            <div className="bg-[#161310]/90 border-2 border-[#c59b45] px-4 py-2.5 text-right shadow-[3px_3px_0_#0d0b09]">
              <div className="text-[10px] font-mono-num text-[#c2b8a3]">随身钱袋余额</div>
              <div className="font-mono-num text-xl font-bold text-[#f3d48a] inline-flex items-center gap-1.5 mt-0.5">
                <CrpgCoinIcon className="w-5 h-5 text-[#d9b66c]" />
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
              黑市装备陈列柜 ({shopGear.filter((g) => !ownedGearIds.includes(g.id)).length} 件待售)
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
            <span>火漆密函情报 ({availableClues.length} 封可买断)</span>
          </button>
        </div>

        {tab === 'gear' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shopGear.map((item) => {
              const owned = ownedGearIds.includes(item.id);
              const canAfford = coins >= item.price;
              const bonusLabel = (Object.entries(item.bonuses) as [TraitId, number][])
                .map(([k, v]) => `${TRAITS[k].name} +${v}`)
                .join(' · ');
              return (
                <article
                  key={item.id}
                  className="border-2 border-[#191714] bg-[#f6efe0] shadow-[4px_4px_0_rgba(25,23,20,0.18)] flex flex-col justify-between overflow-hidden"
                >
                  {/* Dark Velvet Brass Showcase Header */}
                  <div className="px-4 py-3 bg-[#1a1612] text-[#f5eedc] border-b-2 border-[#c59b45]/60 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="font-display text-base font-bold text-[#f5eedc]">
                        {item.name}
                      </h4>
                      <span className="text-[10px] font-mono-num text-[#d9b66c] shrink-0">
                        {GEAR_SLOTS[item.slot].label}
                      </span>
                    </div>
                    <div className="text-xs font-mono-num font-bold text-[#98d6b3]">
                      {bonusLabel}
                      {item.tag ? ` · 标签「${item.tag}」` : ''}
                    </div>
                  </div>

                  {/* Provenance & Price Tag */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <p className="text-xs text-[#433d35] leading-relaxed">{item.desc}</p>
                    <div className="flex items-center justify-between pt-2.5 border-t border-dashed border-[#c2b59e]">
                      <span className="text-sm font-mono-num font-bold text-[#8c2e26] inline-flex items-center gap-1">
                        <CrpgCoinIcon className="w-4 h-4 text-[#9a6b1f]" />
                        <span>{item.price} 金币</span>
                      </span>
                      <button
                        type="button"
                        disabled={owned || !canAfford}
                        onClick={() => onBuyGear(item.id, item.price)}
                        className={`px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                          owned
                            ? 'bg-[#2b5941] text-[#f3ead8] cursor-default'
                            : 'bg-[#161310] text-[#f3ead8] hover:bg-[#8c2e26] disabled:opacity-40 disabled:cursor-not-allowed'
                        }`}
                      >
                        {owned ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>已收入行囊</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5 text-[#d9b66c]" />
                            <span>购入并穿戴</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : availableClues.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-[#a59b89] bg-[#efe6d2] text-sm text-[#544d42]">
            全部 {CLUES.length} 条雾钟档案情报已尽数收录，暗巷密函柜已售罄。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableClues.map((clue) => {
              const canAfford = coins >= clue.price;
              return (
                <article
                  key={clue.id}
                  className="border-2 border-[#191714] bg-[#efe3c8] shadow-[4px_4px_0_rgba(25,23,20,0.18)] flex flex-col justify-between overflow-hidden"
                >
                  {/* Crimson Wax-Sealed Envelope Flap Header */}
                  <div className="px-4 py-2.5 bg-[#e3d3b1] border-b-2 border-[#8c2e26]/55 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 shrink-0 rounded-full bg-[#8c2e26] border border-[#191714] text-[#f5eedc] font-mono-num text-[10px] font-bold flex items-center justify-center">
                        {clue.chapter + 1}
                      </span>
                      <h4 className="font-display text-sm font-bold text-[#191714] truncate">
                        {clue.name}
                      </h4>
                    </div>
                    <span className="text-[10px] font-mono-num font-bold text-[#6d221c] shrink-0">
                      {clue.category}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-[#f7f0e0]">
                    <p className="text-xs text-[#4a4236] leading-relaxed">
                      <strong className="text-[#191714]">密函来源：</strong>
                      {clue.source}（拆封后立即送入真相图谱供拼合推演）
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
                        className="px-3.5 py-1.5 text-xs font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-1.5"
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

// --- 4B. Multi-Slot Save & Load Modal (Physical Archive Filing Cabinet Drawers) ---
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
    maxWidthClass="max-w-3xl"
  >
    <div className="space-y-3.5">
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
          <div
            key={meta.id}
            className="border-2 border-[#191714] bg-[#211b15] p-2.5 shadow-[4px_4px_0_rgba(25,23,20,0.28)]"
          >
            {/* Brass Drawer Handle Bar */}
            <div className="flex items-center justify-between gap-2 px-2 pb-2 text-[10px] font-mono-num text-[#d9b66c]">
              <span className="tracking-widest uppercase">
                DRAWER 0{idx + 1} · {isAuto ? 'AUTO ARCHIVE' : 'MANUAL SEAL'}
              </span>
              <span
                className="w-16 h-1.5 border border-[#c59b45]/80 bg-[#3a2f22]"
                aria-hidden="true"
              />
              <span>{snap?.savedAt ? formatSavedTimestamp(snap.savedAt) : 'EMPTY'}</span>
            </div>

            {/* Inner Manila Index Card Face */}
            <div className="bg-[#f5eddb] border border-[#8c7d66] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 shrink-0 bg-[#1a1612] border border-[#c59b45]/60 flex items-center justify-center text-[#d9b66c]">
                  {snap ? (
                    <CrpgDistrictIcon mapId={snap.currentMap} className="w-5 h-5" />
                  ) : (
                    <Save className="w-4 h-4 opacity-50" />
                  )}
                </div>

                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display text-sm font-bold text-[#191714]">
                      {meta.label}
                    </span>
                    {snap && (
                      <span className="text-[11px] font-mono-num text-[#8c2e26] font-bold">
                        {CRPG_MAPS[snap.currentMap]?.name ?? snap.currentMap} · {clockText}
                      </span>
                    )}
                  </div>

                  {snap ? (
                    <div className="space-y-1.5">
                      <div className="font-mono-num text-[11px] text-[#544d42]">
                        线索 {snap.collectedClues.length}/{CLUES.length} · 已定真相 {verifiedCount}/
                        {CORE_TRUTH_NODES.length} · 持有 {snap.coins ?? 0} 金币
                      </div>
                      <div className="h-1.5 w-full max-w-xs bg-[#dfd3bb] overflow-hidden">
                        <div
                          className="h-full bg-[#2b5941]"
                          style={{ width: `${cluePct}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-[#7c7467] italic">
                      空白卷宗抽屉——点击右侧按钮随时封存当前夜色进度
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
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
          </div>
        );
      })}
    </div>
  </ModalShell>
);

// --- 5. Sewer Valve Puzzle Modal ---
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
      subtitle="按维修工刻在管壁上的顺序依次扳动三枚阀门，开启通往雾海码头的暗渠"
      icon={<Cog className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4 text-center">
        <p className="text-xs text-[#4c473e]">
          管壁旧刻痕：<strong>水滴 → 齿轮 → 月亮</strong>
        </p>

        <div className="flex items-center justify-center gap-3 py-2">
          {[
            { name: '齿轮', icon: Cog },
            { name: '月亮', icon: Moon },
            { name: '水滴', icon: Droplets },
          ].map(({ name, icon: Icon }) => (
            <button
              key={name}
              type="button"
              onClick={() => handlePress(name)}
              className="w-24 py-4 border-2 border-[#38352f] bg-[#f3ede0] hover:bg-[#d8cfbe] flex flex-col items-center gap-2 cursor-pointer"
            >
              <Icon className="w-6 h-6 text-[#7a2e29]" />
              <span className="text-xs font-bold text-[#24221d]">{name}</span>
            </button>
          ))}
        </div>

        <div className="text-xs font-mono-num text-[#5d564b]">
          当前顺序：{seq.length > 0 ? seq.join(' → ') : '尚未扳动'}
        </div>

        {error && <p className="text-xs text-[#7a2e29] bg-[#f8ecea] border border-[#d3a7a2] p-2">{error}</p>}
      </div>
    </ModalShell>
  );
};

// --- 6. Multi-Dimensional Archival Ending Dossier ---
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
      <div className="w-full max-w-4xl border-2 border-[#8c2e26] bg-[#161310] shadow-[8px_8px_0_#8c2e26] ring-1 ring-[#c59b45]/35 p-6 md:p-10 space-y-6 animate-fade-slide my-auto">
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
              <span aria-hidden="true">·</span>
              <span>档案 {collectedDossiersCount}/{DOSSIERS.length}</span>
              <span aria-hidden="true">·</span>
              <span>稳固联动 {ending.verifiedLinksCount}/{RELATION_LINKS.length}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#e2be70]">子真相 {ending.verifiedSubCount}/3</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#ef8e85]">延申真相 {ending.verifiedExtendedCount}/2</span>
            </div>
          </div>
        </div>

        <p className="text-sm md:text-base leading-8 text-[#e4dac3]">
          {ending.epilogue}
        </p>

        {/* Four Core Truths Verdict Recap */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CORE_TRUTH_NODES.map((node) => {
            const draft = truthDrafts[node.id];
            const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
            return (
              <div key={node.id} className="border-2 border-[#524a3e] bg-[#24201b] p-3 space-y-1">
                <div className="text-[11px] font-mono-num text-[#c59b45]">{node.caseCode}</div>
                <div className="text-xs font-bold text-[#f1e7d2]">{node.title}</div>
                <div className="text-xs text-[#e2be70] font-bold pt-1">
                  {target ? target.label : '未定论'}
                </div>
                <div className="text-[11px] text-[#c7bca7] leading-snug">
                  {target?.verdictTitle}
                </div>
              </div>
            );
          })}
        </div>

        {/* Distinct Recap of Discovered Sub-Truths & Extended New Truths */}
        {(verifiedSubNodes.length > 0 || verifiedExtNodes.length > 0) && (
          <div className="border-2 border-[#8c2e26]/70 bg-[#201c17] p-4 space-y-2.5">
            <div className="text-xs font-bold text-[#f1e7d2] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#c59b45]" />
              <span>交叉线索扩展卷宗 · 已核验的子真相与新增延申真相</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {verifiedSubNodes.map((node) => {
                const target = node.targets.find((t) => t.id === truthDrafts[node.id]?.verifiedTargetId);
                return (
                  <div key={node.id} className="border-2 border-[#8f6319] bg-[#2a2315] p-3 space-y-1">
                    <div className="text-[10px] font-mono-num text-[#e2be70] font-bold">
                      ↳ 子真相 · {node.caseCode}
                    </div>
                    <div className="text-xs font-bold text-[#f5eedc]">{node.title}</div>
                    <div className="text-xs text-[#e2be70] font-semibold">{target?.label}</div>
                    <div className="text-[11px] text-[#cfc2a8] leading-snug">{target?.verdictTitle}</div>
                  </div>
                );
              })}
              {verifiedExtNodes.map((node) => {
                const target = node.targets.find((t) => t.id === truthDrafts[node.id]?.verifiedTargetId);
                return (
                  <div key={node.id} className="border-2 border-[#8c2e26] bg-[#2d1715] p-3 space-y-1">
                    <div className="text-[10px] font-mono-num text-[#ef8e85] font-bold">
                      ✦ 新增延申真相 · {node.caseCode}
                    </div>
                    <div className="text-xs font-bold text-[#f5eedc]">{node.title}</div>
                    <div className="text-xs text-[#f29d96] font-semibold">{target?.label}</div>
                    <div className="text-[11px] text-[#e0c7c4] leading-snug">{target?.verdictTitle}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Four-Faction Final Balance */}
        {factions && (
          <div className="border-2 border-[#524a3e] bg-[#201c17] p-4 space-y-2.5">
            <div className="text-xs font-bold text-[#f1e7d2] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#c59b45]" />
              <span>雾钟镇四方阵营最终格局</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {WORLD_FACTIONS.map((fac) => {
                const val = factions[fac.id];
                const standing = getStandingLabel(val);
                return (
                  <div
                    key={fac.id}
                    className="border border-[#463f35] bg-[#161310] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#f3ede0] truncate">{fac.name}</span>
                      <span className="font-mono-num text-[11px] text-[#d9b66c]">
                        {val > 0 ? `+${val}` : val}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#b8ae99]">{standing.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Irreversible Red Check World Scars & Investigator Build */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="border-2 border-[#524a3e] bg-[#201c17] p-4 space-y-2">
            <div className="text-xs font-bold text-[#e5b96c] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>不可逆红检定留痕（{worldScars.length}）</span>
            </div>
            {worldScars.length === 0 ? (
              <p className="text-xs text-[#a99e8a] leading-relaxed">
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

          <div className="border-2 border-[#524a3e] bg-[#201c17] p-4 space-y-2">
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

        {/* Maintained Cross-Truth Links Recap */}
        <div className="border-2 border-[#524a3e] bg-[#201c17] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#b3a895]">
            <span className="font-bold text-[#f1e7d2] inline-flex items-center gap-1.5">
              <CrpgTruthWebIcon className="w-3.5 h-3.5 text-[#c59b45]" />
              <span>已维护的多真相联动图谱</span>
            </span>
            <span className="font-mono-num">
              稳固关系 {ending.verifiedLinksCount}/{RELATION_LINKS.length}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {RELATION_LINKS.map((link) => {
              const rel = relationDrafts[link.id];
              const bridgeName = rel.bridgeClueId !== null ? CLUE_MAP[rel.bridgeClueId]?.name : null;
              return (
                <div
                  key={link.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 border border-[#463f35] bg-[#161310]"
                >
                  <span className="text-[#d9d0bf]">
                    {link.title}
                    {rel.relationType ? `（${RELATION_TYPES[rel.relationType].label}）` : ''}
                  </span>
                  <span className="text-[11px] font-mono-num text-[#a39886]">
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
