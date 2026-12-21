import React from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  FileText,
  FlaskConical,
  Footprints,
  GitBranch,
  Link2,
  MessageSquareText,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  ACT1_TUTORIAL_STEPS,
  COMBAT_HOTKEYS,
  CONTEXT_BANNERS,
  EXPLORE_HOTKEYS,
  type Act1TutorialStepDef,
  type TutorialContextKey,
  type TutorialTabId,
} from '../data/tutorialData';

interface Act1TutorialTrackerProps {
  visible: boolean;
  collapsed: boolean;
  completedIds: Set<Act1TutorialStepDef['id']>;
  onToggleCollapse: () => void;
  onHide: () => void;
  onOpenGuide: (tab: TutorialTabId) => void;
  onQuickAction: (stepId: Act1TutorialStepDef['id']) => void;
}

const GUIDE_TAB_META: { id: TutorialTabId; label: string; icon: React.ReactNode }[] = [
  { id: 'explore', label: '探索', icon: <Compass className="h-3 w-3" /> },
  { id: 'dossier', label: '档案', icon: <FileText className="h-3 w-3" /> },
  { id: 'truth', label: '真相', icon: <GitBranch className="h-3 w-3" /> },
  { id: 'combat', label: '战斗', icon: <Swords className="h-3 w-3" /> },
];

/**
 * Compact Act 1 Onboarding Checklist docked neatly on the left margin
 * below the area plaque & camera strip so it never overlaps any core HUD.
 */
