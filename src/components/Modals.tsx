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
      className={`w-full ${maxWidthClass} max-h-[86vh] print-paper border-2 border-[#191714] shadow-[8px_8px_0_#191714] ring-1 ring-[#c59b45]/40 flex flex-col overflow-hidden animate-fade-slide`}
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

// --- 1. Tasks & Branch Quests Modal ---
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
      title="任务日志与分歧追踪"
      subtitle={`当前区划：${CRPG_MAPS[currentMap].name} · 已录核心 ${verifiedCoreCount}/${unlockedCoreNodes.length} · 交叉扩展 ${unlockedExpandedNodes.length} 项 · 闭环关联 ${consistentLinks}/${visibleLinkCount}`}
      icon={<CrpgQuestIcon className="w-5 h-5" />}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Divergent Branch Quests triggered by Truth Canvas */}
        <div className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-3">
          <div className="text-xs font-mono-num text-[#7a2e29] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>真相图谱锁定分歧 → 后续剧情任务</span>
          </div>
          <h3 className="text-base font-bold text-[#24221d]">已触发的分歧任务</h3>

          {activeBranchQuests.length === 0 ? (
            <div className="p-3.5 border border-dashed border-[#a59b89] bg-[#ebe4d5] text-xs text-[#5d564b] leading-relaxed">
              尚未锁定任何分歧任务。请先在地图中搜集资料与线索，打开「真相图谱」为触发的真相选定结论并核验——不同的锁定结论将直接开启不同的后续追查任务！
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeBranchQuests.map((q) => {
                const done = completedBranchKeys.has(q.completeByKey);
                const canTravel = unlockedMaps.has(q.targetMap);
                return (
                  <article
                    key={q.id}
                    className={`p-3 border space-y-1.5 ${
                      done
                        ? 'bg-[#edf3ee] border-[#2b5941]'
                        : 'bg-[#faf6ed] border-[#7a2e29]/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono-num text-[#7a2e29]">{q.tag}</span>
                      <span
                        className={`font-semibold ${
                          done ? 'text-[#2b5941]' : 'text-[#9a6b1f]'
                        }`}
                      >
                        {done ? '✓ 已完成' : '追查中'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[#24221d]">{q.title}</h4>
                    <p className="text-xs text-[#4c473e] leading-relaxed">{q.summary}</p>
                    <div className="pt-1.5 border-t border-[#d8cfbe] flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#24221d] font-medium">{q.objective}</span>
                      {!done && canTravel && currentMap !== q.targetMap && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onJumpToMap(q.targetMap);
                          }}
                          className="px-2 py-1 text-[11px] bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                        >
                          <Compass className="w-3 h-3" />
                          <span>前往地图</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Overall Investigation Progress */}
        <div className="border border-[#8c8374] bg-[#f3ede0] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="text-xs font-mono-num text-[#686257]">主线调查总览</div>
            <h3 className="text-base font-bold text-[#24221d]">已记入图谱的核心真相</h3>

            <div className="space-y-1.5">
              {unlockedCoreNodes.length === 0 ? (
                <div className="p-3 border border-dashed border-[#a59b89] bg-[#ebe4d5] text-xs text-[#5d564b] leading-relaxed">
                  尚未触发任何核心案卷。请先在院落勘查损毁的脚踏车，触发后将自动记入真相图谱。
                </div>
              ) : (
                unlockedCoreNodes.map((node) => {
                  const draft = truthDrafts[node.id];
                  const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                  return (
                    <div
                      key={node.id}
                      className={`px-3 py-2 border text-xs flex items-center justify-between gap-2 ${
                        draft.status === 'verified'
                          ? 'bg-[#e6f0e9] border-[#2b5941] text-[#1b3d2b]'
                          : 'bg-[#fbf6ea] border-[#5c5345] text-[#191714]'
                      }`}
                    >
                      <div>
                        <span className="font-mono-num mr-1.5">{node.caseCode}</span>
                        <span className="font-semibold">{node.title}</span>
                      </div>
                      <span className="text-[11px] shrink-0">
                        {draft.status === 'verified' && target
                          ? `已核验：${target.label}`
                          : '推演中'}
                      </span>
                    </div>
                  );
                })
              )}

              {unlockedExpandedNodes.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold">
                    交叉线索触发的扩展档案（子真相 / 新增真相）
                  </div>
                  {unlockedExpandedNodes.map((node) => {
                    const draft = truthDrafts[node.id];
                    const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                    const isSub = node.kind === 'sub';
                    return (
                      <div
                        key={node.id}
                        className={`px-3 py-2 border text-xs flex items-center justify-between gap-2 ${
                          isSub
                            ? 'bg-[#f3e6c5] border-[#8f6319] text-[#5c3c09]'
                            : 'bg-[#f8e7e4] border-[#8c2e26] text-[#6d1f18]'
                        }`}
                      >
                        <div className="truncate">
                          <span className="font-mono-num font-bold mr-1.5">
                            {isSub ? '↳ 子真相' : '✦ 新增真相'}
                          </span>
                          <span className="font-semibold">{node.title}</span>
                        </div>
                        <span className="text-[11px] shrink-0 font-semibold">
                          {draft.status === 'verified' && target ? `已核验：${target.label}` : '待填线索'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 text-xs font-mono-num">
              <div className="p-2.5 bg-[#ebe4d5] border border-[#a89e8c] flex items-center justify-between gap-2">
                <div>
                  <div className="text-[#686257] text-[11px]">收集资料</div>
                  <div className="text-sm font-bold text-[#24221d] mt-0.5">
                    {collectedDossiers.size}/{DOSSIERS.length} 份
                  </div>
                </div>
                <CrpgDossierIcon className="w-5 h-5 text-[#8c2e26]/80 shrink-0" />
              </div>
              <div className="p-2.5 bg-[#ebe4d5] border border-[#a89e8c] flex items-center justify-between gap-2">
                <div>
                  <div className="text-[#686257] text-[11px]">收录线索</div>
                  <div className="text-sm font-bold text-[#24221d] mt-0.5">
                    {collectedClues.size}/{CLUES.length} 条
                  </div>
                </div>
                <CrpgClueIcon className="w-5 h-5 text-[#8c2e26]/80 shrink-0" />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCanvas();
            }}
            className="w-full py-2.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <CrpgTruthWebIcon className="w-4 h-4" />
            <span>打开真相图谱维护真相与关联</span>
          </button>
        </div>
      </div>

      {/* Phase 3: World Echoes & Irreversible Scars */}
      <div className="mt-6 border border-[#8c8374] bg-[#f3ede0] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-mono-num text-[#686257]">WORLD ECHOES · 世界回响</div>
            <h3 className="text-base font-bold text-[#24221d]">
              真相图谱与高风险抉择对雾钟镇的实时改写
            </h3>
          </div>
          <span className="text-xs font-mono-num text-[#686257]">
            生效回响 {worldEchoes.length} 项
          </span>
        </div>

        {worldEchoes.length === 0 ? (
          <p className="text-xs text-[#5d564b] bg-[#ebe4d5] border border-dashed border-[#a59b89] p-3">
            当前世界局势尚未出现剧烈偏转。当你在「真相图谱」锁定路线/内鬼、闭环跨案关联，或触发不可逆红检定时，NPC 态度、街区通行方式与阵营局势将在此实时显现。
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {worldEchoes.map((echo) => (
              <article
                key={echo.id}
                className={`p-3 border text-xs space-y-1 ${
                  echo.tone === 'verdigris'
                    ? 'bg-[#edf3ee] border-[#2b5941]/70'
                    : echo.tone === 'crimson'
                    ? 'bg-[#f6eceb] border-[#8c2d27]/70'
                    : 'bg-[#faf4e8] border-[#a87c32]/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#24221d]">{echo.title}</span>
                  <span className="text-[11px] font-mono-num text-[#686257] shrink-0">
                    {echo.sourceLabel}
                  </span>
                </div>
                <p className="text-[#4c473e] leading-relaxed">{echo.effectText}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
};

// --- 2. People Dossier & Cross-District Nocturnal Schedule Tracker ---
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
      title="人物卷宗与全城夜间日程表"
      subtitle={`当前时段：${currentPhaseDef.label}（${currentPhaseDef.rangeLabel}）· 涉案人物会随夜色跨街区迁徙与巡行`}
      icon={<CrpgRosterIcon className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Segmented Switcher + Interactive 4-Phase Time Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#bfb5a3] pb-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playClick(520);
                setTab('schedule');
              }}
              className={`px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                tab === 'schedule'
                  ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                  : 'bg-[#f3ead8] text-[#433d35] border-[#8c8374] hover:border-[#191714] hover:bg-[#e5dac2]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#c59b45]" />
              <span>全城夜间日程表 ({SCHEDULED_NPC_META.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClick(520);
                setTab('dossier');
              }}
              className={`px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                tab === 'dossier'
                  ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                  : 'bg-[#f3ead8] text-[#433d35] border-[#8c8374] hover:border-[#191714] hover:bg-[#e5dac2]'
              }`}
            >
              <CrpgRosterIcon className="w-3.5 h-3.5" />
              <span>已遇人物卷宗 ({entries.length})</span>
            </button>
          </div>

          {/* 4-Phase Jump Bar */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-[#686257] inline-flex items-center gap-1 mr-1">
              <CrpgPhaseIcon phase={timePhase} className="w-3.5 h-3.5 text-[#8c2e26]" />
              <span>静候至时段：</span>
            </span>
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
                      onJumpToPhase(pid);
                    }
                  }}
                  className={`px-2.5 py-1 text-[11px] font-bold border transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                    active
                      ? 'bg-[#8c2e26] text-[#f3ead8] border-[#191714] cursor-default'
                      : 'bg-[#f3ead8] text-[#24221d] border-[#8c8374] hover:border-[#191714] hover:bg-[#dfd5c1] cursor-pointer'
                  }`}
                >
                  <CrpgPhaseIcon phase={pid} className="w-3 h-3" />
                  <span>{pDef.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: Live Cross-District NPC Schedule Tracker */}
        {tab === 'schedule' && (
          <div className="space-y-3">
            <p className="text-xs text-[#575045] leading-relaxed">
              注：涉案人物仅会迁徙至你已解锁的街区，未解锁目标街区前将暂留原驻地以防卡关。点击上方时段按钮可直接静候至目标时辰蹲守现行。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                    className={`border p-3.5 flex flex-col gap-2.5 ${
                      live.isVisiting
                        ? 'border-[#2b5941] bg-[#edf3ee]'
                        : isHere
                        ? 'border-[#7a2e29] bg-[#f7f1e5]'
                        : 'border-[#8c8374] bg-[#f3ede0]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <PortraitFrame portrait={portrait} sizeClass="w-13 h-[68px]" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-[#24221d]">{npc.npcName}</h3>
                          <div className="flex items-center gap-1.5 text-[11px] font-mono-num">
                            {att && (
                              <span
                                className="font-semibold"
                                style={{
                                  color:
                                    att.level === 'hostile'
                                      ? '#8c2d27'
                                      : att.level === 'allied'
                                      ? '#2b5941'
                                      : '#5e564a',
                                }}
                              >
                                {att.label}
                              </span>
                            )}
                            {live.isVisiting && (
                              <span className="px-1.5 py-0.5 bg-[#2b5941] text-[#f3ede0] text-[10px]">
                                跨区现身
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-xs text-[#24221d] flex items-center gap-1.5 flex-wrap">
                          <CrpgDistrictIcon mapId={live.activeMap} className="w-3.5 h-3.5 text-[#8c2e26] shrink-0" />
                          <span className="font-semibold">
                            当前：{DISTRICT_SHORT_LABEL[live.activeMap]}
                          </span>
                          {isHere && (
                            <span className="text-[11px] text-[#7a2e29] font-semibold">（同街区）</span>
                          )}
                          {!unlockedMaps.has(live.activeMap) && (
                            <span className="text-[11px] text-[#787063]">（街区未解锁）</span>
                          )}
                        </div>

                        <p className="text-[11px] text-[#4c473e] leading-snug">
                          {live.statusNote ?? '按夜间节律巡行中'}
                        </p>
                      </div>
                    </div>

                    {/* 4-Phase Schedule Grid */}
                    <div className="grid grid-cols-4 gap-1 border-t border-[#d5ccb9] pt-2 text-[11px]">
                      {TIME_PHASE_ORDER.map((pid) => {
                        const slot = slots?.[pid];
                        const isCur = pid === timePhase;
                        const dest = slot?.mapId ?? npc.homeMap;
                        const isAway = dest !== npc.homeMap;
                        return (
                          <div
                            key={pid}
                            className={`px-1.5 py-1 border ${
                              isCur
                                ? 'bg-[#24221d] text-[#f3ede0] border-[#24221d]'
                                : isAway
                                ? 'bg-[#e6efe9] text-[#234734] border-[#8cb09c]'
                                : 'bg-[#ebe4d5] text-[#4c473e] border-[#cfc5b2]'
                            }`}
                          >
                            <div className="text-[10px] opacity-80">{TIME_PHASES[pid].label}</div>
                            <div className="font-semibold truncate">
                              {DISTRICT_SHORT_LABEL[dest]}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                      <span className="text-[#686257] leading-snug">{npc.scheduleHint}</span>
                      {canTravel && (
                        <button
                          type="button"
                          onClick={() => {
                            playClick(580);
                            onJumpToMap?.(live.activeMap);
                            onClose();
                          }}
                          className="px-2.5 py-1 bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          前往所在街区
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Encountered People Dossier with Oil-Painting Portraits */}
        {tab === 'dossier' &&
          (entries.length === 0 ? (
            <p className="text-sm text-[#686257] py-10 text-center">
              尚未收录任何人物证词。请在等距地图中走近人物并展开对话。
            </p>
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
                    className="border border-[#8c8374] bg-[#f3ede0] p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-3">
                      <PortraitFrame portrait={portrait} sizeClass="w-12 h-16" />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#24221d] truncate">{name}</h3>
                        <p className="text-[11px] text-[#686257] mt-0.5">雾钟镇涉案人物</p>
                      </div>
                    </div>
                    <p className="text-xs text-[#4c473e] leading-relaxed">
                      <strong className="text-[#24221d]">简介：</strong>
                      {meta.intro}
                    </p>
                    <p className="text-xs text-[#4c473e] leading-relaxed">
                      <strong className="text-[#24221d]">背景：</strong>
                      {meta.past}
                    </p>
                    <p className="text-xs text-[#686257] leading-relaxed border-t border-[#d5ccb9] pt-1.5">
                      <strong className="text-[#7a2e29]">最近交锋：</strong>
                      {recent}
                    </p>
                  </article>
                );
              })}
            </div>
          ))}
      </div>
    </ModalShell>
  );
};

// --- 3. Full CRPG Character Sheet Modal (Traits, Skills, Gear Slots, Thoughts, 4 Factions) ---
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
  const { effective, gearBonus, thoughtBonus, activeTags } = computeEffectiveTraits(
    traits,
    equippedGear,
    activeThoughts
  );

  return (
    <ModalShell
      title="调查员角色卡"
      subtitle={`特质构筑 · 衍生技能 · 随身装备加成 · 四方阵营声望（持有 ${coins} 金币）`}
      icon={<CrpgCharacterIcon className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Protagonist Oil-Painting Dossier Header */}
        <div className="flex items-center gap-4 border-2 border-[#191714]/80 bg-[#f4ecda] p-3.5 shadow-[3px_3px_0_rgba(25,23,20,0.18)]">
          <PortraitFrame portrait={PROTAGONIST_PORTRAIT} sizeClass="w-16 h-[86px]" />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-display text-lg font-bold text-[#24221d]">
                无名调查员 · 雾钟档案持卷人
              </h3>
              <span className="font-mono-num text-xs font-bold text-[#8c2e26] inline-flex items-center gap-1.5">
                <CrpgCoinIcon className="w-3.5 h-3.5 text-[#9a6b1f]" />
                <span>持有 {coins} 金币 · 可用特质点 {traitPoints}</span>
              </span>
            </div>
            <p className="text-xs text-[#4c473e] leading-relaxed">
              穿戴不同夜间装备与内化思维信条，不仅会实时放大你的 2d6 检定加成，还会赋予你在对话中免检定破局的专属标签。
            </p>
            <div className="text-[11px] font-mono-num text-[#686257]">
              生效对话标签：{activeTags.length > 0 ? activeTags.join(' · ') : '暂无（可在装备与行囊中穿戴）'}
            </div>
          </div>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#bfb5a3] pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'traits', label: '特质与衍生技能', icon: <CrpgTraitIcon trait="doubt" className="w-3.5 h-3.5" /> },
                { id: 'gear', label: `装备与行囊 (${ownedGearIds.length})`, icon: <CrpgSatchelIcon className="w-3.5 h-3.5" /> },
                { id: 'factions', label: '四方阵营声望', icon: <Shield className="w-3.5 h-3.5" /> },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playClick(520);
                  setTab(t.id);
                }}
                className={`px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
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

          <div className="text-xs font-mono-num text-[#686257] flex items-center gap-2 whitespace-nowrap">
            <span>可分配特质点 {traitPoints}</span>
            <span aria-hidden="true">·</span>
            <span>生效标签 {activeTags.length > 0 ? activeTags.join(' / ') : '无'}</span>
          </div>
        </div>

        {/* TAB 1: Traits, 8 Derived Skills & Thought Cabinet */}
        {tab === 'traits' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(TRAITS) as TraitId[]).map((tid) => {
                const def = TRAITS[tid];
                const baseVal = traits[tid];
                const bonus = gearBonus[tid] + thoughtBonus[tid];
                const total = effective[tid];
                return (
                  <div key={tid} className="border border-[#8c8374] bg-[#f3ede0] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5">
                        <span style={{ color: def.color }}>
                          <CrpgTraitIcon trait={tid} className="w-4 h-4 shrink-0" />
                        </span>
                        <span className="text-sm font-bold" style={{ color: def.color }}>
                          {def.name}
                        </span>
                        <span className="ml-1 text-[10px] font-mono-num text-[#686257]">
                          {def.en}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-sm font-bold text-[#24221d]">
                          总值 {total}
                          {bonus > 0 && (
                            <span className="text-xs text-[#2b5941] ml-1">
                              ({baseVal}+{bonus})
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          disabled={traitPoints <= 0 || baseVal >= 6}
                          onClick={() => onUpgradeTrait(tid)}
                          className="p-1 bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          title={`提升基础${def.name}`}
                          aria-label={`提升基础${def.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#4c473e] leading-relaxed">{def.desc}</p>
                    <div className="flex gap-1 pt-0.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((pip) => (
                        <span
                          key={pip}
                          className={`h-1.5 flex-1 ${
                            pip <= baseVal
                              ? 'bg-[#24221d]'
                              : pip <= total
                              ? 'bg-[#2b5941]'
                              : 'bg-[#d2c9b9]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 8 Derived Detective Skills */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#24221d]">
                八项衍生侦探技能（由核心特质、装备与思维内化共同驱动）
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {DERIVED_SKILLS.map((sk) => {
                  const pDef = TRAITS[sk.parentTrait];
                  const rating = effective[sk.parentTrait];
                  return (
                    <div
                      key={sk.id}
                      className="p-2.5 border border-[#bdb3a1] bg-[#f5efe2] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[#24221d]">{sk.name}</span>
                        <span
                          className="font-mono-num text-xs font-bold"
                          style={{ color: pDef.color }}
                        >
                          +{rating}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5c564b] leading-snug">{sk.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Thought Doctrines (2 active slots) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#24221d]">
                  思维内化槽位（最多同时激活 2 项调查信条，已选 {activeThoughts.length}/2）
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
                      className={`text-left p-3 border transition-colors cursor-pointer space-y-1 ${
                        isActive
                          ? 'bg-[#24221d] text-[#f3ede0] border-[#7a2e29]'
                          : 'bg-[#f3ede0] text-[#24221d] border-[#8c8374] hover:bg-[#e5ddc9]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold">{th.name}</span>
                        <span
                          className={`font-mono-num text-[11px] ${
                            isActive ? 'text-[#e5b96c]' : 'text-[#2b5941]'
                          }`}
                        >
                          {bonusText} · {isActive ? '已内化' : '点击启用'}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] leading-relaxed ${
                          isActive ? 'text-[#cfc6b4]' : 'text-[#5c564b]'
                        }`}
                      >
                        {th.motto}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: 4 Equipment Slots & Inventory */}
        {tab === 'gear' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(GEAR_SLOTS) as GearSlotId[]).map((slotId) => {
                const slotMeta = GEAR_SLOTS[slotId];
                const equippedId = equippedGear[slotId];
                const equipped = equippedId ? GEAR_MAP[equippedId] : null;
                const candidates = ownedGearIds
                  .map((id) => GEAR_MAP[id])
                  .filter((g): g is NonNullable<typeof g> => Boolean(g && g.slot === slotId));

                return (
                  <div
                    key={slotId}
                    className="border border-[#8c8374] bg-[#f3ede0] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#24221d] flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-[#7a2e29]" />
                        {slotMeta.label}
                      </span>
                      <span className="text-[11px] text-[#686257]">{slotMeta.hint}</span>
                    </div>

                    {equipped ? (
                      <div className="p-2.5 bg-[#ebe3d2] border border-[#bdb3a1] space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#24221d]">{equipped.name}</span>
                          <span className="font-mono-num text-[11px] text-[#2b5941] font-semibold">
                            {(Object.entries(equipped.bonuses) as [TraitId, number][])
                              .map(([k, v]) => `${TRAITS[k].name} +${v}`)
                              .join(' · ')}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#544e44] leading-snug">{equipped.desc}</p>
                        {equipped.tag && (
                          <div className="text-[11px] text-[#7a2e29]">
                            身份标签：{equipped.tag}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-2.5 border border-dashed border-[#a59b89] text-xs text-[#686257]">
                        空槽位
                      </div>
                    )}

                    {/* Swap among owned items for this slot */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {candidates.map((item) => {
                        const active = item.id === equippedId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onEquipGear(slotId, active ? null : item.id)}
                            className={`px-2 py-1 text-[11px] border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#24221d] text-[#f3ede0] border-[#24221d]'
                                : 'bg-[#faf6ed] text-[#24221d] border-[#8c8374] hover:bg-[#e5ddc9]'
                            }`}
                          >
                            {active ? `卸下 ${item.name}` : `装备 ${item.name}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-1.5">
              <div className="text-xs font-bold text-[#24221d]">关键剧情信物与行囊</div>
              <p className="text-xs text-[#4c473e]">
                {items.length > 0 ? items.join(' · ') : '暂无额外剧情信物'}
              </p>
              <p className="text-[11px] text-[#686257]">
                更多高阶外套、勘验工具与体制信物可在底部「情报与装备行」用金币购入。
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: Four-Faction Reputation Matrix */}
        {tab === 'factions' && (
          <div className="space-y-4">
            <p className="text-xs text-[#4c473e] leading-relaxed">
              你在「真相图谱」中锁定的每一份裁决与完成的分歧任务，都会实时撬动雾钟镇四方势力的态度与天平。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {WORLD_FACTIONS.map((fac) => {
                const score = factions[fac.id];
                const standing = getStandingLabel(score);
                const pct = Math.max(0, Math.min(100, ((score + 100) / 200) * 100));
                return (
                  <div
                    key={fac.id}
                    className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#24221d] flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5" style={{ color: fac.color }} />
                          <span>{fac.name}</span>
                        </div>
                        <div className="text-[10px] font-mono-num text-[#686257] mt-0.5">
                          {fac.en}
                        </div>
                      </div>
                      <div className="text-right font-mono-num">
                        <div className="text-sm font-bold text-[#24221d]">
                          {score > 0 ? `+${score}` : score}
                        </div>
                        <div className="text-[11px] font-semibold text-[#7a2e29]">
                          立场：{standing.label}
                        </div>
                      </div>
                    </div>

                    {/* -100 to +100 alignment gauge */}
                    <div className="relative h-2 bg-[#d5ccb9] overflow-hidden">
                      <div
                        className="absolute top-0 bottom-0 left-1/2 w-px bg-[#686257]/60 z-10"
                        aria-hidden="true"
                      />
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: fac.color,
                        }}
                      />
                    </div>

                    <p className="text-xs text-[#4c473e] leading-relaxed">{fac.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};

// --- 4. Clue & Gear Shop Modal ---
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
      title="暗巷情报行与装备铺"
      subtitle={`持有金币：${coins} · 购置夜间装备提升 2d6 检定成功率，或买断遗漏情报线索`}
      icon={<CrpgSatchelIcon className="w-5 h-5" />}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#bfb5a3] pb-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playClick(520);
                setTab('gear');
              }}
              className={`px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                tab === 'gear'
                  ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                  : 'bg-[#f3ead8] text-[#433d35] border-[#8c8374] hover:border-[#191714] hover:bg-[#e5dac2]'
              }`}
            >
              <CrpgSatchelIcon className="w-3.5 h-3.5" />
              <span>夜间装备 ({shopGear.filter((g) => !ownedGearIds.includes(g.id)).length} 件待购)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClick(520);
                setTab('clues');
              }}
              className={`px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                tab === 'clues'
                  ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                  : 'bg-[#f3ead8] text-[#433d35] border-[#8c8374] hover:border-[#191714] hover:bg-[#e5dac2]'
              }`}
            >
              <CrpgClueIcon className="w-3.5 h-3.5" />
              <span>情报线索 ({availableClues.length} 条可买断)</span>
            </button>
          </div>

          <span className="font-mono-num text-xs font-bold text-[#8c2e26] inline-flex items-center gap-1.5 shrink-0">
            <CrpgCoinIcon className="w-4 h-4 text-[#9a6b1f]" />
            <span>持有 {coins} 金币</span>
          </span>
        </div>

        {tab === 'gear' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {shopGear.map((item) => {
              const owned = ownedGearIds.includes(item.id);
              const canAfford = coins >= item.price;
              const bonusLabel = (Object.entries(item.bonuses) as [TraitId, number][])
                .map(([k, v]) => `${TRAITS[k].name} +${v}`)
                .join(' · ');
              return (
                <div
                  key={item.id}
                  className="p-3.5 border border-[#8c8374] bg-[#f3ede0] flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#24221d]">{item.name}</h3>
                      <span className="text-[11px] text-[#686257]">
                        {GEAR_SLOTS[item.slot].label}
                      </span>
                    </div>
                    <div className="text-xs font-mono-num font-semibold text-[#2b5941]">
                      {bonusLabel}
                      {item.tag ? ` · 标签「${item.tag}」` : ''}
                    </div>
                    <p className="text-xs text-[#4c473e] leading-relaxed">{item.desc}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#d5ccb9]">
                    <span className="text-xs font-mono-num font-semibold text-[#7a2e29]">
                      {item.price} 金币
                    </span>
                    <button
                      type="button"
                      disabled={owned || !canAfford}
                      onClick={() => onBuyGear(item.id, item.price)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-1"
                    >
                      {owned ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>已收入行囊</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3 h-3" />
                          <span>购入并装备</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : availableClues.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-[#a59b89] bg-[#f3ede0]/60 text-sm text-[#5d564b]">
            全部 {CLUES.length} 条雾钟档案线索已尽数收录！
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {availableClues.map((clue) => {
              const canAfford = coins >= clue.price;
              return (
                <div
                  key={clue.id}
                  className="p-3.5 border border-[#8c8374] bg-[#f3ede0] flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#24221d]">{clue.name}</h3>
                      <span className="text-[11px] text-[#686257]">
                        第 {clue.chapter + 1} 卷 · {clue.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#4c473e] mt-1 leading-relaxed">
                      来源：{clue.source}（买断后即可在真相图谱中直接选用）
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#d5ccb9]">
                    <span className="text-xs font-mono-num font-semibold text-[#7a2e29]">
                      {clue.price} 金币
                    </span>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyClue(clue.id, clue.price)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <ShoppingBag className="w-3 h-3" />
                      <span>买断情报</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};

// --- 4B. Multi-Slot Save & Load Modal (1 Auto + 3 Manual Slots) ---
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
    title="档案存读档"
    subtitle="本地多槽位归档（1 个自动档 + 3 个手动档，支持静态页面离线持久保存）"
    icon={<Save className="w-5 h-5" />}
    onClose={onClose}
    maxWidthClass="max-w-2xl"
  >
    <div className="space-y-3">
      {SAVE_SLOT_META.map((meta) => {
        const snap = slots[meta.id];
        const isAuto = meta.id === 'auto';
        const verifiedCount = snap
          ? CORE_TRUTH_NODES.filter((n) => snap.truthDrafts?.[n.id]?.status === 'verified').length
          : 0;
        const clockText = snap ? formatNocturnalClock(snap.day ?? 1, snap.minutes ?? 1140).fullLabel : '';

        return (
          <div
            key={meta.id}
            className="border border-[#8c8374] bg-[#f3ede0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-sm text-[#24221d]">{meta.label}</span>
                {snap?.savedAt && (
                  <span className="font-mono-num text-[11px] text-[#686257]">
                    · {formatSavedTimestamp(snap.savedAt)}
                  </span>
                )}
              </div>
              {snap ? (
                <div className="text-xs text-[#4c473e] space-y-0.5">
                  <div className="font-medium text-[#24221d]">
                    {CRPG_MAPS[snap.currentMap]?.name ?? snap.currentMap} · {clockText}
                  </div>
                  <div className="font-mono-num text-[11px] text-[#686257]">
                    线索 {snap.collectedClues.length}/{CLUES.length} · 已核验真相 {verifiedCount}/{CORE_TRUTH_NODES.length} · 金币{' '}
                    {snap.coins ?? 0}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#7c7467]">空案卷槽位</div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              {!isAuto && canSaveCurrent && (
                <button
                  type="button"
                  onClick={() => onSaveToSlot(meta.id)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Save className="w-3 h-3" />
                  <span>{snap ? '覆盖存档' : '写入存档'}</span>
                </button>
              )}

              {snap && (
                <button
                  type="button"
                  onClick={() => onLoadFromSlot(meta.id)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#7a2e29] text-[#f5efe2] hover:bg-[#61231f] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Upload className="w-3 h-3" />
                  <span>读取</span>
                </button>
              )}

              {snap && (
                <button
                  type="button"
                  onClick={() => onDeleteSlot(meta.id)}
                  className="p-1.5 text-xs bg-[#ebe3d2] border border-[#a59b89] text-[#686257] hover:text-[#7a2e29] hover:border-[#7a2e29] transition-colors cursor-pointer"
                  title="清空该存档槽"
                  aria-label={`清空${meta.label}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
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
