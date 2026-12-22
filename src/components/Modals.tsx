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
  RotateCcw,
  Save,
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
  CrpgTruthWebIcon,
} from './CrpgIcons';
import {
  BRANCH_QUESTS,
  CRPG_MAPS,
  DOSSIERS,
  type MapId,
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
  GEAR_ITEMS,
  GEAR_MAP,
  GEAR_SLOTS,
  SAVE_SLOT_META,
  computeActiveGearTags,
  formatSavedTimestamp,
  type EquippedGearMap,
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
      <div className="p-6 sm:p-7 overflow-y-auto flex-1">{children}</div>
    </section>
  </div>
);

// --- 1. Tasks & Branch Quests Modal (High-Contrast Active vs. Archived Broadsheet Tracker) ---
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
  const [activeTab, setActiveTab] = useState<'quests' | 'truths' | 'echoes'>('quests');
  const [expandedQuestId, setExpandedQuestId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState<boolean>(true);

  const verifiedTargetIds = new Set(
    Object.values(truthDrafts)
      .filter((d) => d.status === 'verified' && d.verifiedTargetId)
      .map((d) => d.verifiedTargetId as string)
  );

  const activeBranchQuests = BRANCH_QUESTS.filter((q) => verifiedTargetIds.has(q.triggerTargetId));
  const pendingQuests = activeBranchQuests.filter((q) => !completedBranchKeys.has(q.completeByKey));
  const doneQuests = activeBranchQuests.filter((q) => completedBranchKeys.has(q.completeByKey));
  const focalQuest = pendingQuests[0] ?? null;
  const secondaryPendingQuests = pendingQuests.slice(1);

  const activeCoreNodes = CORE_TRUTH_NODES.map((node, idx) => ({ node, idx })).filter(
    ({ node }) => unlockedTruths.has(node.id) && truthDrafts[node.id]?.status !== 'verified'
  );
  const resolvedCoreNodes = CORE_TRUTH_NODES.map((node, idx) => ({ node, idx })).filter(
    ({ node }) => unlockedTruths.has(node.id) && truthDrafts[node.id]?.status === 'verified'
  );
  const lockedCoreNodes = CORE_TRUTH_NODES.map((node, idx) => ({ node, idx })).filter(
    ({ node }) => !unlockedTruths.has(node.id)
  );

  const verifiedCoreCount = resolvedCoreNodes.length;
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

  const metrics = [
    { label: '定论', value: verifiedCoreCount, total: CORE_TRUTH_NODES.length, barClass: 'bg-[#8c2e26]' },
    { label: '闭环', value: consistentLinks, total: visibleLinkCount, barClass: 'bg-[#8c2e26]' },
    { label: '档案', value: collectedDossiers.size, total: DOSSIERS.length, barClass: 'bg-[#9a6b1f]' },
    { label: '线索', value: collectedClues.size, total: CLUES.length, barClass: 'bg-[#234d37]' },
  ];

  const handleOpenCanvas = () => {
    playClick(560);
    onClose();
    onOpenCanvas();
  };

  const handleJumpDistrict = (targetMap: MapId) => {
    playClick(560);
    onClose();
    onJumpToMap(targetMap);
  };

  const renderDistrictAction = (targetMap: MapId, darkSurface = false) => {
    if (currentMap === targetMap) {
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
            darkSurface
              ? 'border border-[#7bc29a]/45 bg-[#234d37]/40 text-[#b7e4c9]'
              : 'border border-[#234d37]/35 bg-[#e6efe7] text-[#234d37]'
          }`}
        >
          <Check className="w-3 h-3" />
          已在本地
        </span>
      );
    }
    if (unlockedMaps.has(targetMap)) {
      return (
        <button
          type="button"
          onClick={() => handleJumpDistrict(targetMap)}
          className={`px-3 py-1.5 text-xs font-bold tracking-[0.06em] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            darkSurface
              ? 'bg-[#8c2e26] text-[#faf3e3] border border-[#e5c176]/60 hover:bg-[#a6372e]'
              : 'bg-[#191612] text-[#f5eedc] hover:bg-[#8c2e26]'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-[#dfb868]" />
          <span>前往{DISTRICT_SHORT_LABEL[targetMap]}</span>
        </button>
      );
    }
    return (
      <span
        className={`text-[11px] whitespace-nowrap ${
          darkSurface ? 'text-[#9e9482]' : 'text-[#8a7e6b]'
        }`}
      >
        街区未解锁
      </span>
    );
  };

  return (
    <ModalShell
      title="案件追踪"
      subtitle={CRPG_MAPS[currentMap].name}
      icon={<CrpgQuestIcon className="w-4 h-4" />}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Compact Inline Progress + Primary Action */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3.5 border-b border-[#191612]/20">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {metrics.map((m) => {
              const pct = m.total > 0 ? Math.min(100, Math.round((m.value / m.total) * 100)) : 0;
              return (
                <div key={m.label} className="min-w-[54px] space-y-1">
                  <div className="flex items-baseline gap-1.5 text-xs">
                    <span className="text-[#6d6354]">{m.label}</span>
                    <span className="font-mono-num font-bold text-[#191612] tabular-nums">
                      {m.value}/{m.total}
                    </span>
                  </div>
                  <div className="h-[2px] w-full bg-[#191612]/12 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${m.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleOpenCanvas}
            className="px-3.5 py-1.5 text-xs font-bold tracking-[0.08em] vermilion-ribbon hover:brightness-110 transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CrpgTruthWebIcon className="w-3.5 h-3.5" />
            <span>真相图谱</span>
          </button>
        </div>

        {/* Clean 3-Tab Underline Switcher */}
        <nav aria-label="案件追踪分页" className="flex items-center gap-7 border-b border-[#191612]/22">
          {(
            [
              { id: 'quests', label: '追查任务', count: pendingQuests.length },
              { id: 'truths', label: '卷宗进度', count: `${verifiedCoreCount}/${CORE_TRUTH_NODES.length}` },
              { id: 'echoes', label: '局势简讯', count: worldEchoes.length },
            ] as const
          ).map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playClick(500);
                  setActiveTab(t.id);
                }}
                className={`pb-2.5 text-xs font-bold tracking-[0.08em] border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-baseline gap-1.5 cursor-pointer ${
                  isActive
                    ? 'border-[#8c2e26] text-[#191612]'
                    : 'border-transparent text-[#726858] hover:text-[#191612]'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`text-[10px] font-mono-num tabular-nums ${
                    isActive ? 'text-[#8c2e26]' : 'text-[#968a77]'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* TAB 1: Active Spotlight + Secondary Pending + Quiet Archived Ledger */}
        {activeTab === 'quests' && (
          <div className="space-y-6">
            {/* Active Tracked Section */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-[11px] font-bold tracking-[0.12em] text-[#8c2e26]">
                  当前追踪
                </h3>
                <span className="text-[11px] font-mono-num text-[#6d6354] tabular-nums">
                  {pendingQuests.length} 项待办
                </span>
              </div>

              {focalQuest ? (
                <>
                  {/* Primary Focal Quest — High-Contrast Obsidian Card */}
                  {(() => {
                    const isOpen = expandedQuestId === focalQuest.id;
                    const rewardClue =
                      focalQuest.rewardClueId !== undefined
                        ? CLUE_MAP[focalQuest.rewardClueId]
                        : null;
                    return (
                      <article className="bg-[#191612] text-[#f5eedc] border border-[#c59b45]/45 border-l-[4px] border-l-[#c43e31] p-5 shadow-[0_6px_18px_rgba(20,16,12,0.16)] space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                              <h4 className="font-display text-[17px] font-bold text-[#faf3e3] tracking-[0.04em]">
                                {focalQuest.title}
                              </h4>
                              <span className="text-[11px] text-[#c4b79e]">{focalQuest.tag}</span>
                            </div>
                            <p className="text-[13.5px] text-[#eae1cd] leading-[1.65]">
                              {focalQuest.objective}
                            </p>
                          </div>
                          <div className="shrink-0 sm:self-center">
                            {renderDistrictAction(focalQuest.targetMap, true)}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pt-2.5 border-t border-[#f5eedc]/12 text-[11px] font-mono-num">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#d5c9b0]">
                            <span className="inline-flex items-center gap-1">
                              <CrpgDistrictIcon mapId={focalQuest.targetMap} className="w-3 h-3 text-[#dfb868]" />
                              {DISTRICT_SHORT_LABEL[focalQuest.targetMap]}
                            </span>
                            <span className="text-[#e6c478]">+{focalQuest.rewardCoins} 金币</span>
                            {rewardClue && (
                              <span className="text-[#92d1ad]">线索：{rewardClue.name}</span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              playClick(450);
                              setExpandedQuestId(isOpen ? null : focalQuest.id);
                            }}
                            className="inline-flex items-center gap-0.5 text-[#c4b79e] hover:text-[#faf3e3] cursor-pointer"
                          >
                            <span>{isOpen ? '收起背景' : '背景摘要'}</span>
                            {isOpen ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>

                        {isOpen && (
                          <p className="text-xs text-[#d6ccb8] leading-[1.8] pt-1">
                            {focalQuest.summary}
                          </p>
                        )}
                      </article>
                    );
                  })()}

                  {/* Additional Pending Quests — Clean High-Contrast Ivory Rows */}
                  {secondaryPendingQuests.length > 0 && (
                    <div className="space-y-2">
                      {secondaryPendingQuests.map((q) => {
                        const isOpen = expandedQuestId === q.id;
                        const rewardClue =
                          q.rewardClueId !== undefined ? CLUE_MAP[q.rewardClueId] : null;
                        return (
                          <article
                            key={q.id}
                            className="border border-[#191612]/22 border-l-[3px] border-l-[#8c2e26] bg-[#faf4e8] px-4 py-3.5 space-y-2"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-baseline gap-x-2">
                                  <h4 className="font-display text-[15px] font-bold text-[#191612]">
                                    {q.title}
                                  </h4>
                                  <span className="text-[11px] text-[#756956]">{q.tag}</span>
                                </div>
                                <p className="text-[13px] text-[#2b251e] leading-[1.6]">
                                  {q.objective}
                                </p>
                              </div>
                              <div className="shrink-0">{renderDistrictAction(q.targetMap, false)}</div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono-num text-[#655b4c]">
                              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                                <span>{DISTRICT_SHORT_LABEL[q.targetMap]}</span>
                                <span className="text-[#8a5d14]">+{q.rewardCoins} 金币</span>
                                {rewardClue && (
                                  <span className="text-[#234d37]">线索：{rewardClue.name}</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  playClick(450);
                                  setExpandedQuestId(isOpen ? null : q.id);
                                }}
                                className="inline-flex items-center gap-0.5 text-[#6d6354] hover:text-[#191612] cursor-pointer"
                              >
                                <span>{isOpen ? '收起' : '摘要'}</span>
                                {isOpen ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            </div>

                            {isOpen && (
                              <p className="text-xs text-[#4f473a] leading-[1.75] pt-2 border-t border-dashed border-[#c8bba2]">
                                {q.summary}
                              </p>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                /* Empty Pending Guidance — Calm Obsidian Prompt */
                <div className="bg-[#191612] text-[#f5eedc] border border-[#c59b45]/35 border-l-[4px] border-l-[#234d37] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="font-display text-[15px] font-bold text-[#faf3e3]">
                      {activeCoreNodes.length > 0
                        ? `有 ${activeCoreNodes.length} 份卷宗待核验`
                        : verifiedCoreCount >= CORE_TRUTH_NODES.length
                        ? '核心定论已齐备，可提交终审'
                        : `在「${DISTRICT_SHORT_LABEL[currentMap]}」继续勘查`}
                    </h4>
                    <p className="text-xs text-[#c9bfa9] leading-[1.65]">
                      {activeCoreNodes.length > 0
                        ? '打开真相图谱锁定任一核心定论，即可触发对应的分歧追查任务。'
                        : verifiedCoreCount >= CORE_TRUTH_NODES.length
                        ? '当前暂无待办追查任务，可前往真相图谱复核关联闭环并结案。'
                        : '走访证人、搜集纸质档案与线索，以解锁更多核心案卷与支线追查。'}
                    </p>
                  </div>
                  {(activeCoreNodes.length > 0 || verifiedCoreCount >= CORE_TRUTH_NODES.length) && (
                    <button
                      type="button"
                      onClick={handleOpenCanvas}
                      className="px-3.5 py-1.5 text-xs font-bold bg-[#8c2e26] text-[#faf3e3] border border-[#e5c176]/60 hover:bg-[#a6372e] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      打开真相图谱
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Archived Completed Quests — Quiet, Compact Single-Line Ledger */}
            {doneQuests.length > 0 && (
              <section className="pt-4 border-t border-[#191612]/18 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    playClick(440);
                    setShowArchived((prev) => !prev);
                  }}
                  className="w-full flex items-center justify-between text-[11px] font-bold tracking-[0.12em] text-[#5e6a61] hover:text-[#191612] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#234d37]" />
                    <span>已结归档（{doneQuests.length}）</span>
                  </span>
                  {showArchived ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {showArchived && (
                  <ul className="divide-y divide-dotted divide-[#c5b9a2]">
                    {doneQuests.map((q) => {
                      const isOpen = expandedQuestId === q.id;
                      return (
                        <li key={q.id} className="py-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              playClick(440);
                              setExpandedQuestId(isOpen ? null : q.id);
                            }}
                            className="w-full text-left flex items-baseline justify-between gap-3 cursor-pointer group"
                          >
                            <div className="flex items-baseline gap-2 min-w-0">
                              <span className="text-[10px] font-bold text-[#234d37] shrink-0">
                                已结
                              </span>
                              <span className="text-[13px] text-[#5d635d] line-through decoration-[#234d37]/35 group-hover:text-[#2f3630] truncate">
                                {q.title}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono-num text-[#7e7a70] shrink-0">
                              {DISTRICT_SHORT_LABEL[q.targetMap]} · +{q.rewardCoins}金
                            </span>
                          </button>
                          {isOpen && (
                            <p className="text-xs text-[#666055] leading-[1.7] pl-8 pt-1.5">
                              {q.objective}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}
          </div>
        )}

        {/* TAB 2: Case Truths Grouped by Active / Resolved / Locked */}
        {activeTab === 'truths' && (
          <div className="space-y-6">
            {/* Active Investigating Core Truths */}
            {activeCoreNodes.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-[11px] font-bold tracking-[0.12em] text-[#8c2e26]">
                    正在推演
                  </h3>
                  <span className="text-[11px] font-mono-num text-[#6d6354]">
                    {activeCoreNodes.length} 份
                  </span>
                </div>
                <div className="space-y-2">
                  {activeCoreNodes.map(({ node, idx }) => (
                    <article
                      key={node.id}
                      className="border border-[#191612]/22 border-l-[4px] border-l-[#8c2e26] bg-[#faf4e8] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono-num text-xs font-bold text-[#8c2e26] shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <h4 className="font-display text-[15.5px] font-bold text-[#191612] truncate">
                            {node.title}
                          </h4>
                        </div>
                        <p className="text-xs text-[#4a4236] pl-6">
                          已开启调查，在真相图谱中拖入线索即可核验定论。
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenCanvas}
                        className="px-3 py-1.5 text-xs font-bold bg-[#191612] text-[#f5eedc] hover:bg-[#8c2e26] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        去核验
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Resolved Archived Core Truths */}
            {resolvedCoreNodes.length > 0 && (
              <section
                className={`space-y-2 ${activeCoreNodes.length > 0 ? 'pt-4 border-t border-[#191612]/16' : ''}`}
              >
                <div className="flex items-baseline justify-between">
                  <h3 className="text-[11px] font-bold tracking-[0.12em] text-[#234d37] inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>已定论案卷</span>
                  </h3>
                  <span className="text-[11px] font-mono-num text-[#5e6a61]">
                    {resolvedCoreNodes.length} 份
                  </span>
                </div>
                <ul className="divide-y divide-dotted divide-[#c2b8a4]">
                  {resolvedCoreNodes.map(({ node, idx }) => {
                    const draft = truthDrafts[node.id];
                    const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                    return (
                      <li
                        key={node.id}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4"
                      >
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono-num text-[11px] text-[#5c7264] shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-[13.5px] font-medium text-[#4e5951] truncate">
                            {node.title}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#234d37] shrink-0 pl-6 sm:pl-0">
                          {target ? target.label : '已定论'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Extended / Sub Truths */}
            {unlockedExpandedNodes.length > 0 && (
              <section className="pt-4 border-t border-[#191612]/16 space-y-2">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-[11px] font-bold tracking-[0.12em] text-[#6d6354]">
                    衍生附卷
                  </h3>
                  <span className="text-[11px] font-mono-num text-[#6d6354]">
                    {unlockedExpandedNodes.length} 份
                  </span>
                </div>
                <ul className="divide-y divide-dotted divide-[#c8bba2]">
                  {unlockedExpandedNodes.map((node) => {
                    const draft = truthDrafts[node.id];
                    const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
                    const verified = draft.status === 'verified';
                    return (
                      <li
                        key={node.id}
                        className="py-2 flex items-baseline justify-between gap-4 text-xs"
                      >
                        <div className="min-w-0 truncate">
                          <span
                            className={`text-[10px] font-bold mr-2 ${
                              verified ? 'text-[#234d37]' : 'text-[#8c2e26]'
                            }`}
                          >
                            {node.kind === 'sub' ? '子真相' : '延申真相'}
                          </span>
                          <span className={verified ? 'text-[#555e57]' : 'font-semibold text-[#191612]'}>
                            {node.title}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-bold shrink-0 ${
                            verified ? 'text-[#234d37]' : 'text-[#8c2e26]'
                          }`}
                        >
                          {verified && target ? target.label : '待核验'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Compact Locked Summary */}
            {lockedCoreNodes.length > 0 && (
              <p className="pt-3 border-t border-dashed border-[#c5b9a2] text-xs text-[#7d7260]">
                尚有 {lockedCoreNodes.length} 份核心案卷未解锁（
                {lockedCoreNodes.map(({ idx }) => String(idx + 1).padStart(2, '0')).join(' / ')}
                ），继续在街区搜集线索与纸质档案即可开启。
              </p>
            )}
          </div>
        )}

        {/* TAB 3: Quiet Single-Column World Echoes */}
        {activeTab === 'echoes' && (
          <section className="divide-y divide-dashed divide-[#c8bba2]">
            {worldEchoes.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-[#6d6354]">
                暂无局势简讯。你在真相图谱或红检定中的抉择将在此留下城中回响。
              </p>
            ) : (
              worldEchoes.map((echo) => {
                const borderTone =
                  echo.tone === 'verdigris'
                    ? 'border-l-[#234d37]'
                    : echo.tone === 'crimson'
                    ? 'border-l-[#8c2e26]'
                    : 'border-l-[#a87924]';
                const titleTone =
                  echo.tone === 'verdigris'
                    ? 'text-[#234d37]'
                    : echo.tone === 'crimson'
                    ? 'text-[#8c2e26]'
                    : 'text-[#191612]';
                return (
                  <article
                    key={echo.id}
                    className={`border-l-[3px] ${borderTone} pl-4 py-3.5 space-y-1`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className={`font-display text-[15px] font-bold ${titleTone}`}>
                        {echo.title}
                      </h4>
                      <span className="text-[11px] font-mono-num text-[#7a6f5d] shrink-0">
                        {echo.sourceLabel}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#3a332a] leading-[1.65]">{echo.effectText}</p>
                  </article>
                );
              })
            )}
          </section>
        )}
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

// --- 3. Full CRPG Character Sheet Modal (Mannequin Atelier & Gear Satchel) ---
interface CharacterModalProps {
  coins: number;
  items: string[];
  ownedGearIds: string[];
  equippedGear: EquippedGearMap;
  onEquipGear: (slot: GearSlotId, gearId: string | null) => void;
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
  items,
  ownedGearIds,
  equippedGear,
  onEquipGear,
  onClose,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<GearSlotId>('coat');

  const activeTags = computeActiveGearTags(equippedGear);

  const selectedSlotMeta = GEAR_SLOTS[selectedSlot];
  const selectedEquippedId = equippedGear[selectedSlot];
  const selectedEquipped = selectedEquippedId ? GEAR_MAP[selectedEquippedId] : null;
  const selectedCandidates = ownedGearIds
    .map((id) => GEAR_MAP[id])
    .filter((g): g is NonNullable<typeof g> => Boolean(g && g.slot === selectedSlot));

  return (
    <ModalShell
      title="调查员"
      subtitle={`金币 ${coins} · 随身行囊`}
      icon={<CrpgCharacterIcon className="w-4 h-4" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-6">
        {/* Clean Single Hairline Header Row */}
        <div className="flex items-center justify-between gap-4 border-b border-[#191612]/28 pb-2.5">
          <span className="text-xs font-bold tracking-[0.12em] text-[#191612]">
            随身行囊 · {ownedGearIds.length} 件装备
          </span>
          <span className="text-xs font-mono-num tabular-nums tracking-[0.05em] font-bold text-[#8c2e26] inline-flex items-center gap-1.5">
            <CrpgCoinIcon className="w-3.5 h-3.5 text-[#9a6b1f]" />
            <span>{coins}</span>
          </span>
        </div>

        {/* Left Tailor Mannequin + Right Gear Panel */}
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
                const isFocused = selectedSlot === slotId;
                return (
                  <button
                    key={slotId}
                    type="button"
                    onClick={() => {
                      playClick(540);
                      setSelectedSlot(slotId);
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

          {/* Right (7 cols): Gear Slots & Story Keepsakes */}
          <div className="lg:col-span-7 lg:border-l lg:border-[#191612]/16 lg:pl-9 space-y-7">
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
                  {selectedEquipped?.tag && (
                    <span className="text-xs font-mono-num font-bold text-[#8c2e26] tracking-[0.04em] shrink-0">
                      「{selectedEquipped.tag}」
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
          </div>
        </div>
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
                    {item.tag && (
                      <div className="text-xs font-mono-num font-bold text-[#98d6b3]">
                        标签「{item.tag}」
                      </div>
                    )}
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
  worldScars?: string[];
  equippedGear?: EquippedGearMap;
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
  worldScars = [],
  equippedGear,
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
            <span className="font-display italic text-lg font-bold tracking-[0.08em]">
              雾钟镇终审定论号外 · 结案公告
            </span>
            <div className="h-px bg-[#8c2e26]/32" aria-hidden="true" />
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

