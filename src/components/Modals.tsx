import React, { useState } from 'react';
import { Check, Coins, Droplets, Cog, Moon, RotateCcw, ShoppingBag, X } from 'lucide-react';
import {
  CLUES,
  CLUE_MAP,
  FACTIONS,
  FOUNTAIN_NPC_META,
  RELATION_LINKS,
  RELATION_TYPES,
  STORIES,
  TRUTH_MAP,
  TRUTH_NODES,
  type FactionId,
  type RelationDraftState,
  type SynthesizedEnding,
  type TruthDraftState,
  type TruthId,
} from '../data/gameData';
import { playClick, playErrorTone, playStampVerify } from '../utils/sound';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-4xl',
}) => (
  <div
    className="fixed inset-0 z-40 bg-[#181713]/80 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <section
      className={`w-full ${maxWidthClass} max-h-[86vh] bg-[#e9e2d3] border-2 border-[#38352f] shadow-2xl flex flex-col overflow-hidden animate-fade-slide`}
    >
      <header className="px-6 py-4 bg-[#dfd7c6] border-b border-[#8c8374] flex items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-[#24221d]">{title}</h2>
          {subtitle && <p className="text-xs text-[#686257] mt-0.5">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 text-xs font-medium bg-[#f3ede0] border border-[#615c51] text-[#24221d] hover:bg-[#d1c3aa] transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <span>关闭</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </header>
      <div className="p-6 overflow-y-auto flex-1">{children}</div>
    </section>
  </div>
);

// --- 1. Tasks Modal ---
interface TasksModalProps {
  chapter: number;
  scene: number;
  doneSpots: Set<string>;
  collectedClues: Set<number>;
  unlockedTruths: Set<TruthId>;
  truthDrafts: Record<TruthId, TruthDraftState>;
  relationDrafts: Record<string, RelationDraftState>;
  showHintBox: boolean;
  onToggleHintBox: (v: boolean) => void;
  onOpenCanvas: () => void;
  onClose: () => void;
}

export const TasksModal: React.FC<TasksModalProps> = ({
  chapter,
  scene,
  doneSpots,
  collectedClues,
  unlockedTruths,
  truthDrafts,
  relationDrafts,
  showHintBox,
  onToggleHintBox,
  onOpenCanvas,
  onClose,
}) => {
  const currentTruthId = `TRUTH_${chapter}` as TruthId;
  const currentTruthDef = TRUTH_MAP[currentTruthId];
  const currentTruthDraft = truthDrafts[currentTruthId];
  const chapterClues = CLUES.filter((c) => c.chapter === chapter);
  const gotChapterClues = chapterClues.filter((c) => collectedClues.has(c.id)).length;
  const pct = chapterClues.length ? Math.round((gotChapterClues / chapterClues.length) * 100) : 0;
  const spots = STORIES[chapter]?.[scene]?.spots || [];
  const consistentLinks = Object.values(relationDrafts).filter((r) => r.status === 'consistent').length;

  return (
    <ModalShell
      title="任务记录"
      subtitle={`第 ${chapter + 1} 章 · ${STORIES[chapter]?.[scene]?.name ?? ''}`}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-3">
          <div className="text-xs text-[#686257] font-mono-num">
            {currentTruthDef.caseCode} · 本章核心案卷
          </div>
          <h3 className="text-base font-bold text-[#7a2e29]">{currentTruthDef.title}</h3>
          <p className="text-xs text-[#4c473e] leading-relaxed">
            收集现场线索后，打开「真相图谱」，在案卷卡片中选定结论对象并填入至少 2 条关联线索进行核验；多份案卷解锁后，还可点击连线维护彼此之间的因果与伏笔关系。
          </p>

          <div>
            <div className="flex justify-between text-xs text-[#686257] font-mono-num mb-1">
              <span>本章线索收录</span>
              <span>
                {gotChapterClues}/{chapterClues.length} ({pct}%)
              </span>
            </div>
            <div className="h-2 bg-[#d2c9b9]">
              <div className="h-full bg-[#7a2e29] transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            {[
              { text: `触发「${currentTruthDef.title}」真相节点`, done: unlockedTruths.has(currentTruthId) },
              { text: `收集本章线索（至少 2 条即可开始推演）`, done: gotChapterClues >= 2 },
              { text: `在真相图谱中完成本章案卷核验`, done: currentTruthDraft.status === 'verified' },
              { text: `维护跨案卷联动关系（已稳固 ${consistentLinks}/5）`, done: consistentLinks > 0 },
            ].map((item, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2 px-2.5 py-2 border text-xs ${
                  item.done
                    ? 'bg-[#e9efe9] border-[#b4cab9] text-[#2b5941]'
                    : 'bg-[#e8e0d2] border-[#d0c7b7] text-[#24221d]'
                }`}
              >
                <span className="font-mono-num">{item.done ? '✓' : '□'}</span>
                <span className={item.done ? 'line-through opacity-80' : ''}>{item.text}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCanvas();
            }}
            className="w-full py-2 text-xs font-semibold bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] transition-colors cursor-pointer"
          >
            前往真相图谱推演
          </button>
        </div>

        <div className="border border-[#8c8374] bg-[#f3ede0] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="text-xs text-[#686257] font-mono-num">当前场景勘查</div>
            <h3 className="text-base font-bold text-[#24221d]">
              {STORIES[chapter]?.[scene]?.name} · 可互动点
            </h3>
            <div className="space-y-1.5">
              {spots.map((s) => {
                const done = doneSpots.has(s.id);
                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between px-2.5 py-2 border text-xs ${
                      done
                        ? 'bg-[#e9efe9] border-[#b4cab9] text-[#2b5941]'
                        : 'bg-[#e8e0d2] border-[#d0c7b7] text-[#24221d]'
                    }`}
                  >
                    <span>
                      {done ? '✓ ' : '□ '}
                      {s.label}
                    </span>
                    <span className="text-[11px] opacity-75">{done ? '已勘查' : '待查看'}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#4c473e] cursor-pointer pt-2 border-t border-[#d0c7b7]">
            <input
              type="checkbox"
              checked={showHintBox}
              onChange={(e) => onToggleHintBox(e.target.checked)}
              className="accent-[#7a2e29]"
            />
            <span>在场景右上角显示当前调查摘要</span>
          </label>
        </div>
      </div>
    </ModalShell>
  );
};

// --- 2. Dictionary Modal ---
interface DictionaryModalProps {
  encounteredNpcs: Record<string, string>;
  onClose: () => void;
}

export const DictionaryModal: React.FC<DictionaryModalProps> = ({ encounteredNpcs, onClose }) => {
  const entries = Object.entries(encounteredNpcs);
  return (
    <ModalShell title="人物字典" subtitle="在雾钟镇与你交谈或交锋过的关键人物" onClose={onClose}>
      {entries.length === 0 ? (
        <p className="text-sm text-[#686257] py-10 text-center">
          尚未收录任何人物档案。在场景中与人物对话后会自动录入。
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {entries.map(([name, recent]) => {
            const meta = FOUNTAIN_NPC_META[name] || {
              intro: '雾钟镇相关涉案人员。',
              past: '尚待进一步核查。',
              monogram: name.slice(0, 1),
            };
            return (
              <article key={name} className="border border-[#8c8374] bg-[#f3ede0] p-3.5 flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 shrink-0 bg-[#d8d0c1] border border-[#8c8374] grid place-items-center text-xl font-bold text-[#24221d]">
                    {meta.monogram}
                  </div>
                  <h3 className="text-sm font-bold text-[#24221d]">{name}</h3>
                </div>
                <p className="text-xs text-[#4c473e] leading-relaxed">
                  <strong className="text-[#24221d]">简介：</strong>
                  {meta.intro}
                </p>
                <p className="text-xs text-[#4c473e] leading-relaxed">
                  <strong className="text-[#24221d]">旧事：</strong>
                  {meta.past}
                </p>
                <p className="text-xs text-[#686257] leading-relaxed border-t border-[#d5ccb9] pt-1.5">
                  <strong className="text-[#7a2e29]">最近记录：</strong>
                  {recent}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

// --- 3. Notebook Modal ---
interface NotebookModalProps {
  coins: number;
  fatigue: number;
  hunger: number;
  thirst: number;
  mood: number;
  faction: FactionId;
  items: string[];
  onChangeFaction: (f: FactionId) => void;
  onAction: (kind: 'rest' | 'eat' | 'drink' | 'tea') => void;
  onClose: () => void;
}

export const NotebookModal: React.FC<NotebookModalProps> = ({
  coins,
  fatigue,
  hunger,
  thirst,
  mood,
  faction,
  items,
  onChangeFaction,
  onAction,
  onClose,
}) => (
  <ModalShell title="随身笔记" subtitle="体征状态、立场倾向与随身物件" onClose={onClose} maxWidthClass="max-w-2xl">
    <div className="space-y-5">
      <div className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#24221d]">调查员状态</h3>
          <span className="text-xs font-mono-num text-[#7a2e29] font-semibold">金币：{coins}</span>
        </div>
        {[
          { label: '疲劳', value: Math.round(fatigue) },
          { label: '饥饿', value: Math.round(hunger) },
          { label: '口渴', value: Math.round(thirst) },
          { label: '情绪', value: Math.round(mood) },
        ].map((m) => (
          <div key={m.label} className="grid grid-cols-[56px_1fr_40px] items-center gap-3 text-xs">
            <span className="text-[#4c473e]">{m.label}</span>
            <div className="h-2 bg-[#d2c9b9]">
              <div className="h-full bg-[#7a2e29]" style={{ width: `${Math.min(100, m.value)}%` }} />
            </div>
            <span className="text-right font-mono-num text-[#24221d]">{m.value}</span>
          </div>
        ))}
      </div>

      <div className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-2.5">
        <h3 className="text-sm font-bold text-[#24221d]">立场阵营</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(Object.keys(FACTIONS) as FactionId[]).map((fid) => (
            <button
              key={fid}
              type="button"
              onClick={() => {
                playClick(520);
                onChangeFaction(fid);
              }}
              className={`px-3 py-2 text-left border text-xs transition-colors cursor-pointer ${
                faction === fid
                  ? 'bg-[#24221d] text-[#f3ede0] border-[#24221d]'
                  : 'bg-[#faf6ed] text-[#24221d] border-[#a59b89] hover:bg-[#e5dcc9]'
              }`}
            >
              <div className="font-bold">{FACTIONS[fid].name}</div>
              <div className={`text-[10px] mt-0.5 ${faction === fid ? 'text-[#d9d0bf]' : 'text-[#686257]'}`}>
                {FACTIONS[fid].desc}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-3">
        <h3 className="text-sm font-bold text-[#24221d]">随身物品与休整</h3>
        <div className="text-xs text-[#4c473e]">
          持有物品：{items.length > 0 ? items.join(' · ') : '暂无物件'}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onAction('rest')}
            className="px-3 py-1.5 text-xs bg-[#e5ddc9] border border-[#615c51] hover:bg-[#d1c3aa] cursor-pointer"
          >
            休息 1 小时
          </button>
          <button
            type="button"
            onClick={() => onAction('eat')}
            className="px-3 py-1.5 text-xs bg-[#e5ddc9] border border-[#615c51] hover:bg-[#d1c3aa] cursor-pointer"
          >
            吃干粮
          </button>
          <button
            type="button"
            onClick={() => onAction('drink')}
            className="px-3 py-1.5 text-xs bg-[#e5ddc9] border border-[#615c51] hover:bg-[#d1c3aa] cursor-pointer"
          >
            喝清水
          </button>
          <button
            type="button"
            onClick={() => onAction('tea')}
            className="px-3 py-1.5 text-xs bg-[#e5ddc9] border border-[#615c51] hover:bg-[#d1c3aa] cursor-pointer"
          >
            喝热茶
          </button>
        </div>
      </div>
    </div>
  </ModalShell>
);

// --- 4. Clue Shop Modal (情报黑市 / 线索商店) ---
interface ClueShopModalProps {
  coins: number;
  chapter: number;
  collectedClues: Set<number>;
  onBuyClue: (clueId: number, cost: number) => void;
  onClose: () => void;
}

export const ClueShopModal: React.FC<ClueShopModalProps> = ({
  coins,
  chapter,
  collectedClues,
  onBuyClue,
  onClose,
}) => {
  // Show clues up to current chapter (plus chapter+1 preview if chapter < 3)
  const available = CLUES.filter((c) => c.chapter <= chapter && !collectedClues.has(c.id));

  return (
    <ModalShell
      title="线索商店 · 地下情报行"
      subtitle={`持有金币：${coins} · 可直接买断当前及过往章节遗漏的档案线索，放入真相图谱的线索档案库`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between px-4 py-3 bg-[#f3ede0] border border-[#8c8374] text-xs">
          <span className="text-[#4c473e]">
            核验每份真相奖励 <strong className="text-[#24221d]">+4 金币</strong>；成功维护一条多真相联动关系奖励{' '}
            <strong className="text-[#24221d]">+2 金币</strong>。
          </span>
          <span className="font-mono-num font-bold text-[#7a2e29] flex items-center gap-1 shrink-0">
            <Coins className="w-3.5 h-3.5" />
            {coins} 金
          </span>
        </div>

        {available.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-[#a59b89] bg-[#f3ede0]/60 text-sm text-[#5d564b]">
            当前章节范围内的线索已全部收录完毕！推进后续章节可解锁更多可购情报。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {available.map((clue) => {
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
                      来源：{clue.source}（购入后可在真相图谱查看完整证词并填入槽位）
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

// --- 5. Supply Modal ---
interface SupplyModalProps {
  coins: number;
  investments: { shop: number; bar: number };
  verifiedLinksCount: number;
  onBuySupply: (name: string, cost: number) => void;
  onInvest: (kind: 'shop' | 'bar') => void;
  onClose: () => void;
}

export const SupplyModal: React.FC<SupplyModalProps> = ({
  coins,
  investments,
  verifiedLinksCount,
  onBuySupply,
  onInvest,
  onClose,
}) => {
  const investUnlocked = verifiedLinksCount >= 2;
  return (
    <ModalShell
      title="街角补给铺"
      subtitle={`干粮、水壶与热茶 · 当前金币：${coins}`}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#24221d]">日常补给</h3>
          <div className="flex flex-wrap gap-2.5">
            {[
              { name: '干粮', cost: 2 },
              { name: '水壶', cost: 3 },
              { name: '热茶', cost: 2 },
            ].map((item) => (
              <button
                key={item.name}
                type="button"
                disabled={coins < item.cost}
                onClick={() => onBuySupply(item.name, item.cost)}
                className="px-4 py-2 text-xs bg-[#e5ddc9] border border-[#615c51] hover:bg-[#d1c3aa] disabled:opacity-45 cursor-pointer"
              >
                {item.name} · {item.cost} 金
              </button>
            ))}
          </div>
        </div>

        <div className="border border-[#8c8374] bg-[#f3ede0] p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#24221d]">街区情报投资</h3>
          <p className="text-xs text-[#4c473e] leading-relaxed">
            {investUnlocked
              ? `当前份额：便利店 ${investments.shop} 份 · 酒吧 ${investments.bar} 份。每次时段交替将结算暗线收益。`
              : `在真相图谱中稳固至少 2 条多真相联动关系后（当前 ${verifiedLinksCount}/2），将开放便利店与酒吧情报投资。`}
          </p>
          {investUnlocked && (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={coins < 6}
                onClick={() => onInvest('shop')}
                className="px-4 py-2 text-xs bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] disabled:opacity-45 cursor-pointer"
              >
                投资便利店 · 6 金
              </button>
              <button
                type="button"
                disabled={coins < 6}
                onClick={() => onInvest('bar')}
                className="px-4 py-2 text-xs bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] disabled:opacity-45 cursor-pointer"
              >
                投资酒吧 · 6 金
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

// --- 6. Sewer Valve Puzzle Modal (Replaces window.prompt) ---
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
        setTimeout(() => onSolved(), 250);
      } else {
        playErrorTone();
        setError('阀门卡死了——顺序与管壁上的记号不符（提示：水滴、齿轮、月亮）。');
        setSeq([]);
      }
    }
  };

  return (
    <ModalShell
      title="下水道检修闸"
      subtitle="按维修工刻在墙边的顺序依次扳动三枚阀门"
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

// --- 7. Synthesized Ending Screen ---
interface EndingScreenProps {
  ending: SynthesizedEnding;
  truthDrafts: Record<TruthId, TruthDraftState>;
  relationDrafts: Record<string, RelationDraftState>;
  onReturnToCanvas: () => void;
  onRestart: () => void;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({
  ending,
  truthDrafts,
  relationDrafts,
  onReturnToCanvas,
  onRestart,
}) => (
  <div className="fixed inset-0 z-50 bg-[#171612] text-[#e9e2d3] overflow-y-auto flex items-center justify-center p-6">
    <div className="w-full max-w-4xl border border-[#6e6656] bg-[#1f1e19] p-8 md:p-10 space-y-6 animate-fade-slide">
      <div className="text-center space-y-2 border-b border-[#4c473e] pb-6">
        <div className="text-xs font-mono-num tracking-[0.22em] text-[#b3a895]">
          {ending.code} · {ending.coherenceGrade}
        </div>
        <h1 className="font-display italic text-3xl md:text-5xl text-[#f3ede0] text-balance">
          {ending.title}
        </h1>
        <p className="text-sm text-[#c7bdac]">{ending.subtitle}</p>
      </div>

      <p className="text-sm md:text-base leading-8 text-[#e4dccb] max-w-3xl mx-auto">
        {ending.epilogue}
      </p>

      {/* Four Truths Verdict Recap */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
        {TRUTH_NODES.map((node) => {
          const draft = truthDrafts[node.id];
          const target = node.targets.find((t) => t.id === draft.verifiedTargetId);
          return (
            <div key={node.id} className="border border-[#4c473e] bg-[#26241e] p-3 space-y-1">
              <div className="text-[11px] font-mono-num text-[#a39886]">{node.caseCode}</div>
              <div className="text-xs font-bold text-[#f3ede0]">{node.title}</div>
              <div className="text-xs text-[#d6a36b] font-semibold pt-1">
                {target ? target.label : '未定论'}
              </div>
              <div className="text-[11px] text-[#b3a895] leading-snug">
                {target?.verdictTitle}
              </div>
            </div>
          );
        })}
      </div>

      {/* Maintained Cross-Truth Links Recap */}
      <div className="border border-[#4c473e] bg-[#23211b] p-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-[#b3a895]">
          <span className="font-semibold text-[#e9e2d3]">已维护的多真相联动图谱</span>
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
                className="flex items-center justify-between gap-2 px-3 py-2 border border-[#3d3931] bg-[#1c1b16]"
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
          className="px-5 py-2.5 text-xs font-medium border border-[#8c8374] text-[#e9e2d3] hover:bg-[#312e28] transition-colors cursor-pointer"
        >
          返回真相图谱重审关系
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="px-5 py-2.5 text-xs font-semibold bg-[#7a2e29] text-[#f3ede0] hover:bg-[#963c36] transition-colors cursor-pointer inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>重新开始调查</span>
        </button>
      </div>
    </div>
  </div>
);
