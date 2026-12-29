import React, { useMemo, useState } from 'react';
import { WoodcutItemArt } from './WoodcutItemArt';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Dices,
  Lock,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { CLUES, type FactionId } from '../data/gameData';
import { GEAR_ITEMS, GEAR_SLOTS } from '../engine/rpgSystems';
import {
  ECONOMY_INVESTMENTS,
  FACTION_ORDER,
  formatClueFactionLabel,
  getClueFactionScores,
  getClueSellPrice,
  getDynamicCluePrice,
  type TruthBondSummary,
} from '../data/truthBond';
import menuMerchantStallUrl from '../assets/images/menu_clue_merchant_stall_1797689181312.jpg';
import { playClick, playDiceRoll } from '../utils/sound';
import { CrpgCoinIcon, CrpgTruthWebIcon } from './CrpgIcons';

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
  dynamicMarketActive?: boolean;
  day?: number;
  onBuyClue: (clueId: number, cost: number) => void;
  onSellClue: (clueId: number, payout: number) => void;
  onBuyGear: (gearId: string, cost: number) => void;
  onGamble: (bet: number) => void;
  onInvest: (bizId: 'bar' | 'store') => void;
  onSettleInvestmentCycle: () => void;
  onOpenTruthWeb: () => void;
  onOpenSkillArchive?: () => void;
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
  dynamicMarketActive = false,
  day = 1,
  onBuyClue,
  onSellClue,
  onBuyGear,
  onGamble,
  onInvest,
  onSettleInvestmentCycle,
  onOpenTruthWeb,
  onOpenSkillArchive,
  onClose,
}) => {
  const [tab, setTab] = useState<MerchantTab>('buy-clues');
  const [clueFilter, setClueFilter] = useState<ClueFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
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

  const toggleExpand = (key: string) => {
    playClick(460);
    setExpandedId((prev) => (prev === key ? null : key));
  };

  const handleRollGamble = () => {
    if (!bondSummary.hasEconomyT4 || coins < betAmount || rolling) return;
    playDiceRoll();
    setRolling(true);
    window.setTimeout(() => {
      onGamble(betAmount);
      setRolling(false);
    }, 320);
  };

  const tabs: { id: MerchantTab; label: string; count?: number; locked?: boolean }[] = [
    { id: 'buy-clues', label: '购入线索', count: availableClues.length },
    { id: 'sell-clues', label: '典当出售', count: sellableClues.length },
    {
      id: 'gear',
      label: '黑市装备',
      count: shopGear.filter((g) => !ownedGearIds.includes(g.id)).length,
    },
    { id: 'gamble', label: '暗市骰盅', locked: !bondSummary.hasEconomyT4 },
    { id: 'invest', label: '产业入股', locked: !bondSummary.hasEconomyT5 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0d0a07]/82 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="暗巷情报行与典当目录"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playClick(420);
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-5xl max-h-[89vh] broadsheet-surface flex flex-col overflow-hidden text-[#1d1914] animate-fade-slide">
        {/* Masthead */}
        <header className="px-5 py-3 broadsheet-masthead text-[#f5eedc] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 bg-[#251f19] border border-[#c59b45]/50 flex items-center justify-center font-display text-sm font-bold text-[#dfb868] shrink-0">
              商
            </span>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h2 className="font-display text-xl font-bold tracking-wide text-[#f6eedb]">
                暗巷情报行
              </h2>
              <span className="text-[11px] font-medium tracking-[0.12em] text-[#c4b89f]">
                典当目录
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-2.5 py-1 bg-[#251f19] border border-[#c59b45]/35 inline-flex items-center gap-1.5 font-mono-num text-xs font-bold text-[#f3dfb6] tabular-nums">
              <CrpgCoinIcon className="w-3.5 h-3.5 text-[#dfb868]" />
              <span>{coins}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                playClick(540);
                onOpenTruthWeb();
              }}
              className="px-2.5 py-1.5 text-xs font-semibold bg-[#2c2215] border border-[#c59b45]/45 text-[#f3dfb6] hover:bg-[#3f301c] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <CrpgTruthWebIcon className="w-3.5 h-3.5 text-[#dfb868]" />
              <span>真相图谱</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClick(420);
                onClose();
              }}
              aria-label="关闭商铺"
              className="px-2.5 py-1.5 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/30 text-[#e6dac3] hover:bg-[#8c2e26] hover:border-[#dfb868] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>关闭</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Compact Woodcut Banner + Underline Tabs */}
        <div className="shrink-0">
          <div className="relative h-20 sm:h-24 overflow-hidden bg-[#14110e] border-b border-[#191612]">
            <img
              src={menuMerchantStallUrl}
              alt="雾钟镇暗巷情报铺柜台版画"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-55"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#14110e]/90 via-[#14110e]/50 to-[#14110e]/85"
              aria-hidden="true"
            />
            <div className="absolute inset-0 px-5 flex items-center justify-between gap-4">
              <div className="text-xs font-medium text-[#ede1c8] tracking-[0.08em] truncate">
                旧院暗巷报价表 · 点击条目展开详情
              </div>
              {bondSummary.hasEconomyT1 && (
                <div className="hidden sm:flex items-center gap-2.5 text-[11px] font-mono-num text-[#f0d9a3]">
                  <span>返现 {buyProgressMod}/5</span>
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4].map((idx) => (
                      <span
                        key={idx}
                        className={`w-3.5 h-1.5 ${
                          idx < buyProgressMod ? 'bg-[#dfb868]' : 'bg-[#4f4334]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[#c8bc9f]">差 {remainingForCashback} 返 1 金</span>
                </div>
              )}
            </div>
          </div>

          {/* Flat Broadsheet Underline Tab Strip */}
          <nav
            aria-label="商铺分类"
            className="px-5 bg-[#ede2cc] border-b border-[#191612]/20 flex items-center gap-5 overflow-x-auto"
          >
            {tabs.map((item) => {
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playClick(520);
                    setTab(item.id);
                    setExpandedId(null);
                  }}
                  className={`py-2.5 text-xs font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'border-[#8c2e26] text-[#191612]'
                      : item.locked
                      ? 'border-transparent text-[#8b8170] hover:text-[#4e463a]'
                      : 'border-transparent text-[#5f5648] hover:text-[#191612]'
                  }`}
                >
                  {item.locked && <Lock className="w-3 h-3" />}
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (
                    <span className="font-mono-num text-[10px] opacity-70 tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="pb-2 border-b border-[#191612]/20 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#191612] tracking-[0.12em]">
              {tab === 'buy-clues'
                ? '典当目录 · 线索挂牌'
                : tab === 'sell-clues'
                ? '回赎名册 · 典当核价'
                : tab === 'gear'
                ? '黑市器械 · 行货清册'
                : tab === 'gamble'
                ? '暗市赌桌 · 骰盅押注'
                : '商号契据 · 产业分红'}
            </h3>
          </div>

          {/* Tab 1: Buy Clues — Pawnshop Directory Ledger */}
          {tab === 'buy-clues' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#191612]/15">
                <div className="flex flex-wrap items-center gap-4 text-xs tracking-[0.08em]">
                  {(
                    [
                      { id: 'all', label: '全部' },
                      { id: 'merchant', label: '商行专属' },
                      { id: 'order', label: '秩序' },
                      { id: 'innovation', label: '变局' },
                      { id: 'economy', label: '利害' },
                      { id: 'doubt', label: '疑虑' },
                      { id: 'neutral', label: '中立' },
                    ] as { id: ClueFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        playClick(470);
                        setClueFilter(f.id);
                      }}
                      className={`pb-0.5 transition-colors whitespace-nowrap ${
                        clueFilter === f.id
                          ? 'text-[#8c2e26] font-bold border-b border-[#8c2e26]'
                          : 'text-[#665c4d] hover:text-[#191612]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold tracking-[0.06em]">
                  {bondSummary.hasEconomyT3 ? (
                    <span className="text-[#7d5210]">
                      线人搭头 · 购卡 20% 概率赠 1 张
                    </span>
                  ) : bondSummary.byFaction.economy.highestTier >= 3 && onOpenSkillArchive ? (
                    <button
                      type="button"
                      onClick={() => {
                        playClick(540);
                        onOpenSkillArchive();
                      }}
                      className="text-[#8c2e26] underline cursor-pointer"
                    >
                      经济T3已达标 · 前往技艺档案 [K] 激活线人搭头
                    </button>
                  ) : null}
                </div>
              </div>

              {filteredAvailableClues.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#5c5345]">
                  当前分类暂无待售线索。
                </p>
              ) : (
                <div className="divide-y divide-dashed divide-[#b8aa90]">
                  {filteredAvailableClues.map((clue) => {
                    const price = getDynamicCluePrice(clue, dynamicMarketActive, day);
                    const delta = price - clue.price;
                    const canAfford = coins >= price;
                    const factionInfo = formatClueFactionLabel(clue);
                    const rowKey = `buy-${clue.id}`;
                    const isOpen = expandedId === rowKey;
                    return (
                      <div key={clue.id} className="editorial-row">
                        <div className="py-3 px-2.5 flex items-center justify-between gap-5 broadsheet-ledger-row">
                          <button
                            type="button"
                            onClick={() => toggleExpand(rowKey)}
                            title={clue.summary}
                            className="flex-1 min-w-0 text-left flex items-baseline gap-3 flex-wrap cursor-pointer"
                          >
                            <span className="font-display text-[15px] font-bold text-[#191612] broadsheet-heading">
                              {clue.name}
                            </span>
                            <span className="text-[11px] text-[#6d6354] tracking-[0.055em] whitespace-nowrap">
                              {clue.merchantOnly ? '专供 · ' : ''}
                              {clue.category}
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono-num">{factionInfo.label}</span>
                            </span>
                            {isOpen ? (
                              <ChevronUp className="w-3.5 h-3.5 text-[#7a705e] shrink-0 self-center" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-[#9a8e7a] shrink-0 self-center" />
                            )}
                          </button>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono-num text-sm font-bold text-[#8c2e26] tabular-nums w-20 text-right tracking-[0.04em] whitespace-nowrap">
                              {price} 金
                              {dynamicMarketActive && delta !== 0 && (
                                <span
                                  className={`ml-1 text-[10px] ${
                                    delta < 0 ? 'text-[#275943]' : 'text-[#8c2e26]'
                                  }`}
                                >
                                  ({delta > 0 ? `+${delta}` : delta})
                                </span>
                              )}
                            </span>
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onBuyClue(clue.id, price)}
                              className="px-3 py-1 text-xs font-bold tracking-[0.08em] bg-[#191612] text-[#f5eedc] hover:bg-[#8c2e26] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap inline-flex items-center gap-1"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              <span>购买</span>
                            </button>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="pb-3.5 px-2.5 text-xs text-[#4a4236] space-y-1.5 max-w-[60ch]">
                            <p className="broadsheet-prose">{clue.summary}</p>
                            <p className="text-[11px] text-[#756956] tracking-[0.045em] leading-[1.72]">
                              来源：{clue.source}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Sell Clues — Pawnshop Buyback Ledger */}
          {tab === 'sell-clues' && (
            <div className="space-y-3">
              <div className="pb-2 border-b border-[#191612]/15 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5d5446]">
                <span>出售已挂载线索将同步卸下槽位</span>
                <span className={bondSummary.hasEconomyT2 ? 'font-bold text-[#7d5210]' : ''}>
                  {bondSummary.hasEconomyT2
                    ? '典当溢价 · 每张 +1 金'
                    : bondSummary.byFaction.economy.highestTier >= 2
                    ? '经济T2已达标 · 可前往技艺档案 [K] 激活 +1 金溢价'
                    : '达经济 T2 后可于技艺档案激活 +1 金溢价'}
                </span>
              </div>

              {sellableClues.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#5c5345]">暂无可典当线索。</p>
              ) : (
                <div className="divide-y divide-dashed divide-[#b8aa90]">
                  {sellableClues.map((clue) => {
                    const sellPrice = getClueSellPrice(clue, bondSummary.hasEconomyT2);
                    const isPinned = pinnedClueIds.has(clue.id);
                    const factionInfo = formatClueFactionLabel(clue);
                    const rowKey = `sell-${clue.id}`;
                    const isOpen = expandedId === rowKey;
                    return (
                      <div key={clue.id} className="editorial-row">
                        <div className="py-3 px-2.5 flex items-center justify-between gap-5 broadsheet-ledger-row">
                          <button
                            type="button"
                            onClick={() => toggleExpand(rowKey)}
                            title={clue.source}
                            className="flex-1 min-w-0 text-left flex items-baseline gap-3 flex-wrap cursor-pointer"
                          >
                            <span className="font-display text-[15px] font-bold text-[#191612] broadsheet-heading">
                              {clue.name}
                            </span>
                            <span className="text-[11px] text-[#6d6354] font-mono-num tracking-[0.055em] whitespace-nowrap">
                              {factionInfo.label}
                              {isPinned && (
                                <span className="text-[#8c2e26] font-bold ml-1.5">· 图谱挂载中</span>
                              )}
                            </span>
                          </button>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono-num text-sm font-bold text-[#234d37] tabular-nums w-14 text-right tracking-[0.04em]">
                              +{sellPrice} 金
                            </span>
                            <button
                              type="button"
                              onClick={() => onSellClue(clue.id, sellPrice)}
                              className="px-3 py-1 text-xs font-bold tracking-[0.08em] border border-[#191612]/55 text-[#191612] hover:bg-[#8c2e26] hover:text-[#faf3e3] hover:border-[#8c2e26] transition-colors whitespace-nowrap"
                            >
                              典当
                            </button>
                          </div>
                        </div>
                        {isOpen && (
                          <div className="pb-3 px-2.5 text-[11px] text-[#6a6050] tracking-[0.045em] leading-[1.75]">
                            来源：{clue.source}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Black Market Gear — Dark Walnut Directory Ledger */}
          {tab === 'gear' && (
            <div className="broadsheet-sidebar border border-[#191612] divide-y divide-[#c59b45]/18">
              {shopGear.map((item) => {
                const owned = ownedGearIds.includes(item.id);
                const canAfford = coins >= item.price;
                const rowKey = `gear-${item.id}`;
                const isOpen = expandedId === rowKey;
                return (
                  <div key={item.id} className="transition-colors hover:bg-[#241d17]">
                    <div className="px-4 py-3.5 flex items-center justify-between gap-4 broadsheet-ledger-row">
                      <button
                        type="button"
                        onClick={() => toggleExpand(rowKey)}
                        title={item.desc}
                        className="flex-1 min-w-0 text-left flex items-center gap-3.5 cursor-pointer"
                      >
                        <WoodcutItemArt itemKey={item.id} className="w-11 h-11" />
                        <div className="min-w-0 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                          <span className="text-[10px] font-mono-num text-[#dfb868] broadsheet-kicker w-11 shrink-0">
                            {GEAR_SLOTS[item.slot].label}
                          </span>
                          <span className="font-display text-[15px] font-bold text-[#f6eedb] broadsheet-heading">
                            {item.name}
                          </span>
                          {item.tag && (
                            <span className="text-xs font-mono-num text-[#98d6b3] tracking-[0.045em]">
                              「{item.tag}」
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono-num text-sm font-bold text-[#e8c678] tabular-nums w-14 text-right tracking-[0.04em]">
                          {item.price} 金
                        </span>
                        <button
                          type="button"
                          disabled={owned || !canAfford}
                          onClick={() => onBuyGear(item.id, item.price)}
                          className={`px-3 py-1 text-xs font-bold tracking-[0.08em] transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                            owned
                              ? 'bg-[#234d37] text-[#dff2e7] cursor-default'
                              : 'bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] disabled:opacity-35 disabled:cursor-not-allowed'
                          }`}
                        >
                          {owned ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>已持有</span>
                            </>
                          ) : (
                            <span>购入</span>
                          )}
                        </button>
                      </div>
                    </div>
                    {isOpen && (
                      <div className="px-4 pb-3.5 pl-[60px] text-xs text-[#cfc3ad] leading-[1.92] tracking-[0.04em] max-w-[64ch]">
                        {item.desc}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 4: Economy T4 Gamble */}
          {tab === 'gamble' && (
            <div className="max-w-2xl mx-auto">
              {!bondSummary.hasEconomyT4 ? (
                <div className="py-12 text-center space-y-3 border-y border-[#191612]/20">
                  <Lock className="w-7 h-7 text-[#8a5d14] mx-auto" />
                  <h3 className="font-display text-lg font-bold text-[#191612]">
                    暗市骰盅尚未开启
                  </h3>
                  <p className="text-xs text-[#5d5446]">
                    {bondSummary.byFaction.economy.highestTier >= 4
                      ? '经济 T4 已达标，请前往「技艺档案 [K]」消耗 1 技艺点永久激活。'
                      : '需在真相图谱累积至经济 T4，并前往「技艺档案 [K]」耗点激活。'}
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    {bondSummary.byFaction.economy.highestTier >= 4 && onOpenSkillArchive && (
                      <button
                        type="button"
                        onClick={() => {
                          playClick(540);
                          onOpenSkillArchive();
                        }}
                        className="px-4 py-1.5 text-xs font-bold bg-[#8c2e26] text-[#f3dfb6] hover:bg-[#6e211b] transition-colors cursor-pointer"
                      >
                        前往技艺档案 [K] 激活
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playClick(540);
                        onOpenTruthWeb();
                      }}
                      className="px-4 py-1.5 text-xs font-bold bg-[#191612] text-[#f3dfb6] hover:bg-[#3a3228] transition-colors cursor-pointer"
                    >
                      前往真相图谱
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#191612]/25">
                    <h3 className="font-display text-lg font-bold text-[#191612]">
                      押注开盅
                    </h3>
                    <span className="text-xs font-mono-num text-[#665c4d]">
                      胜率 30% · 双倍返还
                    </span>
                  </div>

                  <div className="broadsheet-sidebar p-5 flex flex-wrap items-center justify-between gap-4 border border-[#191612]">
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            playClick(460 + n * 40);
                            setBetAmount(n);
                          }}
                          className={`w-10 h-10 font-mono-num text-sm font-bold border transition-colors tabular-nums ${
                            betAmount === n
                              ? 'bg-[#c59b45] text-[#191612] border-[#faf3e3]'
                              : 'bg-[#171310] text-[#e6d7b7] border-[#5c4f3b] hover:border-[#c59b45]'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-xs text-[#cfc3ae] font-mono-num tabular-nums">
                        胜返 <strong className="text-[#98d6b3]">{betAmount * 2}</strong> 金
                      </span>
                      <button
                        type="button"
                        disabled={coins < betAmount || rolling}
                        onClick={handleRollGamble}
                        className="px-5 py-2 text-xs font-bold vermilion-ribbon disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>{rolling ? '摇盅中…' : `押 ${betAmount} 金`}</span>
                      </button>
                    </div>
                  </div>

                  {gambleHistory.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono-num pt-1 border-t border-dashed border-[#b0a289] tabular-nums">
                      <span className="text-[#6d6354]">近局：</span>
                      {gambleHistory.slice(0, 8).map((g) => (
                        <span
                          key={g.id}
                          className={
                            g.won ? 'text-[#234d37] font-bold' : 'text-[#8c2e26] font-bold'
                          }
                        >
                          {g.won ? `胜+${g.bet}` : `负-${g.bet}`}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tab 5: Economy T5 Investments */}
          {tab === 'invest' && (
            <div className="space-y-4">
              {!bondSummary.hasEconomyT5 ? (
                <div className="py-12 text-center space-y-3 border-y border-[#191612]/20">
                  <Lock className="w-7 h-7 text-[#8a5d14] mx-auto" />
                  <h3 className="font-display text-lg font-bold text-[#191612]">
                    产业入股尚未开启
                  </h3>
                  <p className="text-xs text-[#5d5446]">
                    {bondSummary.byFaction.economy.highestTier >= 5
                      ? '经济 T5 已达标，请前往「技艺档案 [K]」消耗 1 技艺点永久激活。'
                      : '需在真相图谱累积至经济 T5，并前往「技艺档案 [K]」耗点激活。'}
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    {bondSummary.byFaction.economy.highestTier >= 5 && onOpenSkillArchive && (
                      <button
                        type="button"
                        onClick={() => {
                          playClick(540);
                          onOpenSkillArchive();
                        }}
                        className="px-4 py-1.5 text-xs font-bold bg-[#8c2e26] text-[#f3dfb6] hover:bg-[#6e211b] transition-colors cursor-pointer"
                      >
                        前往技艺档案 [K] 激活
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playClick(540);
                        onOpenTruthWeb();
                      }}
                      className="px-4 py-1.5 text-xs font-bold bg-[#191612] text-[#f3dfb6] hover:bg-[#3a3228] transition-colors cursor-pointer"
                    >
                      前往真相图谱
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-dashed divide-[#b0a289] border-y border-[#191612]/25">
                    {ECONOMY_INVESTMENTS.map((biz) => {
                      const owned = investments[biz.id];
                      const canAfford = coins >= biz.cost;
                      return (
                        <div
                          key={biz.id}
                          className="py-4 px-2.5 flex flex-wrap items-center justify-between gap-4 broadsheet-ledger-row"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-baseline gap-3 flex-wrap">
                              <h4 className="font-display text-base font-bold text-[#191612] broadsheet-heading">
                                {biz.name}
                              </h4>
                              <span className="text-[11px] font-mono-num text-[#6d6354] tabular-nums tracking-[0.05em]">
                                波动 {biz.minDelta}~+{biz.maxDelta} 金 · 盈率{' '}
                                {Math.round(biz.profitChance * 100)}%
                              </span>
                            </div>
                            <p className="text-xs text-[#574f43] leading-[1.82] tracking-[0.038em]">
                              {biz.subtitle}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono-num text-sm font-bold text-[#8c2e26] tabular-nums">
                              {biz.cost} 金
                            </span>
                            <button
                              type="button"
                              disabled={owned || !canAfford}
                              onClick={() => onInvest(biz.id)}
                              className={`px-3.5 py-1.5 text-xs font-bold whitespace-nowrap ${
                                owned
                                  ? 'bg-[#234d37] text-[#eaf5ee] cursor-default'
                                  : 'bg-[#191612] text-[#f3dfb6] hover:bg-[#8c2e26] disabled:opacity-35 disabled:cursor-not-allowed'
                              }`}
                            >
                              {owned ? '已持股' : '入股'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-[#5d5446]">
                      随夜色推移自动结算分红
                    </span>
                    <button
                      type="button"
                      disabled={!investments.bar && !investments.store}
                      onClick={onSettleInvestmentCycle}
                      className="px-3.5 py-1.5 text-xs font-bold border border-[#191612]/55 text-[#191612] hover:bg-[#191612] hover:text-[#f3dfb6] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      结算一周期
                    </button>
                  </div>

                  {investmentLogs.length > 0 && (
                    <div className="divide-y divide-dotted divide-[#c2b59e] border-t border-[#191612]/20 pt-2">
                      {investmentLogs.slice(0, 6).map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between gap-2 text-xs py-1.5"
                        >
                          <span className="text-[#4a4236]">{log.label}</span>
                          <span
                            className={`font-mono-num font-bold inline-flex items-center gap-1 tabular-nums ${
                              log.totalDelta >= 0 ? 'text-[#234d37]' : 'text-[#8c2e26]'
                            }`}
                          >
                            {log.totalDelta >= 0 ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            )}
                            <span>
                              {log.totalDelta >= 0 ? `+${log.totalDelta}` : log.totalDelta} 金
                            </span>
                          </span>
                        </div>
                      ))}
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
