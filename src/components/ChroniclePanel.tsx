import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Coins,
  Dices,
  Flame,
  KeyRound,
  Lock,
  MessageSquare,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { CrpgQuestIcon, CrpgTraitIcon, CrpgTruthWebIcon } from './CrpgIcons';
import { MastheadOrnamentStrip } from './BroadsheetShell';
import {
  TRAITS,
  type DialogueChoice,
  type DialogueNode,
  type TraitId,
} from '../data/crpgWorld';
import { resolveSpeakerPortrait } from '../data/portraits';
import type { TimePhaseId } from '../engine/clockSchedule';
import type { FactionStandingRecord } from '../engine/rpgSystems';
import type { NpcAttitudeResult } from '../engine/worldEchoEngine';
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
    choice.factionShifts ||
    choice.completeBranchKey
  ) {
    return false;
  }
  return Boolean(choice.endConversation || choice.openModal);
}

export interface ChronicleEntry {
  id: string;
  kind: 'narration' | 'speech' | 'inner' | 'roll' | 'reward' | 'branch';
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
  effectiveTraits: Record<TraitId, number>;
  gearBonuses: Record<TraitId, number>;
  activeGearTags: string[];
  timePhase: TimePhaseId;
  factions: FactionStandingRecord;
  coins: number;
  consistentLinkCount: number;
  verifiedTargetIds: Set<string>;
  collectedClues: Set<number>;
  usedChoiceIds: Set<string>;
  failedWhiteChecks: Record<string, number>;
  passedChecks: Set<string>;
  attemptedRedChecks: Set<string>;
  onSelectChoice: (choice: DialogueChoice, effectiveDifficulty?: number) => void;
  onClose: () => void;
}

