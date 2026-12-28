import type { MapId } from '../data/crpgWorld';
import {
  CORE_TRUTH_NODES,
  type TruthDraftState,
  type TruthId,
} from '../data/gameData';

export type TruthMilestoneStatus = 'verified' | 'unlocked' | 'locked';

export interface TruthMilestoneStep {
  id: TruthId;
  code: string;
  shortTitle: string;
  districtLabel: string;
  mapId: MapId;
  status: TruthMilestoneStatus;
  isCurrent: boolean;
}

export interface TruthGuidancePlan {
  stage:
    | 't0_find'
    | 't0_verify'
    | 't1_find'
    | 't1_verify'
    | 't2_find'
    | 't2_verify'
    | 't3_find'
    | 't3_verify'
    | 'seal_ready';
  activeTruthId: TruthId | null;
  badge: string;
  headline: string;
  detail: string;
  handoffHint: string;
  targetMap: MapId;
  primaryAction: 'map' | 'canvas';
  actionLabel: string;
  steps: TruthMilestoneStep[];
}

const TRUTH_META: Record<
  Extract<TruthId, 'TRUTH_0' | 'TRUTH_1' | 'TRUTH_2' | 'TRUTH_3'>,
  { code: string; shortTitle: string; districtLabel: string; mapId: MapId }
> = {
  TRUTH_0: { code: '01', shortTitle: '旧院脚踏车', districtLabel: '旧院', mapId: 'yard' },
  TRUTH_1: { code: '02', shortTitle: '地库路线', districtLabel: '地库', mapId: 'cellar' },
  TRUTH_2: { code: '03', shortTitle: '雕像内鬼', districtLabel: '公园', mapId: 'park' },
  TRUTH_3: { code: '04', shortTitle: '雾海幕后', districtLabel: '码头', mapId: 'harbor' },
};

/**
 * Explicit handoff guidance message shown in toast/chronicle immediately after verifying a core truth.
 */
export function getTruthCompletionHandoff(truthId: TruthId): {
  nextLabel: string;
  detail: string;
  targetMap?: MapId;
} | null {
  switch (truthId) {
    case 'TRUTH_0':
      return {
        nextLabel: '前往真相 02 · 无名者地库',
        detail:
          '已解锁「无名者地库」。下一步：经巷门或右上追踪前往地库，质询【59岁候补法官】并查看【老式黑白电视机】，推进案卷 02（无名者路线分歧）。',
        targetMap: 'cellar',
      };
    case 'TRUTH_1':
      return {
        nextLabel: '前往真相 03 · 钟楼公园',
        detail:
          '已解锁「钟楼公园」。下一步：前往公园警戒线勘查【爆裂雕像】并询问围观怪人，追查地库内鬼与雕像事故，推进案卷 03。',
        targetMap: 'park',
      };
    case 'TRUTH_2':
      return {
        nextLabel: '前往真相 04 · 雾海码头',
        detail:
          '下一步：在钟楼公园找到【下水道检修闸】潜入暗渠，抵达「雾海码头」后与【货船船长】【好友】对质并收听【船舱短波电台】，推进终卷 04。',
        targetMap: 'harbor',
      };
    case 'TRUTH_3':
      return {
        nextLabel: '全部四卷齐备 · 封缄终局',
        detail:
          '四份核心真相已全部核验！请打开「真相图谱」补全跨卷关联连线，然后加盖终局火漆印记，揭晓雾钟档案最终结局。',
      };
    default:
      return null;
  }
}

/**
 * Computes live sequential guidance linking TRUTH_0 -> TRUTH_1 -> TRUTH_2 -> TRUTH_3 -> Final Seal.
 */
