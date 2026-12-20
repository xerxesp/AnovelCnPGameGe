/**
 * Phase 2 CRPG Rulebook & Persistence Engine
 * - 8 Derived Detective Skills under 4 Core Traits
 * - 4 Equipment / Gear Slots with real-time Trait bonuses & Dialogue Tags
 * - 2 Internalized Thought / Doctrine Slots
 * - 4-Faction Reputation Matrix & Truth-Lock World Shifts
 * - 1 Auto-Save + 3 Manual Save Slots in localStorage (GitHub Pages static compatible)
 */

import type { MapId, TraitId } from '../data/crpgWorld';
import type { RelationDraftState, TruthDraftState, TruthId } from '../data/gameData';
import type { ChronicleEntry } from '../components/ChroniclePanel';

// =====================================================================
// 1. DERIVED DETECTIVE SKILLS (8 Skills under 4 Core Traits)
// =====================================================================

export interface DerivedSkillDef {
  id: string;
  name: string;
  en: string;
  parentTrait: TraitId;
  desc: string;
}

export const DERIVED_SKILLS: DerivedSkillDef[] = [
  {
    id: 'sk_forensics',
    name: '物证勘验',
    en: 'FORENSICS',
    parentTrait: 'order',
    desc: '从泥痕、机械断口与纸质纤维中还原物理事实。',
  },
  {
    id: 'sk_jurisprudence',
    name: '法理程序',
    en: 'JURISPRUDENCE',
    parentTrait: 'order',
    desc: '识别市政公文、检方取证条与体制内的权力边界。',
  },
  {
    id: 'sk_interrogation',
    name: '微表情审讯',
    en: 'INTERROGATION',
    parentTrait: 'doubt',
    desc: '捕捉证词中的停顿、虚饰笑意与转移视线的瞬间。',
  },
  {
    id: 'sk_streetwise',
    name: '暗巷潜察',
    en: 'STREETWISE',
    parentTrait: 'doubt',
    desc: '在雾钟镇黑市、线人与走私网络中辨认暗语与危险。',
  },
  {
    id: 'sk_auditing',
    name: '账目溯源',
    en: 'AUDITING',
    parentTrait: 'economy',
    desc: '顺着银行回执、走私货单与竞选黑金追查幕后金主。',
  },
  {
    id: 'sk_brokerage',
    name: '筹码交涉',
    en: 'BROKERAGE',
    parentTrait: 'economy',
    desc: '用金钱、情报交换与利益制衡撬开沉默者的嘴。',
  },
  {
    id: 'sk_statecraft',
    name: '政局推演',
    en: 'STATECRAFT',
    parentTrait: 'innovation',
    desc: '看穿党派演说与突发事件背后的舆论和选战布局。',
  },
  {
    id: 'sk_esoterica',
    name: '隐秘学识',
    en: 'ESOTERICA',
    parentTrait: 'innovation',
    desc: '解读占星符号、雾钟旧会传统与边缘怪人的隐喻。',
  },
];

// =====================================================================
// 2. EQUIPMENT / GEAR SLOTS (4 Active Slots)
// =====================================================================

export type GearSlotId = 'coat' | 'timepiece' | 'credential' | 'tool';

export const GEAR_SLOTS: Record<GearSlotId, { label: string; hint: string }> = {
  coat: { label: '外套与装束', hint: '影响夜间气场与审讯威慑' },
  timepiece: { label: '随身怀表', hint: '影响时机把握与政局嗅觉' },
  credential: { label: '证件与信物', hint: '影响体制与阵营交涉标签' },
  tool: { label: '勘查工具', hint: '影响现场物证与暗影探查' },
};

export interface GearItemDef {
  id: string;
  name: string;
  slot: GearSlotId;
  bonuses: Partial<Record<TraitId, number>>;
  tag?: string;
  price: number;
  starter?: boolean;
  desc: string;
}

