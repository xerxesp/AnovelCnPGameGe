export type TutorialTabId = 'explore' | 'dossier' | 'truth' | 'combat';
export type TutorialContextKey = 'dossier' | 'truth' | 'combat';

export interface TutorialPersistedState {
  /** Whether the left-hand Act 1 checklist card is collapsed to a small button */
  trackerCollapsed: boolean;
  /** Whether the user permanently hid the tracker (can still reopen from HUD) */
  trackerHidden: boolean;
  /** Whether first-time contextual banners appear automatically */
  autoContextTips: boolean;
  /** Which first-time contextual banners the user has seen/dismissed */
  seenContexts: Partial<Record<TutorialContextKey, boolean>>;
  /** Persisted milestone completions that shouldn't revert */
  hasMoved: boolean;
  openedCanvas: boolean;
  openedDossier: boolean;
  learnedCombat: boolean;
}

export const TUTORIAL_STORAGE_KEY = 'fogbell_tutorial_v1';

export const DEFAULT_TUTORIAL_STATE: TutorialPersistedState = {
  trackerCollapsed: false,
  trackerHidden: false,
  autoContextTips: true,
  seenContexts: {},
  hasMoved: false,
  openedCanvas: false,
  openedDossier: false,
  learnedCombat: false,
};

export function loadTutorialState(): TutorialPersistedState {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TUTORIAL_STATE, seenContexts: {} };
    const parsed = JSON.parse(raw) as Partial<TutorialPersistedState>;
    return {
      trackerCollapsed: Boolean(parsed.trackerCollapsed),
      trackerHidden: Boolean(parsed.trackerHidden),
      autoContextTips: parsed.autoContextTips !== false,
      seenContexts:
        parsed.seenContexts && typeof parsed.seenContexts === 'object'
          ? { ...parsed.seenContexts }
          : {},
      hasMoved: Boolean(parsed.hasMoved),
      openedCanvas: Boolean(parsed.openedCanvas),
      openedDossier: Boolean(parsed.openedDossier),
      learnedCombat: Boolean(parsed.learnedCombat),
    };
  } catch {
    return { ...DEFAULT_TUTORIAL_STATE, seenContexts: {} };
  }
}

export function saveTutorialState(state: TutorialPersistedState): void {
  try {
    localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota / privacy errors
  }
}

export interface Act1TutorialStepDef {
  id:
    | 'explore_move'
    | 'inspect_bike'
    | 'collect_clues'
    | 'open_canvas'
    | 'verify_truth0'
    | 'learn_combat';
  title: string;
  tip: string;
  guideTab: TutorialTabId;
  actionLabel?: string;
}

export const ACT1_TUTORIAL_STEPS: Act1TutorialStepDef[] = [
  {
    id: 'explore_move',
    title: '移动与观察旧院',
    tip: '左键点击石板路寻路移动；右键/中键平移镜头，滚轮缩放，按 Space 高亮可交互物。',
    guideTab: 'explore',
  },
  {
    id: 'inspect_bike',
    title: '调查「损毁的脚踏车」',
    tip: '走近路沿倒地的脚踏车点击检查，触发案卷 01「谁动了我的脚踏车？」并解锁地库铁门。',
    guideTab: 'explore',
  },
  {
    id: 'collect_clues',
    title: '收集至少 2 条院落线索',
    tip: '询问邻居、接听电话亭，并拾取院落纸质文档；按 C 打开「角色物品栏」展阅文档并提取线索。',
    guideTab: 'dossier',
    actionLabel: '打开物品栏',
  },
  {
    id: 'open_canvas',
    title: '打开「真相图谱」',
    tip: '按 T 或点击底栏「图谱」，进入推理面板查看已收录的独立案卷与右侧物证索引盒。',
    guideTab: 'truth',
    actionLabel: '打开图谱',
  },
  {
    id: 'verify_truth0',
    title: '核验案卷 01',
    tip: '在案卷 01 选中一个嫌疑对象（邻居/乌鸦/好友），再拖入或点选 2 条佐证，填满自动核验！',
    guideTab: 'truth',
    actionLabel: '真相说明',
  },
  {
    id: 'learn_combat',
    title: '了解夜巡战术对峙',
    tip: '靠近巡逻警察会进入原地战旗对峙：可用特饮/绊索/强光制服，或凭嘴炮与铁证和平放行。',
    guideTab: 'combat',
    actionLabel: '战斗手册',
  },
];

