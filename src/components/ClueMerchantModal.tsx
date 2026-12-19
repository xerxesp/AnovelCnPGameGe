import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Coins,
  Dices,
  FlaskConical,
  Lock,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
  Wine,
  X,
} from 'lucide-react';
import { CLUES, type FactionId } from '../data/gameData';
import { TRAITS, type TraitId } from '../data/crpgWorld';
import { GEAR_ITEMS, GEAR_SLOTS } from '../engine/rpgSystems';
import {
  ECONOMY_INVESTMENTS,
  FACTION_ORDER,
  FACTION_VISUALS,
  formatClueFactionLabel,
  getClueFactionScores,
  getClueSellPrice,
  type TruthBondSummary,
} from '../data/truthBond';
import menuBlackmarketUrl from '../assets/images/menu_blackmarket_counter_1797332637035.jpg';
import { playClick, playDiceRoll } from '../utils/sound';
import { CrpgClueIcon, CrpgCoinIcon, CrpgSatchelIcon } from './CrpgIcons';

export interface GambleHistoryEntry {
  id: string;
  bet: number;
  won: boolean;
  delta: number;
}

export interface InvestmentLogEntry {
  id: string;
  label: string;
  barDelta?: number;
  storeDelta?: number;
  totalDelta: number;
}

interface ClueMerchantModalProps {
  coins: number;
  collectedClues: Set<number>;
  pinnedClueIds: Set<number>;
  ownedGearIds: string[];
  merchantBuyCount: number;
  bondSummary: TruthBondSummary;
  investments: { bar: boolean; store: boolean };
  gambleHistory: GambleHistoryEntry[];
  investmentLogs: InvestmentLogEntry[];
  onBuyClue: (clueId: number, cost: number) => void;
  onSellClue: (clueId: number, payout: number) => void;
  onBuyGear: (gearId: string, cost: number) => void;
  onGamble: (bet: number) => void;
  onInvest: (bizId: 'bar' | 'store') => void;
  onSettleInvestmentCycle: () => void;
  onOpenTruthWeb: () => void;
  onClose: () => void;
}

type MerchantTab = 'buy-clues' | 'sell-clues' | 'gear' | 'gamble' | 'invest';
type ClueFilter = 'all' | 'merchant' | FactionId | 'neutral';