export const GEAR_ITEMS: GearItemDef[] = [
  {
    id: 'gear_trenchcoat',
    name: '旧羊绒风衣',
    slot: 'coat',
    bonuses: { doubt: 1 },
    tag: '雨夜来客',
    price: 0,
    starter: true,
    desc: '领口磨白的双排扣长风衣，在雾钟雨夜里能藏住疲惫与真实意图。',
  },
  {
    id: 'gear_brass_lantern',
    name: '黄铜风灯',
    slot: 'tool',
    bonuses: { order: 1 },
    tag: '夜行光源',
    price: 0,
    starter: true,
    desc: '防风玻璃罩内跳动着稳健的琥珀火焰，照亮雨巷石板的每一寸裂痕。',
  },
  {
    id: 'gear_pocket_watch',
    name: '裂面铜怀表',
    slot: 'timepiece',
    bonuses: { innovation: 1 },
    tag: '旧日刻痕',
    price: 0,
    starter: true,
    desc: '表盖内侧刻着模糊日期，走时略快三分钟，却总能提醒你抢先半步。',
  },
  {
    id: 'gear_press_pass',
    name: '旧报社采访证',
    slot: 'credential',
    bonuses: { economy: 1 },
    tag: '前记者身份',
    price: 0,
    starter: true,
    desc: '虽已过期两年，但在小酒馆、报箱与码头杂役眼中仍有一丝分量。',
  },
  {
    id: 'gear_harbor_oilskin',
    name: '港务防雨油布衣',
    slot: 'coat',
    bonuses: { economy: 1, order: 1 },
    tag: '港务老熟人',
    price: 5,
    desc: '带着咸海气息的厚重油布外套，穿上后更像码头巡检员而非落魄文人。',
  },
  {
    id: 'gear_velvet_cloak',
    name: '暗巷墨色披风',
    slot: 'coat',
    bonuses: { doubt: 2 },
    tag: '夜行匿踪',
    price: 7,
    desc: '吸光极强的深炭织物，在街角暗影与审讯压迫时带来压倒性的不安感。',
  },
  {
    id: 'gear_cipher_loupe',
    name: '双镜片勘验放大镜',
    slot: 'tool',
    bonuses: { order: 1, doubt: 1 },
    tag: '微痕洞察',
    price: 6,
    desc: '旧法医流出的折叠黄铜镜片，连纸张折痕下的铅笔压印都无所遁形。',
  },
  {
    id: 'gear_magistrate_seal',
    name: '旧法务铜印信物',
    slot: 'credential',
    bonuses: { order: 2 },
    tag: '体制凭证',
    price: 8,
    desc: '印纹略微磨损的市政书记铜印，足以让体制内线人下意识收起轻慢。',
  },
  {
    id: 'gear_union_badge',
    name: '港务工会旧徽章',
    slot: 'credential',
    bonuses: { economy: 2 },
    tag: '工会通行',
    price: 7,
    desc: '三年前大罢工留下的铁皮徽章，在工人、船员与地下黑市中广受敬重。',
  },
  {
    id: 'gear_silver_chronometer',
    name: '雾钟天文银怀表',
    slot: 'timepiece',
    bonuses: { innovation: 2 },
    tag: '守时人',
    price: 8,
    desc: '精确校对雾钟楼钟摆周期的银表，让你在混沌政局中保持冷酷清醒。',
  },
];

export const GEAR_MAP: Record<string, GearItemDef> = Object.fromEntries(
  GEAR_ITEMS.map((g) => [g.id, g])
);

export type EquippedGearMap = Record<GearSlotId, string | null>;

export const INITIAL_EQUIPPED_GEAR: EquippedGearMap = {
  coat: 'gear_trenchcoat',
  timepiece: 'gear_pocket_watch',
  credential: 'gear_press_pass',
  tool: 'gear_brass_lantern',
};

export const INITIAL_OWNED_GEAR_IDS: string[] = GEAR_ITEMS.filter((g) => g.starter).map(
  (g) => g.id
);

// =====================================================================
// 3. INTERNALIZED THOUGHTS / 思维内化 (2 Active Doctrine Slots)
// =====================================================================