export interface ContextBannerDef {
  key: TutorialContextKey;
  badge: string;
  title: string;
  bullets: string[];
  guideTab: TutorialTabId;
}

export const CONTEXT_BANNERS: Record<TutorialContextKey, ContextBannerDef> = {
  dossier: {
    key: 'dossier',
    badge: '纸质文档指南',
    title: '如何收集并翻阅纸质文档',
    bullets: [
      '点击场景中的档案会打开档案收集界面，点击「收入背包」后独立存入物品栏 [C]。',
      '之后可随时在背包「纸质文档」分类再次点开查看，或点击「展阅全文」回到完整档案界面。',
      '在已收入背包的文档中点击「划线取证」，即可提取可用物证归入「真相图谱 [T]」。',
    ],
    guideTab: 'dossier',
  },
  truth: {
    key: 'truth',
    badge: '真相图谱速览',
    title: '核验案卷并标记真相间关系',
    bullets: [
      '拖动空白软木板平移、滚轮缩放；拖住案卷顶栏可自由调整布局。',
      '① 选定「核心结论对象」→ ② 拖入/点选 2 条佐证 → 填满自动核验盖章。',
      '点击两张真相之间的连线，选择关系类型即可标记关联。',
    ],
    guideTab: 'truth',
  },
  combat: {
    key: 'combat',
    badge: '战术对峙速览',
    title: '双胜利路线：制服 或 说服',
    bullets: [
      '物理制服：1 蓝色菱格走位 · 2 暗袋调饮（靠近 3 格内请喝）· 3 抛币引开 · 4 烟雾闪避 · 6 绊索眩晕 · 强光近击（2 格内趁虚伤害翻倍）。',
      '和平说服：5 打开「嘴炮说服」，利用特质检定、贿赂或已解锁铁证清空戒心（额外 +1 铜币）。',
      '精英督察会吹响「威压哨音」令下回合少 1 行动点；按 E 结束当前回合。',
    ],
    guideTab: 'combat',
  },
};

export interface HotkeyItem {
  keys: string;
  label: string;
}

export const EXPLORE_HOTKEYS: HotkeyItem[] = [
  { keys: '左键', label: '点击地面自动寻路 / 点击人物或物证交互' },
  { keys: '右键 / 中键', label: '按住拖动平移地图视角' },
  { keys: '滚轮', label: '放大 / 缩小等距街景镜头' },
  { keys: 'Space', label: '开启或关闭可交互物探查高亮' },
  { keys: 'E', label: '交互身边最近的物件或人物 / 战斗中结束回合' },
  { keys: 'M', label: '打开或收起「雾钟镇地图」' },
  { keys: 'T', label: '打开或收起「真相图谱」' },
  { keys: 'C', label: '角色装备与物品栏（含全部纸质文档）' },
  { keys: 'K / J / N', label: '技艺档案 / 分歧任务 / 人物日程' },
  { keys: 'Esc', label: '关闭当前弹窗或对话框' },
];

export const COMBAT_HOTKEYS: HotkeyItem[] = [
  { keys: '1', label: '蓝色菱格走位（靠近敌方或拉开安全距离）' },
  { keys: '2', label: '暗袋调饮（调制苦艾酒 / 薄荷茶 / 呛喉酒）' },
  { keys: '3', label: '声东击西（抛硬币至空地引开巡警视线）' },
  { keys: '4', label: '烟雾掩护（两回合内隐匿并闪避挥棍）' },
  { keys: '5', label: '嘴炮说服（特质检定 / 贿赂 / 铁证削减戒心）' },
  { keys: '6', label: '布置绊索（巡警踩中即摔伤并眩晕一回合）' },
  { keys: 'E', label: '结束当前回合，进入巡警行动阶段' },
];
