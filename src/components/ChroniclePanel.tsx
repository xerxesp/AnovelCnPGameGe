import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Dices, Eye, Flame, Hammer, Lock, ShieldOff, Sparkles, X } from 'lucide-react';
import { CrpgTraitIcon } from './CrpgIcons';
import {
  TRAITS,
  type DialogueChoice,
  type DialogueNode,
  type MapId,
  type TraitId,
} from '../data/crpgWorld';
import { resolveSpeakerPortrait } from '../data/portraits';
import type { ChaosSkillId } from '../data/skillArchive';
import type { TimePhaseId } from '../engine/clockSchedule';
import type { NpcAttitudeResult } from '../engine/worldEchoEngine';
import {
  canDismantleCommandNode,
  CHAOS_FLOOR_META,
  getCommandChainForEntity,
  getDistrictOpinionPressure,
  getEntitySabotageSpec,
  getEntitySocialConflict,
  getOpinionPressureMeta,
  type ChaosWorldState,
  type CommandNodeDef,
  type EliteCommandChainDef,
  type SabotagePropSpec,
  type SocialConflictDef,
} from '../engine/chaosSystem';
import { hasNpcVoiceProfile, startNpcSpeech, stopNpcSpeech } from '../utils/sound';

/** Pure exit or modal-open choices remain repeatable; story/reward/branch choices lock after selection. */
export function isRepeatableChoice(choice: DialogueChoice): boolean {
  if (choice.check) return false;
  if (
    choice.nextNodeId ||
    choice.costCoins ||
    choice.grantCoins ||
    choice.grantClues?.length ||
    choice.unlockTruth !== undefined ||
    choice.unlockMap ||
    choice.completeBranchKey
  ) {
    return false;
  }
  return Boolean(choice.endConversation || choice.openModal || choice.openPuzzleId);
}

export interface ChronicleEntry {
  id: string;
  kind: 'narration' | 'speech' | 'player' | 'inner' | 'roll' | 'reward' | 'branch';
  speaker?: string;
  trait?: TraitId;
  text: string;
  detail?: string;
}

interface ChroniclePanelProps {
  open: boolean;
  entries: ChronicleEntry[];
  activeNode: DialogueNode | null;
  activeEntityId?: string | null;
  activeScheduleNote?: string | null;
  activeAttitude: NpcAttitudeResult | null;
  activeGearTags: string[];
  timePhase: TimePhaseId;
  coins: number;
  consistentLinkCount: number;
  verifiedTargetIds: Set<string>;
  collectedClues: Set<number>;
  collectedDossiers?: Set<string>;
  currentMap?: MapId;
  chaosState?: ChaosWorldState | null;
  usedChoiceIds: Set<string>;
  failedWhiteChecks: Record<string, number>;
  passedChecks: Set<string>;
  attemptedRedChecks: Set<string>;
  onSelectChoice: (choice: DialogueChoice, effectiveDifficulty?: number) => void;
  onObserveConflict?: (conflict: SocialConflictDef) => void;
  onInstigateConflict?: (conflict: SocialConflictDef) => void;
  onTriggerSabotage?: (spec: SabotagePropSpec) => void;
  onDismantleCommand?: (chain: EliteCommandChainDef, node: CommandNodeDef) => void;
  unlockedChaosSkills?: ChaosSkillId[];
  onOpenChaosSkill?: (chaosId: ChaosSkillId) => void;
  onClose: () => void;
}

/** 2d6 probability of rolling >= difficulty */
function calc2d6Chance(difficulty: number): number {
  if (difficulty <= 2) return 100;
  if (difficulty > 12) return 0;
  let ways = 0;
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      if (a + b >= difficulty) ways++;
    }
  }
  return Math.round((ways / 36) * 100);
}

interface EvaluatedChoice {
  choice: DialogueChoice;
  disabled: boolean;
  disabledReason?: string;
  effectiveDiff?: number;
  checkChance?: number;
  isWhiteRetryUnlocked?: boolean;
  isUsedLocked?: boolean;
}

/**
 * Classic CRPG Bottom-Center Dialogue Box (obsidian-walnut & antique brass).
 * - Opens exclusively during active NPC / object conversations.
 * - Left column: woodcut speaker portrait, name, schedule note, and live attitude.
 * - Right column: literary prose conversation script (with inline player replies,
 *   inner voices, and dice ledger lines) above flat numbered dialogue choices (1–6).
 */