export const ClueMerchantModal: React.FC<ClueMerchantModalProps> = ({
  coins,
  collectedClues,
  pinnedClueIds,
  ownedGearIds,
  merchantBuyCount,
  bondSummary,
  investments,
  gambleHistory,
  investmentLogs,
  onBuyClue,
  onSellClue,
  onBuyGear,
  onGamble,
  onInvest,
  onSettleInvestmentCycle,
  onOpenTruthWeb,
  onClose,
}) => {
  const [tab, setTab] = useState<MerchantTab>('buy-clues');
  const [clueFilter, setClueFilter] = useState<ClueFilter>('all');
  const [betAmount, setBetAmount] = useState<number>(2);
  const [rolling, setRolling] = useState(false);

  const availableClues = useMemo(
    () => CLUES.filter((c) => !collectedClues.has(c.id)),
    [collectedClues]
  );
  const filteredAvailableClues = useMemo(() => {
    return availableClues.filter((c) => {
      if (clueFilter === 'all') return true;
      if (clueFilter === 'merchant') return Boolean(c.merchantOnly);
      const scores = getClueFactionScores(c);
      if (clueFilter === 'neutral') {
        return FACTION_ORDER.every((f) => (scores[f] ?? 0) === 0);
      }
      return (scores[clueFilter] ?? 0) > 0;
    });
  }, [availableClues, clueFilter]);

  const sellableClues = useMemo(
    () => CLUES.filter((c) => collectedClues.has(c.id)),
    [collectedClues]
  );
  const shopGear = useMemo(() => GEAR_ITEMS.filter((g) => !g.starter), []);

  const buyProgressMod = merchantBuyCount % 5;
  const remainingForCashback = 5 - buyProgressMod;

  const handleRollGamble = () => {
    if (!bondSummary.hasEconomyT4 || coins < betAmount || rolling) return;
    playDiceRoll();
    setRolling(true);
    window.setTimeout(() => {
      onGamble(betAmount);
      setRolling(false);
    }, 320);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0d0a07]/80 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="线索商人 · 暗巷情报行与黑市经营"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playClick(420);
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] bg-[#efe5cf] border-[3px] border-[#191714] shadow-[10px_12px_0_rgba(12,9,6,0.72)] flex flex-col overflow-hidden text-[#191714]">
        {/* Header */}
        <header className="px-5 py-3.5 bg-[#191511] text-[#f5eedc] border-b-2 border-[#c59b45]/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-[#8a5d14] border-2 border-[#f3d48a] flex items-center justify-center font-display text-base font-bold text-[#faf3e3] shrink-0">
              商
            </span>
            <div>
              <h2 className="font-display text-xl font-bold tracking-wide">
                线索商人 · 暗巷情报行
              </h2>
              <p className="text-xs text-[#c7bba6]">
                购销各阵营线索卡 · 黑市装备、骰盅与产业门路
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playClick(540);
                onOpenTruthWeb();
              }}
              className="px-3 py-1.5 text-xs font-bold bg-[#2c2215] border border-[#c59b45] text-[#f3dfb6] hover:bg-[#3f301c] transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#f3d48a]" />
              <span>打开真相图谱</span>
            </button>
            <div className="px-3 py-1.5 bg-[#f4ead2] border-2 border-[#191714] inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-[#8c2e26]">
              <CrpgCoinIcon className="w-4 h-4 text-[#9a6b1f]" />
              <span>{coins} 金币</span>
            </div>
            <button
              type="button"
              onClick={() => {
                playClick(420);
                onClose();
              }}
              aria-label="关闭线索商人"
              className="p-1.5 bg-[#2a241d] border border-[#6e614e] text-[#f3ead8] hover:border-[#c59b45] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Compact Illustrated Merchant Hero */}
          <div className="relative overflow-hidden border-2 border-[#191714] bg-[#14110e] shadow-[4px_4px_0_rgba(25,23,20,0.28)]">
            <img
              src={menuBlackmarketUrl}
              alt="雾钟镇暗巷情报铺与线索商人柜台"
              referrerPolicy="no-referrer"
              className="w-full h-28 sm:h-32 object-cover object-center opacity-70"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#120f0c]/95 via-[#161310]/70 to-[#120f0c]/88"
              aria-hidden="true"
            />
            <div className="absolute inset-0 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 max-w-xl">
                <div className="text-[10px] font-mono-num tracking-[0.2em] text-[#d9b66c] uppercase">
                  FOGBELL CLUE MERCHANT · 购销阵营情报与产业门路
                </div>
                <p className="font-display italic text-base sm:text-lg font-bold text-[#f5eedc]">
                  “每张线索都带着阵营底色。想要解锁更高层的买卖门路，就去真相图谱里凑齐经济结局卡吧。”
                </p>
              </div>
            </div>
          </div>

          {/* Economy Cashback Strip (no tier badge shown outside Truth Web) */}
          {bondSummary.hasEconomyT1 && (
            <div className="px-3.5 py-2 border-2 border-[#9a6b1f] bg-[#f4e6c3] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#5f3e0a]">
                <Sparkles className="w-4 h-4 text-[#8a5d14]" />
                <span>
                  熟客返现生效中：累计购卡 {merchantBuyCount} 张，再购{' '}
                  <span className="font-mono-num text-[#8c2e26]">{remainingForCashback}</span>{' '}
                  张即返还 1 金币
                </span>
              </div>
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <span
                    key={idx}
                    className={`w-5 h-2.5 border border-[#593a09] ${
                      idx < buyProgressMod ? 'bg-[#8a5d14]' : 'bg-[#fbf4e1]'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Merchant Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b-2 border-[#191714]/70 pb-3">
            {[
              { id: 'buy-clues' as const, label: `购入线索卡 (${availableClues.length})`, icon: CrpgClueIcon, locked: false },
              { id: 'sell-clues' as const, label: `典当出售 (${sellableClues.length})`, icon: Coins, locked: false },
              { id: 'gear' as const, label: `黑市装备 (${shopGear.filter((g) => !ownedGearIds.includes(g.id)).length})`, icon: CrpgSatchelIcon, locked: false },
              { id: 'gamble' as const, label: '暗市骰盅', icon: Dices, locked: !bondSummary.hasEconomyT4 },
              { id: 'invest' as const, label: '产业入股', icon: Store, locked: !bondSummary.hasEconomyT5 },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playClick(520);
                    setTab(item.id);
                  }}
                  className={`px-3 py-2 text-xs font-bold border-2 transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                      : item.locked
                      ? 'bg-[#e3dac7] text-[#7a7060] border-[#a59b89] hover:border-[#5e5546]'
                      : 'bg-[#f3ead8] text-[#433d35] border-[#8c8374] hover:border-[#191714] hover:bg-[#e5dac2]'
                  }`}
                >
                  {item.locked ? <Lock className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Buy Clues */}
          {tab === 'buy-clues' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: '全部待售' },
                      { id: 'merchant', label: '商行专属' },
                      { id: 'order', label: '秩序+1' },
                      { id: 'innovation', label: '创新+1' },
                      { id: 'economy', label: '经济+1' },
                      { id: 'doubt', label: '质疑+1' },
                      { id: 'neutral', label: '0分牌' },
                    ] as { id: ClueFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        playClick(470);
                        setClueFilter(f.id);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-bold border transition-colors cursor-pointer ${
                        clueFilter === f.id
                          ? 'bg-[#191714] text-[#f5eedc] border-[#191714]'
                          : 'bg-[#f8f2e4] text-[#4e4538] border-[#9e9078] hover:border-[#191714]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {bondSummary.hasEconomyT3 && (
                  <span className="text-[11px] font-bold text-[#8a5d14]">
                    ★ 线人搭头生效：每次购卡 20% 概率免费加赠 1 张线索卡
                  </span>
                )}
              </div>

              {filteredAvailableClues.length === 0 ? (
                <div className="py-10 text-center border-2 border-dashed border-[#a59b89] bg-[#f4ebd6] text-sm text-[#544d42]">
                  当前筛选下暂无待售线索卡。你可以切换筛选或前往「典当出售」变现手头线索。
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredAvailableClues.map((clue) => {
                    const canAfford = coins >= clue.price;
                    const factionInfo = formatClueFactionLabel(clue);
                    const fVisual = factionInfo.primaryFaction
                      ? FACTION_VISUALS[factionInfo.primaryFaction]
                      : null;
                    return (
                      <article
                        key={clue.id}
                        className="border-2 border-[#191714] bg-[#f7efdc] shadow-[3px_4px_0_rgba(25,23,20,0.2)] flex flex-col justify-between overflow-hidden"
                      >
                        <div className="px-3.5 py-2.5 bg-[#e6d7b7] border-b border-[#b59f75] space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono-num font-bold text-[#5c4828]">
                              {clue.merchantOnly ? '黑市专供 · ' : ''}
                              {clue.category}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-mono-num font-bold border ${
                                fVisual
                                  ? fVisual.badgeClass
                                  : 'bg-[#dfd6c3] text-[#595042] border-[#998d76]'
                              }`}
                            >
                              {factionInfo.label}
                            </span>
                          </div>
                          <h4 className="font-display text-base font-bold text-[#191714]">
                            {clue.name}
                          </h4>
                        </div>

                        <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs text-[#4a4236] leading-relaxed">{clue.summary}</p>
                            <div className="text-[10px] text-[#756956]">来源：{clue.source}</div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#c2b59e]">
                            <span className="text-sm font-mono-num font-bold text-[#8c2e26] inline-flex items-center gap-1">
                              <CrpgCoinIcon className="w-4 h-4 text-[#9a6b1f]" />
                              <span>{clue.price} 金币</span>
                            </span>
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onBuyClue(clue.id, clue.price)}
                              className="px-3 py-1.5 text-xs font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-1 shadow-[2px_2px_0_#191714]"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>购买</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Sell Clues (Economy T2 +1 coin!) */}
          {tab === 'sell-clues' && (
            <div className="space-y-3">
              <div className="px-3.5 py-2.5 border border-[#8c7f6a] bg-[#f7efdc] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  出售已收集的线索卡可换取金币；若线索已在真相图谱核验或挂载，出售将同步从槽位卸下。
                </span>
                <span
                  className={`font-bold ${
                    bondSummary.hasEconomyT2 ? 'text-[#8a5d14]' : 'text-[#6c6252]'
                  }`}
                >
                  {bondSummary.hasEconomyT2
                    ? '★ 典当溢价生效：每张出售额外 +1 金币'
                    : '提高经济阵营羁绊后，出售卡牌可享额外 +1 金币溢价'}
                </span>
              </div>

              {sellableClues.length === 0 ? (
                <div className="py-10 text-center border-2 border-dashed border-[#a59b89] bg-[#f4ebd6] text-sm text-[#544d42]">
                  你目前尚未持有可出售的线索卡。
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {sellableClues.map((clue) => {
                    const sellPrice = getClueSellPrice(clue, bondSummary.hasEconomyT2);
                    const basePrice = Math.max(1, Math.floor(clue.price / 2));
                    const isPinned = pinnedClueIds.has(clue.id);
                    const factionInfo = formatClueFactionLabel(clue);
                    const fVisual = factionInfo.primaryFaction
                      ? FACTION_VISUALS[factionInfo.primaryFaction]
                      : null;

                    return (
                      <article
                        key={clue.id}
                        className="border-2 border-[#191714] bg-[#fbf5e7] p-3.5 flex flex-col justify-between gap-2.5 shadow-[2px_3px_0_rgba(25,23,20,0.16)]"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-[#191714]">{clue.name}</span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-mono-num font-bold border ${
                                fVisual
                                  ? fVisual.badgeClass
                                  : 'bg-[#dfd6c3] text-[#595042] border-[#998d76]'
                              }`}
                            >
                              {factionInfo.label}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#5a5143]">{clue.source}</div>
                          {isPinned && (
                            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8c2e26]">
                              <AlertTriangle className="w-3 h-3" />
                              <span>当前正挂载于真相图谱槽位中</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#c2b59e]">
                          <div className="text-xs font-mono-num font-bold text-[#8a5d14]">
                            回收 {sellPrice} 金币
                            {bondSummary.hasEconomyT2 && (
                              <span className="text-[10px] text-[#275943] ml-1">
                                ({basePrice}+1)
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSellClue(clue.id, sellPrice)}
                            className="px-3 py-1 text-xs font-bold bg-[#2c251d] text-[#f5eedc] hover:bg-[#8a5d14] transition-colors cursor-pointer"
                          >
                            典当出售
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Black Market Gear */}
          {tab === 'gear' && (
            <div className="velvet-display border-4 border-[#36291a] p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {shopGear.map((item) => {
                const owned = ownedGearIds.includes(item.id);
                const canAfford = coins >= item.price;
                const bonusLabel = (Object.entries(item.bonuses) as [TraitId, number][])
                  .map(([k, v]) => `${TRAITS[k].name} +${v}`)
                  .join(' · ');
                return (
                  <article
                    key={item.id}
                    className="relative bg-[#131d17]/88 border border-[#c59b45]/45 p-4 pt-5 flex flex-col justify-between gap-3"
                  >
                    <div className="absolute -top-2.5 right-3 bg-[#f4ead2] border border-[#191714] px-2 py-0.5 text-xs font-mono-num font-bold text-[#8c2e26]">
                      {item.price} 金币
                    </div>
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono-num tracking-widest text-[#d9b66c] uppercase">
                        {GEAR_SLOTS[item.slot].label}
                      </div>
                      <h4 className="font-display text-lg font-bold text-[#f5eedc]">{item.name}</h4>
                      <div className="text-xs font-mono-num font-bold text-[#98d6b3]">
                        {bonusLabel}
                        {item.tag ? ` · 标签「${item.tag}」` : ''}
                      </div>
                      <p className="text-xs text-[#cfc8b8] leading-relaxed pt-0.5">{item.desc}</p>
                    </div>
                    <div className="pt-2 border-t border-[#c59b45]/25 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-num text-[#a69d8b]">
                        {owned ? '已在随身行囊' : canAfford ? '可立即购入' : '金币不足'}
                      </span>
                      <button
                        type="button"
                        disabled={owned || !canAfford}
                        onClick={() => onBuyGear(item.id, item.price)}
                        className={`px-3 py-1.5 text-xs font-bold border cursor-pointer inline-flex items-center gap-1 ${
                          owned
                            ? 'bg-[#2b5941] border-[#98d6b3]/60 text-[#f3ead8] cursor-default'
                            : 'bg-[#8c2e26] border-[#f1e7d2]/45 text-[#faf3e3] hover:bg-[#a6372e] disabled:opacity-40 disabled:cursor-not-allowed'
                        }`}
                      >
                        {owned ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>已装备</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>购入并穿戴</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Tab 4: Economy T4 Gambling (30% win chance, 1-5 coins bet, 2x payout) */}
          {tab === 'gamble' && (
            <div className="border-2 border-[#191714] bg-[#1b1713] text-[#f5eedc] p-5 space-y-5 shadow-[4px_4px_0_rgba(25,23,20,0.3)]">
              {!bondSummary.hasEconomyT4 ? (
                <div className="py-10 text-center space-y-3">
                  <Lock className="w-9 h-9 text-[#c59b45] mx-auto" />
                  <h3 className="font-display text-xl font-bold">暗市骰盅 · 尚未解锁</h3>
                  <p className="text-xs text-[#c7bba6] max-w-md mx-auto">
                    尚未达到暗市骰盅开启条件。请前往「真相图谱」累积经济阵营结局卡或在图谱内查看羁绊等级。
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playClick(540);
                      onOpenTruthWeb();
                    }}
                    className="px-4 py-2 text-xs font-bold bg-[#8a5d14] border border-[#f3d48a] text-[#faf3e3] hover:bg-[#a36e18] cursor-pointer"
                  >
                    前往真相图谱查看羁绊
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c59b45]/35 pb-3">
                    <div>
                      <div className="text-[10px] font-mono-num tracking-[0.2em] text-[#d9b66c] uppercase">
                        BLACK-MARKET DICE · 黑市赌桌
                      </div>
                      <h3 className="font-display text-xl font-bold mt-0.5">
                        暗市骰盅 · 押注 1~5 金币
                      </h3>
                    </div>
                    <div className="px-3 py-1 bg-[#2c2215] border border-[#c59b45] text-xs font-mono-num text-[#f3dfb6]">
                      中奖率 30% · 胜出双倍返还 · 落败扣除押注
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 bg-[#241e18] border border-[#5c4f3b] p-4">
                    <div className="space-y-2">
                      <div className="text-xs text-[#cfc3ae]">选择本次投入金币：</div>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              playClick(460 + n * 40);
                              setBetAmount(n);
                            }}
                            className={`w-11 h-11 font-mono-num text-base font-bold border-2 transition-all cursor-pointer ${
                              betAmount === n
                                ? 'bg-[#c59b45] text-[#191714] border-[#faf3e3]'
                                : 'bg-[#171310] text-[#e6d7b7] border-[#6a5c46] hover:border-[#c59b45]'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="text-right space-y-2">
                      <div className="text-xs text-[#cfc3ae]">
                        预计中奖返还：<strong className="font-mono-num text-[#98d6b3]">{betAmount * 2} 金币</strong>
                        （净赚 +{betAmount}）
                      </div>
                      <button
                        type="button"
                        disabled={coins < betAmount || rolling}
                        onClick={handleRollGamble}
                        className="px-6 py-2.5 text-sm font-bold bg-[#8c2e26] border-2 border-[#f3d48a] text-[#faf3e3] hover:bg-[#a6372e] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-2"
                      >
                        <Dices className="w-4 h-4" />
                        <span>{rolling ? '摇盅开盘中…' : `下注 ${betAmount} 金币开盅`}</span>
                      </button>
                    </div>
                  </div>

                  {gambleHistory.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono-num text-[#a99d88]">最近开盅记录：</div>
                      <div className="flex flex-wrap gap-2">
                        {gambleHistory.slice(0, 8).map((g) => (
                          <span
                            key={g.id}
                            className={`px-2.5 py-1 text-xs font-mono-num font-bold border ${
                              g.won
                                ? 'bg-[#1d3b2b] border-[#78c096] text-[#bdf0d2]'
                                : 'bg-[#3d1c18] border-[#c46a60] text-[#f2b8b1]'
                            }`}
                          >
                            {g.won ? `胜 +${g.bet}` : `负 -${g.bet}`}（投{g.bet}）
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Tab 5: Economy T5 Investments (Bar & Convenience Store) */}
          {tab === 'invest' && (
            <div className="space-y-4">
              {!bondSummary.hasEconomyT5 ? (
                <div className="py-10 text-center border-2 border-[#191714] bg-[#f7efdc] space-y-3">
                  <Lock className="w-9 h-9 text-[#8a5d14] mx-auto" />
                  <h3 className="font-display text-xl font-bold">产业入股 · 尚未解锁</h3>
                  <p className="text-xs text-[#594f42] max-w-md mx-auto">
                    尚未达到产业入股开启条件。请前往「真相图谱」累积经济阵营结局卡或在图谱内查看羁绊等级。
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playClick(540);
                      onOpenTruthWeb();
                    }}
                    className="px-4 py-2 text-xs font-bold bg-[#8a5d14] border border-[#191714] text-[#faf3e3] hover:bg-[#a36e18] cursor-pointer"
                  >
                    前往真相图谱查看羁绊
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {ECONOMY_INVESTMENTS.map((biz) => {
                      const owned = investments[biz.id];
                      const canAfford = coins >= biz.cost;
                      return (
                        <article
                          key={biz.id}
                          className={`border-2 border-[#191714] p-4 shadow-[4px_4px_0_rgba(25,23,20,0.2)] flex flex-col justify-between gap-3 ${
                            owned ? 'bg-[#e6f0e9]' : 'bg-[#f8f1e2]'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-[#191714]">
                                {biz.id === 'bar' ? (
                                  <Wine className="w-5 h-5 text-[#8c2e26]" />
                                ) : (
                                  <Store className="w-5 h-5 text-[#275943]" />
                                )}
                                <span>{biz.name}</span>
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[10px] font-mono-num font-bold border ${
                                  owned
                                    ? 'bg-[#275943] text-[#f5efe2] border-[#173628]'
                                    : 'bg-[#f4e6c3] text-[#5f3e0a] border-[#9a6b1f]'
                                }`}
                              >
                                {owned ? '已入股' : `入股 ${biz.cost} 金币`}
                              </span>
                            </div>
                            <div className="text-[11px] font-bold text-[#5e503b]">
                              {biz.subtitle}
                            </div>
                            <p className="text-xs text-[#4a4236] leading-relaxed">{biz.flavor}</p>
                            <div className="text-[11px] font-mono-num text-[#3d352a]">
                              周期波动区间：{biz.minDelta} ~ +{biz.maxDelta} 金币（盈利概率{' '}
                              {Math.round(biz.profitChance * 100)}%）
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={owned || !canAfford}
                            onClick={() => onInvest(biz.id)}
                            className={`w-full py-2 text-xs font-bold border cursor-pointer ${
                              owned
                                ? 'bg-[#275943] text-[#faf3e3] border-[#173628] cursor-default'
                                : 'bg-[#8a5d14] text-[#faf3e3] border-[#191714] hover:bg-[#a16c18] disabled:opacity-40 disabled:cursor-not-allowed'
                            }`}
                          >
                            {owned ? '已持有股份 · 等待周期分红' : `支付 ${biz.cost} 金币入股`}
                          </button>
                        </article>
                      );
                    })}
                  </div>

                  {/* Manual Cycle Settlement Control (also fires automatically on time phase shifts) */}
                  <div className="border-2 border-[#191714] bg-[#f4e8cd] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold text-[#191714]">
                        周期分红结算（随夜色时段推移自动触发，也可在此快速结算一周期测试）
                      </div>
                      <div className="text-[#5c5345]">
                        当前持有：{investments.bar ? '雾港地下酒吧 ' : ''}
                        {investments.store ? '街角便利店' : ''}
                        {!investments.bar && !investments.store ? '暂未入股任何产业' : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!investments.bar && !investments.store}
                      onClick={onSettleInvestmentCycle}
                      className="px-4 py-2 text-xs font-bold bg-[#191714] text-[#f3d48a] border border-[#c59b45] hover:bg-[#2c251c] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      立即结算下一周期分红
                    </button>
                  </div>

                  {investmentLogs.length > 0 && (
                    <div className="border border-[#9e9078] bg-[#fffaf0] p-3.5 space-y-2">
                      <div className="text-xs font-bold text-[#191714]">近期产业盈亏账本：</div>
                      <div className="space-y-1.5">
                        {investmentLogs.slice(0, 6).map((log) => (
                          <div
                            key={log.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b border-dashed border-[#d4c8b0] last:border-b-0"
                          >
                            <span className="text-[#4a4236]">{log.label}</span>
                            <span
                              className={`font-mono-num font-bold inline-flex items-center gap-1 ${
                                log.totalDelta >= 0 ? 'text-[#275943]' : 'text-[#8c2e26]'
                              }`}
                            >
                              {log.totalDelta >= 0 ? (
                                <TrendingUp className="w-3.5 h-3.5" />
                              ) : (
                                <TrendingDown className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {log.totalDelta >= 0 ? `+${log.totalDelta}` : log.totalDelta} 金币
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
