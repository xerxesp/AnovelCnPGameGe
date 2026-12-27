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
} from 'lucide-react';
import type { TruthId } from '../data/gameData';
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

export const TacticalCombatHud: React.FC<TacticalCombatHudProps> = ({
  combat,
  coins,
  unlockedTruths,
  chaosState,
  collectedClues,
  collectedDossiers,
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
  const { officer, phase, turnNumber, player, enemy, actionMode, talkOpen, brewMenuOpen } = combat;
  const [sabotageMenuOpen, setSabotageMenuOpen] = useState(false);
  const isElite = officer.tier === 'elite';
  const officerPortrait = useMemo(
    () =>
      resolveSpeakerPortrait(
        isElite ? 'npc_police_elite' : 'npc_police',
        officer.name,
        officer.rank
      ),
    [isElite, officer.name, officer.rank]
  );

  // Trigger continuous simulated voice whenever the police officer delivers a new line!
  const lastVoicedNonce = useRef<number>(0);
  useEffect(() => {
    if (enemy.lastSpeechNonce > 0 && enemy.lastSpeechNonce !== lastVoicedNonce.current) {
      lastVoicedNonce.current = enemy.lastSpeechNonce;
      if (enemy.lastSpeechText) {
        startNpcSpeech(enemy.lastSpeechText, {
          speaker: isElite ? `${officer.name} 精英${officer.rank}` : `${officer.name} ${officer.rank}`,
          npcName: officer.name,
          maxSyllables: 58,
        });
      }
    }
  }, [enemy.lastSpeechNonce, enemy.lastSpeechText, isElite, officer.name, officer.rank]);

  useEffect(() => {
    return () => {
      stopNpcSpeech();
    };
  }, []);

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

  // Keyboard hotkeys for crisp tactical play (1-6, E=end turn, Space=guard)
  useEffect(() => {
    if (phase !== 'player') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') onSetActionMode('move');
      else if (e.key === '2') onToggleBrewMenu();
      else if (e.key === '3') onSetActionMode('distraction');
      else if (e.key === '4') onDeploySmoke();
      else if (e.key === '5') onToggleTalk();
      else if (e.key === '6') onSetActionMode('tripwire');
      else if (e.key === '7') setSabotageMenuOpen((v) => !v);
      else if (e.key === 'e' || e.key === 'E') onEndTurn();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, onSetActionMode, onToggleBrewMenu, onDeploySmoke, onToggleTalk, onEndTurn]);

  const dist = gridChebyshev({ x: player.gx, y: player.gy }, { x: enemy.gx, y: enemy.gy });
  const canOfferDrink = player.brewedDrink !== 'none' && dist <= OFFER_DRINK_RANGE;
  const canStrike = dist <= STRIKE_RANGE;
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

  const hpPct = Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
  const resolvePct = Math.max(0, Math.min(100, (enemy.resolve / Math.max(1, enemy.maxResolve)) * 100));
  const playerHpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));

  const isEnded = phase === 'victory' || phase === 'defeat' || phase === 'fled';

  const modeHint = (() => {
    if (phase === 'enemy') return '巡警正在行动……';
    if (actionMode === 'sabotage') {
      const m = CHAOS_FLOOR_META[combat.pendingSabotageKind];
      return `点击 ${SABOTAGE_RANGE} 格内菱格触发 QTE，制造「${m.name}」（${m.shortTag}）。`;
    }
    if (actionMode === 'offer_drink') {
      return canOfferDrink
        ? '点击地图上的巡警（或左侧按钮）请他喝下特饮！'
        : `请先靠近至 3 格内（当前 ${dist} 格）再请他喝。`;
    }
    if (actionMode === 'distraction') return '点击地图任意空地弹射硬币，引开巡警视线。';
    if (actionMode === 'tripwire') return '点击附近空地布置黄铜绊索，踩中即摔伤眩晕。';
    if (actionMode === 'strike') {
      return canStrike
        ? '点击巡警发动强光近击（对手中毒/昏睡/分心时伤害翻倍）。'
        : `需靠近至 2 格内（当前 ${dist} 格）。`;
    }
    return '点击蓝色菱格走位，或使用下方「特饮 / 破坏地形 QTE / 嘴炮瓦解」。';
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

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-3 sm:p-4">
      {/* Upper-Center 1940s Extra-Edition Skill Callout Stamp */}
      {!isEnded && activeCallout && (
        <div
          key={activeCallout.id}
          className={`pointer-events-none fixed left-1/2 top-24 z-50 -translate-x-1/2 border-2 px-4 py-1.5 text-center shadow-2xl sm:top-5 ${calloutPalette}`}
        >
          <div className="font-serif text-[14px] font-bold tracking-[0.12em] whitespace-nowrap">
            {activeCallout.title}
          </div>
          <div className="mt-0.5 font-mono text-[10px] tracking-widest opacity-80 whitespace-nowrap">
            {activeCallout.subtitle}
          </div>
        </div>
      )}

      {/* TOP BAR: Compact Officer Dossier & Turn Indicator */}
      <div className="flex items-start justify-between gap-3">
        {/* Officer Card */}
        <div
          className={`crpg-hud-plate pointer-events-auto flex max-w-md items-center gap-3 px-3 py-2 shadow-2xl transition-all duration-150 ${
            combat.skillAnims.some(
              (a) => a.hitTarget === 'enemy' && performance.now() - a.createdAt < a.durationMs
            )
              ? 'scale-[1.015] border-[#e3b25d]'
              : isElite
              ? 'border-[#a83832]/85'
              : ''
          }`}
        >
          <div
            className={`relative h-14 w-12 shrink-0 overflow-hidden border bg-[#191714] ${
              isElite ? 'border-[#c44a3f]/90' : 'border-[#b59049]/55'
            }`}
          >
            {officerPortrait.src ? (
              <img
                src={officerPortrait.src}
                alt={officer.name}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-serif text-lg text-[#f1e7d2]">
                {isElite ? '督' : '警'}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5 truncate font-serif text-sm font-bold tracking-wide text-[#f1e7d2]">
                {isElite && (
                  <span className="shrink-0 border border-[#d16357]/80 bg-[#7a2621] px-1 py-0.2 font-sans text-[9px] font-bold tracking-widest text-[#f8e7d3]">
                    精英
                  </span>
                )}
                <span className="truncate">{officer.name}</span>
                <span className="shrink-0 font-sans text-[11px] font-normal text-[#c5b593]">
                  · {officer.rank}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="hidden items-center gap-0.5 font-mono text-[9.5px] tracking-wide text-[#c5b593]/85 sm:inline-flex">
                  <Music className="h-2.5 w-2.5 text-[#d9b265]" />
                  {isElite ? '铁腕围城' : '夜巷交锋'}
                </span>
                <span className="font-mono text-[10px] tracking-wider text-[#d9b265]">
                  第 {turnNumber} 回合
                </span>
              </div>
            </div>

            {/* HP Bar */}
            <div className="flex items-center gap-2">
              <span className="w-7 shrink-0 text-[10px] text-[#d69b93]">体力</span>
              <div className="h-2 flex-1 overflow-hidden border border-[#5b4e3e] bg-[#141210]">
                <div
                  className="h-full bg-[#9e342c] transition-all duration-300"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span className="w-12 text-right font-mono text-[10px] tabular-nums text-[#f1e7d2]">
                {enemy.hp}/{enemy.maxHp}
              </span>
            </div>

            {/* Resolve (Persuasion) Bar */}
            <div className="flex items-center gap-2">
              <span className="w-7 shrink-0 text-[10px] text-[#e3c37f]">戒心</span>
              <div className="h-2 flex-1 overflow-hidden border border-[#5b4e3e] bg-[#141210]">
                <div
                  className="h-full bg-[#c59b45] transition-all duration-300"
                  style={{ width: `${resolvePct}%` }}
                />
              </div>
              <span className="w-12 text-right font-mono text-[10px] tabular-nums text-[#f1e7d2]">
                {enemy.resolve}/{enemy.maxResolve}
              </span>
            </div>

            {/* Active Status & Intent line */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-[#c7bca7]">
              <span className="inline-flex items-center gap-1 text-[#d9b265]">
                <AlertTriangle className="h-3 w-3" />
                {enemy.intentLabel}
              </span>
              {enemy.poisonedTurns > 0 && (
                <span className="text-[#91c46d]">中毒({enemy.poisonedTurns})</span>
              )}
              {enemy.drowsyTurns > 0 && (
                <span className="text-[#8cb6cf]">昏睡({enemy.drowsyTurns})</span>
              )}
              {enemy.coughingTurns > 0 && (
                <span className="text-[#e09c5f]">呛咳({enemy.coughingTurns})</span>
              )}
              {enemy.stunnedTurns > 0 && (
                <span className="text-[#e3c37f]">眩晕({enemy.stunnedTurns})</span>
              )}
              {enemy.distractedTarget && (
                <span className="text-[#c9b489]">分心</span>
              )}
              {enemyDebuffs.labels.length > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#f0a875]">
                  <Flame className="h-3 w-3" />
                  地面：{enemyDebuffs.labels.join(' · ')}
                </span>
              )}
            </div>

            {/* Chaos Status Strip strictly inside combat dossier */}
            {(combat.chaosOpinion > 0 || combat.allyAssistName) && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-t border-[#f1e7d2]/10 pt-1 text-[10px]">
                {combat.chaosOpinion > 0 && (
                  <span style={{ color: opinionMeta.color }}>
                    舆论压制：{opinionMeta.label}
                  </span>
                )}
                {combat.allyAssistName && (
                  <span className="text-[#83c9a4]">
                    {combat.allyAssistTriggered
                      ? `已援手：${combat.allyAssistName}倒戈`
                      : `场外援手：${combat.allyAssistName}待命`}
                  </span>
                )}
              </div>
            )}

            {isElite && officer.eliteTraits && officer.eliteTraits.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-[#f1e7d2]/12 pt-1 font-mono text-[9.5px] tracking-wide">
                <span className="text-[#c5b593]">特性：</span>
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
                          ? 'inline-flex items-center gap-0.5 text-[#a66760] line-through decoration-[#e2887d]'
                          : 'text-[#d99d92]'
                      }
                      title={disabled ? `${TRAIT_KEY_LABEL[key!]}已被权力混乱废除` : undefined}
                    >
                      {disabled && <ShieldOff className="h-2.5 w-2.5 text-[#e2887d]" />}
                      {tr}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Officer Live Quote / Speech Bubble (Compact Broadsheet Slip) */}
        <div className="broadsheet-surface pointer-events-auto hidden max-w-xs px-3 py-2 md:block">
          <div className="mb-0.5 flex items-center gap-1.5 text-[10.5px] font-semibold text-[#6e5d43] border-b border-[#1d1914]/15 pb-0.5">
            <Volume2 className="h-3 w-3 text-[#8c2e26]" />
            <span>{officer.name}</span>
          </div>
          <p className="font-serif text-[12.5px] leading-snug text-[#1d1914] mt-1">
            「{enemy.lastSpeechText}」
          </p>
          <p className="mt-1 text-[10px] text-[#5f5039]">
            破绽：{officer.weaknessHint}
          </p>
        </div>
      </div>

      {/* MIDDLE RIGHT: Inline Persuasion Dialogue Drawer ("嘴炮说服") OR Drink Brew Picker */}
      <div className="flex flex-1 items-center justify-end py-2">
        {!isEnded && talkOpen && (
          <div className="print-paper pointer-events-auto max-h-[56vh] w-full max-w-md overflow-y-auto border-2 border-[#191714] p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-[#191714]/25 pb-1.5">
              <div>
                <h3 className="font-serif text-sm font-bold text-[#191714]">
                  嘴炮说服 · 动摇戒心
                </h3>
                <p className="text-[11px] text-[#5f5039]">
                  戒心归零即可和平放行（当前 {enemy.resolve}/{enemy.maxResolve}）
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
              {persuasionOptions.map((opt) => {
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
                      <span className="shrink-0 font-mono text-[10px] font-bold text-[#8c2e26]">
                        {alreadyUsed ? '已说过' : `${tagLabel} · ${pct}%`}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#5c4d38]">
                      <span>{opt.sublabel}</span>
                      <span className="font-mono text-[#7a5b1e]">-{opt.resolveDamage} 戒心</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!isEnded && brewMenuOpen && (
          <div className="print-paper pointer-events-auto w-full max-w-sm border-2 border-[#191714] p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-[#191714]/25 pb-1.5">
              <div>
                <h3 className="font-serif text-sm font-bold text-[#191714]">
                  暗袋调饮 · 机制道具
                </h3>
                <p className="text-[11px] text-[#5f5039]">
                  调好后靠近 3 格内即可「请巡警喝」触发特殊效果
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
                    <span className="font-mono text-[10px] text-[#8c2e26]">
                      消耗 1 行动点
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

        {!isEnded && sabotageMenuOpen && (
          <div className="print-paper pointer-events-auto w-full max-w-sm border-2 border-[#191714] p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-[#191714]/25 pb-1.5">
              <div>
                <h3 className="font-serif text-sm font-bold text-[#191714]">
                  物理混乱 · 选择破坏地形
                </h3>
                <p className="text-[11px] text-[#5f5039]">
                  选定后点击 {SABOTAGE_RANGE} 格内菱格触发滑动指针 QTE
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
                      <span className="font-mono text-[10px] font-bold text-[#8c2e26]">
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

        {/* Resolution Banner (Victory / Persuaded / Escape / Arrest) */}
        {isEnded && (
          <div className="print-paper pointer-events-auto mx-auto w-full max-w-md border-2 border-[#191714] p-4 shadow-2xl">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold tracking-widest text-[#8c2e26]">
                {combat.victoryReason === 'persuade'
                  ? '和平说服 · 放行'
                  : combat.victoryReason === 'ko'
                  ? '战术制服 · 解围'
                  : combat.victoryReason === 'escape'
                  ? '趁隙脱身'
                  : '遭到扣押'}
              </span>
              <span className="font-mono text-[10px] text-[#6d5f47]">第 {turnNumber} 回合</span>
            </div>
            <h3 className="font-serif text-lg font-bold text-[#191714]">
              {combat.victoryReason === 'arrest'
                ? '夜巡盘查受挫'
                : `${officer.name}已不再阻拦`}
            </h3>
            <p className="mt-1.5 font-serif text-[13px] leading-relaxed text-[#2d261e]">
              「{enemy.lastSpeechText}」
            </p>
            <p className="mt-2 border-t border-[#191714]/20 pt-2 text-[12px] text-[#5c4d37]">
              {combat.resolutionNote}
            </p>
            {(combat.victoryReason === 'persuade' || combat.victoryReason === 'ko') && (
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-[#7c5816]">
                <span>+{officer.coinReward} 铜币</span>
                {combat.victoryReason === 'persuade' && <span>嘴炮额外 +1 铜币</span>}
              </div>
            )}
            <button
              type="button"
              onClick={onFinishCombat}
              className="mt-3 w-full border-2 border-[#191714] bg-[#191714] py-2 font-serif text-sm font-bold tracking-wider text-[#f1e7d2] transition-colors hover:bg-[#312b24]"
            >
              返回雾钟街区
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM BAR: Refined 1940s Broadsheet Tactical Command Dock */}
      {!isEnded && (
        <div className="crpg-hud-plate pointer-events-auto mx-auto w-full max-w-4xl px-3 py-2">
          {/* Status / Hint row */}
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#f1e7d2]/15 pb-1 text-[11px]">
            <div className="flex items-center gap-3">
              {/* Player HP */}
              <div className="flex items-center gap-1.5">
                <span className="text-[#c7bca7]">我方体力</span>
                <div className="h-2 w-20 overflow-hidden border border-[#5a4e3d] bg-[#141210]">
                  <div
                    className="h-full bg-[#5b997a] transition-all duration-300"
                    style={{ width: `${playerHpPct}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] tabular-nums text-[#f1e7d2]">
                  {player.hp}/{player.maxHp}
                </span>
              </div>

              {/* AP pips */}
              <div className="flex items-center gap-1">
                <span className="text-[#c7bca7]">行动</span>
                {Array.from({ length: player.maxAp }).map((_, i) => (
                  <span
                    key={i}
                    className={`inline-block h-2.5 w-2.5 border border-[#c59b45] ${
                      i < player.ap ? 'bg-[#d9b265]' : 'bg-transparent opacity-35'
                    }`}
                  />
                ))}
              </div>

              {activeRecipe && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#9ec979]">
                  <FlaskConical className="h-3 w-3" />
                  持有：{activeRecipe.shortLabel}
                </span>
              )}
              {player.hiddenTurns > 0 && (
                <span className="font-mono text-[10px] text-[#9ec4d6]">
                  烟雾隐匿({player.hiddenTurns})
                </span>
              )}
              {combat.activeBuffLabels.length > 0 && (
                <span className="font-mono text-[10px] text-[#83c9a4]">
                  增益：{combat.activeBuffLabels.join(' · ')}
                </span>
              )}
              {(player.rattledTurns > 0 || (phase === 'player' && player.ap < player.maxAp && combat.combatLog[combat.combatLog.length - 1]?.speaker === '威压哨音')) && (
                <span className="font-mono text-[10px] text-[#e38678]">
                  震慑(-1行动)
                </span>
              )}
            </div>

            <div className="truncate text-[11px] text-[#d9b265]">
              {combat.lastRollSummary ? combat.lastRollSummary : modeHint}
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <ActionBtn
                active={actionMode === 'move' && !talkOpen && !brewMenuOpen && !sabotageMenuOpen}
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={() => {
                  setSabotageMenuOpen(false);
                  onSetActionMode('move');
                }}
                icon={<Footprints className="h-3.5 w-3.5" />}
                label="移动"
                hotkey="1"
              />

              {activeRecipe ? (
                <ActionBtn
                  active={actionMode === 'offer_drink'}
                  disabled={phase !== 'player' || player.ap <= 0}
                  onClick={() => {
                    setSabotageMenuOpen(false);
                    if (canOfferDrink) onOfferDrinkImmediate();
                    else onSetActionMode('offer_drink');
                  }}
                  icon={<Sparkles className="h-3.5 w-3.5 text-[#a4d67c]" />}
                  label={`请喝${activeRecipe.shortLabel}`}
                  hotkey="2"
                  highlight={canOfferDrink}
                />
              ) : (
                <ActionBtn
                  active={brewMenuOpen}
                  disabled={phase !== 'player' || player.ap <= 0}
                  onClick={() => {
                    setSabotageMenuOpen(false);
                    onToggleBrewMenu();
                  }}
                  icon={<FlaskConical className="h-3.5 w-3.5" />}
                  label="调制特饮"
                  hotkey="2"
                />
              )}

              <ActionBtn
                active={actionMode === 'distraction'}
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={() => {
                  setSabotageMenuOpen(false);
                  onSetActionMode('distraction');
                }}
                icon={<Coins className="h-3.5 w-3.5" />}
                label="声东击西"
                hotkey="3"
              />

              <ActionBtn
                active={false}
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={() => {
                  setSabotageMenuOpen(false);
                  onDeploySmoke();
                }}
                icon={<CloudFog className="h-3.5 w-3.5" />}
                label="烟雾掩护"
                hotkey="4"
              />

              <ActionBtn
                active={talkOpen}
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={() => {
                  setSabotageMenuOpen(false);
                  onToggleTalk();
                }}
                icon={<MessageSquareText className="h-3.5 w-3.5 text-[#e3c37f]" />}
                label="嘴炮说服"
                hotkey="5"
                highlight
              />

              <ActionBtn
                active={actionMode === 'tripwire'}
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={() => {
                  setSabotageMenuOpen(false);
                  onSetActionMode('tripwire');
                }}
                icon={<Crosshair className="h-3.5 w-3.5" />}
                label="布置绊索"
                hotkey="6"
              />

              <ActionBtn
                active={sabotageMenuOpen || actionMode === 'sabotage'}
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={() => setSabotageMenuOpen((v) => !v)}
                icon={<Hammer className="h-3.5 w-3.5 text-[#e8a378]" />}
                label="破坏地形"
                hotkey="7"
                highlight
              />

              <ActionBtn
                active={actionMode === 'strike'}
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={() => {
                  setSabotageMenuOpen(false);
                  if (canStrike) onStrikeImmediate();
                  else onSetActionMode('strike');
                }}
                icon={<Flashlight className="h-3.5 w-3.5" />}
                label="强光近击"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={phase !== 'player'}
                onClick={onGuard}
                className="inline-flex items-center gap-1 border border-[#73644c] bg-[#24201b] px-2.5 py-1.5 text-[11px] font-medium text-[#e5d9c3] transition-colors hover:border-[#c59b45] hover:bg-[#312b23] disabled:opacity-45"
                title="格挡警戒并结束回合"
              >
                <Shield className="h-3.5 w-3.5" />
                格挡
              </button>
              <button
                type="button"
                disabled={phase !== 'player' || player.ap <= 0}
                onClick={onEscape}
                className="inline-flex items-center gap-1 border border-[#73644c] bg-[#24201b] px-2.5 py-1.5 text-[11px] font-medium text-[#e5d9c3] transition-colors hover:border-[#c59b45] hover:bg-[#312b23] disabled:opacity-45"
              >
                <LogOut className="h-3.5 w-3.5" />
                脱离
              </button>
              <button
                type="button"
                disabled={phase !== 'player'}
                onClick={onEndTurn}
                className="inline-flex items-center gap-1 border border-[#c59b45] bg-[#3f311b] px-3 py-1.5 text-[11px] font-bold text-[#f4e5c0] transition-colors hover:bg-[#523f22] disabled:opacity-45"
              >
                <SkipForward className="h-3.5 w-3.5" />
                结束回合
              </button>
            </div>
          </div>

          {/* Latest Combat Chronicle Line */}
          {combat.combatLog.length > 0 && (
            <div className="mt-1.5 truncate border-t border-[#f1e7d2]/10 pt-1 text-[10px] text-[#bdb29c]">
              {(() => {
                const last = combat.combatLog[combat.combatLog.length - 1];
                return `${last.speaker}：${last.text}`;
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface ActionBtnProps {
  active: boolean;
  highlight?: boolean;
  disabled: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  hotkey?: string;
}

const ActionBtn: React.FC<ActionBtnProps> = ({
  active,
  highlight,
  disabled,
  onClick,
  icon,
  label,
  hotkey,
}) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${
        active
          ? 'border-[#e0b861] bg-[#4a3a1e] text-[#fbf2dc]'
          : highlight
          ? 'border-[#b59049]/80 bg-[#2d251b] text-[#f4e3bc] hover:bg-[#3f3220]'
          : 'border-[#5a4e3e] bg-[#211e1a] text-[#e2d7c2] hover:border-[#b59049] hover:bg-[#2d2822]'
      }`}
    >
      {icon}
      <span>{label}</span>
      {hotkey && (
        <span className="font-mono text-[9px] text-[#a9997b]">{hotkey}</span>
      )}
    </button>
  );
};