export const Act1TutorialTracker: React.FC<Act1TutorialTrackerProps> = ({
  visible,
  collapsed,
  completedIds,
  onToggleCollapse,
  onHide,
  onOpenGuide,
  onQuickAction,
}) => {
  if (!visible) return null;

  const doneCount = ACT1_TUTORIAL_STEPS.filter((s) => completedIds.has(s.id)).length;
  const totalCount = ACT1_TUTORIAL_STEPS.length;
  const allDone = doneCount >= totalCount;
  const activeStep = ACT1_TUTORIAL_STEPS.find((s) => !completedIds.has(s.id)) ?? null;
  const pct = Math.round((doneCount / Math.max(1, totalCount)) * 100);

  if (collapsed) {
    return (
      <div className="pointer-events-auto absolute left-3.5 top-[168px] z-20 hidden sm:flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="crpg-hud-plate inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold text-[#f1e7d2] transition-colors hover:text-[#d9b66c] cursor-pointer"
          title="展开第一幕新手引导清单"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#c59b45]" />
          <span>第一幕引导</span>
          <span className="font-mono-num text-[10px] text-[#d9b66c]">
            {doneCount}/{totalCount}
          </span>
          <ChevronDown className="h-3 w-3 opacity-75" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="第一幕新手引导"
      className="crpg-hud-plate pointer-events-auto absolute left-3.5 top-[168px] z-20 hidden w-[252px] text-[#ece4d4] sm:block animate-fade-slide"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#c59b45]/25 bg-[#120f0c]/80 px-2.5 py-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#c59b45]" />
          <span className="truncate text-[11px] font-bold tracking-wider text-[#f3dfb6]">
            {allDone ? '第一幕引导 · 已完成' : '第一幕新手引导'}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="font-mono-num text-[10px] text-[#d9b66c]">
            {doneCount}/{totalCount}
          </span>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-0.5 text-[#b8ae99] transition-colors hover:text-[#f3ead8] cursor-pointer"
            title="折叠引导面板"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onHide}
            className="p-0.5 text-[#b8ae99] transition-colors hover:text-[#ef8e85] cursor-pointer"
            title="隐藏引导（可随时从底栏「指南」重新打开）"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Progress Hairline */}
      <div className="h-1 w-full bg-[#120f0c]">
        <div
          className="h-full bg-[#c59b45] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Checklist Steps */}
      <div className="space-y-1 px-2.5 py-2 text-[11px]">
        {ACT1_TUTORIAL_STEPS.map((step) => {
          const done = completedIds.has(step.id);
          const isCurrent = activeStep?.id === step.id;
          return (
            <div
              key={step.id}
              className={`px-1.5 py-1 transition-colors ${
                isCurrent
                  ? 'bg-[#2a2218]/90 text-[#f5ecd9] shadow-inner'
                  : done
                  ? 'text-[#8e8575]'
                  : 'text-[#bfb5a1]'
              }`}
            >
              <div className="flex items-start gap-1.5">
                <span
                  className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${
                    done
                      ? 'border-[#6da882] bg-[#2a4a36] text-[#d9f2e1]'
                      : isCurrent
                      ? 'border-[#c59b45] bg-[#3b2d1b] text-[#f3dfb6]'
                      : 'border-[#5c5345] bg-transparent'
                  }`}
                >
                  {done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`truncate font-semibold leading-tight ${
                        done ? 'line-through opacity-75' : ''
                      }`}
                    >
                      {step.title}
                    </span>
                    {!done && isCurrent && step.actionLabel && (
                      <button
                        type="button"
                        onClick={() => onQuickAction(step.id)}
                        className="shrink-0 bg-[#8c2e26] px-1.5 py-0.5 text-[9.5px] font-bold text-[#f6eedc] transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                      >
                        {step.actionLabel}
                      </button>
                    )}
                  </div>
                  {isCurrent && (
                    <p className="mt-1 text-[10.5px] leading-relaxed text-[#cfc3aa]">
                      {step.tip}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {allDone && (
          <p className="px-1.5 pt-1 text-[10.5px] leading-relaxed text-[#b8ae99]">
            你已掌握旧院勘查、档案提取、真相核验与夜巡对峙，随时可前往地库深入调查。
          </p>
        )}
      </div>

      {/* Quick Manual Tab Buttons */}
      <div className="grid grid-cols-4 border-t border-[#c59b45]/25 bg-[#120f0c]/75">
        {GUIDE_TAB_META.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onOpenGuide(tab.id)}
            className="flex items-center justify-center gap-1 border-r border-[#c59b45]/15 py-1.5 text-[10px] text-[#d6c8ad] transition-colors last:border-r-0 hover:bg-[#2a2218] hover:text-[#f5ecd9] cursor-pointer"
            title={`查阅「${tab.label}」图文操作说明`}
          >
            <span className="text-[#c59b45]">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </aside>
  );
};

interface ContextTutorialHintBannerProps {
  contextKey: TutorialContextKey;
  onDismiss: () => void;
  onOpenFullGuide: (tab: TutorialTabId) => void;
}

/**
 * Non-blocking first-time contextual guide banner tailored to the active screen:
 * - dossier: bottom-center of DossierInspectorModal
 * - truth: bottom-center clear space of TruthCanvasModal
 * - combat: left-middle clear space of TacticalCombatHud
 */
export const ContextTutorialHintBanner: React.FC<ContextTutorialHintBannerProps> = ({
  contextKey,
  onDismiss,
  onOpenFullGuide,
}) => {
  const def = CONTEXT_BANNERS[contextKey];

  const placementClass =
    contextKey === 'combat'
      ? 'fixed left-3.5 top-1/2 -translate-y-1/2 z-[46] w-[256px] max-w-[calc(100vw-28px)]'
      : contextKey === 'truth'
      ? 'fixed bottom-16 left-1/2 -translate-x-1/2 z-[46] w-[min(600px,calc(100vw-32px))]'
      : 'fixed bottom-6 left-1/2 -translate-x-1/2 z-[46] w-[min(560px,calc(100vw-32px))]';

  return (
    <div
      role="status"
      aria-label={def.title}
      className={`${placementClass} pointer-events-auto print-paper border-2 border-[#191714] p-3 text-[#191714] shadow-[5px_6px_0_rgba(16,13,10,0.68)] animate-fade-slide`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#191714]/20 pb-1.5">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-widest text-[#8c2e26]">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>{def.badge}</span>
          </div>
          <h4 className="font-serif text-[13px] font-bold leading-snug text-[#191714]">
            {def.title}
          </h4>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 p-0.5 text-[#5c503e] transition-colors hover:text-[#191714] cursor-pointer"
          title="收起提示"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <ul className="mt-2 space-y-1 text-[11.5px] leading-relaxed text-[#2d251b]">
        {def.bullets.map((line, i) => (
          <li key={i} className="flex items-start gap-1.5">
            <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 bg-[#8c2e26]" />
            <span>{line}</span>
          </li>
        ))}
      </ul>

      <div className="mt-2.5 flex items-center justify-end gap-2 border-t border-[#191714]/15 pt-2">
        <button
          type="button"
          onClick={() => onOpenFullGuide(def.guideTab)}
          className="bg-[#e8dcc2] px-2.5 py-1 text-[11px] font-bold text-[#191714] transition-colors hover:bg-[#dcccb0] cursor-pointer inline-flex items-center gap-1"
        >
          <BookOpen className="h-3 w-3 text-[#8c2e26]" />
          <span>查看完整说明</span>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="bg-[#191714] px-3 py-1 text-[11px] font-bold text-[#f1e7d2] transition-colors hover:bg-[#332c24] cursor-pointer"
        >
          知道了
        </button>
      </div>
    </div>
  );
};

interface TutorialGuideModalProps {
  open: boolean;
  activeTab: TutorialTabId;
  autoContextTips: boolean;
  onChangeTab: (tab: TutorialTabId) => void;
  onToggleAutoContextTips: () => void;
  onResetTutorial: () => void;
  onClose: () => void;
}

/**
 * Full 1940s Printmaking 4-Tab Act 1 Field Manual Modal.
 */
export const TutorialGuideModal: React.FC<TutorialGuideModalProps> = ({
  open,
  activeTab,
  autoContextTips,
  onChangeTab,
  onToggleAutoContextTips,
  onResetTutorial,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0d0b08]/82 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="print-paper flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden border-2 border-[#191714] text-[#191714] shadow-[10px_12px_0_rgba(12,10,8,0.75)]">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b-2 border-[#8c2e26] bg-[#161310] px-5 py-3.5 text-[#f1e7d2]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#c59b45]/60 bg-[#261f18] text-[#d9b66c]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-serif text-base sm:text-lg font-bold tracking-wider">
                雾钟镇夜行 · 第一幕新手调查手册
              </h2>
              <p className="truncate font-mono text-[10.5px] tracking-widest text-[#b9ae98]">
                FIELD MANUAL · 探索 / 档案提取 / 真相图谱 / 战术对峙
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 border border-[#c59b45]/45 bg-[#231d17] p-1.5 text-[#e6dac4] transition-colors hover:bg-[#8c2e26] hover:text-[#f8efe0] cursor-pointer"
            title="关闭手册 [Esc]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Tab Strip */}
        <nav className="grid shrink-0 grid-cols-2 border-b border-[#191714]/30 bg-[#e6dac2] sm:grid-cols-4">
          {([
            { id: 'explore', label: '1. 探索与操作', icon: <Compass className="h-4 w-4" /> },
            { id: 'dossier', label: '2. 资料与提取', icon: <FileText className="h-4 w-4" /> },
            { id: 'truth', label: '3. 真相图谱', icon: <GitBranch className="h-4 w-4" /> },
            { id: 'combat', label: '4. 战术战斗', icon: <Swords className="h-4 w-4" /> },
          ] as { id: TutorialTabId; label: string; icon: React.ReactNode }[]).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 border-r border-[#191714]/15 px-3 py-2.5 text-xs font-bold transition-colors last:border-r-0 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#f4ebd6] text-[#8c2e26] shadow-[inset_0_-3px_0_#8c2e26]'
                    : 'text-[#4d4335] hover:bg-[#eee2c9] hover:text-[#191714]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 space-y-5 text-[13px] leading-relaxed">
          {activeTab === 'explore' && (
            <>
              <section className="space-y-2.5">
                <h3 className="border-b border-[#191714]/25 pb-1 font-serif text-base font-bold text-[#191714]">
                  第一幕（旧院与雾钟街角）核心路线
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      num: '01',
                      title: '检查「损毁的脚踏车」',
                      desc: '走到院落路沿点击歪倒的脚踏车，触发第一份核心案卷「案卷 01：谁动了我的脚踏车？」，并解锁通往地库的铁门。',
                    },
                    {
                      num: '02',
                      title: '收集院落线索与档案袋',
                      desc: '分别与邻居交谈、接听正在振铃的公用电话亭、拾取院落遗落的纸质档案袋，还可造访暗巷情报摊购买情报。',
                    },
                    {
                      num: '03',
                      title: '观察时段与人物日程',
                      desc: '对话或点击长凳（静候时段）会推进夜间时刻。随着时段变化，光影氛围与 NPC 所在街区都会动态迁移。',
                    },
                    {
                      num: '04',
                      title: '跨区踏勘无须切屏',
                      desc: '四个街区已无缝连通，沿石板步道可直接步行往返，也可用左上角街区栏或「全城地图」快速跳转已解锁区域。',
                    },
                  ].map((item) => (
                    <div
                      key={item.num}
                      className="bg-[#f6eedc] p-3 shadow-[2px_2px_0_rgba(25,23,20,0.16)]"
                    >
                      <div className="flex items-center gap-2 font-serif font-bold text-[#191714]">
                        <span className="bg-[#191714] px-1.5 py-0.5 font-mono text-[10px] text-[#f1e7d2]">
                          {item.num}
                        </span>
                        <span>{item.title}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#3b3226]">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="border-b border-[#191714]/25 pb-1 font-serif text-base font-bold text-[#191714]">
                  操作与快捷键速查
                </h3>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {EXPLORE_HOTKEYS.map((hk) => (
                    <div
                      key={hk.keys}
                      className="flex items-center gap-2.5 bg-[#ede2c9]/80 px-2.5 py-1.5 text-xs"
                    >
                      <kbd className="min-w-[76px] shrink-0 border border-[#191714]/60 bg-[#faf4e4] px-1.5 py-0.5 text-center font-mono text-[10.5px] font-bold text-[#8c2e26]">
                        {hk.keys}
                      </kbd>
                      <span className="text-[#2f271d]">{hk.label}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeTab === 'dossier' && (
            <>
              <section className="space-y-2.5">
                <h3 className="border-b border-[#191714]/25 pb-1 font-serif text-base font-bold text-[#191714]">
                  纸质档案怎么提取成证据？
                </h3>
                <p className="text-xs text-[#4a3e2e]">
                  拾取到档案袋后，不会直接把所有细节塞进你的线索栏——你需要亲自翻阅纸质原件、划取隐藏关键句：
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      step: '第一步 · 拾取与打开',
                      detail: '在街区拾取纸质档案（如旧院档案袋）后，按键盘 D 或点击底栏「资料检视」。',
                    },
                    {
                      step: '第二步 · 划取高亮段落',
                      detail: '在左侧选中档案，在右侧正文中点击带高亮提示的可疑段落，盖章提取隐藏线索。',
                    },
                    {
                      step: '第三步 · 投入真相推演',
                      detail: '提取成功后线索会自动出现在「真相图谱」右侧物证索引盒中，随时可拖入案卷。',
                    },
                  ].map((s, idx) => (
                    <div
                      key={idx}
                      className="bg-[#f6eedc] p-3 shadow-[2px_2px_0_rgba(25,23,20,0.16)]"
                    >
                      <div className="font-serif text-sm font-bold text-[#8c2e26]">{s.step}</div>
                      <p className="mt-1.5 text-xs text-[#3a3125]">{s.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-[#efe4cc] p-3.5 shadow-inner">
                <div className="font-serif text-sm font-bold text-[#191714]">
                  实用提醒：别漏掉右上角的待提取计数
                </div>
                <p className="mt-1 text-xs text-[#3b3226]">
                  当你持有尚未提取的档案段落时，底栏「资料检视」图标和右上角「当前案情追踪」都会亮起提醒。若某项案卷一直找不到关键物证，先回去翻一遍手头的纸质档案往往能立刻破局。
                </p>
              </section>
            </>
          )}

          {activeTab === 'truth' && (
            <>
              <section className="space-y-2.5">
                <h3 className="border-b border-[#191714]/25 pb-1 font-serif text-base font-bold text-[#191714]">
                  核心案卷怎么核验？（以第一幕「案卷 01」为例）
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="bg-[#f6eedc] p-3 shadow-[2px_2px_0_rgba(25,23,20,0.16)]">
                    <div className="font-mono text-[10px] font-bold text-[#8c2e26]">STEP 01</div>
                    <div className="mt-0.5 font-serif font-bold text-[#191714]">
                      选定「核心结论对象」
                    </div>
                    <p className="mt-1 text-xs text-[#3b3226]">
                      在「案卷 01：谁动了我的脚踏车？」卡片上，先点选你怀疑的对象——如
                      <strong>「邻居」「乌鸦」或「好友」</strong>。
                    </p>
                  </div>
                  <div className="bg-[#f6eedc] p-3 shadow-[2px_2px_0_rgba(25,23,20,0.16)]">
                    <div className="font-mono text-[10px] font-bold text-[#8c2e26]">STEP 02</div>
                    <div className="mt-0.5 font-serif font-bold text-[#191714]">
                      填入至少 2 条关联物证
                    </div>
                    <p className="mt-1 text-xs text-[#3b3226]">
                      从右侧「物证索引盒」<strong>拖入</strong>卡片槽位，或先点槽位再点右侧线索卡。
                      不同对象要求的证据组合不同（可查看槽位下方的提示）。
                    </p>
                  </div>
                  <div className="bg-[#f6eedc] p-3 shadow-[2px_2px_0_rgba(25,23,20,0.16)]">
                    <div className="font-mono text-[10px] font-bold text-[#8c2e26]">STEP 03</div>
                    <div className="mt-0.5 font-serif font-bold text-[#191714]">
                      自动核验 · 盖章锁定
                    </div>
                    <p className="mt-1 text-xs text-[#3b3226]">
                      填满 2 条证据后系统会<strong>自动核验</strong>！逻辑成立即盖章锁定并弹出结案判词，
                      同时发放特质潜能点与阵营回响。
                    </p>
                  </div>
                </div>
              </section>

              <section className="grid gap-3 sm:grid-cols-2">
                <div className="bg-[#f4ebd6] p-3.5 shadow-[2px_2px_0_rgba(25,23,20,0.16)]">
                  <div className="flex items-center gap-1.5 font-serif font-bold text-[#191714]">
                    <GitBranch className="h-4 w-4 text-[#8c2e26]" />
                    <span>进阶玩法：补充交叉线索派生真相</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#3b3226]">
                    核心案卷核验通过后，第 3 个槽位「<strong>补充交叉线索</strong>」会发挥作用。例如在
                    <strong>案卷 01</strong> 填入「碎掉的鸟蛋 / 过节 / 蹲守地库 / 缺席会议」等暗线，
                    可派生隐藏的<strong>子真相（附卷）</strong>或<strong>延申真相</strong>，揭开更深的幕后关系！
                  </p>
                </div>

                <div className="bg-[#f4ebd6] p-3.5 shadow-[2px_2px_0_rgba(25,23,20,0.16)]">
                  <div className="flex items-center gap-1.5 font-serif font-bold text-[#191714]">
                    <Link2 className="h-4 w-4 text-[#8c2e26]" />
                    <span>进阶玩法：维护「桥梁线索」连线</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#3b3226]">
                    当相邻两份案卷都核验通过后，点击连接它们的红线，为其指派一条
                    <strong>桥梁线索</strong>并选择合适的<strong>关系类型</strong>（如因果、利益勾连、供词矛盾或隐秘伏笔），
                    即可稳固跨案推理链并推进全案封存。
                  </p>
                </div>
              </section>

              <section className="bg-[#ede1c7] px-3.5 py-2.5 text-xs text-[#3b3226]">
                <strong>软木板操作技巧：</strong>
                拖动空白区域（或空格+拖动 / 中键）可平移画布；滚轮或双击以指针为中心缩放；按住任意案卷卡片顶栏可自由拖拽摆位，方便梳理连线。
              </section>
            </>
          )}

          {activeTab === 'combat' && (
            <>
              <section className="space-y-2">
                <h3 className="border-b border-[#191714]/25 pb-1 font-serif text-base font-bold text-[#191714]">
                  两条截然不同的胜利路线
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="bg-[#f6eedc] p-3 shadow-[2px_2px_0_rgba(25,23,20,0.16)]">
                    <div className="flex items-center gap-1.5 font-serif font-bold text-[#8c2e26]">
                      <FlaskConical className="h-4 w-4" />
                      <span>路线 A：战术制服（清空对方体力）</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#3b3226]">
                      用「暗袋调饮」配制<strong>剧毒苦艾酒</strong>（持续掉血）、
                      <strong>安眠薄荷茶</strong>（昏睡跳过回合）或<strong>烈性呛喉酒</strong>（制造破绽），
                      靠近至 <strong>3 格内</strong>请对方喝下；也可配合烟雾掩护与黄铜绊索控制，
                      再在 <strong>2 格内</strong>发动<strong>强光近击</strong>——对手处于中毒/昏睡/分心状态时
                      <strong>伤害翻倍</strong>！
                    </p>
                  </div>
                  <div className="bg-[#f6eedc] p-3 shadow-[2px_2px_0_rgba(25,23,20,0.16)]">
                    <div className="flex items-center gap-1.5 font-serif font-bold text-[#7c5816]">
                      <MessageSquareText className="h-4 w-4" />
                      <span>路线 B：嘴炮说服（清空对方戒心）</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#3b3226]">
                      按 <strong>5</strong> 打开「嘴炮说服」抽屉，利用你的特质检定（秩序 / 质疑 / 经济 / 创新）、
                      铜币贿赂、趁虚施压，或拿出<strong>已解锁的铁证</strong>动摇巡警戒心。
                      戒心归零即可和平放行并额外获得 <strong>+1 铜币</strong>。注意每句说词只能用一次。
                    </p>
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="border-b border-[#191714]/25 pb-1 font-serif text-base font-bold text-[#191714]">
                  战斗快捷操作（1–6 与 E）
                </h3>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {COMBAT_HOTKEYS.map((hk) => (
                    <div
                      key={hk.keys}
                      className="flex items-center gap-2.5 bg-[#ede2c9]/80 px-2.5 py-1.5 text-xs"
                    >
                      <kbd className="min-w-[38px] shrink-0 border border-[#191714]/60 bg-[#faf4e4] px-1.5 py-0.5 text-center font-mono text-[10.5px] font-bold text-[#8c2e26]">
                        {hk.keys}
                      </kbd>
                      <span className="text-[#2f271d]">{hk.label}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid gap-2.5 sm:grid-cols-3 text-xs">
                <div className="flex items-start gap-2 bg-[#efe4cc] p-2.5">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#8c2e26]" />
                  <div>
                    <div className="font-bold text-[#191714]">格挡与脱离</div>
                    <p className="mt-0.5 text-[#3b3226]">
                      「格挡」可削弱下一次冲击并结束回合；不敌时点「脱离」尝试借夜雾脱身。
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2 bg-[#efe4cc] p-2.5">
                  <Footprints className="mt-0.5 h-4 w-4 shrink-0 text-[#8c2e26]" />
                  <div>
                    <div className="font-bold text-[#191714]">精英督察警报</div>
                    <p className="mt-0.5 text-[#3b3226]">
                      精英督察护甲更高且会吹响「威压哨音」，使你下回合减少 1 点行动点，务必优先上异常或说服。
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2 bg-[#efe4cc] p-2.5">
                  <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-[#8c2e26]" />
                  <div>
                    <div className="font-bold text-[#191714]">受挫惩罚</div>
                    <p className="mt-0.5 text-[#3b3226]">
                      体力归零被暂扣会损失少量铜币、推进时间并送回本区休憩处，不会直接坏档。
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#191714]/25 bg-[#e6dac2] px-5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-[#2d251b] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoContextTips}
                onChange={onToggleAutoContextTips}
                className="accent-[#8c2e26]"
              />
              <span>首次进入资料 / 图谱 / 战斗时自动弹出简短提示</span>
            </label>
            <button
              type="button"
              onClick={onResetTutorial}
              className="inline-flex items-center gap-1 text-[#6e5638] transition-colors hover:text-[#8c2e26] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>重置提示进度</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bg-[#191714] px-4 py-1.5 font-serif text-xs font-bold tracking-wider text-[#f1e7d2] transition-colors hover:bg-[#312a22] cursor-pointer"
          >
            合上手册，继续调查
          </button>
        </footer>
      </div>
    </div>
  );
};