export const ChroniclePanel: React.FC<ChroniclePanelProps> = ({
  open,
  entries,
  activeNode,
  activeEntityId,
  activeScheduleNote,
  activeAttitude,
  activeGearTags,
  timePhase,
  coins,
  consistentLinkCount,
  verifiedTargetIds,
  collectedClues,
  collectedDossiers,
  currentMap = 'yard',
  chaosState,
  usedChoiceIds,
  failedWhiteChecks,
  passedChecks,
  attemptedRedChecks,
  onSelectChoice,
  onObserveConflict,
  onInstigateConflict,
  onTriggerSabotage,
  onDismantleCommand,
  unlockedChaosSkills = [],
  onOpenChaosSkill,
  onClose,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [chaosPanelOpen, setChaosPanelOpen] = useState(false);
  const lastSpokenIdRef = useRef<string | null>(null);
  const typeTimerRef = useRef<number | null>(null);
  const [typingState, setTypingState] = useState<{
    entryId: string;
    shown: number;
    done: boolean;
  } | null>(null);

  const portrait = resolveSpeakerPortrait(
    activeEntityId,
    activeNode?.npcName,
    activeNode?.speaker
  );

  const latestSpeechEntry = useMemo(() => {
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].kind === 'speech') return entries[i];
    }
    return null;
  }, [entries]);

  const stopTypewriter = () => {
    if (typeTimerRef.current !== null) {
      window.clearTimeout(typeTimerRef.current);
      typeTimerRef.current = null;
    }
  };

  useEffect(() => {
    setPortraitFailed(false);
  }, [portrait.src]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [open, entries.length, activeNode?.id]);

  // Synchronized continuous simulated NPC speech + crisp typewriter reveal
  useEffect(() => {
    if (!open || !activeNode) {
      stopTypewriter();
      stopNpcSpeech();
      setTypingState(null);
      if (!open) {
        lastSpokenIdRef.current = latestSpeechEntry?.id ?? null;
      }
      return;
    }

    if (!latestSpeechEntry || latestSpeechEntry.id === lastSpokenIdRef.current) {
      return;
    }

    lastSpokenIdRef.current = latestSpeechEntry.id;
    stopTypewriter();
    stopNpcSpeech();

    const fullText = latestSpeechEntry.text;
    const shouldVoice = hasNpcVoiceProfile(activeNode.speaker, activeNode.npcName);
    const reducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (shouldVoice) {
      startNpcSpeech(fullText, {
        speaker: activeNode.speaker,
        npcName: activeNode.npcName,
      });
    }

    if (!shouldVoice || reducedMotion || fullText.length === 0) {
      setTypingState({ entryId: latestSpeechEntry.id, shown: fullText.length, done: true });
      return;
    }

    let cursor = 0;
    const entryId = latestSpeechEntry.id;
    setTypingState({ entryId, shown: 0, done: false });

    const step = () => {
      cursor = Math.min(fullText.length, cursor + 1);
      const finished = cursor >= fullText.length;
      setTypingState({ entryId, shown: cursor, done: finished });

      const el = scrollRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }

      if (finished) {
        typeTimerRef.current = null;
        return;
      }

      const ch = fullText[cursor - 1];
      const delay = /[。！？.!?…—]/.test(ch)
        ? 105
        : /[，、；：,:;]/.test(ch)
        ? 64
        : 34;
      typeTimerRef.current = window.setTimeout(step, delay);
    };

    typeTimerRef.current = window.setTimeout(step, 26);

    return () => {
      stopTypewriter();
    };
  }, [open, activeNode?.id, activeNode?.speaker, activeNode?.npcName, latestSpeechEntry?.id]);

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      stopTypewriter();
      stopNpcSpeech();
    };
  }, []);

  const isNpcSpeaking = Boolean(
    open && activeNode && typingState && !typingState.done
  );

  const finishActiveSpeechImmediately = () => {
    if (!typingState || typingState.done) return;
    stopTypewriter();
    stopNpcSpeech();
    if (latestSpeechEntry && latestSpeechEntry.id === typingState.entryId) {
      setTypingState({
        entryId: latestSpeechEntry.id,
        shown: latestSpeechEntry.text.length,
        done: true,
      });
    } else {
      setTypingState(null);
    }
  };

  // Filter and evaluate choices against Truth targets, gear tags, time phase, links, and Red/White check locks
  const evaluatedChoices: EvaluatedChoice[] = (activeNode?.choices ?? [])
    .filter((c) => {
      if (c.requireTargetId && !verifiedTargetIds.has(c.requireTargetId)) return false;
      if (c.requireClueId !== undefined && !collectedClues.has(c.requireClueId)) return false;
      if (c.requireGearTag && !activeGearTags.includes(c.requireGearTag)) return false;
      if (c.requireTimePhases && !c.requireTimePhases.includes(timePhase)) return false;
      if (
        c.requireMinConsistentLinks !== undefined &&
        consistentLinkCount < c.requireMinConsistentLinks
      ) {
        return false;
      }
      return true;
    })
    .map((choice) => {
      let disabled = false;
      let disabledReason: string | undefined;
      let effectiveDiff: number | undefined;
      let checkChance: number | undefined;
      let isWhiteRetryUnlocked = false;
      let isUsedLocked = false;

      if (!choice.check && !isRepeatableChoice(choice) && usedChoiceIds.has(choice.id)) {
        disabled = true;
        isUsedLocked = true;
        disabledReason = '已问';
      } else if (choice.costCoins && coins < choice.costCoins) {
        disabled = true;
        disabledReason = `金币不足（需 ${choice.costCoins}）`;
      }

      if (choice.check) {
        const attMod = activeAttitude?.checkDiffMod ?? 0;
        effectiveDiff = Math.max(4, Math.min(11, choice.check.difficulty - 2 + attMod));
        checkChance = calc2d6Chance(effectiveDiff);

        if (choice.check.kind === 'red') {
          if (attemptedRedChecks.has(choice.id)) {
            disabled = true;
            disabledReason = '已定局';
          }
        } else if (passedChecks.has(choice.id)) {
          disabled = true;
          disabledReason = '已通过';
        } else if (failedWhiteChecks[choice.id] !== undefined) {
          isWhiteRetryUnlocked = true;
        }
      }

      return {
        choice,
        disabled,
        disabledReason,
        effectiveDiff,
        checkChance,
        isWhiteRetryUnlocked,
        isUsedLocked,
      };
    });

  // Keyboard 1–6 selects dialogue choices; Space/Enter skips active typewriter text
  useEffect(() => {
    if (!open || !activeNode) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if ((e.key === ' ' || e.key === 'Enter') && isNpcSpeaking) {
        e.preventDefault();
        finishActiveSpeechImmediately();
        return;
      }

      const num = Number(e.key);
      if (num >= 1 && num <= evaluatedChoices.length) {
        const item = evaluatedChoices[num - 1];
        if (!item.disabled) {
          e.preventDefault();
          stopTypewriter();
          stopNpcSpeech();
          onSelectChoice(item.choice, item.effectiveDiff);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, activeNode, evaluatedChoices, isNpcSpeaking, onSelectChoice]);

  if (!open || !activeNode) return null;

  const entityConflict = getEntitySocialConflict(activeEntityId);
  const entitySabotage = getEntitySabotageSpec(activeEntityId);
  const entityCommand = getCommandChainForEntity(activeEntityId);
  const activeDistrict = entityConflict?.district ?? entitySabotage?.district ?? entityCommand?.chain.district ?? currentMap;
  const opinionLevel = chaosState ? getDistrictOpinionPressure(chaosState, activeDistrict) : 0;
  const opinionMeta = getOpinionPressureMeta(opinionLevel);
  const latestDistrictEvent = chaosState
    ? [...chaosState.recentEvents].reverse().find((ev) => ev.district === activeDistrict) ?? null
    : null;
  const hasChaosActions = Boolean(entityConflict || entitySabotage || entityCommand || opinionLevel > 0 || latestDistrictEvent);
  const hasSocialChaos = unlockedChaosSkills.includes('social_chaos');
  const hasPhysicalChaos = unlockedChaosSkills.includes('physical_chaos');
  const hasPowerChaos = unlockedChaosSkills.includes('power_chaos');

  const attitudeColor =
    activeAttitude?.level === 'hostile'
      ? '#e2887d'
      : activeAttitude?.level === 'allied'
      ? '#83c9a4'
      : '#c9bea8';

  const latestSpeechId = latestSpeechEntry?.id;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-label={`对话：${activeNode.speaker}`}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(960px,calc(100%-24px))] h-[min(390px,49vh)] min-h-[296px] max-h-[calc(100vh-88px)] flex flex-row overflow-hidden bg-[#14110e]/95 backdrop-blur-[6px] border border-[#c59b45]/55 shadow-[0_24px_64px_rgba(0,0,0,0.78),inset_0_0_0_1px_rgba(246,232,196,0.08)] text-[#efe5d0] animate-fade-slide"
    >
      {/* Hairline brass corner reticle ticks */}
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-[#e3c278]/85" />
      <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-[#e3c278]/85" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#e3c278]/85" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#e3c278]/85" />

      {/* Left Column: Classic CRPG Portrait & Speaker Presence */}
      <aside className="hidden sm:flex w-[166px] shrink-0 flex-col bg-[#0e0c09]/92 border-r border-[#c59b45]/25 px-3.5 py-3.5">
        <div className="w-full aspect-[3/4] overflow-hidden border border-[#c59b45]/55 bg-[#1f1914] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.65)] shrink-0">
          {portrait.src && !portraitFailed ? (
            <img
              src={portrait.src}
              alt={portrait.alt}
              referrerPolicy="no-referrer"
              onError={() => setPortraitFailed(true)}
              className={`w-full h-full object-cover object-top ${
                portrait.harmonizePrint ? 'woodcut-tone' : ''
              }`}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-[#f4ede0]"
              style={{
                background: `radial-gradient(circle at 50% 35%, ${portrait.accent}88 0%, #14110e 86%)`,
              }}
            >
              <span className="font-display text-3xl font-bold">{portrait.monogram}</span>
            </div>
          )}
        </div>

        <div className="mt-2.5 text-center min-w-0">
          <h2 className="font-display text-[17px] font-bold text-[#f4e8cd] leading-tight truncate tracking-wide">
            {activeNode.speaker}
          </h2>
          {activeScheduleNote && (
            <p className="mt-1 text-[11px] leading-[1.4] text-[#a79b86] line-clamp-2">
              {activeScheduleNote}
            </p>
          )}
        </div>

        {activeAttitude && (
          <div className="mt-auto pt-2.5 border-t border-[#c59b45]/18 text-center text-[11px] leading-snug space-y-0.5">
            <div className="font-semibold" style={{ color: attitudeColor }}>
              态度 · {activeAttitude.label}
              {activeAttitude.checkDiffMod !== 0 && (
                <span className="font-mono-num ml-1">
                  ({activeAttitude.checkDiffMod > 0 ? `+${activeAttitude.checkDiffMod}` : activeAttitude.checkDiffMod})
                </span>
              )}
            </div>
            <p className="text-[10.5px] text-[#9b8f7b] line-clamp-2">
              {activeAttitude.reason}
            </p>
          </div>
        )}
      </aside>

      {/* Right Column: Prose Transcript + Flat Numbered Player Choices */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {/* Slim Top Strip */}
        <header className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-2 border-b border-[#c59b45]/20 bg-[#1a1612]/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="sm:hidden w-8 h-10 shrink-0 overflow-hidden border border-[#c59b45]/55 bg-[#1f1914]">
              {portrait.src && !portraitFailed ? (
                <img
                  src={portrait.src}
                  alt={portrait.alt}
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className={`w-full h-full object-cover object-top ${
                    portrait.harmonizePrint ? 'woodcut-tone' : ''
                  }`}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display text-sm font-bold text-[#f4ede0]">
                  {portrait.monogram}
                </div>
              )}
            </div>
            <div className="min-w-0 flex items-center gap-2 text-[12px] text-[#d5c6a8]">
              <span className="sm:hidden font-display text-[15px] font-bold text-[#f4e8cd] truncate">
                {activeNode.speaker}
              </span>
              <span className="hidden sm:inline font-display text-[15px] font-bold text-[#e6c985] tracking-wide truncate">
                {activeNode.speaker}
              </span>
              {activeAttitude && (
                <span className="sm:hidden text-[11px] shrink-0" style={{ color: attitudeColor }}>
                  · {activeAttitude.label}
                </span>
              )}
              {isNpcSpeaking && (
                <span className="text-[11px] text-[#b9a88a] whitespace-nowrap shrink-0">
                  · 点击或按 Space 略过逐字
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasChaosActions && chaosState && (
              <button
                type="button"
                onClick={() => setChaosPanelOpen((v) => !v)}
                className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  chaosPanelOpen
                    ? 'border-[#e3b25d] bg-[#3f2c17] text-[#fbead0]'
                    : 'border-[#c59b45]/45 bg-[#221a12] text-[#e0c482] hover:border-[#e3b25d]'
                }`}
              >
                <Flame className="w-3 h-3 text-[#d97c52]" />
                <span>混乱手段</span>
                {opinionLevel > 0 && (
                  <span className="font-mono text-[10px]" style={{ color: opinionMeta.color }}>
                    · 舆{opinionLevel}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopTypewriter();
                stopNpcSpeech();
                onClose();
              }}
              title="结束当前对话 [Esc]"
              className="text-[11.5px] text-[#b8aa92] hover:text-[#f5ead2] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer px-1.5 py-0.5"
            >
              <span>离开</span>
              <span className="hidden sm:inline font-mono-num text-[10px] text-[#8d806b]">[Esc]</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Inline Chaos Control Deck (strictly inside dialogue panel, no global HUD meter!) */}
        {chaosPanelOpen && chaosState && hasChaosActions && (
          <div className="shrink-0 border-b border-[#c59b45]/35 bg-[#1b1510] px-4 py-2.5 text-[11.5px] space-y-2 max-h-[168px] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c59b45]/18 pb-1">
              <span className="font-mono text-[10.5px]" style={{ color: opinionMeta.color }}>
                本区舆论：{opinionMeta.label} · {opinionMeta.effectText}
              </span>
              {chaosState.playerBuffs.length > 0 && (
                <span className="font-mono text-[10px] text-[#83c9a4]">
                  增益：{chaosState.playerBuffs.map((b) => b.title).join(' / ')}
                </span>
              )}
            </div>

            {latestDistrictEvent && (
              <div className="border-l-2 border-[#d9b265] bg-[#251d14] px-2.5 py-1 text-[11px] text-[#e8dcc2]">
                <strong className="text-[#f0c775]">{latestDistrictEvent.title}：</strong>
                <span>{latestDistrictEvent.summary}</span>
              </div>
            )}

            {entityConflict && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[#f1e7d2]">
                    社会混乱 · {entityConflict.pairLabel}（{entityConflict.title}）
                  </div>
                  <p className="text-[10.5px] text-[#b8aa92]">
                    {entityConflict.stageLines[chaosState.socialStages[entityConflict.id] ?? 'dormant']}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!chaosState.observedConflicts.includes(entityConflict.id) && onObserveConflict && (
                    <button
                      type="button"
                      onClick={() => onObserveConflict(entityConflict)}
                      className="inline-flex items-center gap-1 border border-[#c59b45]/55 bg-[#261f16] px-2 py-1 text-[10.5px] text-[#e5cfa0] hover:bg-[#382d1f] cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>观察破绽</span>
                    </button>
                  )}
                  {onInstigateConflict && (
                    hasSocialChaos ? (
                      <button
                        type="button"
                        disabled={(chaosState.socialStages[entityConflict.id] ?? 'dormant') === 'uproar'}
                        onClick={() => onInstigateConflict(entityConflict)}
                        className="inline-flex items-center gap-1 border border-[#c44a3f] bg-[#4a201b] px-2.5 py-1 text-[10.5px] font-bold text-[#fae6e0] hover:bg-[#622a23] disabled:opacity-45 cursor-pointer"
                      >
                        <Flame className="w-3 h-3" />
                        <span>挑拨离间</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenChaosSkill?.('social_chaos')}
                        title="前往技艺档案 [K] 的质疑列点亮「社会混乱 · 舆论煽动」"
                        className="inline-flex items-center gap-1 border border-[#8c7e66] bg-[#2a231b] px-2.5 py-1 text-[10.5px] font-bold text-[#d9c7a3] hover:border-[#e3b25d] cursor-pointer"
                      >
                        <Lock className="w-3 h-3 text-[#d9b265]" />
                        <span>需点亮社会混乱 [K]</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            {entitySabotage && onTriggerSabotage && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#c59b45]/12 pt-1.5">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[#f1e7d2]">
                    物理混乱 · {entitySabotage.label}
                  </div>
                  <p className="text-[10.5px] text-[#b8aa92]">
                    生成「{CHAOS_FLOOR_META[entitySabotage.floorKind].name}」（{CHAOS_FLOOR_META[entitySabotage.floorKind].shortTag}）
                  </p>
                </div>
                {hasPhysicalChaos ? (
                  <button
                    type="button"
                    onClick={() => onTriggerSabotage(entitySabotage)}
                    className="inline-flex items-center gap-1 border border-[#d9b265] bg-[#3d2e17] px-2.5 py-1 text-[10.5px] font-bold text-[#faedd0] hover:bg-[#523d1e] cursor-pointer shrink-0"
                  >
                    <Hammer className="w-3 h-3" />
                    <span>破坏场景 (QTE)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenChaosSkill?.('physical_chaos')}
                    title="前往技艺档案 [K] 的创新列点亮「物理混乱 · 场景破坏」"
                    className="inline-flex items-center gap-1 border border-[#8c7e66] bg-[#2a231b] px-2.5 py-1 text-[10.5px] font-bold text-[#d9c7a3] hover:border-[#e3b25d] cursor-pointer shrink-0"
                  >
                    <Lock className="w-3 h-3 text-[#d9b265]" />
                    <span>需点亮物理混乱 [K]</span>
                  </button>
                )}
              </div>
            )}

            {entityCommand && onDismantleCommand && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#c59b45]/12 pt-1.5">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[#f1e7d2]">
                    权力混乱 · {entityCommand.chain.eliteName} · {entityCommand.node.label}
                  </div>
                  <p className="text-[10.5px] text-[#b8aa92]">
                    {chaosState.dismantledNodes.includes(entityCommand.node.id)
                      ? `已瓦解：「${entityCommand.node.traitDisplayName}」已失效`
                      : entityCommand.node.description}
                  </p>
                </div>
                {(() => {
                  const done = chaosState.dismantledNodes.includes(entityCommand.node.id);
                  if (!done && !hasPowerChaos) {
                    return (
                      <button
                        type="button"
                        onClick={() => onOpenChaosSkill?.('power_chaos')}
                        title="前往技艺档案 [K] 的秩序列点亮「权力混乱 · 指挥链拆解」"
                        className="inline-flex items-center gap-1 border border-[#8c7e66] bg-[#2a231b] px-2.5 py-1 text-[10.5px] font-bold text-[#d9c7a3] hover:border-[#e3b25d] cursor-pointer shrink-0"
                      >
                        <Lock className="w-3 h-3 text-[#d9b265]" />
                        <span>需点亮权力混乱 [K]</span>
                      </button>
                    );
                  }
                  const chk = canDismantleCommandNode(
                    chaosState,
                    entityCommand.node,
                    entityCommand.chain.district,
                    collectedClues,
                    collectedDossiers ?? new Set()
                  );
                  return (
                    <button
                      type="button"
                      disabled={done || !chk.ok}
                      title={!done && !chk.ok ? chk.reason : undefined}
                      onClick={() => onDismantleCommand(entityCommand.chain, entityCommand.node)}
                      className="inline-flex items-center gap-1 border border-[#5a9a86] bg-[#1e3d32] px-2.5 py-1 text-[10.5px] font-bold text-[#dff5ec] hover:bg-[#275142] disabled:opacity-45 cursor-pointer shrink-0"
                    >
                      <ShieldOff className="w-3 h-3" />
                      <span>{done ? '已瓦解' : chk.ok ? '瓦解指挥权' : '线索不足'}</span>
                    </button>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* Scrolling Literary Transcript (no chat bubbles) */}
        <div
          ref={scrollRef}
          onClick={isNpcSpeaking ? finishActiveSpeechImmediately : undefined}
          className={`flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-3.5 space-y-3 ${
            isNpcSpeaking ? 'cursor-pointer' : ''
          }`}
        >
          {entries.length === 0 ? (
            <div className="space-y-1">
              <div className="text-[12px] font-semibold tracking-wider text-[#d8b770]">
                {activeNode.speaker}
              </div>
              <p className="text-[14.5px] leading-[1.75] text-[#f2e8d4]">
                “{activeNode.text}”
              </p>
            </div>
          ) : (
            entries.map((entry, idx) => {
              const isLatestExchange =
                idx >= entries.length - 3 || entry.id === latestSpeechId;
              const fadeClass = isLatestExchange
                ? 'opacity-100'
                : 'opacity-50 hover:opacity-95 transition-opacity';

              if (entry.kind === 'player') {
                return (
                  <p
                    key={entry.id}
                    className={`${fadeClass} pl-4 text-[13.5px] leading-[1.65] text-[#c7b590] italic`}
                  >
                    <span className="not-italic font-semibold text-[#d8b770] mr-1.5">你：</span>
                    “{entry.text}”
                  </p>
                );
              }

              if (entry.kind === 'narration') {
                return (
                  <p
                    key={entry.id}
                    className={`${fadeClass} text-[13px] leading-[1.68] italic text-[#b6aa94]`}
                  >
                    {entry.speaker && (
                      <span className="not-italic text-[#9f9179] mr-1.5">
                        [{entry.speaker}]
                      </span>
                    )}
                    {entry.text}
                  </p>
                );
              }

              if (entry.kind === 'inner' && entry.trait) {
                const tDef = TRAITS[entry.trait];
                return (
                  <div
                    key={entry.id}
                    className={`${fadeClass} py-1.5 border-y border-dashed border-[#c59b45]/20 text-[13px] leading-[1.68]`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#de887e] mr-2">
                      <CrpgTraitIcon trait={entry.trait} className="w-3.5 h-3.5 shrink-0" />
                      <span>{tDef.voiceTitle}：</span>
                    </span>
                    <span className="italic text-[#d5c8b0]">{entry.text}</span>
                  </div>
                );
              }

              if (entry.kind === 'roll') {
                const isSuccess = entry.detail?.includes('成功');
                const isRed = entry.text.includes('红检定');
                return (
                  <div
                    key={entry.id}
                    className={`${fadeClass} text-[12px] font-mono-num flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#c9bda6]`}
                  >
                    <Dices
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isRed ? 'text-[#e2887d]' : 'text-[#d8b770]'
                      }`}
                    />
                    <span>{entry.text}</span>
                    {entry.detail && (
                      <>
                        <span aria-hidden="true" className="text-[#6d6251]">·</span>
                        <span
                          className={`font-semibold ${
                            isSuccess ? 'text-[#83c9a4]' : 'text-[#e2887d]'
                          }`}
                        >
                          {entry.detail}
                        </span>
                      </>
                    )}
                  </div>
                );
              }

              if (entry.kind === 'reward' || entry.kind === 'branch') {
                const isBranch = entry.kind === 'branch';
                return (
                  <div
                    key={entry.id}
                    className={`${fadeClass} text-[12.5px] leading-[1.6] ${
                      isBranch ? 'text-[#e8a399]' : 'text-[#8fd1ae]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      {isBranch ? (
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{entry.text}</span>
                    </span>
                    {entry.detail && (
                      <span className="text-[#b8aa92] ml-2 text-[12px]">{entry.detail}</span>
                    )}
                  </div>
                );
              }

              const isTypingThis = Boolean(
                typingState && !typingState.done && typingState.entryId === entry.id
              );
              const shownText = isTypingThis
                ? entry.text.slice(0, typingState!.shown)
                : entry.text;

              return (
                <div key={entry.id} className={`${fadeClass} space-y-0.5`}>
                  {entry.speaker && (
                    <div className="text-[12px] font-semibold tracking-wider text-[#d8b770]">
                      {entry.speaker}
                    </div>
                  )}
                  <p className="text-[14.5px] leading-[1.74] tracking-[0.01em] text-[#f4ead6]">
                    “{shownText}
                    {isTypingThis ? (
                      <span
                        aria-hidden="true"
                        className="inline-block w-[6px] h-[14px] ml-0.5 align-middle bg-[#d8b770]/85 animate-pulse"
                      />
                    ) : (
                      '”'
                    )}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Classic CRPG Numbered Player Response Deck */}
        <div className="shrink-0 border-t border-[#c59b45]/28 bg-[#0f0c09]/92 px-3 sm:px-4 py-2.5 max-h-[46%] overflow-y-auto">
          <div className="space-y-0.5">
            {evaluatedChoices.map((item, index) => {
              const {
                choice,
                disabled,
                disabledReason,
                effectiveDiff,
                checkChance,
                isWhiteRetryUnlocked,
                isUsedLocked,
              } = item;
              const used = usedChoiceIds.has(choice.id);
              const isBranchExclusive = Boolean(choice.requireTargetId);
              const isTruthLinkChoice = choice.requireMinConsistentLinks !== undefined;
              const isRedCheck = choice.check?.kind === 'red';
              const isSpecialBypass = Boolean(
                choice.requireGearTag || choice.requireTimePhases
              );
              const isPuzzleChoice = Boolean(choice.openPuzzleId);

              let textTone = 'text-[#f2e8d4] group-hover:text-[#fff6e0]';
              if (disabled) {
                textTone = 'text-[#6e6454]';
              } else if (isRedCheck) {
                textTone = 'text-[#f0b4ac] group-hover:text-[#ffe4df]';
              } else if (isTruthLinkChoice) {
                textTone = 'text-[#9bd8b8] group-hover:text-[#d8f7e6]';
              } else if (isBranchExclusive) {
                textTone = 'text-[#edb6ae] group-hover:text-[#ffe4df]';
              } else if (isSpecialBypass || isPuzzleChoice) {
                textTone = 'text-[#ecd08e] group-hover:text-[#fff2cc]';
              } else if (used) {
                textTone = 'text-[#9a8e79] group-hover:text-[#dfd3bc]';
              }

              const metaParts: { text: string; color: string }[] = [];
              if (isRedCheck && checkChance !== undefined) {
                metaParts.push({
                  text: disabled ? '[红检定·已定局]' : `[红检定 ${checkChance}% · 不可逆]`,
                  color: disabled ? 'text-[#6e6454]' : 'text-[#e2887d]',
                });
              } else if (choice.check?.kind === 'white' && checkChance !== undefined) {
                metaParts.push({
                  text: disabled
                    ? '[白检定·已通过]'
                    : isWhiteRetryUnlocked
                    ? `[白检定 ${checkChance}% · 重试]`
                    : `[白检定 ${checkChance}%]`,
                  color: disabled
                    ? 'text-[#6e6454]'
                    : isWhiteRetryUnlocked
                    ? 'text-[#83c9a4]'
                    : 'text-[#d8b770]',
                });
              }
              if (isTruthLinkChoice) {
                metaParts.push({ text: '[图谱联动]', color: 'text-[#83c9a4]' });
              } else if (isBranchExclusive) {
                metaParts.push({ text: '[分支]', color: 'text-[#e2887d]' });
              } else if (isSpecialBypass) {
                metaParts.push({ text: '[特殊]', color: 'text-[#d8b770]' });
              } else if (isPuzzleChoice) {
                metaParts.push({ text: '[机关]', color: 'text-[#d8b770]' });
              }
              if (!choice.check && choice.costCoins) {
                metaParts.push({
                  text: `[-${choice.costCoins} 金币]`,
                  color: disabled ? 'text-[#6e6454]' : 'text-[#d8b770]',
                });
              }
              if (disabled && disabledReason && !choice.check) {
                metaParts.push({
                  text: `[${disabledReason}]`,
                  color: 'text-[#6e6454]',
                });
              }

              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (disabled) return;
                    stopTypewriter();
                    stopNpcSpeech();
                    onSelectChoice(choice, effectiveDiff);
                  }}
                  className={`group w-full text-left px-2.5 py-1.5 text-[13.5px] leading-[1.45] transition-colors flex items-start gap-2.5 focus-visible:outline-1 focus-visible:outline-[#d8b770] ${
                    disabled
                      ? 'cursor-not-allowed'
                      : 'cursor-pointer hover:bg-[#f0e5ce]/[0.08]'
                  }`}
                >
                  <span
                    className={`font-mono-num text-[12px] pt-[1px] shrink-0 w-5 text-right ${
                      disabled
                        ? 'text-[#5b5346]'
                        : 'text-[#c59b45] group-hover:text-[#f2d694]'
                    }`}
                  >
                    {index + 1}.
                  </span>

                  <span className={`min-w-0 flex-1 ${textTone}`}>
                    <span>{choice.label}</span>
                    {metaParts.length > 0 && (
                      <span className="ml-2 inline-flex flex-wrap items-center gap-1.5 text-[11.5px] font-mono-num">
                        {metaParts.map((m, mi) => (
                          <span key={mi} className={m.color}>
                            {m.text}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>

                  {disabled && (
                    <span className="shrink-0 pt-0.5 text-[#665d4e]">
                      {isUsedLocked ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