export function computeTruthGuidance(
  unlockedTruths: Set<TruthId>,
  truthDrafts: Record<TruthId, TruthDraftState>
): TruthGuidancePlan {
  const isVerified = (id: TruthId) => truthDrafts[id]?.status === 'verified';
  const isUnlocked = (id: TruthId) => unlockedTruths.has(id);

  let stage: TruthGuidancePlan['stage'] = 'seal_ready';
  let activeTruthId: TruthId | null = null;
  let badge = '终局封缄';
  let headline = '四卷已齐 · 加盖最终火漆';
  let detail = '所有核心真相均已核验。打开「真相图谱」核对跨卷关联并完成终局裁决。';
  let handoffHint = '01 → 02 → 03 → 04 全部归档';
  let targetMap: MapId = 'harbor';
  let primaryAction: 'map' | 'canvas' = 'canvas';
  let actionLabel = '前往图谱封缄';

  if (!isUnlocked('TRUTH_0')) {
    stage = 't0_find';
    activeTruthId = 'TRUTH_0';
    badge = '案卷 01 · 旧院';
    headline = '勘查北巷「损毁的脚踏车」';
    detail = '先在旧院走近路沿脚踏车展开勘查，并盘问【邻居】与接听公用电话，开启案卷 01。';
    handoffHint = '完成 01 后解锁「无名者地库」';
    targetMap = 'yard';
    primaryAction = 'map';
    actionLabel = '前往旧院';
  } else if (!isVerified('TRUTH_0')) {
    stage = 't0_verify';
    activeTruthId = 'TRUTH_0';
    badge = '案卷 01 · 待核验';
    headline = '打开图谱核验「真相 01」';
    detail = '脚踏车案卷已录入！集齐相关线索后在真相图谱中指认嫌疑对象，核验通过即开启地库。';
    handoffHint = '核验 01 → 指引前往真相 02（地库）';
    targetMap = 'yard';
    primaryAction = 'canvas';
    actionLabel = '打开图谱';
  } else if (!isUnlocked('TRUTH_1')) {
    stage = 't1_find';
    activeTruthId = 'TRUTH_1';
    badge = '案卷 02 · 地库';
    headline = '前往地库调查「候补法官」与电视';
    detail = '真相 01 已核验，地库已开放！请前往「无名者地库」盘问候补法官、占星师与哲学博士，并查看黑白电视直播。';
    handoffHint = '完成 01 ✓ → 正在推进 02（地库）';
    targetMap = 'cellar';
    primaryAction = 'map';
    actionLabel = '前往地库';
  } else if (!isVerified('TRUTH_1')) {
    stage = 't1_verify';
    activeTruthId = 'TRUTH_1';
    badge = '案卷 02 · 待核验';
    headline = '打开图谱核验「真相 02」';
    detail = '地库路线分歧已录入！在图谱中锁定无名者的发展主张与两项证据，核验后将解锁钟楼公园。';
    handoffHint = '核验 02 → 指引前往真相 03（公园）';
    targetMap = 'cellar';
    primaryAction = 'canvas';
    actionLabel = '打开图谱';
  } else if (!isUnlocked('TRUTH_2')) {
    stage = 't2_find';
    activeTruthId = 'TRUTH_2';
    badge = '案卷 03 · 公园';
    headline = '前往钟楼公园勘查「爆裂雕像」';
    detail = '真相 02 已核验，钟楼公园已开放！前往广场警戒线检视雕像断口，并向围观怪人与报箱取证。';
    handoffHint = '完成 02 ✓ → 正在推进 03（公园）';
    targetMap = 'park';
    primaryAction = 'map';
    actionLabel = '前往公园';
  } else if (!isVerified('TRUTH_2')) {
    stage = 't2_verify';
    activeTruthId = 'TRUTH_2';
    badge = '案卷 03 · 待核验';
    headline = '打开图谱核验「真相 03」';
    detail = '雕像案卷已录入！比对法官、博士、好友三人的异常证词，核验后请经下水道暗渠撤往雾海码头。';
    handoffHint = '核验 03 → 指引前往真相 04（码头）';
    targetMap = 'park';
    primaryAction = 'canvas';
    actionLabel = '打开图谱';
  } else if (!isUnlocked('TRUTH_3')) {
    stage = 't3_find';
    activeTruthId = 'TRUTH_3';
    badge = '案卷 04 · 码头';
    headline = '经下水道前往雾海码头寻船长';
    detail = '真相 03 已核验！先在钟楼公园打开【下水道检修闸】抵达码头，再与【货船船长】【好友】对质并收听短波电台。';
    handoffHint = '完成 03 ✓ → 正在推进 04（码头）';
    targetMap = 'park';
    primaryAction = 'map';
    actionLabel = '前往公园闸口';
  } else if (!isVerified('TRUTH_3')) {
    stage = 't3_verify';
    activeTruthId = 'TRUTH_3';
    badge = '案卷 04 · 待核验';
    headline = '打开图谱核验「真相 04」';
    detail = '终卷已录入！结合船长密件、短波电台与挚友摊牌线索，完成最后一份核心真相的指认与核验。';
    handoffHint = '核验 04 → 解锁雾钟档案终局封缄';
    targetMap = 'harbor';
    primaryAction = 'canvas';
    actionLabel = '打开图谱';
  }

  const steps: TruthMilestoneStep[] = CORE_TRUTH_NODES.map((node) => {
    const id = node.id as Extract<TruthId, 'TRUTH_0' | 'TRUTH_1' | 'TRUTH_2' | 'TRUTH_3'>;
    const meta = TRUTH_META[id];
    const status: TruthMilestoneStatus = isVerified(id)
      ? 'verified'
      : isUnlocked(id)
      ? 'unlocked'
      : 'locked';
    return {
      id,
      code: meta.code,
      shortTitle: meta.shortTitle,
      districtLabel: meta.districtLabel,
      mapId: meta.mapId,
      status,
      isCurrent: activeTruthId === id,
    };
  });

  return {
    stage,
    activeTruthId,
    badge,
    headline,
    detail,
    handoffHint,
    targetMap,
    primaryAction,
    actionLabel,
    steps,
  };
}
