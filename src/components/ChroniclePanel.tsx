import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Coins,
  Dices,
  Flame,
  Lock,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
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

  const portrait = resolveSpeakerPortrait(
    activeEntityId,
    activeNode?.npcName,
    activeNode?.speaker
  );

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

      if (choice.costCoins && coins < choice.costCoins) {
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
      aria-label="CRPG 叙事与对话窗"
      className="absolute top-3.5 right-3.5 bottom-3.5 z-25 w-[min(450px,calc(100%-28px))] bg-[#12171f]/95 backdrop-blur-sm border border-[#d6c6a8]/25 shadow-2xl flex flex-col min-h-0 text-[#ebe3d3] animate-fade-slide"
    >
      {/* Header with Oil-Painting Character Portrait Frame */}
      <div className="shrink-0 px-4 py-3 bg-[#161c26] border-b border-[#d6c6a8]/14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* 3:4 Oil-Painting Portrait Slot with Zero-Broken-Image Fallback */}
          <div
            className="w-14 h-[74px] shrink-0 overflow-hidden border border-[#d4a359]/45 bg-[#0e131a] relative"
            style={{ boxShadow: 'inset 0 0 12px rgba(0,0,0,0.65)' }}
          >
            {portrait.src && !portraitFailed ? (
              <img
                src={portrait.src}
                alt={portrait.alt}
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div
                className="w-full h-full flex flex-col items-center justify-center text-[#f4ede0]"
                style={{
                  background: `radial-gradient(circle at 50% 35%, ${portrait.accent}55 0%, #10151d 85%)`,
                }}
              >
                <span className="font-display text-xl font-bold">{portrait.monogram}</span>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="text-[11px] font-mono-num text-[#9ca6b2] flex items-center gap-1.5 whitespace-nowrap">
              <span>{activeNode ? '对话进行中' : '雾钟行记'}</span>
              <span aria-hidden="true">·</span>
              <span>{activeNode ? '数字键 1–6' : '夜行日志'}</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-[#f4ede0] truncate mt-0.5 tracking-wide">
              {activeNode ? activeNode.speaker : '深夜行记'}
            </h2>
            {activeScheduleNote && (
              <p className="text-[11px] text-[#b4beca] truncate mt-0.5">
                {activeScheduleNote}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          title={activeNode ? '暂离当前对话并收起窗口' : '收起行记窗口'}
          className="px-2.5 py-1.5 text-xs bg-[#1d242f] border border-[#d6c6a8]/20 text-[#d8dfe6] hover:border-[#d4a359] hover:text-[#f5efe2] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start"
        >
          <span>收起</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Live NPC Attitude & Truth-Echo Banner (when conversing with an NPC) */}
      {activeNode && activeAttitude && (
        <div className="shrink-0 px-5 py-2 bg-[#11161e] border-b border-[#d6c6a8]/12 flex items-center justify-between gap-3 text-[11px]">
          <div className="min-w-0 flex items-center gap-2">
            <span className="font-semibold shrink-0" style={{ color: activeAttitude.color }}>
              态度：{activeAttitude.label}
            </span>
            <span aria-hidden="true" className="text-[#5d6875]">·</span>
            <span className="text-[#9ca7b4] truncate">{activeAttitude.reason}</span>
          </div>
          {activeAttitude.checkDiffMod !== 0 && (
            <span
              className={`font-mono-num shrink-0 font-semibold ${
                activeAttitude.checkDiffMod < 0 ? 'text-[#6cb39e]' : 'text-[#d86b65]'
              }`}
            >
              检定难度 {activeAttitude.checkDiffMod > 0 ? `+${activeAttitude.checkDiffMod}` : activeAttitude.checkDiffMod}
            </span>
          )}
        </div>
      )}

      {/* Scrollable Literary Transcript */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4 bg-[#10151d]/90"
      >
        {entries.length === 0 ? (
          <p className="text-xs text-[#8f9aa6] py-8 text-center">
            尚无记录。在街区中走近人物、物证或档案即可触发对白与叙事。
          </p>
        ) : (
          entries.map((entry, idx) => {
            const isRecent = idx >= entries.length - 3;
            const opacityClass = isRecent
              ? 'opacity-100'
              : 'opacity-55 hover:opacity-100 transition-opacity';

            if (entry.kind === 'inner' && entry.trait) {
              const tDef = TRAITS[entry.trait];
              return (
                <div
                  key={entry.id}
                  className={`${opacityClass} px-3.5 py-2.5 bg-[#171d27] border border-[#d6c6a8]/14 text-[13px] leading-[1.68] tracking-[0.01em]`}
                >
                  <div className="text-xs font-semibold mb-1" style={{ color: tDef.color }}>
                    {tDef.voiceTitle}
                  </div>
                  <p className="italic text-[#d2c8b6]">{entry.text}</p>
                </div>
              );
            }

            if (entry.kind === 'roll') {
              const isRed = entry.text.includes('红检定');
              return (
                <div
                  key={entry.id}
                  className={`${opacityClass} px-3.5 py-2 bg-[#0b0f15] border text-[#e8dfd0] text-xs font-mono-num flex items-center justify-between gap-2 ${
                    isRed ? 'border-[#b84a45]/60' : 'border-[#d4a359]/30'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Dices
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isRed ? 'text-[#d86b65]' : 'text-[#d4a359]'
                      }`}
                    />
                    <span>{entry.text}</span>
                  </span>
                  {entry.detail && (
                    <span
                      className={`shrink-0 font-semibold ${
                        entry.detail.includes('成功') ? 'text-[#6cb39e]' : 'text-[#d86b65]'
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
                  className={`${opacityClass} px-3.5 py-2.5 border text-xs leading-relaxed ${
                    entry.kind === 'branch'
                      ? 'bg-[#221618] border-[#b84a45]/60 text-[#f0cbc7]'
                      : 'bg-[#14221f] border-[#4f8a7b]/55 text-[#c8e4db]'
                  }`}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    {entry.kind === 'branch' ? (
                      <Sparkles className="w-3.5 h-3.5 text-[#d4a359] shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-[#6cb39e] shrink-0" />
                    )}
                    <span>{entry.text}</span>
                  </div>
                  {entry.detail && <p className="text-[11.5px] mt-1 opacity-85">{entry.detail}</p>}
                </div>
              );
            }

            return (
              <div key={entry.id} className={`${opacityClass} space-y-1.5`}>
                {entry.speaker && (
                  <div className="text-xs font-semibold text-[#d4a359] tracking-wide">
                    {entry.speaker}
                  </div>
                )}
                <p className="text-[14.5px] leading-[1.72] tracking-[0.01em] text-[#eae2d3]">
                  {entry.text}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Choice Deck (Pure Dialogue Controls — Multi-Solutions + Red/White Checks) */}
      <div className="shrink-0 border-t border-[#d6c6a8]/15 bg-[#151b24] p-4 max-h-[44%] overflow-y-auto">
        {activeNode ? (
          <div className="space-y-2">
            {evaluatedChoices.map((item, index) => {
              const { choice, disabled, disabledReason, effectiveDiff, checkChance, isWhiteRetryUnlocked } = item;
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
                'bg-[#1b222d] border-[#d6c6a8]/22 text-[#f0e8da] hover:bg-[#232c3a] hover:border-[#d4a359]';
              if (disabled) {
                toneClass =
                  'bg-[#141820] border-[#d6c6a8]/10 text-[#6e7987] cursor-not-allowed';
              } else if (isRedCheck) {
                toneClass =
                  'bg-[#281517] border-[#c4524c] text-[#f7dbd8] hover:bg-[#341a1d] font-medium';
              } else if (isTruthLinkChoice) {
                toneClass =
                  'bg-[#132521] border-[#5aa08d] text-[#d9f3eb] hover:bg-[#19312c] font-semibold';
              } else if (isBranchExclusive) {
                toneClass =
                  'bg-[#26181a] border-[#b84a45] text-[#f5ddd9] hover:bg-[#311d20] font-semibold';
              } else if (isSpecialBypass) {
                toneClass =
                  'bg-[#231f16] border-[#c7984b] text-[#f5e7c8] hover:bg-[#2d271c]';
              } else if (used) {
                toneClass =
                  'bg-[#171c24] border-[#d6c6a8]/10 text-[#8994a1] hover:bg-[#1d242e]';
              }

              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => !disabled && onSelectChoice(choice, effectiveDiff)}
                  className={`w-full text-left px-3.5 py-2.5 border text-xs leading-snug transition-colors flex flex-col gap-1.5 ${
                    disabled ? '' : 'cursor-pointer'
                  } ${toneClass}`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <span className="flex items-start gap-2 min-w-0">
                      <span className="font-mono-num text-[#d4a359] font-semibold shrink-0">
                        {index + 1}.
                      </span>
                      <span className="break-words">{choice.label}</span>
                    </span>

                    {choice.check && traitId && checkChance !== null && checkChance !== undefined && (
                      <span
                        className={`font-mono-num text-[11px] shrink-0 whitespace-nowrap inline-flex items-center gap-1 ${
                          disabled
                            ? 'text-[#6e7987]'
                            : isRedCheck
                            ? 'text-[#e57c75] font-semibold'
                            : 'text-[#d4a359]'
                        }`}
                      >
                        {isRedCheck ? (
                          <Flame className="w-3 h-3" />
                        ) : isWhiteRetryUnlocked ? (
                          <RefreshCw className="w-3 h-3 text-[#6cb39e]" />
                        ) : null}
                        <span>
                          {TRAITS[traitId].name}
                          {bonusFromGear > 0 ? `(+${bonusFromGear})` : ''} {checkChance}%
                        </span>
                      </span>
                    )}

                    {!choice.check && choice.costCoins && (
                      <span className="font-mono-num text-[11px] shrink-0 text-[#d4a359] whitespace-nowrap inline-flex items-center gap-1">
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
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>{disabledReason}</span>
                        </>
                      ) : isRedCheck ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-[#e57c75] shrink-0" />
                          <span className="text-[#e6aba6]">
                            红检定（仅一次机会，失败将留下不可逆后果）
                          </span>
                        </>
                      ) : isWhiteRetryUnlocked ? (
                        <span className="text-[#6cb39e]">
                          条件已改善 · 白检定已解锁重掷！
                        </span>
                      ) : (
                        <span className="text-[#a9b4c0]">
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
            className="w-full py-2 px-4 text-xs font-medium bg-[#1d242f] border border-[#d6c6a8]/25 text-[#ebe3d3] hover:border-[#d4a359] hover:text-[#f6efe2] transition-colors cursor-pointer"
          >
            继续探索雾钟街区
          </button>
        )}
      </div>
    </aside>
  );
};