export interface ThoughtDoctrineDef {
  id: string;
  name: string;
  motto: string;
  bonuses: Partial<Record<TraitId, number>>;
  factionBias: { factionId: WorldFactionId; deltaLabel: string };
}

export const THOUGHT_DOCTRINES: ThoughtDoctrineDef[] = [
  {
    id: 'th_rain_wolf',
    name: '雨夜孤狼',
    motto: '不向任何阵营交出完整底牌，只相信亲眼核验过的物证。',
    bonuses: { doubt: 1 },
    factionBias: { factionId: 'alley_network', deltaLabel: '暗巷线人共鸣' },
  },
  {
    id: 'th_procedure',
    name: '体制缝隙',
    motto: '官僚机器最怕的不是喧哗，而是用他们自己的程序反将一军。',
    bonuses: { order: 1 },
    factionBias: { factionId: 'city_hall', deltaLabel: '市政秩序共鸣' },
  },
  {
    id: 'th_ledger',
    name: '金流即真相',
    motto: '口号可以伪造，但每一笔汇款和走私账单都会诚实地指向幕后人。',
    bonuses: { economy: 1 },
    factionBias: { factionId: 'port_union', deltaLabel: '港务实利共鸣' },
  },
  {
    id: 'th_heretic',
    name: '雾钟异端',
    motto: '荒诞往往是真相的伪装，把边缘怪人的疯话拼在一起反而能看见全景。',
    bonuses: { innovation: 1 },
    factionBias: { factionId: 'fogbell_order', deltaLabel: '无名者旧会共鸣' },
  },
];

export const THOUGHT_MAP: Record<string, ThoughtDoctrineDef> = Object.fromEntries(
  THOUGHT_DOCTRINES.map((t) => [t.id, t])
);

/**
 * Compute effective trait values (baseTraits + equipped gear bonuses + active thought doctrines).
 */
export function computeEffectiveTraits(
  baseTraits: Record<TraitId, number>,
  equippedGear: EquippedGearMap,
  activeThoughts: string[]
): {
  effective: Record<TraitId, number>;
  gearBonus: Record<TraitId, number>;
  thoughtBonus: Record<TraitId, number>;
  activeTags: string[];
} {
  const gearBonus: Record<TraitId, number> = { order: 0, doubt: 0, economy: 0, innovation: 0 };
  const thoughtBonus: Record<TraitId, number> = { order: 0, doubt: 0, economy: 0, innovation: 0 };
  const activeTags: string[] = [];

  (Object.keys(equippedGear) as GearSlotId[]).forEach((slot) => {
    const gid = equippedGear[slot];
    if (!gid) return;
    const item = GEAR_MAP[gid];
    if (!item) return;
    if (item.tag) activeTags.push(item.tag);
    (Object.entries(item.bonuses) as [TraitId, number][]).forEach(([tid, val]) => {
      gearBonus[tid] += val;
    });
  });

  activeThoughts.forEach((thId) => {
    const th = THOUGHT_MAP[thId];
    if (!th) return;
    (Object.entries(th.bonuses) as [TraitId, number][]).forEach(([tid, val]) => {
      thoughtBonus[tid] += val;
    });
  });

  return {
    effective: {
      order: baseTraits.order + gearBonus.order + thoughtBonus.order,
      doubt: baseTraits.doubt + gearBonus.doubt + thoughtBonus.doubt,
      economy: baseTraits.economy + gearBonus.economy + thoughtBonus.economy,
      innovation: baseTraits.innovation + gearBonus.innovation + thoughtBonus.innovation,
    },
    gearBonus,
    thoughtBonus,
    activeTags,
  };
}

// =====================================================================
// 4. FOUR-FACTION REPUTATION SYSTEM (四方阵营声望)
// =====================================================================

export type WorldFactionId = 'city_hall' | 'port_union' | 'alley_network' | 'fogbell_order';

