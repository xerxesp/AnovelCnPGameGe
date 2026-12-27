/**
 * Nocturnal Clock & Cross-District NPC Schedule Driver
 * Inspired by Travelling At Night's atmospheric nocturnal progression (18:00 -> 05:30).
 * Drives real cross-district NPC migration, live two-point patrol routes,
 * phase-transition movement dispatches, and a complete 4-phase schedule directory.
 */

import type { GridPoint } from './pathfinding';
import type { MapEntityDef, MapId } from '../data/crpgWorld';

export type TimePhaseId = 'dusk' | 'evening' | 'midnight' | 'predawn';

export const TIME_PHASE_ORDER: TimePhaseId[] = ['dusk', 'evening', 'midnight', 'predawn'];

export interface TimePhaseVisuals {
  id: TimePhaseId;
  label: string;
  rangeLabel: string;
  /** Ambient darkness veil alpha (0 = bright, 1 = pitch black) */
  darknessAlpha: number;
  /** RGB tint for offscreen lighting shadow canvas */
  shadowTint: [number, number, number];
  /** Top/bottom canvas backdrop colors */
  skyTop: string;
  skyBottom: string;
  /** Gaslamp glow multiplier */
  lampIntensity: number;
  /** Rain & drifting fog intensities (0..1) */
  rainIntensity: number;
  fogIntensity: number;
  /** Atmospheric bulletin logged when crossing into this bracket */
  dispatch: string;
}

export const TIME_PHASES: Record<TimePhaseId, TimePhaseVisuals> = {
  dusk: {
    id: 'dusk',
    label: '黄昏',
    rangeLabel: '18:00–20:00',
    darknessAlpha: 0.44,
    shadowTint: [18, 22, 34],
    skyTop: '#161b26',
    skyBottom: '#0f131b',
    lampIntensity: 0.85,
    rainIntensity: 0.35,
    fogIntensity: 0.25,
    dispatch: '薄暮沉入雾钟港的屋脊，街角煤气路灯逐盏亮起，细雨初歇的石板路泛着微光。',
  },
  evening: {
    id: 'evening',
    label: '入夜',
    rangeLabel: '20:00–23:00',
    darknessAlpha: 0.62,
    shadowTint: [11, 16, 26],
    skyTop: '#101520',
    skyBottom: '#090d14',
    lampIntensity: 1.0,
    rainIntensity: 0.62,
    fogIntensity: 0.45,
    dispatch: '夜色彻底笼罩街巷，雨势渐密。地库与码头的密谈者陆续就位，灯影外暗流涌动。',
  },
  midnight: {
    id: 'midnight',
    label: '午夜',
    rangeLabel: '23:00–02:00',
    darknessAlpha: 0.76,
    shadowTint: [7, 11, 19],
    skyTop: '#0a0e16',
    skyBottom: '#06080d',
    lampIntensity: 1.15,
    rainIntensity: 0.85,
    fogIntensity: 0.78,
    dispatch: '钟楼敲响十二下沉钟。港口浓雾漫过石阶，多名涉案人物按夜间日程跨街区秘密会面或巡行。',
  },
  predawn: {
    id: 'predawn',
    label: '凌晨',
    rangeLabel: '02:00–05:30',
    darknessAlpha: 0.66,
    shadowTint: [12, 19, 28],
    skyTop: '#111a26',
    skyBottom: '#0a0f17',
    lampIntensity: 0.92,
    rainIntensity: 0.42,
    fogIntensity: 0.88,
    dispatch: '寒雾在黎明前最浓，远处汽笛低鸣。外出接头的人物陆续折返原处，只剩提灯调查员仍在追索真相。',
  },
};

export function getTimePhase(minutes: number): TimePhaseVisuals {
  const m = ((minutes % 1440) + 1440) % 1440;
  const hour = Math.floor(m / 60);
  if (hour >= 18 && hour < 20) return TIME_PHASES.dusk;
  if (hour >= 20 && hour < 23) return TIME_PHASES.evening;
  if (hour >= 23 || hour < 2) return TIME_PHASES.midnight;
  return TIME_PHASES.predawn;
}

