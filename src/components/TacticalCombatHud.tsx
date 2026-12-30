import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlaskConical,
  Footprints,
  Coins,
  CloudFog,
  MessageSquareText,
  Shield,
  Flashlight,
  LogOut,
  SkipForward,
  Sparkles,
  Crosshair,
  AlertTriangle,
  Music,
  Volume2,
  X,
  Hammer,
  Flame,
  ShieldOff,
  ScrollText,
} from 'lucide-react';
import type { TruthId } from '../data/gameData';
import type { CombatSkillId } from '../data/skillArchive';
import { resolveSpeakerPortrait } from '../data/portraits';
import {
  BREW_RECIPES,
  BREW_RECIPE_MAP,
  buildPersuasionOptions,
  getEnemyFloorDebuffs,
  gridChebyshev,
  OFFER_DRINK_RANGE,
  SABOTAGE_RANGE,
  STRIKE_RANGE,
  type BrewedDrinkType,
  type CombatActionMode,
  type CombatState,
  type PersuasionOption,
} from '../engine/tacticalCombat';
import {
  CHAOS_FLOOR_META,
  getOpinionPressureMeta,
  TRAIT_KEY_LABEL,
  type ChaosFloorKind,
  type ChaosWorldState,
  type EliteTraitKey,
} from '../engine/chaosSystem';
import { getSkillCalloutMeta, type SkillCalloutMeta } from '../engine/combatVfx';
import { startNpcSpeech, stopNpcSpeech } from '../utils/sound';

interface TacticalCombatHudProps {
  combat: CombatState;
  coins: number;
  unlockedTruths: TruthId[];
  chaosState?: ChaosWorldState | null;
  collectedClues?: Set<number>;
  collectedDossiers?: Set<string>;
  unlockedCombatSkills?: CombatSkillId[];
  hasPowerChaos?: boolean;
  onSelectEnemy: (enemyId: string) => void;
  onHoverEnemy?: (enemyId: string | null) => void;
  onSetActionMode: (mode: CombatActionMode) => void;
  onSelectSabotageKind: (kind: ChaosFloorKind) => void;
  onToggleBrewMenu: () => void;
  onBrewDrink: (drink: Exclude<BrewedDrinkType, 'none'>) => void;
  onOfferDrinkImmediate: () => void;
  onDeploySmoke: () => void;
  onStrikeImmediate: () => void;
  onToggleTalk: () => void;
  onPersuade: (opt: PersuasionOption) => void;
  onGuard: () => void;
  onEndTurn: () => void;
  onEscape: () => void;
  onFinishCombat: () => void;
}

interface ActionTooltipInfo {
  title: string;
  cost: string;
  range: string;
  summary: string;
}

type ActionCategory = 'all' | 'offense' | 'trick' | 'control';

