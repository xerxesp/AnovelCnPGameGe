import React, { useState } from 'react';
import { WoodcutItemArt } from './WoodcutItemArt';
import {
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Cog,
  Compass,
  Droplets,
  KeyRound,
  Moon,
  RotateCcw,
  Save,
  Search,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Watch,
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
  type DossierDef,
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
  unlockedTruths,
  truthDrafts,
  completedBranchKeys,
  onJumpToMap,
  onOpenCanvas,
  onClose,
}) => {
  const verifiedTargetIds = new Set(
    Object.values(truthDrafts)
      .filter((d) => d.status === 'verified' && d.verifiedTargetId)
      .map((d) => d.verifiedTargetId as string)
  );

  // Main Quests = Core Truths; Side Quests = Derived Sub / Extended Truths
  const mainQuests = CORE_TRUTH_NODES;
  const allSideQuests = TRUTH_NODES.filter((n) => n.kind !== 'core');
  const unlockedSideQuests = allSideQuests.filter((n) => unlockedTruths.has(n.id));
  const lockedSideCount = allSideQuests.length - unlockedSideQuests.length;

  const isVerified = (id: TruthId) =>
    unlockedTruths.has(id) && truthDrafts[id]?.status === 'verified';
  const isActive = (id: TruthId) =>
    unlockedTruths.has(id) && truthDrafts[id]?.status !== 'verified';

  const activeMainCount = mainQuests.filter((n) => isActive(n.id)).length;
  const doneMainCount = mainQuests.filter((n) => isVerified(n.id)).length;
  const activeSideCount = unlockedSideQuests.filter((n) => isActive(n.id)).length;
  const doneSideCount = unlockedSideQuests.filter((n) => isVerified(n.id)).length;

  const [selectedId, setSelectedId] = useState<TruthId>(() => {
    const firstActiveMain = mainQuests.find((n) => isActive(n.id));
    if (firstActiveMain) return firstActiveMain.id;
    const firstActiveSide = unlockedSideQuests.find((n) => isActive(n.id));
    if (firstActiveSide) return firstActiveSide.id;
    return mainQuests[0]?.id ?? 'TRUTH_0';
  });

  const selectedNode =
    TRUTH_NODES.find((n) => n.id === selectedId) ?? mainQuests[0] ?? TRUTH_NODES[0];
  const selectedUnlocked = unlockedTruths.has(selectedNode.id);
  const selectedVerified = isVerified(selectedNode.id);
  const selectedDraft = truthDrafts[selectedNode.id];
  const selectedTarget = selectedVerified
    ? selectedNode.targets.find((t) => t.id === selectedDraft?.verifiedTargetId) ?? null
    : null;

  const isMain = selectedNode.kind === 'core';
  const parentNode = selectedNode.parentTruthId
    ? TRUTH_NODES.find((n) => n.id === selectedNode.parentTruthId) ?? null
    : null;
  const childSideNodes = isMain
    ? allSideQuests.filter((n) => n.parentTruthId === selectedNode.id)
    : [];
  const unlockedChildNodes = childSideNodes.filter((n) => unlockedTruths.has(n.id));
  const lockedChildCount = childSideNodes.length - unlockedChildNodes.length;

  // Field follow-up quests triggered by verifying this core truth
  const linkedBranchQuests = isMain
    ? BRANCH_QUESTS.filter(
        (q) => q.triggerTruthId === selectedNode.id && verifiedTargetIds.has(q.triggerTargetId)
      )
    : [];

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

  const renderStatusDot = (nodeId: TruthId, selected: boolean) => {
    if (!unlockedTruths.has(nodeId)) {
      return (
        <span
          aria-hidden="true"
          className={`text-[11px] leading-[1.4] shrink-0 ${
            selected ? 'text-[#9b917f]' : 'text-[#9c917d]'
          }`}
        >
          ○
        </span>
      );
    }
    if (isVerified(nodeId)) {
      return (
        <Check
          className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
            selected ? 'text-[#9ad4b2]' : 'text-[#234d37]'
          }`}
        />
      );
    }
    return (
      <span
        aria-hidden="true"
        className={`text-[10px] leading-[1.6] shrink-0 ${
          selected ? 'text-[#e5c176]' : 'text-[#8c2e26]'
        }`}
      >
        ◆
      </span>
    );
  };

  const renderQuestButton = (node: (typeof TRUTH_NODES)[number], indent = false) => {
    const selected = selectedNode.id === node.id;
    const unlocked = unlockedTruths.has(node.id);
    const verified = isVerified(node.id);
    const parentTitle =
      indent && node.parentTruthId
        ? TRUTH_NODES.find((p) => p.id === node.parentTruthId)?.title
        : null;

    return (
      <li key={node.id}>
        <button
          type="button"
          onClick={() => {
            playClick(500);
            setSelectedId(node.id);
          }}
          className={`w-full text-left px-2.5 py-2 transition-colors cursor-pointer ${
            selected
              ? verified
                ? 'bg-[#2a332d] text-[#eef2ec]'
                : 'bg-[#191612] text-[#faf3e3]'
              : unlocked
              ? verified
                ? 'text-[#58635b] hover:bg-[#e5dbc5]'
                : 'text-[#191612] hover:bg-[#e5dbc5]'
              : 'text-[#8a7f6d] hover:bg-[#e9e0cc]'
          }`}
        >
          <div className="flex items-start gap-2">
            {renderStatusDot(node.id, selected)}
            <div className="min-w-0 space-y-0.5">
              <div
                className={`text-[13px] leading-snug truncate ${
                  verified
                    ? 'font-medium line-through decoration-current/35'
                    : unlocked
                    ? 'font-bold'
                    : 'font-normal'
                }`}
              >
                {unlocked ? node.title : `${node.caseCode} · 未开启`}
              </div>
              <div
                className={`text-[10.5px] truncate ${
                  selected
                    ? verified
                      ? 'text-[#b7c4ba]'
                      : 'text-[#c9bfa9]'
                    : 'text-[#756b5a]'
                }`}
              >
                {!unlocked
                  ? '尚未解锁'
                  : verified
                  ? '已完成'
                  : parentTitle
                  ? `支线 · ${parentTitle}`
                  : '进行中'}
              </div>
            </div>
          </div>
        </button>
      </li>
    );
  };

  return (
    <ModalShell
      title="任务日志"
      subtitle={`主线 ${doneMainCount}/${mainQuests.length} · 支线 ${doneSideCount}/${unlockedSideQuests.length}`}
      icon={<CrpgQuestIcon className="w-4 h-4" />}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-[276px_1fr] min-h-[410px] border border-[#191612]/22 bg-[#f7f1e3]">
        {/* Left Pane: Main Quests (Core Truths) & Side Quests (Derived Truths) */}
        <aside
          aria-label="主线与支线任务列表"
          className="border-b md:border-b-0 md:border-r border-[#191612]/20 bg-[#efe7d4]/70 max-h-[260px] md:max-h-[62vh] overflow-y-auto p-3 space-y-5"
        >
          {/* Main Quests */}
          <div className="space-y-1.5">
            <div className="px-2 pb-1.5 flex items-baseline justify-between border-b border-[#191612]/16">
              <span className="text-[11px] font-bold tracking-[0.1em] text-[#8c2e26]">
                主线任务
              </span>
              <span className="text-[10px] font-mono-num text-[#6d6354] tabular-nums">
                {activeMainCount > 0 ? `${activeMainCount} 进行中` : `${doneMainCount}/${mainQuests.length}`}
              </span>
            </div>
            <ul className="space-y-1 pt-0.5">{mainQuests.map((n) => renderQuestButton(n))}</ul>
          </div>

          {/* Side Quests */}
          <div className="space-y-1.5">
            <div className="px-2 pb-1.5 flex items-baseline justify-between border-b border-[#191612]/16">
              <span className="text-[11px] font-bold tracking-[0.1em] text-[#4c4438]">
                支线任务
              </span>
              <span className="text-[10px] font-mono-num text-[#6d6354] tabular-nums">
                {activeSideCount > 0 ? `${activeSideCount} 进行中` : `${doneSideCount}/${unlockedSideQuests.length}`}
              </span>
            </div>

            {unlockedSideQuests.length > 0 ? (
              <ul className="space-y-1 pt-0.5">
                {unlockedSideQuests.map((n) => renderQuestButton(n, true))}
              </ul>
            ) : (
              <p className="px-2 py-2 text-[11px] text-[#7a6f5d]">暂无已触发的支线任务</p>
            )}

            {lockedSideCount > 0 && (
              <p className="px-2 pt-1 text-[10.5px] text-[#8a7f6d]">
                尚有 {lockedSideCount} 项支线未触发
              </p>
            )}
          </div>
        </aside>

        {/* Right Pane: Selected Quest Status Detail */}
        <section className="p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Status & Title */}
            <header className="space-y-2 pb-4 border-b border-[#191612]/18">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.1em] ${
                    !selectedUnlocked
                      ? 'text-[#7d7260]'
                      : selectedVerified
                      ? 'text-[#234d37]'
                      : 'text-[#8c2e26]'
                  }`}
                >
                  {!selectedUnlocked ? (
                    <>
                      <span aria-hidden="true">○</span>
                      <span>未开启</span>
                    </>
                  ) : selectedVerified ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>已完成</span>
                    </>
                  ) : (
                    <>
                      <span aria-hidden="true">◆</span>
                      <span>进行中</span>
                    </>
                  )}
                </span>
                <span className="text-[11px] text-[#6d6354]">
                  {isMain
                    ? `主线任务 · ${selectedNode.caseCode}`
                    : selectedNode.kind === 'sub'
                    ? '支线任务 · 子真相'
                    : '支线任务 · 延申真相'}
                </span>
              </div>

              <h3
                className={`font-display text-xl font-bold tracking-[0.03em] ${
                  !selectedUnlocked
                    ? 'text-[#6d6354]'
                    : selectedVerified
                    ? 'text-[#3f4b42]'
                    : 'text-[#191612]'
                }`}
              >
                {selectedUnlocked ? selectedNode.title : `${selectedNode.caseCode}（尚未开启）`}
              </h3>

              {parentNode && (
                <button
                  type="button"
                  onClick={() => {
                    playClick(460);
                    setSelectedId(parentNode.id);
                  }}
                  className="text-xs text-[#6d6354] hover:text-[#8c2e26] transition-colors cursor-pointer"
                >
                  衍生自：{unlockedTruths.has(parentNode.id) ? parentNode.title : parentNode.caseCode} →
                </button>
              )}
            </header>

            {/* Primary Objective / Conclusion Status */}
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-bold tracking-[0.1em] text-[#6d6354]">
                {!selectedUnlocked ? '开启条件' : selectedVerified ? '任务结果' : '当前目标'}
              </h4>

              {!selectedUnlocked ? (
                <p className="text-[13.5px] text-[#595043] leading-[1.75]">
                  {selectedNode.spawnConditionDesc ??
                    '继续在雾钟镇各街区勘查、访谈证人并搜集线索即可开启此项主线任务。'}
                </p>
              ) : selectedVerified ? (
                <div className="space-y-1">
                  <p className="text-[14.5px] font-bold text-[#234d37]">
                    {selectedTarget ? selectedTarget.label : '已核验定论'}
                  </p>
                  {selectedTarget?.verdictTitle && (
                    <p className="text-[13px] text-[#4c5b50] leading-[1.7]">
                      {selectedTarget.verdictTitle}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[14px] text-[#191612] leading-[1.75]">
                  {isMain
                    ? '搜集足够的相关线索与证词，然后前往真相面板完成核验定论。'
                    : '追查该支线对应的暗线证据，前往真相面板锁定最终结论。'}
                </p>
              )}
            </div>

            {/* Child Side Quests derived from this Main Quest */}
            {isMain && childSideNodes.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-dashed border-[#c8bba2]">
                <h4 className="text-[11px] font-bold tracking-[0.1em] text-[#6d6354]">
                  衍生支线（{unlockedChildNodes.length}/{childSideNodes.length} 已触发）
                </h4>

                {unlockedChildNodes.length > 0 ? (
                  <ul className="space-y-1.5">
                    {unlockedChildNodes.map((child) => {
                      const done = isVerified(child.id);
                      return (
                        <li key={child.id}>
                          <button
                            type="button"
                            onClick={() => {
                              playClick(480);
                              setSelectedId(child.id);
                            }}
                            className="w-full text-left border border-[#191612]/16 bg-[#faf4e8] hover:border-[#8c2e26]/50 px-3 py-2 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {done ? (
                                <Check className="w-3.5 h-3.5 text-[#234d37] shrink-0" />
                              ) : (
                                <span aria-hidden="true" className="text-[10px] text-[#8c2e26] shrink-0">
                                  ◆
                                </span>
                              )}
                              <span
                                className={`text-[12.5px] truncate ${
                                  done
                                    ? 'text-[#556058] line-through decoration-[#234d37]/35'
                                    : 'font-semibold text-[#191612]'
                                }`}
                              >
                                {child.title}
                              </span>
                            </div>
                            <span
                              className={`text-[11px] font-bold shrink-0 ${
                                done ? 'text-[#234d37]' : 'text-[#8c2e26]'
                              }`}
                            >
                              {done ? '已完成' : '进行中'}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                {lockedChildCount > 0 && (
                  <p className="text-[11.5px] text-[#7a6f5d]">
                    尚有 {lockedChildCount} 项衍生支线待触发。
                  </p>
                )}
              </div>
            )}

            {/* Triggered Field Follow-Up Tasks for this Main Quest */}
            {linkedBranchQuests.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-dashed border-[#c8bba2]">
                <h4 className="text-[11px] font-bold tracking-[0.1em] text-[#6d6354]">
                  后续外勤
                </h4>
                <ul className="space-y-2">
                  {linkedBranchQuests.map((bq) => {
                    const done = completedBranchKeys.has(bq.completeByKey);
                    const rewardClue =
                      bq.rewardClueId !== undefined ? CLUE_MAP[bq.rewardClueId] : null;
                    return (
                      <li
                        key={bq.id}
                        className={`border px-3.5 py-3 space-y-2 ${
                          done
                            ? 'border-[#234d37]/22 bg-[#eef2ec]/75'
                            : 'border-[#191612]/20 bg-[#faf4e8]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[10.5px] font-bold shrink-0 ${
                                  done ? 'text-[#234d37]' : 'text-[#8c2e26]'
                                }`}
                              >
                                {done ? '已完成' : '待办'}
                              </span>
                              <span
                                className={`text-[13px] font-bold ${
                                  done ? 'text-[#4c5b50] line-through' : 'text-[#191612]'
                                }`}
                              >
                                {bq.title}
                              </span>
                            </div>
                            <p className="text-xs text-[#3f382e] leading-[1.6]">{bq.objective}</p>
                          </div>

                          {!done &&
                            (currentMap === bq.targetMap ? (
                              <span className="text-[11px] font-bold text-[#234d37] shrink-0">
                                已在本地
                              </span>
                            ) : unlockedMaps.has(bq.targetMap) ? (
                              <button
                                type="button"
                                onClick={() => handleJumpDistrict(bq.targetMap)}
                                className="min-h-[34px] px-2.5 py-1 text-[11px] font-bold bg-[#191612] text-[#faf3e3] hover:bg-[#8c2e26] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Compass className="w-3 h-3 text-[#e5c176]" />
                                <span>前往{DISTRICT_SHORT_LABEL[bq.targetMap]}</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#8a7f6d] shrink-0">街区未解锁</span>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num text-[#6d6354]">
                          <span>{DISTRICT_SHORT_LABEL[bq.targetMap]}</span>
                          <span className="text-[#8a5d14]">+{bq.rewardCoins} 金币</span>
                          {rewardClue && (
                            <span className="text-[#234d37] font-sans">
                              线索：{rewardClue.name}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Footer Action */}
          <footer className="pt-4 border-t border-[#191612]/15 flex items-center justify-between gap-3">
            {!selectedUnlocked ? (
              <span className="text-xs text-[#7d7260]">尚未解锁，无法核验。</span>
            ) : selectedVerified ? (
              <span className="text-xs text-[#4c5b50] inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#234d37]" />
                该{isMain ? '主线' : '支线'}已完成归档。
              </span>
            ) : (
              <button
                type="button"
                onClick={handleOpenCanvas}
                className="min-h-[40px] px-4 py-2 text-xs font-bold tracking-[0.08em] bg-[#191612] text-[#faf3e3] hover:bg-[#8c2e26] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <CrpgTruthWebIcon className="w-3.5 h-3.5 text-[#e5c176]" />
                <span>前往核验此{isMain ? '主线' : '支线'}</span>
              </button>
            )}
          </footer>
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

// --- 3. Full CRPG Character Sheet Modal (Mannequin Atelier & Gear Satchel) ---
interface CharacterModalProps {
  coins: number;
  items: string[];
  ownedGearIds: string[];
  equippedGear: EquippedGearMap;
  collectedDossiers: Set<string>;
  extractedPassages: Set<string>;
  initialDossierId?: string | null;
  onExtractPassage: (dossierId: string, passageId: string, clueId: number) => void;
  onEquipGear: (slot: GearSlotId, gearId: string | null) => void;
  onOpenDossier?: (dossierId: string) => void;
  onOpenCanvas?: () => void;
  onClose: () => void;
}

const MANNEQUIN_PIN_POS: Record<GearSlotId, { posClass: string; short: string }> = {
  coat: { posClass: 'top-[10%] left-2.5', short: '外套' },
  credential: { posClass: 'top-[28%] right-2.5', short: '证件' },
  timepiece: { posClass: 'top-[47%] left-2.5', short: '怀表' },
  tool: { posClass: 'top-[62%] right-2.5', short: '工具' },
};

const renderSlotIcon = (slot: GearSlotId, className = 'w-4 h-4') => {
  switch (slot) {
    case 'coat':
      return <Shirt className={className} />;
    case 'timepiece':
      return <Watch className={className} />;
    case 'credential':
      return <BadgeCheck className={className} />;
    case 'tool':
      return <Search className={className} />;
  }
};

const getStoryItemMeta = (name: string): { desc: string; isKey: boolean } => {
  if (name.includes('钥匙')) {
    return { desc: '开启雾钟镇封锁区域的关键信物，随身妥善保管。', isKey: true };
  }
  if (name.includes('档案簿')) {
    return { desc: '记录案件线索、证人陈述与街区密辛的随身皮面手账。', isKey: false };
  }
  return { desc: '调查途中获取的随身物品，可能在特定对话或机关处派上用场。', isKey: false };
};

type SelectedInventoryRef =
  | { source: 'slot'; slotId: GearSlotId }
  | { source: 'bag_gear'; gearId: string }
  | { source: 'bag_doc'; dossierId: string }
  | { source: 'bag_item'; itemName: string };

export const CharacterModal: React.FC<CharacterModalProps> = ({
  coins,
  items,
  ownedGearIds,
  equippedGear,
  collectedDossiers,
  extractedPassages,
  initialDossierId,
  onExtractPassage,
  onEquipGear,
  onOpenDossier,
  onOpenCanvas,
  onClose,
}) => {
  const [bagFilter, setBagFilter] = useState<'all' | 'gear' | 'document' | 'keepsake'>(
    initialDossierId && collectedDossiers.has(initialDossierId) ? 'document' : 'all'
  );
  const [selectedRef, setSelectedRef] = useState<SelectedInventoryRef>(
    initialDossierId && collectedDossiers.has(initialDossierId)
      ? { source: 'bag_doc', dossierId: initialDossierId }
      : { source: 'slot', slotId: 'coat' }
  );
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(() => new Set());

  const activeTags = computeActiveGearTags(equippedGear);
  const slotIds = Object.keys(GEAR_SLOTS) as GearSlotId[];

  // True CRPG separation: worn gear sits in the left Equipment Slots; only unequipped gear + story items sit in the Backpack
  const equippedIdSet = new Set(
    slotIds.map((s) => equippedGear[s]).filter((id): id is string => Boolean(id))
  );
  const bagGearItems = ownedGearIds
    .filter((id) => !equippedIdSet.has(id))
    .map((id) => GEAR_MAP[id])
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const ownedDocs: DossierDef[] = DOSSIERS.filter((d) => collectedDossiers.has(d.id));

  type BagCellEntry =
    | { kind: 'gear'; id: string; gear: NonNullable<(typeof GEAR_MAP)[string]> }
    | { kind: 'document'; id: string; doc: DossierDef; pendingCount: number }
    | { kind: 'keepsake'; id: string; name: string };

  const allBagEntries: BagCellEntry[] = [
    ...bagGearItems.map((gear) => ({ kind: 'gear' as const, id: `gear:${gear.id}`, gear })),
    ...ownedDocs.map((doc) => ({
      kind: 'document' as const,
      id: `doc:${doc.id}`,
      doc,
      pendingCount: doc.passages.filter((p) => !extractedPassages.has(p.id)).length,
    })),
    ...items.map((name, idx) => ({ kind: 'keepsake' as const, id: `item:${idx}:${name}`, name })),
  ];

  const visibleBagEntries = allBagEntries.filter((entry) => {
    if (bagFilter === 'gear') return entry.kind === 'gear';
    if (bagFilter === 'document') return entry.kind === 'document';
    if (bagFilter === 'keepsake') return entry.kind === 'keepsake';
    return true;
  });

  // Pad to a tidy 3-column grid (min 9 slots) so the right side reads unmistakably as a CRPG Backpack
  const minGridSlots = Math.max(9, Math.ceil(visibleBagEntries.length / 3) * 3);
  const emptySlotCount = Math.max(0, minGridSlots - visibleBagEntries.length);

  // Resolve currently inspected item from either left Equipment Slot or right Backpack cell
  const inspectedSlotGear =
    selectedRef.source === 'slot' && equippedGear[selectedRef.slotId]
      ? GEAR_MAP[equippedGear[selectedRef.slotId] as string] ?? null
      : null;
  const inspectedBagGear =
    selectedRef.source === 'bag_gear' ? GEAR_MAP[selectedRef.gearId] ?? null : null;
  const inspectedDoc: DossierDef | null =
    selectedRef.source === 'bag_doc'
      ? ownedDocs.find((d) => d.id === selectedRef.dossierId) ?? null
      : null;
  const inspectedStoryItem =
    selectedRef.source === 'bag_item' ? selectedRef.itemName : null;

  const isSelectedEquippedGear =
    selectedRef.source === 'bag_gear' && equippedIdSet.has(selectedRef.gearId);
  const currentInTargetSlot =
    inspectedBagGear && equippedGear[inspectedBagGear.slot]
      ? GEAR_MAP[equippedGear[inspectedBagGear.slot] as string] ?? null
      : null;

  const handleUnequip = (slotId: GearSlotId, gearId: string) => {
    playClick(460);
    onEquipGear(slotId, null);
    setSelectedRef({ source: 'bag_gear', gearId });
  };

  const handleEquipFromBag = (gearId: string) => {
    const gear = GEAR_MAP[gearId];
    if (!gear) return;
    playClick(580);
    onEquipGear(gear.slot, gear.id);
    setSelectedRef({ source: 'slot', slotId: gear.slot });
  };

  return (
    <ModalShell
      title="调查员"
      subtitle={`装备 ${equippedIdSet.size}/${slotIds.length} · 背包 ${allBagEntries.length} 件 · 金币 ${coins}`}
      icon={<CrpgCharacterIcon className="w-4 h-4" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANE (5 cols): EQUIPPED SLOTS (Paper-Doll Mannequin + 4 Slots) */}
        <section
          aria-label="装备栏"
          className="lg:col-span-5 space-y-3"
        >
          <div className="flex items-baseline justify-between border-b border-[#191612]/22 pb-2">
            <h3 className="text-xs font-bold tracking-[0.12em] text-[#191612]">
              装备栏
            </h3>
            <span className="text-[11px] font-mono-num text-[#6d6354] tabular-nums">
              已穿戴 {equippedIdSet.size}/{slotIds.length}
            </span>
          </div>

          <div className="border border-[#191612]/40 bg-[#14110e] overflow-hidden">
            <div className="relative aspect-[3/4] w-full bg-[#120f0c] overflow-hidden">
              <img
                src={menuMannequinUrl}
                alt="调查员装束人台"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center opacity-85"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#120f0c] via-transparent to-[#120f0c]/20"
                aria-hidden="true"
              />

              {slotIds.map((slotId) => {
                const pin = MANNEQUIN_PIN_POS[slotId];
                const eqId = equippedGear[slotId];
                const eqItem = eqId ? GEAR_MAP[eqId] : null;
                const isSelected =
                  selectedRef.source === 'slot' && selectedRef.slotId === slotId;
                return (
                  <button
                    key={slotId}
                    type="button"
                    onClick={() => {
                      playClick(540);
                      setSelectedRef({ source: 'slot', slotId });
                    }}
                    className={`absolute ${pin.posClass} max-w-[47%] min-h-[44px] text-left px-2.5 py-1.5 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#8c2e26]/95 border-[#f3d48a] text-[#faf3e3]'
                        : eqItem
                        ? 'bg-[#161310]/88 border-[#c59b45]/60 text-[#f1e7d2] hover:border-[#f3d48a]'
                        : 'bg-[#161310]/72 border-dashed border-[#c59b45]/35 text-[#9e9482] hover:border-[#c59b45]/75'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-[9px] font-mono-num text-[#dfb868] broadsheet-kicker">
                      {renderSlotIcon(slotId, 'w-2.5 h-2.5')}
                      <span>{pin.short}</span>
                    </div>
                    <div className="text-[11px] font-semibold truncate mt-0.5 tracking-[0.03em] leading-[1.35]">
                      {eqItem ? eqItem.name : '空置槽位'}
                    </div>
                  </button>
                );
              })}

              <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-[#120f0c] via-[#120f0c]/90 to-transparent flex items-end gap-3">
                <PortraitFrame portrait={PROTAGONIST_PORTRAIT} sizeClass="w-11 h-14" darkFrame />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h4 className="font-display text-sm font-bold text-[#f5eedc] tracking-[0.1em] truncate">
                    无名调查员
                  </h4>
                  <div className="text-[10.5px] font-mono-num text-[#dfb868] tracking-[0.04em] leading-[1.5] truncate">
                    {activeTags.length > 0 ? activeTags.join(' · ') : '暂无生效标签'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick 2x2 Slot Strip for clear label scannability */}
          <div className="grid grid-cols-2 gap-1.5">
            {slotIds.map((slotId) => {
              const eqId = equippedGear[slotId];
              const eqItem = eqId ? GEAR_MAP[eqId] : null;
              const isSelected =
                selectedRef.source === 'slot' && selectedRef.slotId === slotId;
              return (
                <button
                  key={slotId}
                  type="button"
                  onClick={() => {
                    playClick(520);
                    setSelectedRef({ source: 'slot', slotId });
                  }}
                  className={`text-left px-2.5 py-2 border transition-colors cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-[#191612] border-[#191612] text-[#faf3e3]'
                      : eqItem
                      ? 'bg-[#faf4e8] border-[#191612]/25 text-[#191612] hover:border-[#8c2e26]/60'
                      : 'bg-transparent border-dashed border-[#191612]/22 text-[#7d7260] hover:border-[#191612]/45'
                  }`}
                >
                  {eqItem ? (
                    <WoodcutItemArt
                      itemKey={eqItem.id}
                      className="w-9 h-9"
                      fallback={renderSlotIcon(slotId, 'w-4 h-4')}
                    />
                  ) : (
                    <span className="w-9 h-9 border border-dashed border-[#191612]/22 flex items-center justify-center shrink-0 text-[#8f8470]">
                      {renderSlotIcon(slotId, 'w-4 h-4')}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[10px] ${
                        isSelected ? 'text-[#e5c176]' : 'text-[#6d6354]'
                      }`}
                    >
                      {GEAR_SLOTS[slotId].label}
                    </div>
                    <div className="text-xs font-bold truncate mt-0.5">
                      {eqItem ? eqItem.name : '空置'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* RIGHT PANE (7 cols): BACKPACK GRID + SELECTED ITEM INSPECTOR */}
        <section
          aria-label="背包栏"
          className="lg:col-span-7 flex flex-col gap-5"
        >
          {/* Backpack Header + Category Filter + Coins */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#191612]/22 pb-2">
              <div className="flex items-baseline gap-2.5">
                <h3 className="text-xs font-bold tracking-[0.12em] text-[#191612]">
                  背包栏
                </h3>
                <span className="text-[11px] font-mono-num text-[#6d6354] tabular-nums">
                  {allBagEntries.length} 件物品
                </span>
              </div>

              <span className="text-xs font-mono-num tabular-nums font-bold text-[#8c2e26] inline-flex items-center gap-1.5">
                <WoodcutItemArt
                  itemKey="item_brass_coin"
                  className="w-5 h-5"
                  framed={false}
                  fallback={<CrpgCoinIcon className="w-3.5 h-3.5 text-[#9a6b1f]" />}
                />
                <span>{coins} 金币</span>
              </span>
            </div>

            {/* Category Underline Filter */}
            <nav aria-label="背包分类" className="flex items-center gap-5 border-b border-[#191612]/16 overflow-x-auto">
              {(
                [
                  { id: 'all', label: '全部', count: allBagEntries.length },
                  { id: 'document', label: '纸质文档', count: ownedDocs.length },
                  { id: 'gear', label: '备用装备', count: bagGearItems.length },
                  { id: 'keepsake', label: '随身信物', count: items.length },
                ] as const
              ).map((tab) => {
                const active = bagFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playClick(480);
                      setBagFilter(tab.id);
                    }}
                    className={`pb-2 text-xs font-bold tracking-[0.06em] border-b-2 transition-colors whitespace-nowrap inline-flex items-baseline gap-1 cursor-pointer ${
                      active
                        ? 'border-[#8c2e26] text-[#191612]'
                        : 'border-transparent text-[#726858] hover:text-[#191612]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] font-mono-num tabular-nums ${
                        active ? 'text-[#8c2e26]' : 'text-[#968a77]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Classic CRPG 3-Column Backpack Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {visibleBagEntries.map((entry) => {
                if (entry.kind === 'gear') {
                  const selected =
                    selectedRef.source === 'bag_gear' && selectedRef.gearId === entry.gear.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        playClick(500);
                        setSelectedRef({ source: 'bag_gear', gearId: entry.gear.id });
                      }}
                      className={`min-h-[82px] text-left p-2.5 border flex items-center gap-2.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#191612] border-[#191612] text-[#faf3e3]'
                          : 'bg-[#faf4e8] border-[#191612]/25 text-[#191612] hover:border-[#8c2e26]/70'
                      }`}
                    >
                      <WoodcutItemArt
                        itemKey={entry.gear.id}
                        className="w-11 h-11"
                        fallback={renderSlotIcon(entry.gear.slot, 'w-4 h-4')}
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <span className={selected ? 'text-[#e5c176]' : 'text-[#8c2e26]'}>
                            {MANNEQUIN_PIN_POS[entry.gear.slot].short}
                          </span>
                          <span className={selected ? 'text-[#c9bfa9]' : 'text-[#756956]'}>
                            可装备
                          </span>
                        </div>
                        <div className="text-xs font-bold leading-snug line-clamp-2">
                          {entry.gear.name}
                        </div>
                      </div>
                    </button>
                  );
                }

                if (entry.kind === 'document') {
                  const selected =
                    selectedRef.source === 'bag_doc' && selectedRef.dossierId === entry.doc.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        playClick(500);
                        setSelectedRef({ source: 'bag_doc', dossierId: entry.doc.id });
                      }}
                      className={`relative min-h-[82px] text-left p-2.5 border flex items-center gap-2.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#3b2e19] border-[#8c2e26] text-[#fff3d6]'
                          : 'bg-[#f6edd6] border-[#c59b45]/55 text-[#191612] hover:border-[#8c2e26]/80'
                      }`}
                    >
                      {entry.pendingCount > 0 && (
                        <span
                          aria-label={`${entry.pendingCount} 处待取证`}
                          className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#8c2e26]"
                        />
                      )}
                      <WoodcutItemArt
                        itemKey="item_dossier_wax"
                        className="w-10 h-10"
                        fallback={<CrpgDossierIcon className="w-4 h-4 text-[#8c2e26]" />}
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className={`text-[10px] font-mono-num ${selected ? 'text-[#f3d48a]' : 'text-[#8c2e26]'}`}>
                          文档 · {entry.pendingCount > 0 ? `待划${entry.pendingCount}` : '已核证'}
                        </div>
                        <div className="text-xs font-bold leading-snug line-clamp-2">
                          {entry.doc.title}
                        </div>
                      </div>
                    </button>
                  );
                }

                const meta = getStoryItemMeta(entry.name);
                const selected =
                  selectedRef.source === 'bag_item' && selectedRef.itemName === entry.name;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      playClick(460);
                      setSelectedRef({ source: 'bag_item', itemName: entry.name });
                    }}
                    className={`min-h-[82px] text-left p-2.5 border flex items-center gap-2.5 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#2a332d] border-[#2a332d] text-[#eef2ec]'
                        : 'bg-[#f0ebdf] border-[#191612]/20 text-[#2b2620] hover:border-[#234d37]/60'
                    }`}
                  >
                    <WoodcutItemArt
                      itemKey="item_dossier_wax"
                      className="w-10 h-10"
                      fallback={
                        meta.isKey ? (
                          <KeyRound className="w-4 h-4" />
                        ) : (
                          <BookOpen className="w-4 h-4" />
                        )
                      }
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div
                        className={`text-[10px] ${
                          selected ? 'text-[#9ad4b2]' : 'text-[#234d37]'
                        }`}
                      >
                        {meta.isKey ? '关键' : '信物'}
                      </div>
                      <div className="text-xs font-bold leading-snug line-clamp-2">
                        {entry.name}
                      </div>
                    </div>
                  </button>
                );
              })}

              {/* Empty Backpack Cells (Classic CRPG Grid Feel) */}
              {Array.from({ length: emptySlotCount }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  aria-hidden="true"
                  className="min-h-[78px] border border-dashed border-[#191612]/14 bg-[#ece3cf]/35 flex items-center justify-center"
                >
                  <span className="text-[10px] text-[#a09480]">空</span>
                </div>
              ))}
            </div>
          </div>

          {/* Item / Slot Detail Inspector */}
          <article className="border border-[#191612]/26 bg-[#faf4e8] p-4 sm:p-5 space-y-3.5">
            {selectedRef.source === 'slot' ? (
              inspectedSlotGear ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-dashed border-[#c5b9a2]">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <WoodcutItemArt
                        itemKey={inspectedSlotGear.id}
                        className="w-16 h-16"
                        fallback={renderSlotIcon(inspectedSlotGear.slot, 'w-5 h-5')}
                      />
                      <div className="space-y-1 min-w-0">
                        <div className="text-[11px] font-bold text-[#8c2e26]">
                          已装备 · {GEAR_SLOTS[inspectedSlotGear.slot].label}
                        </div>
                        <h4 className="font-display text-lg font-bold text-[#191612]">
                          {inspectedSlotGear.name}
                        </h4>
                      </div>
                    </div>
                    {inspectedSlotGear.tag && (
                      <span className="text-xs font-mono-num font-bold text-[#8c2e26]">
                        标签「{inspectedSlotGear.tag}」
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-[#3a332a] leading-[1.75]">
                    {inspectedSlotGear.desc}
                  </p>
                  <div className="pt-2 border-t border-[#191612]/12 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-[#6d6354]">
                      {GEAR_SLOTS[inspectedSlotGear.slot].hint}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUnequip(selectedRef.slotId, inspectedSlotGear.id)}
                      className="min-h-[38px] px-3.5 py-1.5 text-xs font-bold tracking-[0.06em] bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] transition-colors cursor-pointer"
                    >
                      卸下至背包
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-2 space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#6d6354]">
                    {renderSlotIcon(selectedRef.slotId, 'w-3.5 h-3.5')}
                    <span>{GEAR_SLOTS[selectedRef.slotId].label} · 空置</span>
                  </div>
                  <p className="text-xs text-[#595043] leading-[1.7]">
                    此槽位当前未穿戴装备。从上方背包栏选择一件对应类型的装备即可穿戴（更多装备可在暗巷商铺购置）。
                  </p>
                </div>
              )
            ) : inspectedBagGear && !isSelectedEquippedGear ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-dashed border-[#c5b9a2]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <WoodcutItemArt
                      itemKey={inspectedBagGear.id}
                      className="w-16 h-16"
                      fallback={renderSlotIcon(inspectedBagGear.slot, 'w-5 h-5')}
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] font-bold text-[#6d6354]">
                        背包中 · {GEAR_SLOTS[inspectedBagGear.slot].label}
                      </div>
                      <h4 className="font-display text-lg font-bold text-[#191612]">
                        {inspectedBagGear.name}
                      </h4>
                    </div>
                  </div>
                  {inspectedBagGear.tag && (
                    <span className="text-xs font-mono-num font-bold text-[#8c2e26]">
                      标签「{inspectedBagGear.tag}」
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-[#3a332a] leading-[1.75]">
                  {inspectedBagGear.desc}
                </p>
                <div className="pt-2 border-t border-[#191612]/12 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-[#6d6354]">
                    {currentInTargetSlot
                      ? `将替换「${currentInTargetSlot.name}」并放回背包`
                      : GEAR_SLOTS[inspectedBagGear.slot].hint}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleEquipFromBag(inspectedBagGear.id)}
                    className="min-h-[38px] px-3.5 py-1.5 text-xs font-bold tracking-[0.06em] bg-[#191612] text-[#faf3e3] hover:bg-[#8c2e26] transition-colors cursor-pointer"
                  >
                    穿戴至{MANNEQUIN_PIN_POS[inspectedBagGear.slot].short}槽
                  </button>
                </div>
              </>
            ) : inspectedDoc ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-dashed border-[#c5b9a2]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-mono-num font-bold text-[#8c2e26]">
                      <CrpgDossierIcon className="w-3.5 h-3.5" />
                      <span>{inspectedDoc.code} · {inspectedDoc.locationLabel}</span>
                    </div>
                    <h4 className="font-display text-lg font-bold text-[#191612]">
                      {inspectedDoc.title}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onOpenDossier && (
                      <button
                        type="button"
                        onClick={() => onOpenDossier(inspectedDoc.id)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CrpgDossierIcon className="w-3 h-3" />
                        <span>展阅全文</span>
                      </button>
                    )}
                    {onOpenCanvas && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCanvas();
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold bg-[#191612] text-[#faf3e3] hover:bg-[#8c2e26] transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CrpgTruthWebIcon className="w-3 h-3" />
                        <span>图谱 [T]</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[13px] text-[#3a332a] leading-[1.75]">
                  {inspectedDoc.summary}
                </p>
                <div className="divide-y divide-dashed divide-[#bfb198] border-t border-[#191612]/16 pt-2">
                  {inspectedDoc.passages.map((p, idx) => {
                    const extracted = extractedPassages.has(p.id);
                    const clue = CLUE_MAP[p.extractClueId];
                    const noteOpen = expandedNotes.has(p.id);
                    return (
                      <section key={p.id} className="py-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-baseline gap-2 text-xs">
                            <span className="font-mono-num font-bold text-[#8c2e26]">0{idx + 1}</span>
                            <span className="font-semibold text-[#2a241d]">{p.label}</span>
                          </div>
                          {extracted ? (
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="font-semibold text-[#234d37] inline-flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                <span>{clue?.name}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  playClick(480);
                                  setExpandedNotes((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(p.id)) next.delete(p.id);
                                    else next.add(p.id);
                                    return next;
                                  });
                                }}
                                className="text-[#6d6354] hover:text-[#191714] inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <span>{noteOpen ? '收起' : '批注'}</span>
                                {noteOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onExtractPassage(inspectedDoc.id, p.id, p.extractClueId)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            >
                              <CrpgClueIcon className="w-3 h-3 text-[#f3d48a]" />
                              <span>划线取证</span>
                            </button>
                          )}
                        </div>
                        <blockquote
                          className={`font-display text-[13.5px] leading-relaxed ${
                            extracted
                              ? 'text-[#191714] underline decoration-[#234d37]/55 decoration-1 underline-offset-[5px]'
                              : 'text-[#241f1a] underline decoration-[#8c2e26]/55 decoration-dashed underline-offset-[5px]'
                          }`}
                        >
                          「{p.quote}」
                        </blockquote>
                        {extracted && noteOpen && p.analysis && (
                          <p className="text-xs text-[#595043] bg-[#efe5d0] border-l-2 border-[#8c2e26] px-3 py-1.5 leading-relaxed">
                            {p.analysis}
                          </p>
                        )}
                      </section>
                    );
                  })}
                </div>
              </div>
            ) : inspectedStoryItem ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-dashed border-[#c5b9a2]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-[#234d37]">
                      {getStoryItemMeta(inspectedStoryItem).isKey ? (
                        <KeyRound className="w-3.5 h-3.5" />
                      ) : (
                        <BookOpen className="w-3.5 h-3.5" />
                      )}
                      <span>
                        随身背包 ·{' '}
                        {getStoryItemMeta(inspectedStoryItem).isKey ? '关键物品' : '剧情信物'}
                      </span>
                    </div>
                    <h4 className="font-display text-lg font-bold text-[#191612]">
                      {inspectedStoryItem}
                    </h4>
                  </div>
                </div>
                <p className="text-[13px] text-[#3a332a] leading-[1.75]">
                  {getStoryItemMeta(inspectedStoryItem).desc}
                </p>
              </>
            ) : (
              <p className="text-xs text-[#6d6354]">
                点击左侧装备槽位或上方背包格子，即可查看详情并穿戴/卸下。
              </p>
            )}
          </article>

          <p className="text-[11px] text-[#756956] text-right">
            提示：更多夜间装束与勘查工具可在「暗巷情报行」购置，购入后将收入装备栏或背包。
          </p>
        </section>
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

                  <div className="flex items-start gap-3.5">
                    <WoodcutItemArt itemKey={item.id} className="w-16 h-16 mt-0.5" />
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="text-[10px] font-mono-num tracking-widest text-[#d9b66c]">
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
              <span>纸质文档 {collectedDossiersCount}/{DOSSIERS.length}</span>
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