export interface WorldFactionDef {
  id: WorldFactionId;
  name: string;
  en: string;
  color: string;
  desc: string;
}

export const WORLD_FACTIONS: WorldFactionDef[] = [
  {
    id: 'city_hall',
    name: '市政厅与司法部',
    en: 'CITY HALL',
    color: '#5a8ba0',
    desc: '掌控警务、法院与主流新闻口径的建制派势力，崇尚秩序与程序。',
  },
  {
    id: 'port_union',
    name: '雾钟港务工会',
    en: 'PORT UNION',
    color: '#c99748',
    desc: '连接码头工人、货轮水手与底层商会的务实力量，重视实际筹码与生计。',
  },
  {
    id: 'alley_network',
    name: '暗巷线人与走私网',
    en: 'ALLEY NETWORK',
    color: '#b85650',
    desc: '游走于雾海货船、情报行与灰色街角的情报贩子，只认利害不认出身。',
  },
  {
    id: 'fogbell_order',
    name: '雾钟旧会与无名者',
    en: 'FOGBELL ORDER',
    color: '#5a9a86',
    desc: '盘踞旧印刷厂地库的理想主义者与怪人群体，试图撼动僵化的政局。',
  },
];

export type FactionStandingRecord = Record<WorldFactionId, number>;

export const INITIAL_FACTION_STANDINGS: FactionStandingRecord = {
  city_hall: -5,
  port_union: 0,
  alley_network: 5,
  fogbell_order: 15,
};

export function getStandingLabel(val: number): { label: string; toneClass: string } {
  if (val >= 45) return { label: '结盟', toneClass: 'text-[#6cb39e]' };
  if (val >= 15) return { label: '友善', toneClass: 'text-[#8ec4b0]' };
  if (val > -15) return { label: '中立', toneClass: 'text-[#c2b8a3]' };
  if (val > -45) return { label: '戒备', toneClass: 'text-[#d4a359]' };
  return { label: '敌对', toneClass: 'text-[#d86b65]' };
}

/** Reputation shifts triggered automatically when locking specific Truth verdicts */
export const TRUTH_TARGET_FACTION_SHIFTS: Record<string, Partial<FactionStandingRecord>> = {
  t0_neighbor: { city_hall: -8, alley_network: 8 },
  t0_crow: { fogbell_order: 10 },
  t0_friend: { fogbell_order: -12, alley_network: 10 },
  t1_strike: { port_union: 18, city_hall: -15, fogbell_order: 10 },
  t1_street: { fogbell_order: 12, city_hall: -8 },
  t1_academic: { city_hall: 10, port_union: -6 },
  t1_party: { alley_network: 12, city_hall: -6 },
  t2_judge: { city_hall: -18, fogbell_order: 14 },
  t2_phd: { port_union: 10, alley_network: 8, city_hall: -8 },
  t2_friend: { fogbell_order: -15, alley_network: 15 },
  t3_anta: { city_hall: -14, fogbell_order: 12 },
  t3_mother: { city_hall: -12, port_union: 10 },
  t3_landlord: { port_union: 6, city_hall: 6 },
};

export function clampReputation(n: number): number {
  return Math.max(-100, Math.min(100, n));
}

// =====================================================================
// 5. MULTI-SLOT SAVE / LOAD MANAGER (1 Auto + 3 Manual Slots)
// =====================================================================

export type SaveSlotId = 'auto' | 'slot_1' | 'slot_2' | 'slot_3';