export const TacticalCombatHud: React.FC<TacticalCombatHudProps> = ({
  combat,
  coins,
  unlockedTruths,
  chaosState,
  collectedClues,
  collectedDossiers,
  unlockedCombatSkills = [],
  hasPowerChaos = false,
  onSelectEnemy,
  onHoverEnemy,
  onSetActionMode,
  onSelectSabotageKind,
  onToggleBrewMenu,
  onBrewDrink,
  onOfferDrinkImmediate,
  onDeploySmoke,
  onStrikeImmediate,
  onToggleTalk,
  onPersuade,
  onGuard,
  onEndTurn,
  onEscape,
  onFinishCombat,
}) => {
  const { officer, phase, turnNumber, player, enemy, enemies, selectedEnemyId, actionMode, talkOpen, brewMenuOpen } = combat;
  const [sabotageMenuOpen, setSabotageMenuOpen] = useState(false);
  const [hoveredTip, setHoveredTip] = useState<ActionTooltipInfo | null>(null);
  const [activeCategory, setActiveCategory] = useState<ActionCategory>('all');
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const skillSet = useMemo(() => new Set<CombatSkillId>(unlockedCombatSkills), [unlockedCombatSkills]);
  const hasBrew = skillSet.has('brew_drink');
  const hasDistraction = skillSet.has('distraction');
  const hasSmoke = skillSet.has('smoke');
  const hasTalk = skillSet.has('talk');
  const hasTripwire = skillSet.has('tripwire');
  const hasSabotage = skillSet.has('sabotage');

  const visibleSlots = useMemo(() => {
    const slots: Array<'move' | 'strike' | 'brew_drink' | 'smoke' | 'tripwire' | 'sabotage' | 'distraction' | 'talk'> = [
      'move',
      'strike',
    ];
    if (hasBrew) slots.push('brew_drink');
    if (hasSmoke) slots.push('smoke');
    if (hasTripwire) slots.push('tripwire');
    if (hasSabotage) slots.push('sabotage');
    if (hasDistraction) slots.push('distraction');
    if (hasTalk) slots.push('talk');
    return slots;
  }, [hasBrew, hasSmoke, hasTripwire, hasSabotage, hasDistraction, hasTalk]);

  const slotHotkeys = useMemo(() => {
    const map = new Map<string, string>();
    visibleSlots.forEach((id, idx) => {
      map.set(id, String(idx + 1));
    });
    return map;
  }, [visibleSlots]);

  const showCategoryTabs = visibleSlots.length >= 6;
  useEffect(() => {
    if (!showCategoryTabs && activeCategory !== 'all') {
      setActiveCategory('all');
    }
  }, [showCategoryTabs, activeCategory]);

  const selectedUnit = useMemo(
    () => enemies.find((u) => u.id === selectedEnemyId) ?? enemies[0],
    [enemies, selectedEnemyId]
  );
  const aliveCount = enemies.filter((u) => !u.defeated).length;
  const isTargetLeader = selectedUnit?.isLeader ?? true;
  const isEliteLeader = officer.tier === 'elite';
  const isTargetElite = (selectedUnit?.tier ?? officer.tier) === 'elite';

  const officerPortrait = useMemo(
    () =>
      resolveSpeakerPortrait(
        isTargetElite ? 'npc_police_elite' : 'npc_police',
        selectedUnit?.name ?? officer.name,
        selectedUnit?.rank ?? officer.rank
      ),
    [isTargetElite, selectedUnit?.name, selectedUnit?.rank, officer.name, officer.rank]
  );

  // Trigger continuous simulated voice whenever the targeted unit delivers a new line
  const lastVoicedNonce = useRef<string>('');
  useEffect(() => {
    const nonceKey = `${selectedEnemyId}:${enemy.lastSpeechNonce}`;
    if (enemy.lastSpeechNonce > 0 && nonceKey !== lastVoicedNonce.current) {
      lastVoicedNonce.current = nonceKey;
      if (enemy.lastSpeechText) {
        startNpcSpeech(enemy.lastSpeechText, {
          speaker: isTargetElite
            ? `${selectedUnit?.name ?? officer.name} 精英${selectedUnit?.rank ?? officer.rank}`
            : `${selectedUnit?.name ?? officer.name} ${selectedUnit?.rank ?? officer.rank}`,
          npcName: selectedUnit?.name ?? officer.name,
          maxSyllables: 58,
        });
      }
    }
  }, [selectedEnemyId, enemy.lastSpeechNonce, enemy.lastSpeechText, isTargetElite, selectedUnit?.name, selectedUnit?.rank, officer.name, officer.rank]);

  useEffect(() => {
    return () => {
      stopNpcSpeech();
      onHoverEnemy?.(null);
    };
  }, [onHoverEnemy]);

  // Brief 1940s extra-edition banner when turn phase switches (player <-> enemy)
  const [turnBanner, setTurnBanner] = useState<{
    id: string;
    label: string;
    sub: string;
    tone: 'player' | 'enemy';
  } | null>(null);
  const lastPhaseKeyRef = useRef<string>('');
  const turnBannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (phase !== 'player' && phase !== 'enemy') return;
    const key = `${turnNumber}:${phase}`;
    if (key === lastPhaseKeyRef.current) return;
    lastPhaseKeyRef.current = key;
    if (turnBannerTimerRef.current !== null) window.clearTimeout(turnBannerTimerRef.current);
    setTurnBanner({
      id: key,
      label: phase === 'player' ? `第 ${turnNumber} 回合 · 我方行动` : `第 ${turnNumber} 回合 · 敌方行动`,
      sub:
        phase === 'player'
          ? '红格为敌方近战危险区 · 虚线标示行动意图'
          : '敌方正依据意图逼近或出手',
      tone: phase,
    });
    turnBannerTimerRef.current = window.setTimeout(() => {
      setTurnBanner(null);
      turnBannerTimerRef.current = null;
    }, 1150);
  }, [turnNumber, phase]);

  useEffect(() => {
    return () => {
      if (turnBannerTimerRef.current !== null) window.clearTimeout(turnBannerTimerRef.current);
    };
  }, []);

  // Auto-scroll combat chronicle to newest entry
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ block: 'end' });
  }, [combat.combatLog.length]);

  // Show a crisp 1940s newspaper-stamp callout banner for the latest skill / event animation
  const [activeCallout, setActiveCallout] = useState<(SkillCalloutMeta & { id: string }) | null>(null);
  const lastCalloutIdRef = useRef<string>('');
  const calloutTimerRef = useRef<number | null>(null);
  const latestAnim = combat.skillAnims.length > 0 ? combat.skillAnims[combat.skillAnims.length - 1] : null;

  useEffect(() => {
    if (!latestAnim || latestAnim.id === lastCalloutIdRef.current) return;
    lastCalloutIdRef.current = latestAnim.id;
    const meta = getSkillCalloutMeta(latestAnim);
    if (!meta) return;
    if (calloutTimerRef.current !== null) {
      window.clearTimeout(calloutTimerRef.current);
      calloutTimerRef.current = null;
    }
    setActiveCallout({ ...meta, id: latestAnim.id });
    const ttl = Math.max(900, Math.min(2000, latestAnim.durationMs + 280));
    calloutTimerRef.current = window.setTimeout(() => {
      setActiveCallout((prev) => (prev?.id === latestAnim.id ? null : prev));
      calloutTimerRef.current = null;
    }, ttl);
  }, [latestAnim]);

  useEffect(() => {
    return () => {
      if (calloutTimerRef.current !== null) {
        window.clearTimeout(calloutTimerRef.current);
      }
    };
  }, []);

  const dist = gridChebyshev({ x: player.gx, y: player.gy }, { x: enemy.gx, y: enemy.gy });
  const canOfferDrink = player.brewedDrink !== 'none' && dist <= OFFER_DRINK_RANGE;
  const canStrike = dist <= STRIKE_RANGE;
  const targetVulnerable =
    enemy.poisonedTurns > 0 ||
    enemy.drowsyTurns > 0 ||
    Boolean(enemy.distractedTarget) ||
    enemy.stunnedTurns > 0;

  // Keyboard hotkeys: contiguous 1-N matching visible unlocked slots, Tab cycle target, G guard, X escape, E end turn
  useEffect(() => {
    if (phase !== 'player') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        const living = enemies.filter((u) => !u.defeated);
        if (living.length > 1) {
          const idx = living.findIndex((u) => u.id === selectedEnemyId);
          onSelectEnemy(living[(idx + 1) % living.length].id);
        }
      } else if (/^[1-9]$/.test(e.key)) {
        const slotIndex = Number(e.key) - 1;
        const slotId = visibleSlots[slotIndex];
        if (!slotId) return;
        if (slotId === 'move') {
          setSabotageMenuOpen(false);
          onSetActionMode('move');
        } else if (slotId === 'strike') {
          setSabotageMenuOpen(false);
          if (canStrike) onStrikeImmediate();
          else onSetActionMode('strike');
        } else if (slotId === 'brew_drink') {
          setSabotageMenuOpen(false);
          if (player.brewedDrink !== 'none' && canOfferDrink) onOfferDrinkImmediate();
          else if (player.brewedDrink !== 'none') onSetActionMode('offer_drink');
          else onToggleBrewMenu();
        } else if (slotId === 'distraction') {
          setSabotageMenuOpen(false);
          onSetActionMode('distraction');
        } else if (slotId === 'smoke') {
          setSabotageMenuOpen(false);
          onDeploySmoke();
        } else if (slotId === 'talk') {
          setSabotageMenuOpen(false);
          onToggleTalk();
        } else if (slotId === 'tripwire') {
          setSabotageMenuOpen(false);
          onSetActionMode('tripwire');
        } else if (slotId === 'sabotage') {
          setSabotageMenuOpen((v) => !v);
        }
      } else if (e.key === 'g' || e.key === 'G') {
        onGuard();
      } else if (e.key === 'x' || e.key === 'X') {
        onEscape();
      } else if (e.key === 'e' || e.key === 'E') {
        onEndTurn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    phase,
    enemies,
    selectedEnemyId,
    player.brewedDrink,
    canOfferDrink,
    canStrike,
    visibleSlots,
    onSelectEnemy,
    onSetActionMode,
    onToggleBrewMenu,
    onOfferDrinkImmediate,
    onDeploySmoke,
    onToggleTalk,
    onStrikeImmediate,
    onGuard,
    onEscape,
    onEndTurn,
  ]);

  const activeRecipe = player.brewedDrink !== 'none' ? BREW_RECIPE_MAP[player.brewedDrink] : null;
  const enemyDebuffs = useMemo(() => getEnemyFloorDebuffs(combat), [combat]);
  const opinionMeta = getOpinionPressureMeta(combat.chaosOpinion);
  const persuasionOptions = useMemo(
    () =>
      buildPersuasionOptions(
        combat,
        unlockedTruths,
        coins,
        chaosState,
        collectedClues,
        collectedDossiers
      ),
    [combat, unlockedTruths, coins, chaosState, collectedClues, collectedDossiers]
  );

  const playerHpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const isEnded = phase === 'victory' || phase === 'defeat' || phase === 'fled';

  const modeHint = (() => {
    if (phase === 'enemy') return '敌方小队正在执行回合动作……';
    if (actionMode === 'sabotage') {
      const m = CHAOS_FLOOR_META[combat.pendingSabotageKind];
      return `点击 ${SABOTAGE_RANGE} 格内菱格触发检定，制造「${m.name}」（${m.shortTag}）`;
    }
    if (actionMode === 'offer_drink') {
      return canOfferDrink
        ? `点击目标「${selectedUnit?.name ?? officer.name}」请其喝下特饮`
        : `目标距离 ${dist} 格，请先靠近至 ${OFFER_DRINK_RANGE} 格内`;
    }
    if (actionMode === 'distraction') return '点击任意空地弹射硬币，范围吸引附近敌方视线';
    if (actionMode === 'tripwire') return '点击附近空地布置黄铜绊索，踩中即摔伤眩晕';
    if (actionMode === 'strike') {
      return canStrike
        ? `点击「${selectedUnit?.name ?? officer.name}」发动强光近击（异常状态伤害翻倍）`
        : `目标距离 ${dist} 格，需靠近至 ${STRIKE_RANGE} 格内`;
    }
    return `点击蓝格走位 · 红格为危险区 · 虚线为意图 · Tab 切目标（余 ${aliveCount}/${enemies.length} 人）`;
  })();

  const calloutPalette = activeCallout
    ? activeCallout.tone === 'crimson'
      ? 'border-[#b84438] bg-[#2a1715]/95 text-[#f7e5dc]'
      : activeCallout.tone === 'poison'
      ? 'border-[#7fa852] bg-[#1b2416]/95 text-[#e6f2d4]'
      : activeCallout.tone === 'mist'
      ? 'border-[#84a9bf] bg-[#182026]/95 text-[#e1eef5]'
      : 'border-[#d4aa59] bg-[#261f16]/95 text-[#f8ecd2]'
    : '';

  const enemyRecentlyHit = combat.skillAnims.some(
    (a) => a.hitTarget === 'enemy' && performance.now() - a.createdAt < a.durationMs
  );

  const hasAnyTrick = hasBrew || hasSmoke || hasTripwire || hasSabotage;
  const hasAnyControl = hasDistraction || hasTalk;

  const showGroup = (cat: Exclude<ActionCategory, 'all'>) => {
    if (cat === 'trick' && !hasAnyTrick) return false;
    if (cat === 'control' && !hasAnyControl) return false;
    return activeCategory === 'all' || activeCategory === cat;
  };

  const readoutText = hoveredTip
    ? `${hoveredTip.title} · ${hoveredTip.cost} · ${hoveredTip.range} — ${hoveredTip.summary}`
    : canStrike && targetVulnerable && phase === 'player'
    ? `目标处于异常状态 ·「强光近击」可触发 ×2 破绽重击`
    : combat.lastRollSummary
    ? combat.lastRollSummary
    : modeHint;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* Upper-Center 1940s Turn Transition Stamp */}
      {!isEnded && turnBanner && !activeCallout && (
        <div
          key={turnBanner.id}
          className={`pointer-events-none fixed left-1/2 top-24 z-50 -translate-x-1/2 overflow-hidden border-2 px-5 py-1.5 text-center shadow-2xl animate-wax-slam sm:top-4 ${
            turnBanner.tone === 'player'
              ? 'border-[#d8b464] bg-[#17281e]/95 text-[#f2ebd6]'
              : 'border-[#c45648] bg-[#2c1513]/95 text-[#f8e2dc]'
          }`}
        >
          <span
            className="pointer-events-none absolute inset-0 overflow-hidden"
            aria-hidden="true"
          >
            <span className="block w-1/2 h-full bg-gradient-to-r from-transparent via-[#fff5cf]/35 to-transparent animate-unlock-sheen" />
          </span>
          <div className="relative font-serif text-[14px] font-bold tracking-[0.14em] whitespace-nowrap">
            {turnBanner.label}
          </div>
          <div className="relative mt-0.5 font-mono text-[9.5px] tracking-wider opacity-85 whitespace-nowrap">
            {turnBanner.sub}
          </div>
        </div>
      )}

      {/* Upper-Center 1940s Extra-Edition Skill Callout Stamp */}
      {!isEnded && activeCallout && (
        <div
          key={activeCallout.id}
          className={`pointer-events-none fixed left-1/2 top-28 z-50 -translate-x-1/2 border border-current px-4 py-1.5 text-center shadow-2xl sm:top-5 ${calloutPalette}`}
        >
          <div className="font-serif text-[13.5px] font-bold tracking-[0.12em] whitespace-nowrap">
            {activeCallout.title}
          </div>
          <div className="mt-0.5 font-mono text-[10px] tracking-widest opacity-85 whitespace-nowrap">
            {activeCallout.subtitle}
          </div>
        </div>
      )}

      {/* TOP STRIP: Turn Initiative & Clickable Squad Target Selector */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
        {/* Left: Initiative Badge + Squad Member Target Cards */}
        <div className="pointer-events-auto flex flex-wrap items-stretch gap-2">
          {/* Compact Turn Frame */}
          <div className="crpg-hud-plate flex shrink-0 flex-col justify-center px-3 py-1.5">
            <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#d9b265] whitespace-nowrap">
              <Music className="h-3 w-3 shrink-0" />
              <span>{isEliteLeader ? '铁腕围城' : '夜巷交锋'}</span>
            </div>
            <div className="mt-0.5 font-serif text-[15px] font-bold leading-none text-[#f4ead4] tabular-nums whitespace-nowrap">
              第 {turnNumber} 回合
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#c7bca7] tabular-nums whitespace-nowrap">
              <span className={phase === 'player' ? 'text-[#84cda8]' : 'text-[#e38678]'}>
                {phase === 'player' ? '我方行动' : '敌方行动'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                余 {aliveCount}/{enemies.length}
              </span>
            </div>
          </div>

          {/* Squad Target Cards */}
          <div className="flex flex-wrap items-stretch gap-1.5">
            {enemies.map((unit) => {
              const isSelected = unit.id === selectedEnemyId;
              const uHpPct = Math.max(0, Math.min(100, (unit.hp / Math.max(1, unit.maxHp)) * 100));
              const uResPct = Math.max(0, Math.min(100, (unit.resolve / Math.max(1, unit.maxResolve)) * 100));
              const statusLabels: string[] = [];
              if (unit.poisonedTurns > 0) statusLabels.push(`毒${unit.poisonedTurns}`);
              if (unit.drowsyTurns > 0) statusLabels.push(`眠${unit.drowsyTurns}`);
              if (unit.coughingTurns > 0) statusLabels.push(`咳${unit.coughingTurns}`);
              if (unit.stunnedTurns > 0) statusLabels.push(`晕${unit.stunnedTurns}`);
              if (unit.distractedTarget) statusLabels.push('分心');

              const isVulnerable =
                !unit.defeated &&
                (unit.poisonedTurns > 0 ||
                  unit.drowsyTurns > 0 ||
                  Boolean(unit.distractedTarget) ||
                  unit.stunnedTurns > 0);

              return (
                <button
                  key={unit.id}
                  type="button"
                  disabled={unit.defeated}
                  onClick={() => onSelectEnemy(unit.id)}
                  onMouseEnter={() => onHoverEnemy?.(unit.id)}
                  onMouseLeave={() => onHoverEnemy?.(null)}
                  onFocus={() => onHoverEnemy?.(unit.id)}
                  onBlur={() => onHoverEnemy?.(null)}
                  className={`crpg-hud-plate relative flex min-w-[148px] max-w-[186px] flex-col justify-between px-2.5 py-1.5 text-left transition-all duration-150 ${
                    unit.defeated
                      ? 'cursor-default opacity-45 grayscale'
                      : isSelected
                      ? `border-[#e0b861] bg-[#241f18]/95 ${
                          enemyRecentlyHit ? 'scale-[1.03] ring-1 ring-[#e08b72]/70' : ''
                        }`
                      : isVulnerable
                      ? 'border-[#8eb866]/70 hover:border-[#c59b45]/85 hover:bg-[#231f1a]/90'
                      : 'border-[#7c6c54]/55 hover:border-[#c59b45]/85 hover:bg-[#231f1a]/90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate font-serif text-[12px] font-bold text-[#f3ead6]">
                      {unit.name}
                    </div>
                    <span
                      className={`shrink-0 font-mono text-[9.5px] whitespace-nowrap ${
                        unit.defeated
                          ? 'text-[#a39680]'
                          : unit.tier === 'elite'
                          ? 'text-[#e88c80]'
                          : unit.isLeader
                          ? 'text-[#e0b861]'
                          : 'text-[#bdb099]'
                      }`}
                    >
                      {unit.defeated
                        ? unit.defeatReason === 'persuade'
                          ? '已放行'
                          : '已倒下'
                        : unit.tier === 'elite'
                        ? '精英'
                        : unit.isLeader
                        ? '主官'
                        : '随从'}
                    </span>
                  </div>

                  {/* HP & Resolve Bars */}
                  <div className="mt-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 flex-1 overflow-hidden border border-[#5b4e3e] bg-[#141210]">
                        <div
                          className="h-full bg-[#a8382f] transition-[width] duration-200"
                          style={{ width: `${uHpPct}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono text-[9.5px] tabular-nums text-[#e6dbd0]">
                        {unit.hp}/{unit.maxHp}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 flex-1 overflow-hidden border border-[#5b4e3e] bg-[#141210]">
                        <div
                          className="h-full bg-[#c89d46] transition-[width] duration-200"
                          style={{ width: `${uResPct}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono text-[9.5px] tabular-nums text-[#e5cfa0]">
                        {unit.resolve}/{unit.maxResolve}
                      </span>
                    </div>
                  </div>

                  {/* Status / Intent Line */}
                  <div className="mt-1 flex items-center justify-between gap-1 text-[9.5px] text-[#c7bca7] whitespace-nowrap overflow-hidden">
                    {unit.defeated ? (
                      <span className="truncate text-[#9c907b]">退出交锋</span>
                    ) : statusLabels.length > 0 ? (
                      <span className="truncate text-[#a7d678]">{statusLabels.join(' · ')}</span>
                    ) : (
                      <span className="inline-flex min-w-0 items-center gap-0.5 truncate text-[#d9b265]">
                        <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{unit.intentLabel}</span>
                      </span>
                    )}
                    {isSelected && !unit.defeated && (
                      <span className="shrink-0 font-mono text-[9px] text-[#f0cc75]">当前</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Focused Target Quote, Portrait & Tactical Traits Slip */}
        <div className="broadsheet-surface pointer-events-auto hidden max-w-xs items-start gap-2.5 px-2.5 py-2 md:flex">
          <div
            className={`h-12 w-10 shrink-0 overflow-hidden border bg-[#191714] ${
              isTargetElite ? 'border-[#a83832]' : 'border-[#8a7043]/70'
            }`}
          >
            {officerPortrait.src ? (
              <img
                src={officerPortrait.src}
                alt={selectedUnit?.name ?? officer.name}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-serif text-sm text-[#f1e7d2]">
                {isTargetElite ? '督' : '警'}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 border-b border-[#1d1914]/15 pb-0.5 text-[10.5px] text-[#6e5d43]">
              <span className="inline-flex items-center gap-1 font-semibold truncate">
                <Volume2 className="h-3 w-3 shrink-0 text-[#8c2e26]" />
                {selectedUnit?.name ?? officer.name} · {selectedUnit?.rank ?? officer.rank}
              </span>
              <span className="shrink-0 font-mono text-[9.5px] tabular-nums">距 {dist} 格</span>
            </div>
            <p className="mt-1 font-serif text-[12px] leading-snug text-[#1d1914]">
              「{enemy.lastSpeechText}」
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[#5c4c34]">
              <span>
                破绽：{isTargetLeader ? officer.weaknessHint : '随从受主官士气牵连，优先瓦解主官或趁异常重击'}
              </span>
              {enemyDebuffs.labels.length > 0 && (
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#8c2e26]">
                  <Flame className="h-2.5 w-2.5" />
                  {enemyDebuffs.labels.join(' · ')}
                </span>
              )}
              {combat.chaosOpinion > 0 && (
                <span style={{ color: opinionMeta.color }}>舆论：{opinionMeta.label}</span>
              )}
              {combat.allyAssistName && (
                <span className="text-[#2f6e52]">
                  {combat.allyAssistTriggered
                    ? `已援手：${combat.allyAssistName}`
                    : `待命：${combat.allyAssistName}`}
                </span>
              )}
            </div>
            {isTargetLeader && isEliteLeader && officer.eliteTraits && officer.eliteTraits.length > 0 && (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 border-t border-[#1d1914]/15 pt-1 font-mono text-[9.5px]">
                <span className="text-[#6e5d43]">特性</span>
                {officer.eliteTraits.map((tr) => {
                  const key: EliteTraitKey | null = tr.includes('甲') || tr.includes('铁血')
                    ? 'armor'
                    : tr.includes('毒')
                    ? 'poison_resist'
                    : tr.includes('疾步')
                    ? 'swift_step'
                    : tr.includes('哨')
                    ? 'whistle'
                    : null;
                  const disabled = key ? combat.disabledEliteTraits.includes(key) : false;
                  return (
                    <span
                      key={tr}
                      className={
                        disabled
                          ? 'inline-flex items-center gap-0.5 text-[#8c2e26]/70 line-through'
                          : 'text-[#6e241f]'
                      }
                      title={disabled ? `${TRAIT_KEY_LABEL[key!]}已被权力混乱废除` : undefined}
                    >
                      {disabled && <ShieldOff className="h-2.5 w-2.5" />}
                      {tr}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MIDDLE RIGHT: Inline Persuasion, Drink Brew, Sabotage Drawers OR Resolution Banner */}
      <div className="flex flex-1 items-center justify-end py-1.5">
        {!isEnded && talkOpen && hasTalk && (
          <div className="print-paper pointer-events-auto max-h-[54vh] w-full max-w-md overflow-y-auto border-2 border-[#191714] p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-[#191714]/25 pb-1.5">
              <div>
                <h3 className="font-serif text-sm font-bold text-[#191714]">
                  交涉劝退 · {selectedUnit?.name ?? officer.name}
                </h3>
                <p className="text-[11px] text-[#5f5039] tabular-nums">
                  戒心归零即可和平放行该目标（当前 {enemy.resolve}/{enemy.maxResolve}）
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleTalk}
                className="border border-[#191714]/30 p-1 text-[#191714] hover:bg-[#191714]/10"
                title="收起对话"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              {persuasionOptions
                .filter((opt) => opt.trait !== 'power_break' || hasPowerChaos)
                .map((opt) => {
                const mod =
                  opt.trait === 'truth' || opt.trait === 'leverage'
                    ? 4
                    : opt.trait === 'bribe'
                    ? 2
                    : 1;
                const cantAfford = Boolean(opt.coinCost && coins < opt.coinCost);
                const alreadyUsed = combat.usedTalkIds.includes(opt.id);
                const pct =
                  opt.trait === 'power_break' || opt.trait === 'truth' || opt.trait === 'leverage'
                    ? 100
                    : Math.min(97, Math.max(17, Math.round(((13 - Math.max(2, opt.dc - mod)) / 12) * 100)));

                const tagLabel =
                  opt.trait === 'power_break'
                    ? '瓦解权力'
                    : opt.trait === 'truth'
                    ? '铁证'
                    : opt.trait === 'leverage'
                    ? '趁虚'
                    : opt.trait === 'bribe'
                    ? `贿赂 ${opt.coinCost}币`
                    : '说服';

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={phase !== 'player' || player.ap <= 0 || cantAfford || alreadyUsed}
                    onClick={() => onPersuade(opt)}
                    className={`w-full border px-2.5 py-2 text-left transition-colors ${
                      alreadyUsed
                        ? 'cursor-not-allowed border-[#191714]/20 bg-[#d9cfba]/55 opacity-55'
                        : cantAfford
                        ? 'cursor-not-allowed border-[#8c2e26]/35 bg-[#e6dac3]/60 opacity-65'
                        : 'border-[#191714]/70 bg-[#f6eedc] hover:bg-[#e8dcc2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-[13px] font-bold text-[#191714]">
                        {opt.label}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] font-bold text-[#8c2e26] tabular-nums whitespace-nowrap">
                        {alreadyUsed ? '已使用' : `${tagLabel} · ${pct}%`}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#5c4d38]">
                      <span>{opt.sublabel}</span>
                      <span className="font-mono text-[#7a5b1e] tabular-nums whitespace-nowrap">
                        -{opt.resolveDamage} 戒心
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!isEnded && brewMenuOpen && hasBrew && (
          <div className="print-paper pointer-events-auto w-full max-w-sm border-2 border-[#191714] p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-[#191714]/25 pb-1.5">
              <div>
                <h3 className="font-serif text-sm font-bold text-[#191714]">暗袋调饮</h3>
                <p className="text-[11px] text-[#5f5039]">
                  调好后靠近 {OFFER_DRINK_RANGE} 格内即可请目标饮下
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleBrewMenu}
                className="border border-[#191714]/30 p-1 text-[#191714] hover:bg-[#191714]/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5">
              {BREW_RECIPES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={phase !== 'player' || player.ap <= 0}
                  onClick={() => onBrewDrink(r.id)}
                  className="w-full border border-[#191714]/75 bg-[#f6eedc] px-2.5 py-2 text-left transition-colors hover:bg-[#e5d8bc] disabled:opacity-50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-[13px] font-bold text-[#191714]">
                      {r.name}
                    </span>
                    <span className="font-mono text-[10px] text-[#8c2e26] whitespace-nowrap">
                      1 行动点
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#594b36]">
                    {r.effectSummary}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {!isEnded && sabotageMenuOpen && hasSabotage && (
          <div className="print-paper pointer-events-auto w-full max-w-sm border-2 border-[#191714] p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-[#191714]/25 pb-1.5">
              <div>
                <h3 className="font-serif text-sm font-bold text-[#191714]">破坏地形</h3>
                <p className="text-[11px] text-[#5f5039]">
                  选定后点击 {SABOTAGE_RANGE} 格内菱格触发指针检定
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSabotageMenuOpen(false)}
                className="border border-[#191714]/30 p-1 text-[#191714] hover:bg-[#191714]/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5">
              {(Object.keys(CHAOS_FLOOR_META) as ChaosFloorKind[]).map((kind) => {
                const m = CHAOS_FLOOR_META[kind];
                const selected = combat.pendingSabotageKind === kind && actionMode === 'sabotage';
                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={phase !== 'player' || player.ap <= 0}
                    onClick={() => {
                      onSelectSabotageKind(kind);
                      onSetActionMode('sabotage');
                      setSabotageMenuOpen(false);
                    }}
                    className={`w-full border px-2.5 py-2 text-left transition-colors disabled:opacity-50 ${
                      selected
                        ? 'border-[#8c2e26] bg-[#e6d5bc]'
                        : 'border-[#191714]/75 bg-[#f6eedc] hover:bg-[#e5d8bc]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-[13px] font-bold text-[#191714]">
                        {m.name}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-[#8c2e26] whitespace-nowrap">
                        {m.shortTag}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#594b36]">
                      {m.effectText}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Resolution Banner */}
        {isEnded && (
          <div className="print-paper pointer-events-auto mx-auto w-full max-w-md border-2 border-[#191714] p-4 shadow-2xl">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="font-mono font-bold tracking-widest text-[#8c2e26]">
                {combat.victoryReason === 'persuade'
                  ? '和平说服 · 小队放行'
                  : combat.victoryReason === 'ko'
                  ? '战术制服 · 小队瓦解'
                  : combat.victoryReason === 'escape'
                  ? '趁隙脱身'
                  : '遭到扣押'}
              </span>
              <span className="font-mono text-[#6d5f47] tabular-nums">
                第 {turnNumber} 回合 · {enemies.length} 人
              </span>
            </div>
            <h3 className="font-serif text-lg font-bold text-[#191714]">
              {combat.victoryReason === 'arrest'
                ? '夜巡盘查受挫'
                : `${officer.name}小队已不再阻拦`}
            </h3>
            <p className="mt-1.5 font-serif text-[13px] leading-relaxed text-[#2d261e]">
              「{enemy.lastSpeechText}」
            </p>
            <p className="mt-2 border-t border-[#191714]/20 pt-2 text-[12px] text-[#5c4d37]">
              {combat.resolutionNote}
            </p>
            {(combat.victoryReason === 'persuade' || combat.victoryReason === 'ko') && (
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-[#7c5816] tabular-nums">
                <span>+{officer.coinReward} 铜币</span>
                {combat.victoryReason === 'persuade' && <span>嘴炮额外 +1 铜币</span>}
              </div>
            )}
            <button
              type="button"
              onClick={onFinishCombat}
              className="mt-3 w-full border-2 border-[#191714] bg-[#191714] py-2 font-serif text-sm font-bold tracking-wider text-[#f1e7d2] transition-colors hover:bg-[#312b24]"
            >
              返回街区
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM 3-COLUMN CRPG TACTICAL COMMAND CONSOLE */}
      {!isEnded && (
        <div className="crpg-hud-plate pointer-events-auto mx-auto grid w-full max-w-[1120px] grid-cols-1 gap-2.5 px-3 py-2.5 lg:grid-cols-[190px_minmax(0,1fr)_258px]">
          {/* COLUMN 1: Investigator Status & AP Pips */}
          <div className="flex flex-row items-center justify-between gap-3 border-b border-[#f1e7d2]/12 pb-2 lg:flex-col lg:items-stretch lg:justify-start lg:gap-2 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-3">
            <div className="min-w-[120px] space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] text-[#c7bca7]">
                <span className="font-serif font-bold text-[#f0e5ce]">调查员</span>
                <span className="font-mono text-[10px] tabular-nums text-[#e8dfd0]">
                  {player.hp}/{player.maxHp}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden border border-[#5a4e3d] bg-[#141210]">
                <div
                  className="h-full bg-[#4f9473] transition-[width] duration-200"
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 lg:pt-0.5">
              <span className="text-[10.5px] text-[#c7bca7] whitespace-nowrap">行动点</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: player.maxAp }).map((_, i) => (
                  <span
                    key={i}
                    className={`inline-block h-3 w-3 rotate-45 border border-[#c59b45] transition-opacity ${
                      i < player.ap ? 'bg-[#dfb868] shadow-[0_0_6px_rgba(223,184,104,0.45)]' : 'bg-transparent opacity-25'
                    }`}
                  />
                ))}
                <span className="ml-1 font-mono text-[10.5px] tabular-nums text-[#e8cf91]">
                  {player.ap}/{player.maxAp}
                </span>
              </div>
            </div>

            <div className="hidden flex-col gap-0.5 border-t border-[#f1e7d2]/10 pt-1.5 text-[10px] text-[#c7bca7] lg:flex">
              {activeRecipe && (
                <span className="inline-flex items-center gap-1 font-mono text-[#9ec979] truncate">
                  <FlaskConical className="h-3 w-3 shrink-0" />
                  持有：{activeRecipe.shortLabel}
                </span>
              )}
              {player.hiddenTurns > 0 && (
                <span className="font-mono text-[#9ec4d6]">烟雾隐匿 {player.hiddenTurns} 回合</span>
              )}
              {combat.activeBuffLabels.length > 0 && (
                <span className="font-mono text-[#83c9a4] truncate">
                  {combat.activeBuffLabels.join(' · ')}
                </span>
              )}
              {player.rattledTurns > 0 && (
                <span className="font-mono text-[#e38678]">震慑 -1 行动</span>
              )}
              {!activeRecipe &&
                player.hiddenTurns === 0 &&
                combat.activeBuffLabels.length === 0 &&
                player.rattledTurns === 0 && (
                  <span className="text-[#948872]">状态稳定 · Tab 切目标</span>
                )}
            </div>
          </div>

          {/* COLUMN 2: Categorized CRPG Action Slot Bar + Readout Strip */}
          <div className="flex min-w-0 flex-col justify-between gap-2">
            {/* Header row: Category filter tabs + live Action Readout */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1e7d2]/12 pb-1.5">
              {showCategoryTabs && (
                <div className="flex items-center gap-0.5 bg-[#141210]/80 p-0.5 border border-[#4c4234]/70">
                  {(
                    [
                      ['all', '全部'],
                      ['offense', '进攻'],
                      ...(hasAnyTrick ? ([['trick', '诡计']] as Array<[ActionCategory, string]>) : []),
                      ...(hasAnyControl ? ([['control', '交涉']] as Array<[ActionCategory, string]>) : []),
                    ] as Array<[ActionCategory, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveCategory(key)}
                      className={`px-2 py-0.5 text-[10px] transition-colors whitespace-nowrap shrink-0 ${
                        activeCategory === key
                          ? 'bg-[#3d301c] font-semibold text-[#f6e7c4]'
                          : 'text-[#afa18a] hover:text-[#e6d9c0]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <div
                className={`min-w-0 flex-1 truncate text-[11px] ${
                  canStrike && targetVulnerable && !hoveredTip
                    ? 'font-semibold text-[#a7d678]'
                    : 'text-[#e0b861]'
                } ${showCategoryTabs ? 'text-right' : 'text-left'}`}
              >
                {readoutText}
              </div>
            </div>

            {/* Grouped CRPG Skill Slot Deck */}
            <div className="flex flex-wrap items-stretch gap-x-2.5 gap-y-1.5">
              {showGroup('offense') && (
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[9px] tracking-wider text-[#9c8e76] whitespace-nowrap">
                    走位 · 进攻
                  </span>
                  <div className="flex items-center gap-1.5">
                    <TacticalSlot
                      active={actionMode === 'move' && !talkOpen && !brewMenuOpen && !sabotageMenuOpen}
                      disabled={phase !== 'player' || player.ap <= 0}
                      hotkey={slotHotkeys.get('move')}
                      cost="1"
                      label="移动"
                      icon={<Footprints className="h-4 w-4" />}
                      onClick={() => {
                        setSabotageMenuOpen(false);
                        onSetActionMode('move');
                      }}
                      onHover={() =>
                        setHoveredTip({
                          title: '战术移动',
                          cost: '1 AP',
                          range: '蓝格可达范围',
                          summary: '在街区网格中调整站位、绕后或脱离包围',
                        })
                      }
                      onLeave={() => setHoveredTip(null)}
                    />
                    <TacticalSlot
                      active={actionMode === 'strike'}
                      disabled={phase !== 'player' || player.ap <= 0}
                      hotkey={slotHotkeys.get('strike')}
                      cost="1"
                      label="强光近击"
                      accent="crimson"
                      highlight={canStrike}
                      badge={canStrike && targetVulnerable ? '×2' : undefined}
                      icon={<Flashlight className="h-4 w-4 text-[#f0c078]" />}
                      onClick={() => {
                        setSabotageMenuOpen(false);
                        if (canStrike) onStrikeImmediate();
                        else onSetActionMode('strike');
                      }}
                      onHover={() =>
                        setHoveredTip({
                          title: '强光近击',
                          cost: '1 AP',
                          range: `射程 ${STRIKE_RANGE} 格`,
                          summary: '重击当前目标；对方中毒/昏睡/分心时伤害翻倍',
                        })
                      }
                      onLeave={() => setHoveredTip(null)}
                    />
                  </div>
                </div>
              )}

              {activeCategory === 'all' && hasAnyTrick && (
                <div className="hidden w-px self-stretch bg-[#f1e7d2]/10 sm:block" aria-hidden="true" />
              )}

              {showGroup('trick') && (
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[9px] tracking-wider text-[#9c8e76] whitespace-nowrap">
                    诡计 · 道具
                  </span>
                  <div className="flex items-center gap-1.5">
                    {hasBrew &&
                      (activeRecipe ? (
                        <TacticalSlot
                          active={actionMode === 'offer_drink'}
                          disabled={phase !== 'player' || player.ap <= 0}
                          hotkey={slotHotkeys.get('brew_drink')}
                          cost="1"
                          label={`请喝${activeRecipe.shortLabel}`}
                          accent="poison"
                          highlight={canOfferDrink}
                          icon={<Sparkles className="h-4 w-4 text-[#a4d67c]" />}
                          onClick={() => {
                            setSabotageMenuOpen(false);
                            if (canOfferDrink) onOfferDrinkImmediate();
                            else onSetActionMode('offer_drink');
                          }}
                          onHover={() =>
                            setHoveredTip({
                              title: `请喝 · ${activeRecipe.name}`,
                              cost: '1 AP',
                              range: `射程 ${OFFER_DRINK_RANGE} 格`,
                              summary: activeRecipe.effectSummary,
                            })
                          }
                          onLeave={() => setHoveredTip(null)}
                        />
                      ) : (
                        <TacticalSlot
                          active={brewMenuOpen}
                          disabled={phase !== 'player' || player.ap <= 0}
                          hotkey={slotHotkeys.get('brew_drink')}
                          cost="1"
                          label="调制特饮"
                          accent="poison"
                          icon={<FlaskConical className="h-4 w-4 text-[#9ec979]" />}
                          onClick={() => {
                            setSabotageMenuOpen(false);
                            onToggleBrewMenu();
                          }}
                          onHover={() =>
                            setHoveredTip({
                              title: '暗袋调饮',
                              cost: '1 AP',
                              range: '自身准备',
                              summary: '调制毒饮、安神露或辛辣药酒，近距离劝饮削弱敌方',
                            })
                          }
                          onLeave={() => setHoveredTip(null)}
                        />
                      ))}
                    {hasSmoke && (
                      <TacticalSlot
                        active={false}
                        disabled={phase !== 'player' || player.ap <= 0}
                        hotkey={slotHotkeys.get('smoke')}
                        cost="1"
                        label="烟雾掩护"
                        icon={<CloudFog className="h-4 w-4 text-[#9ec4d6]" />}
                        onClick={() => {
                          setSabotageMenuOpen(false);
                          onDeploySmoke();
                        }}
                        onHover={() =>
                          setHoveredTip({
                            title: '烟雾掩护',
                            cost: '1 AP',
                            range: '自身周围',
                            summary: '进入隐匿使敌方挥空，并大幅提高脱身成功率',
                          })
                        }
                        onLeave={() => setHoveredTip(null)}
                      />
                    )}
                    {hasTripwire && (
                      <TacticalSlot
                        active={actionMode === 'tripwire'}
                        disabled={phase !== 'player' || player.ap <= 0}
                        hotkey={slotHotkeys.get('tripwire')}
                        cost="1"
                        label="布置绊索"
                        icon={<Crosshair className="h-4 w-4 text-[#e09c5f]" />}
                        onClick={() => {
                          setSabotageMenuOpen(false);
                          onSetActionMode('tripwire');
                        }}
                        onHover={() =>
                          setHoveredTip({
                            title: '黄铜绊索',
                            cost: '1 AP',
                            range: '附近空地',
                            summary: '敌方踩中即摔伤并陷入眩晕，中断本回合行动',
                          })
                        }
                        onLeave={() => setHoveredTip(null)}
                      />
                    )}
                    {hasSabotage && (
                      <TacticalSlot
                        active={sabotageMenuOpen || actionMode === 'sabotage'}
                        disabled={phase !== 'player' || player.ap <= 0}
                        hotkey={slotHotkeys.get('sabotage')}
                        cost="1"
                        label="破坏地形"
                        highlight
                        icon={<Hammer className="h-4 w-4 text-[#e8a378]" />}
                        onClick={() => {
                          setSabotageMenuOpen((v) => !v);
                        }}
                        onHover={() =>
                          setHoveredTip({
                            title: '破坏地形',
                            cost: '1 AP',
                            range: `射程 ${SABOTAGE_RANGE} 格`,
                            summary: '油污滑倒、碎玻璃流血、墨酸腐蚀或蒸汽减命中',
                          })
                        }
                        onLeave={() => setHoveredTip(null)}
                      />
                    )}
                  </div>
                </div>
              )}

              {activeCategory === 'all' && hasAnyControl && (
                <div className="hidden w-px self-stretch bg-[#f1e7d2]/10 sm:block" aria-hidden="true" />
              )}

              {showGroup('control') && (
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[9px] tracking-wider text-[#9c8e76] whitespace-nowrap">
                    控场 · 交涉
                  </span>
                  <div className="flex items-center gap-1.5">
                    {hasDistraction && (
                      <TacticalSlot
                        active={actionMode === 'distraction'}
                        disabled={phase !== 'player' || player.ap <= 0}
                        hotkey={slotHotkeys.get('distraction')}
                        cost="1"
                        label="声东击西"
                        icon={<Coins className="h-4 w-4 text-[#e0c070]" />}
                        onClick={() => {
                          setSabotageMenuOpen(false);
                          onSetActionMode('distraction');
                        }}
                        onHover={() =>
                          setHoveredTip({
                            title: '声东击西',
                            cost: '1 AP',
                            range: '任意空地',
                            summary: '弹射铜币引开范围 6 格内所有敌方视线并降低警戒',
                          })
                        }
                        onLeave={() => setHoveredTip(null)}
                      />
                    )}
                    {hasTalk && (
                      <TacticalSlot
                        active={talkOpen}
                        disabled={phase !== 'player' || player.ap <= 0}
                        hotkey={slotHotkeys.get('talk')}
                        cost="1"
                        label="嘴炮说服"
                        accent="brass"
                        highlight
                        icon={<MessageSquareText className="h-4 w-4 text-[#f0cf80]" />}
                        onClick={() => {
                          setSabotageMenuOpen(false);
                          onToggleTalk();
                        }}
                        onHover={() =>
                          setHoveredTip({
                            title: '交涉劝退',
                            cost: '1 AP',
                            range: '当前选中目标',
                            summary: '出示铁证、贿赂或话术瓦解戒心，归零即不战放行',
                          })
                        }
                        onLeave={() => setHoveredTip(null)}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* COLUMN 3: Turn Control Cluster & Scrollable Combat Chronicle */}
          <div className="flex flex-col justify-between gap-2 border-t border-[#f1e7d2]/12 pt-2 lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={phase !== 'player'}
                onClick={onGuard}
                onMouseEnter={() =>
                  setHoveredTip({
                    title: '周旋格挡',
                    cost: '结束回合',
                    range: '自身防御',
                    summary: '稳住架势大幅削弱敌方本轮全部攻击伤害（60% 减免）',
                  })
                }
                onMouseLeave={() => setHoveredTip(null)}
                className="inline-flex items-center justify-center gap-1 border border-[#73644c] bg-[#24201b] px-2 py-1 text-[11px] font-medium text-[#e5d9c3] transition-colors hover:border-[#c59b45] hover:bg-[#312b23] disabled:opacity-45 whitespace-nowrap"
              >
                <Shield className="h-3.5 w-3.5 shrink-0" />
                格挡
                <span className="font-mono text-[9px] text-[#a9997b]">G</span>
              </button>
              <button
                type="button"
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={onEscape}
                onMouseEnter={() =>
                  setHoveredTip({
                    title: '趁隙脱身',
                    cost: '1 AP',
                    range: '全局检定',
                    summary: '隐匿或全体敌方远离/受控时必成，否则投掷脱离检定',
                  })
                }
                onMouseLeave={() => setHoveredTip(null)}
                className="inline-flex items-center justify-center gap-1 border border-[#73644c] bg-[#24201b] px-2 py-1 text-[11px] font-medium text-[#e5d9c3] transition-colors hover:border-[#c59b45] hover:bg-[#312b23] disabled:opacity-45 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                脱离
                <span className="font-mono text-[9px] text-[#a9997b]">X</span>
              </button>
              <button
                type="button"
                disabled={phase !== 'player'}
                onClick={onEndTurn}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 border border-[#c59b45] bg-[#4a3619] px-3 py-1.5 font-serif text-[12px] font-bold tracking-wider text-[#f8e9c6] transition-colors hover:bg-[#5e4420] disabled:opacity-45 whitespace-nowrap"
              >
                <SkipForward className="h-3.5 w-3.5 shrink-0" />
                结束回合
                <span className="font-mono text-[9.5px] font-normal text-[#d9c18a]">E</span>
              </button>
            </div>

            {/* Compact Scrollable Combat Log */}
            <div className="border border-[#4a4135]/70 bg-[#14120f]/85 px-2 py-1">
              <div className="mb-0.5 flex items-center gap-1 font-mono text-[9px] text-[#9b8d75]">
                <ScrollText className="h-2.5 w-2.5 shrink-0" />
                <span>战况记录</span>
              </div>
              <div className="max-h-[46px] space-y-0.5 overflow-y-auto pr-1 text-[10px] leading-tight">
                {combat.combatLog.slice(-6).map((entry) => (
                  <div key={entry.id} className="truncate text-[#c5b9a3]">
                    <span
                      className={
                        entry.tone === 'player'
                          ? 'font-semibold text-[#84cda8]'
                          : entry.tone === 'persuade'
                          ? 'font-semibold text-[#e6c473]'
                          : entry.tone === 'enemy'
                          ? 'font-semibold text-[#e38678]'
                          : 'text-[#a89b84]'
                      }
                    >
                      {entry.speaker}：
                    </span>
                    <span>{entry.text}</span>
                  </div>
                ))}
                <div ref={logEndRef} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface TacticalSlotProps {
  active: boolean;
  highlight?: boolean;
  disabled: boolean;
  accent?: 'default' | 'crimson' | 'poison' | 'brass';
  hotkey?: string;
  cost: string;
  label: string;
  badge?: string;
  icon: React.ReactNode;
  onClick: () => void;
  onHover: () => void;
  onLeave: () => void;
}

const TacticalSlot: React.FC<TacticalSlotProps> = ({
  active,
  highlight,
  disabled,
  accent = 'default',
  hotkey,
  cost,
  label,
  badge,
  icon,
  onClick,
  onHover,
  onLeave,
}) => {
  const borderClass = active
    ? 'border-[#e8c166] bg-[#48371c] text-[#fbf2dc]'
    : accent === 'crimson' && highlight
    ? 'border-[#c45b4e]/85 bg-[#2e1e1b] text-[#f6e2dc] hover:bg-[#3f2722]'
    : accent === 'poison' && highlight
    ? 'border-[#7fa852]/85 bg-[#1e2618] text-[#e6f2d4] hover:bg-[#2a3620]'
    : accent === 'brass' || highlight
    ? 'border-[#b59049]/80 bg-[#2b241a] text-[#f4e4bf] hover:bg-[#3c301f]'
    : 'border-[#5a4e3e] bg-[#201d18] text-[#e2d7c2] hover:border-[#b59049] hover:bg-[#2c2720]';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onFocus={onHover}
      onBlur={onLeave}
      className={`relative flex h-[54px] min-w-[68px] flex-col items-center justify-center border px-2 pt-2 pb-1.5 transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${borderClass}`}
    >
      {hotkey && (
        <span className="pointer-events-none absolute left-1 top-0.5 font-mono text-[9px] leading-none text-[#b5a58a]">
          {hotkey}
        </span>
      )}
      <span className="pointer-events-none absolute right-1 top-0.5 font-mono text-[8.5px] leading-none text-[#c9b07a]">
        {cost}AP
      </span>
      {badge && (
        <span className="pointer-events-none absolute -right-1.5 -top-1.5 border border-[#f5e7c2] bg-[#8c2e26] px-1 py-[1px] font-mono text-[8.5px] font-bold leading-none text-[#fff5df] shadow-sm">
          {badge}
        </span>
      )}
      <span className="mb-0.5 flex items-center justify-center">{icon}</span>
      <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">{label}</span>
    </button>
  );
};