/** 2d6 probability of rolling >= (difficulty - effectiveTrait) */
function calc2d6Chance(traitVal: number, difficulty: number): number {
  const needed = difficulty - traitVal;
  if (needed <= 2) return 100;
  if (needed > 12) return 0;
  let ways = 0;
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      if (a + b >= needed) ways++;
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
 * Contextual Travelling-At-Night CRPG Dialogue & Narration Pop-Up Drawer.
 * - Opens only on active dialogue / narration playback or manual toggle from bottom bar.
 * - Supports White Checks (retryable on trait/gear improvement), Irreversible Red Checks,
 *   multi-solution gates (Gear Tags, Time Phase, Faction Standing, Truth Canvas Linkage, Bribes),
 *   and dynamic NPC Attitude reactions driven by the Truth Canvas.
 */
export const ChroniclePanel: React.FC<ChroniclePanelProps> = ({
  open,
  entries,
  activeNode,
  activeEntityId,
  activeScheduleNote,
  activeAttitude,
  effectiveTraits,
  gearBonuses,
  activeGearTags,
  timePhase,
  factions,
  coins,
  consistentLinkCount,
  verifiedTargetIds,
  collectedClues,
  usedChoiceIds,
  failedWhiteChecks,
  passedChecks,
  attemptedRedChecks,
  onSelectChoice,
  onClose,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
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
        ? 110
        : /[，、；：,:;]/.test(ch)
        ? 68
        : 36;
      typeTimerRef.current = window.setTimeout(step, delay);
    };

    typeTimerRef.current = window.setTimeout(step, 28);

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

  // Filter and evaluate choices against Truth targets, gear tags, time phase, factions, links, and Red/White check locks
  const evaluatedChoices: EvaluatedChoice[] = (activeNode?.choices ?? [])
    .filter((c) => {
      if (c.requireTargetId && !verifiedTargetIds.has(c.requireTargetId)) return false;
      if (c.requireClueId !== undefined && !collectedClues.has(c.requireClueId)) return false;
      if (c.requireGearTag && !activeGearTags.includes(c.requireGearTag)) return false;
      if (c.requireTimePhases && !c.requireTimePhases.includes(timePhase)) return false;
      if (
        c.requireMinFaction &&
        factions[c.requireMinFaction.factionId] < c.requireMinFaction.min
      ) {
        return false;
      }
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
        disabledReason = '已选择过';
      } else if (choice.costCoins && coins < choice.costCoins) {
        disabled = true;
        disabledReason = `需 ${choice.costCoins} 金币（不足）`;
      }

      if (choice.check) {
        const traitVal = effectiveTraits[choice.check.trait];
        const attMod = activeAttitude?.checkDiffMod ?? 0;
        effectiveDiff = Math.max(4, Math.min(15, choice.check.difficulty + attMod));
        checkChance = calc2d6Chance(traitVal, effectiveDiff);

        if (choice.check.kind === 'red') {
          if (attemptedRedChecks.has(choice.id)) {
            disabled = true;
            disabledReason = '红检定已定局（不可逆）';
          }
        } else {
          // White Check logic
          if (passedChecks.has(choice.id)) {
            disabled = true;
            disabledReason = '白检定已通过';
          } else if (failedWhiteChecks[choice.id] !== undefined) {
            const failedAtVal = failedWhiteChecks[choice.id];
            if (traitVal <= failedAtVal) {
              disabled = true;
              disabledReason = `暂锁（需提升${TRAITS[choice.check.trait].name}或换装后重掷）`;
            } else {
              isWhiteRetryUnlocked = true;
            }
          }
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

  // Keyboard 1-6 shortcuts for active non-disabled dialogue choices
  useEffect(() => {
    if (!open || !activeNode || evaluatedChoices.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const num = Number(e.key);
      if (num >= 1 && num <= evaluatedChoices.length) {
        const item = evaluatedChoices[num - 1];
        if (!item.disabled) {
          e.preventDefault();
          onSelectChoice(item.choice, item.effectiveDiff);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, activeNode, evaluatedChoices, onSelectChoice]);

  if (!open) return null;

  return (
    <aside
      aria-label="叙事与对话"
      className="absolute top-3.5 right-3.5 bottom-[76px] z-25 w-[min(440px,calc(100%-28px))] broadsheet-surface flex flex-col min-h-0 text-[#1d1914] animate-fade-slide"
    >
      {/* Header: Deep Charcoal Broadsheet Masthead with Framed Portrait */}
      <div className="shrink-0 px-4 py-3 broadsheet-masthead text-[#f1e7d2] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* 3:4 1940s Woodblock Portrait Frame */}
          <div className="w-13 h-[68px] shrink-0 overflow-hidden border border-[#c59b45]/60 bg-[#251d17] relative">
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
                className="w-full h-full flex flex-col items-center justify-center text-[#f4ede0]"
                style={{
                  background: `radial-gradient(circle at 50% 35%, ${portrait.accent}88 0%, #191714 85%)`,
                }}
              >
                <span className="font-display text-xl font-bold">{portrait.monogram}</span>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="text-[10px] font-mono-num text-[#c59b45] flex items-center gap-1.5 whitespace-nowrap tracking-wider">
              <MessageSquare className="w-3 h-3 shrink-0" />
              <span>{activeNode ? '对话进行中' : '雾钟行记'}</span>
              <span aria-hidden="true">·</span>
              <span>{activeNode ? '数字键 1–6' : '夜行日志'}</span>
            </div>
            <h2 className="font-display text-lg font-bold text-[#f4ede0] truncate mt-0.5 tracking-wide inline-flex items-center gap-2 max-w-full">
              <span className="truncate">{activeNode ? activeNode.speaker : '深夜行记'}</span>
              {isNpcSpeaking && (
                <span
                  aria-label="正在说话"
                  className="inline-flex items-end gap-[2px] h-3.5 shrink-0"
                >
                  <span className="w-[2px] h-2 bg-[#c59b45] animate-pulse" />
                  <span className="w-[2px] h-3.5 bg-[#e6c273] animate-pulse [animation-delay:120ms]" />
                  <span className="w-[2px] h-2.5 bg-[#c59b45] animate-pulse [animation-delay:240ms]" />
                </span>
              )}
            </h2>
            {activeScheduleNote && (
              <p className="text-[11px] font-medium tracking-[0.05em] leading-[1.45] text-[#cfc4af] truncate mt-0.5">
                {activeScheduleNote}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          title={activeNode ? '暂离当前对话并收起窗口' : '收起行记窗口'}
          className="px-2.5 py-1.5 text-xs font-bold bg-[#f1e7d2] border border-[#191714] text-[#191714] hover:bg-[#ded2b8] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start"
        >
          <span>收起</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <MastheadOrnamentStrip
        editionLabel="口供纪要 · 一九四八"
        stampLabel="口供"
      />

      {/* Live NPC Attitude & Truth-Echo Banner */}
      {activeNode && activeAttitude && (
        <div className="shrink-0 px-4 py-1.5 bg-[#dfd3bc] border-b border-[#191714]/40 flex items-center justify-between gap-3 text-[11px]">
          <div className="min-w-0 flex items-center gap-2">
            <span
              className="font-bold shrink-0"
              style={{
                color:
                  activeAttitude.level === 'hostile'
                    ? '#8c2e26'
                    : activeAttitude.level === 'allied'
                    ? '#23533a'
                    : '#4c453a',
              }}
            >
              态度：{activeAttitude.label}
            </span>
            <span aria-hidden="true" className="text-[#8c816f]">·</span>
            <span className="text-[#4c453a] truncate">{activeAttitude.reason}</span>
          </div>
          {activeAttitude.checkDiffMod !== 0 && (
            <span
              className={`font-mono-num shrink-0 font-bold ${
                activeAttitude.checkDiffMod < 0 ? 'text-[#23533a]' : 'text-[#8c2e26]'
              }`}
            >
              难度 {activeAttitude.checkDiffMod > 0 ? `+${activeAttitude.checkDiffMod}` : activeAttitude.checkDiffMod}
            </span>
          )}
        </div>
      )}

      {/* Scrollable Newsprint Cut-Paper Transcript */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 space-y-3 bg-[#e6dcc6]/90"
      >
        {entries.length === 0 ? (
          <p className="text-xs text-[#5c5345] py-8 text-center">
            尚无记录。在街区中走近人物、物证或档案即可触发对白与叙事。
          </p>
        ) : (
          entries.map((entry, idx) => {
            const isRecent = idx >= entries.length - 3;
            const opacityClass = isRecent
              ? 'opacity-100'
              : 'opacity-60 hover:opacity-100 transition-opacity';

            if (entry.kind === 'inner' && entry.trait) {
              const tDef = TRAITS[entry.trait];
              return (
                <div
                  key={entry.id}
                  className={`${opacityClass} px-3.5 py-2.5 bg-[#dfd3b8] border border-dashed border-[#6b604e] text-[13px] leading-[1.68] tracking-[0.01em]`}
                >
                  <div className="text-xs font-bold mb-1 text-[#8c2e26] inline-flex items-center gap-1.5">
                    <CrpgTraitIcon trait={entry.trait} className="w-3.5 h-3.5 shrink-0" />
                    <span>{tDef.voiceTitle}</span>
                  </div>
                  <p className="italic text-[#332d25]">{entry.text}</p>
                </div>
              );
            }

            if (entry.kind === 'roll') {
              const isRed = entry.text.includes('红检定');
              return (
                <div
                  key={entry.id}
                  className={`${opacityClass} px-3.5 py-2 bg-[#191714] border-2 text-[#f1e7d2] text-xs font-mono-num flex items-center justify-between gap-2 ${
                    isRed ? 'border-[#8c2e26]' : 'border-[#c59b45]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Dices
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isRed ? 'text-[#ef8e85]' : 'text-[#c59b45]'
                      }`}
                    />
                    <span>{entry.text}</span>
                  </span>
                  {entry.detail && (
                    <span
                      className={`shrink-0 font-bold ${
                        entry.detail.includes('成功') ? 'text-[#81cfa3]' : 'text-[#ef8e85]'
                      }`}
                    >
                      {entry.detail}
                    </span>
                  )}
                </div>
              );
            }

            if (entry.kind === 'reward' || entry.kind === 'branch') {
              return (
                <div
                  key={entry.id}
                  className={`${opacityClass} px-3.5 py-2.5 border-2 text-xs leading-relaxed ${
                    entry.kind === 'branch'
                      ? 'bg-[#f8e7e4] border-[#8c2e26] text-[#6d1f18] shadow-[2px_2px_0_#8c2e26]'
                      : 'bg-[#e6f0e9] border-[#2b5941] text-[#1b3d2b]'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    {entry.kind === 'branch' ? (
                      <Sparkles className="w-3.5 h-3.5 text-[#8c2e26] shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-[#2b5941] shrink-0" />
                    )}
                    <span>{entry.text}</span>
                  </div>
                  {entry.detail && <p className="text-[11.5px] mt-1 opacity-90">{entry.detail}</p>}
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
              <div
                key={entry.id}
                onClick={isTypingThis ? finishActiveSpeechImmediately : undefined}
                title={isTypingThis ? '点击跳过当前语音与打字效果' : undefined}
                className={`${opacityClass} px-3.5 py-3 bg-[#f5eedc] border-2 border-[#191714] shadow-[3px_3px_0_rgba(25,23,20,0.2)] space-y-1 ${
                  isTypingThis ? 'cursor-pointer' : ''
                }`}
              >
                {entry.speaker && (
                  <div className="text-xs font-bold text-[#8c2e26] tracking-wide">
                    {entry.speaker}
                  </div>
                )}
                <p className="text-[14px] leading-[1.7] tracking-[0.01em] text-[#191714]">
                  {shownText}
                  {isTypingThis && (
                    <span
                      aria-hidden="true"
                      className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[#8c2e26]/80 animate-pulse"
                    />
                  )}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Choice Deck — 1940s Charcoal Woodblock Slab (Matching Reference Poster Dialogue Box) */}
      <div className="shrink-0 print-dark-slab border-t-2 border-[#8c2e26] p-3.5 max-h-[45%] overflow-y-auto">
        {activeNode ? (
          <div className="space-y-1.5">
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
              const isWhiteCheck = choice.check?.kind === 'white';
              const isSpecialBypass = Boolean(
                choice.requireGearTag || choice.requireTimePhases || choice.requireMinFaction
              );
              const traitId = choice.check?.trait;
              const bonusFromGear = traitId ? gearBonuses[traitId] : 0;

              let toneClass =
                'bg-[#231f1a] border-[#524a3e] text-[#f1e7d2] hover:bg-[#f1e7d2] hover:text-[#191714] hover:border-[#f1e7d2]';
              if (disabled) {
                toneClass = isUsedLocked
                  ? 'bg-[#181512] border-[#39332b] text-[#7a7164] cursor-not-allowed'
                  : 'bg-[#161411] border-[#332e27] text-[#6d6559] cursor-not-allowed';
              } else if (isRedCheck) {
                toneClass =
                  'bg-[#3b1815] border-[#b8473e] text-[#fce0dc] hover:bg-[#8c2e26] hover:text-[#f8efe0] font-semibold';
              } else if (isTruthLinkChoice) {
                toneClass =
                  'bg-[#192e24] border-[#4f9173] text-[#ddf5e8] hover:bg-[#2b5941] hover:text-[#f8efe0] font-semibold';
              } else if (isBranchExclusive) {
                toneClass =
                  'bg-[#341a18] border-[#c5554c] text-[#fae1de] hover:bg-[#8c2e26] hover:text-[#f8efe0] font-semibold';
              } else if (isSpecialBypass) {
                toneClass =
                  'bg-[#2e2415] border-[#c59b45] text-[#f7e7c2] hover:bg-[#c59b45] hover:text-[#191714]';
              } else if (used) {
                toneClass =
                  'bg-[#1c1915] border-[#3d372e] text-[#9b9180] hover:bg-[#2a251f] hover:text-[#f1e7d2]';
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
                  className={`group w-full text-left px-3 py-2 border text-xs leading-snug transition-colors flex flex-col gap-1 ${
                    disabled ? '' : 'cursor-pointer'
                  } ${toneClass}`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <span className="flex items-start gap-2 min-w-0">
                      <span className="font-mono-num text-[#c59b45] group-hover:text-current font-bold shrink-0">
                        ▸ {index + 1}.
                      </span>
                      {isTruthLinkChoice && (
                        <CrpgTruthWebIcon className="w-3.5 h-3.5 text-[#7ad1a6] group-hover:text-current shrink-0 mt-0.5" />
                      )}
                      {!isTruthLinkChoice && isBranchExclusive && (
                        <CrpgQuestIcon className="w-3.5 h-3.5 text-[#f29d96] group-hover:text-current shrink-0 mt-0.5" />
                      )}
                      {!isTruthLinkChoice && !isBranchExclusive && isSpecialBypass && (
                        <KeyRound className="w-3.5 h-3.5 text-[#c59b45] group-hover:text-current shrink-0 mt-0.5" />
                      )}
                      <span className="break-words">{choice.label}</span>
                    </span>

                    {choice.check && traitId && checkChance !== null && checkChance !== undefined && (
                      <span
                        className={`font-mono-num text-[11px] shrink-0 whitespace-nowrap inline-flex items-center gap-1 ${
                          disabled
                            ? 'text-[#6d6559]'
                            : isRedCheck
                            ? 'text-[#f29d96] group-hover:text-current font-bold'
                            : 'text-[#c59b45] group-hover:text-current font-semibold'
                        }`}
                      >
                        {isRedCheck ? (
                          <Flame className="w-3 h-3" />
                        ) : isWhiteRetryUnlocked ? (
                          <RefreshCw className="w-3 h-3 text-[#7ad1a6]" />
                        ) : (
                          <CrpgTraitIcon trait={traitId} className="w-3 h-3" />
                        )}
                        <span>
                          {TRAITS[traitId].name}
                          {bonusFromGear > 0 ? `(+${bonusFromGear})` : ''} {checkChance}%
                        </span>
                      </span>
                    )}

                    {!choice.check && choice.costCoins && (
                      <span className="font-mono-num text-[11px] shrink-0 text-[#c59b45] group-hover:text-current whitespace-nowrap inline-flex items-center gap-1">
                        <Coins className="w-3 h-3" />
                        <span>-{choice.costCoins}</span>
                      </span>
                    )}
                  </div>

                  {/* Subtle sub-line explaining Red/White check status or lock reason */}
                  {(disabledReason || isWhiteRetryUnlocked || isRedCheck || isWhiteCheck) && (
                    <div className="pl-5 text-[11px] flex items-center gap-1.5 opacity-85">
                      {disabledReason ? (
                        <>
                          {isUsedLocked ? (
                            <Check className="w-3 h-3 shrink-0" />
                          ) : (
                            <Lock className="w-3 h-3 shrink-0" />
                          )}
                          <span>{disabledReason}</span>
                        </>
                      ) : isRedCheck ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-[#f29d96] group-hover:text-current shrink-0" />
                          <span>红检定（仅一次机会，失败将留下不可逆后果）</span>
                        </>
                      ) : isWhiteRetryUnlocked ? (
                        <span className="text-[#81cfa3] group-hover:text-current">
                          条件已改善 · 白检定已解锁重掷！
                        </span>
                      ) : (
                        <span className="opacity-75">
                          白检定（失败后可通过提升特质或换装重掷）
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 px-4 text-xs font-bold bg-[#f1e7d2] border-2 border-[#f1e7d2] text-[#191714] hover:bg-[#c59b45] hover:border-[#c59b45] transition-colors cursor-pointer"
          >
            ▸ 继续探索雾钟街区
          </button>
        )}
      </div>
    </aside>
  );
};