export function advanceNocturnalMinutes(
  day: number,
  minutes: number,
  delta: number
): { day: number; minutes: number; phaseChanged: boolean; nextPhase: TimePhaseVisuals } {
  const prevPhase = getTimePhase(minutes);
  const rawNext = minutes + delta;
  let nextDay = day;
  let nextMin = rawNext % 1440;

  if (nextMin >= 330 && nextMin < 1080) {
    nextDay = day + 1;
    nextMin = 1080;
  }

  const nextPhase = getTimePhase(nextMin);
  return {
    day: nextDay,
    minutes: nextMin,
    phaseChanged: prevPhase.id !== nextPhase.id,
    nextPhase,
  };
}

export function waitUntilNextPhase(
  day: number,
  minutes: number
): { day: number; minutes: number; nextPhase: TimePhaseVisuals } {
  const current = getTimePhase(minutes).id;
  if (current === 'dusk') {
    return { day, minutes: 1200, nextPhase: TIME_PHASES.evening };
  }
  if (current === 'evening') {
    return { day, minutes: 1380, nextPhase: TIME_PHASES.midnight };
  }
  if (current === 'midnight') {
    return { day, minutes: 120, nextPhase: TIME_PHASES.predawn };
  }
  return { day: day + 1, minutes: 1080, nextPhase: TIME_PHASES.dusk };
}

export function jumpToTargetPhase(
  day: number,
  minutes: number,
  targetPhase: TimePhaseId
): { day: number; minutes: number; nextPhase: TimePhaseVisuals } {
  const currentIdx = TIME_PHASE_ORDER.indexOf(getTimePhase(minutes).id);
  const targetIdx = TIME_PHASE_ORDER.indexOf(targetPhase);
  const nextDay = targetIdx <= currentIdx ? day + 1 : day;
  const startMinutes: Record<TimePhaseId, number> = {
    dusk: 1110, // 18:30
    evening: 1230, // 20:30
    midnight: 1395, // 23:15
    predawn: 150, // 02:30
  };
  return {
    day: nextDay,
    minutes: startMinutes[targetPhase],
    nextPhase: TIME_PHASES[targetPhase],
  };
}