export interface SavedCrpgSnapshot {
  version: 3;
  savedAt: number;
  currentMap: MapId;
  unlockedMaps: MapId[];
  playerPos: { x: number; y: number };
  day: number;
  minutes: number;
  coins: number;
  traits: Record<TraitId, number>;
  traitPoints: number;
  items: string[];
  ownedGearIds: string[];
  equippedGear: EquippedGearMap;
  activeThoughts: string[];
  factions: FactionStandingRecord;
  collectedClues: number[];
  collectedDossiers: string[];
  extractedPassages: string[];
  unlockedTruths: TruthId[];
  truthDrafts: Record<TruthId, TruthDraftState>;
  relationDrafts: Record<string, RelationDraftState>;
  rewardedTruths: TruthId[];
  rewardedRelations: string[];
  interactedEntities: string[];
  usedChoiceIds: string[];
  completedBranchKeys: string[];
  encounteredNpcs: Record<string, string>;
  chronicle: ChronicleEntry[];
  /** Phase 3: Red/White check history & permanent world scars */
  failedWhiteChecks?: Record<string, number>;
  passedChecks?: string[];
  attemptedRedChecks?: string[];
  failedRedChecks?: string[];
  worldScars?: string[];
  /** Pacified/defeated patrol police officers */
  resolvedPoliceIds?: string[];
}

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  label: string;
  snapshot: SavedCrpgSnapshot | null;
}

const SLOTS_STORAGE_KEY = 'fogbell_crpg_slots_v3';
const LEGACY_SAVE_KEY = 'fogbell_crpg_save_v2';

export const SAVE_SLOT_META: ReadonlyArray<{ id: SaveSlotId; label: string }> = [
  { id: 'auto', label: '自动归档' },
  { id: 'slot_1', label: '案卷槽位 I' },
  { id: 'slot_2', label: '案卷槽位 II' },
  { id: 'slot_3', label: '案卷槽位 III' },
];

export function readAllSaveSlots(): Record<SaveSlotId, SavedCrpgSnapshot | null> {
  const empty: Record<SaveSlotId, SavedCrpgSnapshot | null> = {
    auto: null,
    slot_1: null,
    slot_2: null,
    slot_3: null,
  };
  try {
    const raw = window.localStorage.getItem(SLOTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Record<SaveSlotId, SavedCrpgSnapshot | null>>;
      return {
        auto: parsed.auto ?? null,
        slot_1: parsed.slot_1 ?? null,
        slot_2: parsed.slot_2 ?? null,
        slot_3: parsed.slot_3 ?? null,
      };
    }
    // Seamless migration fallback from v2 auto-save
    const legacyRaw = window.localStorage.getItem(LEGACY_SAVE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<SavedCrpgSnapshot>;
      if (legacy?.currentMap && legacy?.truthDrafts) {
        empty.auto = {
          ...(legacy as SavedCrpgSnapshot),
          version: 3,
          savedAt: Date.now(),
          ownedGearIds: legacy.ownedGearIds ?? [...INITIAL_OWNED_GEAR_IDS],
          equippedGear: legacy.equippedGear ?? { ...INITIAL_EQUIPPED_GEAR },
          activeThoughts: legacy.activeThoughts ?? ['th_rain_wolf'],
          factions: legacy.factions ?? { ...INITIAL_FACTION_STANDINGS },
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return empty;
}

export function writeSaveSlot(slotId: SaveSlotId, snapshot: SavedCrpgSnapshot): boolean {
  try {
    const all = readAllSaveSlots();
    all[slotId] = { ...snapshot, version: 3, savedAt: Date.now() };
    window.localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

export function deleteSaveSlot(slotId: SaveSlotId): boolean {
  try {
    const all = readAllSaveSlots();
    all[slotId] = null;
    window.localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(all));
    if (slotId === 'auto') {
      window.localStorage.removeItem(LEGACY_SAVE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

export function getLatestSaveSnapshot(): {
  slotId: SaveSlotId;
  snapshot: SavedCrpgSnapshot;
} | null {
  const all = readAllSaveSlots();
  let best: { slotId: SaveSlotId; snapshot: SavedCrpgSnapshot } | null = null;
  for (const meta of SAVE_SLOT_META) {
    const snap = all[meta.id];
    if (!snap) continue;
    if (!best || (snap.savedAt ?? 0) > (best.snapshot.savedAt ?? 0)) {
      best = { slotId: meta.id, snapshot: snap };
    }
  }
  return best;
}

export function formatSavedTimestamp(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${mi}`;
}
