/**
 * Phase 2 CRPG Rulebook & Persistence Engine
 * - 4 Equipment / Gear Slots with Dialogue Tags
 * - 1 Auto-Save + 3 Manual Save Slots in localStorage (GitHub Pages static compatible)
 */

import type { MapId, TraitId } from '../data/crpgWorld';
import type { RelationDraftState, TruthDraftState, TruthId } from '../data/gameData';
import type { ChronicleEntry } from '../components/ChroniclePanel';

// =====================================================================
// 1. EQUIPMENT / GEAR SLOTS (4 Active Slots)
// =====================================================================

export type GearSlotId = 'coat' | 'timepiece' | 'credential' | 'tool';

export const GEAR_SLOTS: Record<GearSlotId, { label: string; hint: string }> = {
  coat: { label: '外套与装束', hint: '影响夜间气场与审讯威慑' },
  timepiece: { label: '随身怀表', hint: '影响时机把握与政局嗅觉' },
  credential: { label: '证件与信物', hint: '影响身份凭证与交涉标签' },
  tool: { label: '勘查工具', hint: '影响现场物证与暗影探查' },
};

export interface GearItemDef {
  id: string;
  name: string;
  slot: GearSlotId;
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
    tag: '雨夜来客',
    price: 0,
    starter: true,
    desc: '领口磨白的双排扣长风衣，在雾钟雨夜里能藏住疲惫与真实意图。',
  },
  {
    id: 'gear_brass_lantern',
    name: '黄铜风灯',
    slot: 'tool',
    tag: '夜行光源',
    price: 0,
    starter: true,
    desc: '防风玻璃罩内跳动着稳健的琥珀火焰，照亮雨巷石板的每一寸裂痕。',
  },
  {
    id: 'gear_pocket_watch',
    name: '裂面铜怀表',
    slot: 'timepiece',
    tag: '旧日刻痕',
    price: 0,
    starter: true,
    desc: '表盖内侧刻着模糊日期，走时略快三分钟，却总能提醒你抢先半步。',
  },
  {
    id: 'gear_press_pass',
    name: '旧报社采访证',
    slot: 'credential',
    tag: '前记者身份',
    price: 0,
    starter: true,
    desc: '虽已过期两年，但在小酒馆、报箱与码头杂役眼中仍有一丝分量。',
  },
  {
    id: 'gear_harbor_oilskin',
    name: '港务防雨油布衣',
    slot: 'coat',
    tag: '港务老熟人',
    price: 5,
    desc: '带着咸海气息的厚重油布外套，穿上后更像码头巡检员而非落魄文人。',
  },
  {
    id: 'gear_velvet_cloak',
    name: '暗巷墨色披风',
    slot: 'coat',
    tag: '夜行匿踪',
    price: 7,
    desc: '吸光极强的深炭织物，在街角暗影与审讯压迫时带来压倒性的不安感。',
  },
  {
    id: 'gear_cipher_loupe',
    name: '双镜片勘验放大镜',
    slot: 'tool',
    tag: '微痕洞察',
    price: 6,
    desc: '旧法医流出的折叠黄铜镜片，连纸张折痕下的铅笔压印都无所遁形。',
  },
  {
    id: 'gear_magistrate_seal',
    name: '旧法务铜印信物',
    slot: 'credential',
    tag: '体制凭证',
    price: 8,
    desc: '印纹略微磨损的市政书记铜印，足以让体制内线人下意识收起轻慢。',
  },
  {
    id: 'gear_union_badge',
    name: '港务工会旧徽章',
    slot: 'credential',
    tag: '工会通行',
    price: 7,
    desc: '三年前大罢工留下的铁皮徽章，在工人、船员与地下黑市中广受敬重。',
  },
  {
    id: 'gear_silver_chronometer',
    name: '雾钟天文银怀表',
    slot: 'timepiece',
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

/**
 * Collect active dialogue tags granted by currently equipped gear.
 */
export function computeActiveGearTags(equippedGear: EquippedGearMap): string[] {
  const activeTags: string[] = [];
  (Object.keys(equippedGear) as GearSlotId[]).forEach((slot) => {
    const gid = equippedGear[slot];
    if (!gid) return;
    const item = GEAR_MAP[gid];
    if (item?.tag) activeTags.push(item.tag);
  });
  return activeTags;
}

// =====================================================================
// 3. MULTI-SLOT SAVE / LOAD MANAGER (1 Auto + 3 Manual Slots)
// =====================================================================

export type SaveSlotId = 'auto' | 'slot_1' | 'slot_2' | 'slot_3';

export interface SavedCrpgSnapshot {
  version: 3 | 4;
  /** World map district footprint layout version (2 = asymmetrically expanded core districts) */
  worldLayoutVersion?: number;
  savedAt: number;
  currentMap: MapId;
  unlockedMaps: MapId[];
  playerPos: { x: number; y: number };
  day: number;
  minutes: number;
  coins: number;
  /** Legacy fields kept optional for old save backwards-compatibility */
  traits?: Record<TraitId, number>;
  traitPoints?: number;
  items: string[];
  ownedGearIds: string[];
  equippedGear: EquippedGearMap;
  /** Legacy fields kept optional for old save backwards-compatibility */
  activeThoughts?: string[];
  factions?: Record<string, number>;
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
  /** Solved clue puzzle IDs across all districts */
  solvedPuzzleIds?: string[];
  /** Unified 3-pillar Chaos state (social conflicts, debuff floor tiles, command chains, buffs) */
  chaosState?: import('./chaosSystem').ChaosWorldState;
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
    all[slotId] = { ...snapshot, savedAt: Date.now() };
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