export function formatNocturnalClock(day: number, minutes: number): {
  clock: string;
  phase: TimePhaseVisuals;
  fullLabel: string;
} {
  const m = ((minutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  const phase = getTimePhase(m);
  return {
    clock: `${hh}:${mm}`,
    phase,
    fullLabel: `第 ${day} 夜 · ${phase.label} ${hh}:${mm}`,
  };
}

// =====================================================================
// CROSS-DISTRICT NPC SCHEDULE & PATROL ENGINE
// =====================================================================

export interface EntityScheduleSlot {
  /** District where this NPC physically resides during this time phase */
  mapId: MapId;
  /** Primary grid anchor on that district's local blueprint grid */
  pos: GridPoint;
  /** Optional second waypoint for live nocturnal patrolling */
  patrolPos?: GridPoint;
  /** Fallback home-map coordinate if scheduled cross-district map isn't unlocked yet */
  fallbackHomePos?: GridPoint;
  /** Short live status shown in Canvas hover tooltip & Schedule table */
  statusNote: string;
}

export interface ScheduledNpcProfile {
  entityId: string;
  npcName: string;
  homeMap: MapId;
  scheduleHint: string;
  slots: Record<TimePhaseId, EntityScheduleSlot>;
}

/**
 * Full 4-phase nocturnal schedules for all core NPCs in Fogbell Town.
 * NPCs genuinely migrate across districts and patrol between waypoints as time advances,
 * while falling back to homeMap if their destination district has not been unlocked yet.
 */
export const ENTITY_SCHEDULES: Record<string, Record<TimePhaseId, EntityScheduleSlot>> = {
  ent_yard_neighbor: {
    dusk: {
      mapId: 'yard',
      pos: { x: 9, y: 10 },
      patrolPos: { x: 12, y: 10 },
      statusNote: '倚在北侧木廊抽冷烟，冷眼打量院门',
    },
    evening: {
      mapId: 'yard',
      pos: { x: 12, y: 15 },
      patrolPos: { x: 16, y: 16 },
      statusNote: '在煤气路灯下沿石板路缓缓踱步',
    },
    midnight: {
      mapId: 'yard',
      pos: { x: 15, y: 24 },
      patrolPos: { x: 19, y: 24 },
      statusNote: '午夜披大衣独行南巷（易被冷不防问出实情）',
    },
    predawn: {
      mapId: 'yard',
      pos: { x: 9, y: 10 },
      statusNote: '凌晨折返窗台后半掩百叶窗避雨',
    },
  },
  ent_cel_judge: {
    dusk: {
      mapId: 'cellar',
      pos: { x: 20, y: 11 },
      patrolPos: { x: 17, y: 12 },
      statusNote: '端坐地库简报桌北侧整理公文包',
    },
    evening: {
      mapId: 'cellar',
      pos: { x: 20, y: 11 },
      patrolPos: { x: 22, y: 14 },
      statusNote: '紧盯会议争论、袖口暗藏录音机',
    },
    midnight: {
      mapId: 'park',
      pos: { x: 20, y: 27 },
      patrolPos: { x: 25, y: 26 },
      fallbackHomePos: { x: 12, y: 10 },
      statusNote: '午夜现身钟楼广场外围暗中向检方递交磁带（可抓现行）',
    },
    predawn: {
      mapId: 'cellar',
      pos: { x: 12, y: 12 },
      patrolPos: { x: 15, y: 13 },
      statusNote: '凌晨潜回地库门廊回放录音片段（可抓现行）',
    },
  },
  ent_cel_phd: {
    dusk: {
      mapId: 'cellar',
      pos: { x: 23, y: 23 },
      patrolPos: { x: 20, y: 23 },
      statusNote: '靠在档案书架旁翻看政治哲学课题申请',
    },
    evening: {
      mapId: 'cellar',
      pos: { x: 21, y: 21 },
      patrolPos: { x: 24, y: 19 },
      statusNote: '在地库来回踱步、摩挲银行入账回执',
    },
    midnight: {
      mapId: 'yard',
      pos: { x: 20, y: 18 },
      patrolPos: { x: 23, y: 21 },
      fallbackHomePos: { x: 26, y: 14 },
      statusNote: '午夜溜出地库在北巷路灯下等候神秘资助方信使',
    },
    predawn: {
      mapId: 'cellar',
      pos: { x: 20, y: 24 },
      statusNote: '凌晨缩回地库角落喝冷掉的苦咖啡',
    },
  },
  ent_cel_astro: {
    dusk: {
      mapId: 'cellar',
      pos: { x: 9, y: 24 },
      patrolPos: { x: 12, y: 24 },
      statusNote: '在地库铸铁火炉旁摊开黄铜星盘推算凶兆',
    },
    evening: {
      mapId: 'cellar',
      pos: { x: 9, y: 24 },
      statusNote: '攥紧星盘情绪激动地向众人推销预言',
    },
    midnight: {
      mapId: 'cellar',
      pos: { x: 11, y: 20 },
      patrolPos: { x: 14, y: 19 },
      statusNote: '午夜对着留声机旁的墙砖喃喃自语记录星象',
    },
    predawn: {
      mapId: 'yard',
      pos: { x: 16, y: 11 },
      patrolPos: { x: 19, y: 13 },
      fallbackHomePos: { x: 9, y: 24 },
      statusNote: '凌晨趁雨势转小登上旧院仰望雾夜星轨',
    },
  },
  ent_cel_streamer: {
    dusk: {
      mapId: 'cellar',
      pos: { x: 26, y: 13 },
      patrolPos: { x: 24, y: 16 },
      statusNote: '举着手机支架在地库开播招揽流量',
    },
    evening: {
      mapId: 'cellar',
      pos: { x: 26, y: 13 },
      statusNote: '正兴高采烈地回复公屏打赏弹幕',
    },
    midnight: {
      mapId: 'park',
      pos: { x: 28, y: 28 },
      patrolPos: { x: 25, y: 30 },
      fallbackHomePos: { x: 26, y: 13 },
      statusNote: '午夜溜至钟楼公园警戒线外偷拍爆炸现场直播',
    },
    predawn: {
      mapId: 'cellar',
      pos: { x: 25, y: 15 },
      statusNote: '凌晨回到地库边充电边翻看后台私信',
    },
  },
  ent_cel_friend: {
    dusk: {
      mapId: 'cellar',
      pos: { x: 14, y: 23 },
      patrolPos: { x: 17, y: 23 },
      statusNote: '倚在红砖柱边晃着纸杯观察众人争执',
    },
    evening: {
      mapId: 'cellar',
      pos: { x: 15, y: 21 },
      patrolPos: { x: 18, y: 21 },
      statusNote: '似笑非笑地听着无名者的路线辩论',
    },
    midnight: {
      mapId: 'park',
      pos: { x: 15, y: 18 },
      patrolPos: { x: 18, y: 16 },
      fallbackHomePos: { x: 18, y: 24 },
      statusNote: '午夜站在公园树影下静静观察雕像警戒线',
    },
    predawn: {
      mapId: 'cellar',
      pos: { x: 12, y: 20 },
      statusNote: '凌晨折返地库准备趁雾色掩护撤往码头',
    },
  },
  ent_park_blogger: {
    dusk: {
      mapId: 'park',
      pos: { x: 16, y: 28 },
      patrolPos: { x: 19, y: 28 },
      statusNote: '在广场外围端着咖啡低声传播传闻',
    },
    evening: {
      mapId: 'park',
      pos: { x: 17, y: 26 },
      patrolPos: { x: 20, y: 26 },
      statusNote: '对着警灯闪烁的雕像残骸指指点点',
    },
    midnight: {
      mapId: 'park',
      pos: { x: 14, y: 22 },
      statusNote: '躲到石拱门廊下避雨继续录播阴谋论',
    },
    predawn: {
      mapId: 'park',
      pos: { x: 16, y: 25 },
      statusNote: '凌晨冻得发抖仍坚守广场收集小道消息',
    },
  },
  ent_harbor_captain: {
    dusk: {
      mapId: 'harbor',
      pos: { x: 29, y: 18 },
      patrolPos: { x: 33, y: 19 },
      statusNote: '提着风灯巡查货船缆绳与栈桥',
    },
    evening: {
      mapId: 'harbor',
      pos: { x: 31, y: 19 },
      patrolPos: { x: 27, y: 21 },
      statusNote: '站在跳板边核对汽水箱与走私货单',
    },
    midnight: {
      mapId: 'park',
      pos: { x: 37, y: 21 },
      patrolPos: { x: 36, y: 24 },
      fallbackHomePos: { x: 34, y: 22 },
      statusNote: '午夜现身钟楼公园下水道闸口外巡查暗渠接应点',
    },
    predawn: {
      mapId: 'harbor',
      pos: { x: 28, y: 20 },
      patrolPos: { x: 32, y: 21 },
      statusNote: '凌晨回到货船甲板准备趁浓雾解缆起航',
    },
  },
  ent_harbor_friend: {
    dusk: {
      mapId: 'harbor',
      pos: { x: 36, y: 30 },
      statusNote: '凭栏望向灰蒙蒙的雾海',
    },
    evening: {
      mapId: 'harbor',
      pos: { x: 36, y: 29 },
      patrolPos: { x: 34, y: 29 },
      statusNote: '端着热茶在货船甲板等待你的摊牌',
    },
    midnight: {
      mapId: 'harbor',
      pos: { x: 39, y: 27 },
      patrolPos: { x: 35, y: 28 },
      statusNote: '午夜站在尾甲板雨雾中默默注视海面',
    },
    predawn: {
      mapId: 'harbor',
      pos: { x: 34, y: 30 },
      statusNote: '凌晨将旧合影重新折回风衣口袋',
    },
  },
};

export const SCHEDULED_NPC_META: ReadonlyArray<{
  entityId: string;
  npcName: string;
  homeMap: MapId;
  scheduleHint: string;
}> = [
  {
    entityId: 'ent_yard_neighbor',
    npcName: '邻居',
    homeMap: 'yard',
    scheduleHint: '午夜独行南巷时防备心最弱，可直接套话',
  },
  {
    entityId: 'ent_cel_judge',
    npcName: '59岁候补法官',
    homeMap: 'cellar',
    scheduleHint: '午夜潜往钟楼公园交接磁带、凌晨回地库门廊回放（两时段均可抓现行）',
  },
  {
    entityId: 'ent_cel_phd',
    npcName: '42岁失业哲学博士',
    homeMap: 'cellar',
    scheduleHint: '午夜会独自溜到旧院北巷等候政党资助方信使',
  },
  {
    entityId: 'ent_cel_astro',
    npcName: '37岁职业占星师',
    homeMap: 'cellar',
    scheduleHint: '凌晨雨势转小时会离开地库前往旧院仰观星象',
  },
  {
    entityId: 'ent_cel_streamer',
    npcName: '13岁游戏主播',
    homeMap: 'cellar',
    scheduleHint: '午夜会偷跑到钟楼公园警戒线外直播爆炸现场',
  },
  {
    entityId: 'ent_cel_friend',
    npcName: '好友',
    homeMap: 'cellar',
    scheduleHint: '午夜会在钟楼公园树影下观察局势，解锁码头后于甲板等候摊牌',
  },
  {
    entityId: 'ent_harbor_captain',
    npcName: '货船船长',
    homeMap: 'harbor',
    scheduleHint: '午夜会现身钟楼公园暗渠闸口巡查，其余时段留守雾海货船',
  },
  {
    entityId: 'ent_park_blogger',
    npcName: '博客主持人 & 牙医',
    homeMap: 'park',
    scheduleHint: '整夜盘踞在钟楼公园警戒线外围与石拱门廊之间',
  },
];

/**
 * Resolve the effective district + grid anchor + patrol target for any scheduled NPC at a given time phase.
 * Guarantees zero softlocks: if an NPC's scheduled cross-district map isn't unlocked yet,
 * they stay in their home map at fallbackHomePos (unless they're coming from harbor to park, which is always valid once park is unlocked).
 */
export function resolveEntityScheduleSlot(
  entityId: string,
  homeMap: MapId,
  phaseId: TimePhaseId,
  unlockedMaps: Set<MapId>
): {
  activeMap: MapId;
  pos?: GridPoint;
  patrolPos?: GridPoint;
  statusNote?: string;
  isVisiting: boolean;
} {
  const sched = ENTITY_SCHEDULES[entityId]?.[phaseId];
  if (!sched) {
    return { activeMap: homeMap, isVisiting: false };
  }

  // If the scheduled destination map is unlocked, migrate there!
  if (unlockedMaps.has(sched.mapId)) {
    return {
      activeMap: sched.mapId,
      pos: sched.pos,
      patrolPos: sched.patrolPos,
      statusNote: sched.statusNote,
      isVisiting: sched.mapId !== homeMap,
    };
  }

  // Destination not unlocked yet: keep NPC safely on homeMap with fallback coordinate
  return {
    activeMap: homeMap,
    pos: sched.fallbackHomePos,
    patrolPos: undefined,
    statusNote: sched.statusNote,
    isVisiting: false,
  };
}

/**
 * Collect all entities physically present on `mapId` at `phaseId`,
 * including cross-district visiting NPCs whose current nocturnal schedule puts them here!
 */
export function getActiveEntitiesForMap(
  mapId: MapId,
  allMaps: Record<MapId, { entities: MapEntityDef[] }>,
  phaseId: TimePhaseId,
  unlockedMaps: Set<MapId>
): Array<{
  def: MapEntityDef;
  homeMap: MapId;
  scheduledPos?: GridPoint;
  patrolPos?: GridPoint;
  scheduleNote?: string;
  isVisiting: boolean;
}> {
  const result: Array<{
    def: MapEntityDef;
    homeMap: MapId;
    scheduledPos?: GridPoint;
    patrolPos?: GridPoint;
    scheduleNote?: string;
    isVisiting: boolean;
  }> = [];

  (Object.keys(allMaps) as MapId[]).forEach((mId) => {
    allMaps[mId].entities.forEach((def) => {
      if (def.kind !== 'npc') {
        if (mId === mapId) {
          result.push({ def, homeMap: mId, isVisiting: false });
        }
        return;
      }

      // Keep ent_yard_friend_phone always at yard (it's a phone booth) and ent_harbor_friend at harbor
      if (def.id === 'ent_yard_friend_phone') {
        if (mId === mapId) {
          result.push({ def, homeMap: mId, isVisiting: false });
        }
        return;
      }

      const resolved = resolveEntityScheduleSlot(def.id, mId, phaseId, unlockedMaps);
      if (resolved.activeMap === mapId) {
        result.push({
          def,
          homeMap: mId,
          scheduledPos: resolved.pos,
          patrolPos: resolved.patrolPos,
          scheduleNote: resolved.statusNote,
          isVisiting: resolved.isVisiting,
        });
      }
    });
  });

  return result;
}

/**
 * Collect ALL non-portal entities across all 4 districts simultaneously for the unified 50x50 open world.
 * Each entity reports its currently active district (`activeMap`) and local schedule coordinates
 * so the renderer can project it onto the unified 50x50 isometric grid.
 */
export function getAllUnifiedWorldEntities(
  allMaps: Record<MapId, { entities: MapEntityDef[] }>,
  phaseId: TimePhaseId,
  unlockedMaps: Set<MapId>
): Array<{
  def: MapEntityDef;
  homeMap: MapId;
  activeMap: MapId;
  scheduledPos?: GridPoint;
  patrolPos?: GridPoint;
  scheduleNote?: string;
  isVisiting: boolean;
}> {
  const result: Array<{
    def: MapEntityDef;
    homeMap: MapId;
    activeMap: MapId;
    scheduledPos?: GridPoint;
    patrolPos?: GridPoint;
    scheduleNote?: string;
    isVisiting: boolean;
  }> = [];

  (Object.keys(allMaps) as MapId[]).forEach((mId) => {
    allMaps[mId].entities.forEach((def) => {
      // On the unified map, district portals are replaced by real walkable corridors & iron gates
      if (def.kind === 'portal') return;

      if (def.kind !== 'npc' || def.id === 'ent_yard_friend_phone') {
        result.push({ def, homeMap: mId, activeMap: mId, isVisiting: false });
        return;
      }

      const resolved = resolveEntityScheduleSlot(def.id, mId, phaseId, unlockedMaps);
      result.push({
        def,
        homeMap: mId,
        activeMap: resolved.activeMap,
        scheduledPos: resolved.pos,
        patrolPos: resolved.patrolPos,
        scheduleNote: resolved.statusNote,
        isVisiting: resolved.isVisiting,
      });
    });
  });

  return result;
}

const DISTRICT_SHORT_NAMES: Record<MapId, string> = {
  yard: '旧院北巷',
  cellar: '无名者地库',
  park: '钟楼公园',
  harbor: '雾海码头',
};

/**
 * Generate a real-time movement bulletin whenever the nocturnal clock crosses into a new phase.
 */
export function buildScheduleMovementBulletin(
  phaseId: TimePhaseId,
  unlockedMaps: Set<MapId>
): string {
  const highlights: string[] = [];
  SCHEDULED_NPC_META.forEach((meta) => {
    const resolved = resolveEntityScheduleSlot(meta.entityId, meta.homeMap, phaseId, unlockedMaps);
    if (resolved.isVisiting) {
      highlights.push(`${meta.npcName}已前往「${DISTRICT_SHORT_NAMES[resolved.activeMap]}」`);
    }
  });
  if (highlights.length === 0) {
    return '各涉案人物均在原驻地内按夜间节律巡行或休整。';
  }
  return `【日程迁徙播报】${highlights.join('；')}。可在底部「人物与日程」中随时追踪全城行踪。`;
}
