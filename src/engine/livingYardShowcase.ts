/**
 * Flagship Living-City Showcase Engine:
 * 1. Rail-bound 1940s vintage trams traveling strictly along verified 'grate' railway tiles
 *    across BOTH arterial corridors (Clocktower Ave N-S x=247/251 & Harbor Ave E-W y=247/251).
 *    Every tick validates upcoming railway tiles & static obstacles, interlocking the central
 *    diamond crossing, keeping headway between trams, gently reversing at termini, and yielding
 *    smoothly with a brass bell when approaching the player (never derailing or clipping walls).
 * 2. Distant umbrella & trenchcoat silhouette pedestrians strolling along Old Yard feeder streets,
 *    Clocktower Ave sidewalks, North Ring & Cross Ave with wet-pavement reflections.
 * 3. Dynamic micro-weather waves & localized ground-hugging mist wisps pooling in alley corners.
 * 4. Time-responsive storefront amber/gold wet-cobble reflections dancing underneath lit shop windows.
 */

import { gridToIso } from './pathfinding';
import type { ProcessedSprite } from './isoSprites';

export type TramAxis = 'ns' | 'ew';

export interface RailQuery {
  getTile: (gx: number, gy: number) => string;
  /** Optional static obstacle check (buildings, walls, solid props); ignores the player. */
  isTileBlocked?: (gx: number, gy: number) => boolean;
  /** Optional continuous circle-vs-collider check in foot-center coords for ambient pedestrians. */
  isCircleBlocked?: (gx: number, gy: number, r: number) => boolean;
}

export type TramMotionPhase = 'cruise' | 'approaching' | 'boarding' | 'departing';

export interface TramPassengerCue {
  id: number;
  role: 'board' | 'alight';
  /** Normalized progress slot inside [0..1] dwell time */
  startFrac: number;
  endFrac: number;
  /** Offset along rail axis from vestibule doorway (tiles) */
  alongOffset: number;
  /** Side of track where the platform/shelter stands (+1 or -1) */
  platformSide: 1 | -1;
  /** Outer curb distance perpendicular to rail centerline (tiles) */
  curbDist: number;
  style: PedestrianStyle;
  coatColor: string;
  umbrellaColor: string;
  alwaysUmbrella: boolean;
  strideOffset: number;
}

export interface LivingTram {
  id: string;
  axis: TramAxis;
  /** Fixed tile coordinate perpendicular to travel: gx for 'ns' (247 | 251), gy for 'ew' (247 | 251) */
  laneCoord: number;
  /** Continuous tile coordinate along the rail axis (gy for 'ns', gx for 'ew') */
  pos: number;
  /** Travel direction along the axis: +1 = south (+Y) or east (+X); -1 = north (-Y) or west (-X) */
  dir: 1 | -1;
  /** Soft preferred turn-around bounds inside the contiguous railway segment */
  minPos: number;
  maxPos: number;
  baseSpeed: number; // tiles/sec
  speed: number;
  yielding: boolean;
  phase: TramMotionPhase;
  /** Brief realistic pause when reversing at a terminus or pausing at a platform */
  dwellTimer: number;
  dwellDuration: number;
  stationCooldown: number;
  approachingStopPos: number | null;
  approachBellFired: boolean;
  departBellFired: boolean;
  bellWaveTimer: number;
  bellWaveDuration: number;
  bellWaveLabel: string;
  boarders: TramPassengerCue[];
  bellCooldown: number;
  yardPassBellCooldown: number;
  swayPhase: number;
  sparkTimer: number;
}

export type PedestrianStyle = 'trenchcoat' | 'umbrella_lady' | 'courier' | 'bowler';

export interface AmbientPedestrian {
  id: string;
  gx: number;
  gy: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  dir: 1 | -1;
  speed: number; // tiles/sec
  pauseTimer: number;
  stridePhase: number;
  style: PedestrianStyle;
  alwaysUmbrella: boolean;
  hasLantern?: boolean;
  coatColor: string;
  umbrellaColor: string;
}

export interface LocalizedMistBank {
  gx: number;
  gy: number;
  rx: number;
  ry: number;
  phase: number;
  driftAmp: number;
  driftSpeed: number;
  strength: number;
}

export interface StreetSteamVent {
  gx: number;
  gy: number;
  phase: number;
  scale: number;
  warm: boolean;
}

export interface LivingYardState {
  trams: LivingTram[];
  pedestrians: AmbientPedestrian[];
  mistBanks: LocalizedMistBank[];
  steamVents: StreetSteamVent[];
}

export function getTramGridPos(tram: LivingTram): { gx: number; gy: number } {
  return tram.axis === 'ns'
    ? { gx: tram.laneCoord, gy: tram.pos }
    : { gx: tram.pos, gy: tram.laneCoord };
}

function isRailTileClear(rail: RailQuery, gx: number, gy: number): boolean {
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  if (rail.getTile(ix, iy) !== 'grate') return false;
  if (rail.isTileBlocked && rail.isTileBlocked(ix, iy)) return false;
  return true;
}

/** Checks that every railway tile strictly from `pos` to `pos + dir * dist` is valid & clear. */
function isRailSegmentClear(
  tram: LivingTram,
  rail: RailQuery,
  startPos: number,
  endPos: number
): boolean {
  const stepDir = endPos >= startPos ? 1 : -1;
  const startTile = Math.floor(startPos + 0.5);
  const endTile = Math.floor(endPos + 0.5);
  for (let t = startTile; ; t += stepDir) {
    const tx = tram.axis === 'ns' ? tram.laneCoord : t;
    const ty = tram.axis === 'ns' ? t : tram.laneCoord;
    if (!isRailTileClear(rail, tx, ty)) {
      return false;
    }
    if (t === endTile) break;
  }
  return true;
}

/** Finds the nearest contiguous safe rail coordinate if a tram somehow starts off-rail. */
function snapTramToContiguousRail(tram: LivingTram, rail: RailQuery): void {
  const curTile = Math.floor(tram.pos + 0.5);
  const cx = tram.axis === 'ns' ? tram.laneCoord : curTile;
  const cy = tram.axis === 'ns' ? curTile : tram.laneCoord;
  if (isRailTileClear(rail, cx, cy)) return;

  for (let delta = 1; delta <= 16; delta++) {
    for (const s of [-1, 1] as const) {
      const cand = curTile + delta * s;
      const tx = tram.axis === 'ns' ? tram.laneCoord : cand;
      const ty = tram.axis === 'ns' ? cand : tram.laneCoord;
      if (isRailTileClear(rail, tx, ty)) {
        tram.pos = cand;
        return;
      }
    }
  }
}

// Known tram platform positions along each arterial track for smooth braking, chime & boarding
interface StationStopSpec {
  pos: number;
  platformSide: 1 | -1;
}

const STATION_STOPS: Record<string, StationStopSpec[]> = {
  'ns:247': [
    { pos: 112, platformSide: -1 },
    { pos: 242, platformSide: -1 },
    { pos: 374, platformSide: -1 },
  ],
  'ns:251': [
    { pos: 112, platformSide: 1 },
    { pos: 242, platformSide: -1 },
    { pos: 374, platformSide: -1 },
  ],
  'ew:247': [
    { pos: 73, platformSide: -1 },
    { pos: 152, platformSide: -1 },
    { pos: 242, platformSide: -1 },
    { pos: 372, platformSide: -1 },
  ],
  'ew:251': [
    { pos: 73, platformSide: -1 },
    { pos: 152, platformSide: -1 },
    { pos: 242, platformSide: -1 },
    { pos: 372, platformSide: -1 },
  ],
};

const BOARDER_COATS = ['#1f2630', '#2b241d', '#242129', '#20292b', '#2c2321'];
const BOARDER_UMBRELLAS = ['#242c36', '#2b2220', '#1e2a2d', '#26232d'];
const BOARDER_STYLES: PedestrianStyle[] = ['trenchcoat', 'umbrella_lady', 'bowler', 'courier'];

function createStationBoarders(seed: number, platformSide: 1 | -1): TramPassengerCue[] {
  const cues: TramPassengerCue[] = [];
  const alightCount = 1 + (Math.abs(Math.floor(seed)) % 2);
  const boardCount = 1 + (Math.abs(Math.floor(seed * 3 + 1)) % 2);
  let cid = 1;
  for (let i = 0; i < alightCount; i++) {
    const h = Math.abs(Math.floor(seed * 7 + i * 13));
    cues.push({
      id: cid++,
      role: 'alight',
      startFrac: 0.08 + i * 0.14,
      endFrac: 0.56 + i * 0.14,
      alongOffset: i === 0 ? -0.35 : 0.48,
      platformSide,
      curbDist: 2.05 + (h % 3) * 0.28,
      style: BOARDER_STYLES[h % BOARDER_STYLES.length],
      coatColor: BOARDER_COATS[h % BOARDER_COATS.length],
      umbrellaColor: BOARDER_UMBRELLAS[(h + 1) % BOARDER_UMBRELLAS.length],
      alwaysUmbrella: h % 2 === 0,
      strideOffset: i * 1.9,
    });
  }
  for (let i = 0; i < boardCount; i++) {
    const h = Math.abs(Math.floor(seed * 11 + i * 17 + 5));
    cues.push({
      id: cid++,
      role: 'board',
      startFrac: 0.22 + i * 0.15,
      endFrac: 0.78 + i * 0.1,
      alongOffset: i === 0 ? 0.52 : -0.45,
      platformSide,
      curbDist: 2.15 + (h % 3) * 0.26,
      style: BOARDER_STYLES[h % BOARDER_STYLES.length],
      coatColor: BOARDER_COATS[h % BOARDER_COATS.length],
      umbrellaColor: BOARDER_UMBRELLAS[h % BOARDER_UMBRELLAS.length],
      alwaysUmbrella: h % 3 === 0,
      strideOffset: i * 2.4 + 0.7,
    });
  }
  return cues;
}

// Central crossroads diamond junction coordinates (shared by N-S and E-W tracks)
const JUNCTION_MIN = 245.2;
const JUNCTION_MAX = 253.8;

function isInsideJunction(pos: number): boolean {
  return pos >= JUNCTION_MIN && pos <= JUNCTION_MAX;
}

export function createLivingYardState(): LivingYardState {
  const trams: LivingTram[] = [
    // Clocktower Ave North-South Line (x=247 southbound, x=251 northbound)
    {
      id: 'tram_ns_sb',
      axis: 'ns',
      laneCoord: 247,
      pos: 112,
      dir: 1,
      minPos: 42,
      maxPos: 458,
      baseSpeed: 3.15,
      speed: 3.15,
      yielding: false,
      phase: 'cruise',
      dwellTimer: 0,
      dwellDuration: 0,
      stationCooldown: 4,
      approachingStopPos: null,
      approachBellFired: false,
      departBellFired: false,
      bellWaveTimer: 0,
      bellWaveDuration: 1.4,
      bellWaveLabel: '',
      boarders: [],
      bellCooldown: 1.5,
      yardPassBellCooldown: 0,
      swayPhase: 0,
      sparkTimer: 0.9,
    },
    {
      id: 'tram_ns_nb_mid',
      axis: 'ns',
      laneCoord: 251,
      pos: 168,
      dir: -1,
      minPos: 42,
      maxPos: 458,
      baseSpeed: 2.85,
      speed: 2.85,
      yielding: false,
      phase: 'cruise',
      dwellTimer: 0,
      dwellDuration: 0,
      stationCooldown: 4,
      approachingStopPos: null,
      approachBellFired: false,
      departBellFired: false,
      bellWaveTimer: 0,
      bellWaveDuration: 1.4,
      bellWaveLabel: '',
      boarders: [],
      bellCooldown: 2.2,
      yardPassBellCooldown: 0,
      swayPhase: 1.8,
      sparkTimer: 1.4,
    },
    {
      id: 'tram_ns_nb_south',
      axis: 'ns',
      laneCoord: 251,
      pos: 304,
      dir: -1,
      minPos: 42,
      maxPos: 458,
      baseSpeed: 2.95,
      speed: 2.95,
      yielding: false,
      phase: 'cruise',
      dwellTimer: 0,
      dwellDuration: 0,
      stationCooldown: 4,
      approachingStopPos: null,
      approachBellFired: false,
      departBellFired: false,
      bellWaveTimer: 0,
      bellWaveDuration: 1.4,
      bellWaveLabel: '',
      boarders: [],
      bellCooldown: 2.6,
      yardPassBellCooldown: 0,
      swayPhase: 0.7,
      sparkTimer: 2.1,
    },
    // Harbor Ave East-West Line (y=247 westbound, y=251 eastbound)
    {
      id: 'tram_ew_wb',
      axis: 'ew',
      laneCoord: 247,
      pos: 196,
      dir: -1,
      minPos: 42,
      maxPos: 374,
      baseSpeed: 3.05,
      speed: 3.05,
      yielding: false,
      phase: 'cruise',
      dwellTimer: 0,
      dwellDuration: 0,
      stationCooldown: 4,
      approachingStopPos: null,
      approachBellFired: false,
      departBellFired: false,
      bellWaveTimer: 0,
      bellWaveDuration: 1.4,
      bellWaveLabel: '',
      boarders: [],
      bellCooldown: 2.0,
      yardPassBellCooldown: 0,
      swayPhase: 2.4,
      sparkTimer: 1.1,
    },
    {
      id: 'tram_ew_eb',
      axis: 'ew',
      laneCoord: 251,
      pos: 304,
      dir: 1,
      minPos: 42,
      maxPos: 374,
      baseSpeed: 2.9,
      speed: 2.9,
      yielding: false,
      phase: 'cruise',
      dwellTimer: 0,
      dwellDuration: 0,
      stationCooldown: 4,
      approachingStopPos: null,
      approachBellFired: false,
      departBellFired: false,
      bellWaveTimer: 0,
      bellWaveDuration: 1.4,
      bellWaveLabel: '',
      boarders: [],
      bellCooldown: 2.5,
      yardPassBellCooldown: 0,
      swayPhase: 3.2,
      sparkTimer: 1.7,
    },
  ];

  const pedestrians: AmbientPedestrian[] = [
    // East feeder street right outside Old Yard North Alley (immediately noticeable!)
    {
      id: 'ped_yard_f1',
      gx: 232,
      gy: 139.2,
      x0: 229,
      y0: 139.2,
      x1: 244.5,
      y1: 139.2,
      dir: 1,
      speed: 0.92,
      pauseTimer: 0,
      stridePhase: 0.4,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#1f2630',
      umbrellaColor: '#252c36',
    },
    {
      id: 'ped_yard_f2',
      gx: 241,
      gy: 143.8,
      x0: 229.5,
      y0: 143.8,
      x1: 245,
      y1: 143.8,
      dir: -1,
      speed: 0.84,
      pauseTimer: 0.6,
      stridePhase: 1.9,
      style: 'trenchcoat',
      alwaysUmbrella: false,
      coatColor: '#2a2621',
      umbrellaColor: '#1e242c',
    },
    // Quiet north-yard lane edge passersby
    {
      id: 'ped_yard_n1',
      gx: 214,
      gy: 121.2,
      x0: 196,
      y0: 121.2,
      x1: 236,
      y1: 121.2,
      dir: 1,
      speed: 0.78,
      pauseTimer: 0,
      stridePhase: 2.5,
      style: 'bowler',
      alwaysUmbrella: false,
      coatColor: '#232429',
      umbrellaColor: '#1f2830',
    },
    {
      id: 'ped_yard_n2',
      gx: 213.4,
      gy: 164,
      x0: 213.4,
      y0: 159.5,
      x1: 213.4,
      y1: 173.5,
      dir: -1,
      speed: 0.88,
      pauseTimer: 0.4,
      stridePhase: 1.1,
      style: 'courier',
      alwaysUmbrella: false,
      coatColor: '#2b251e',
      umbrellaColor: '#242930',
    },
    // Clocktower Ave West Sidewalk (x = 246.1, clear of curb furniture at x = 244/245 and rail at x = 247)
    {
      id: 'ped_ct_w1',
      gx: 246.1,
      gy: 126,
      x0: 246.1,
      y0: 96,
      x1: 246.1,
      y1: 158,
      dir: 1,
      speed: 1.02,
      pauseTimer: 0,
      stridePhase: 0.8,
      style: 'trenchcoat',
      alwaysUmbrella: true,
      coatColor: '#222831',
      umbrellaColor: '#2b2220',
    },
    {
      id: 'ped_ct_w2',
      gx: 246.1,
      gy: 172,
      x0: 246.1,
      y0: 146,
      x1: 246.1,
      y1: 214,
      dir: -1,
      speed: 0.94,
      pauseTimer: 0.3,
      stridePhase: 3.1,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#252126',
      umbrellaColor: '#1f2b2e',
    },
    // Clocktower Ave East Sidewalk (x = 253.2, clear of gaslamps at x = 254)
    {
      id: 'ped_ct_e1',
      gx: 253.2,
      gy: 118,
      x0: 253.2,
      y0: 92,
      x1: 253.2,
      y1: 162,
      dir: 1,
      speed: 0.98,
      pauseTimer: 0.5,
      stridePhase: 2.2,
      style: 'bowler',
      alwaysUmbrella: false,
      coatColor: '#20262b',
      umbrellaColor: '#252c36',
    },
    {
      id: 'ped_ct_e2',
      gx: 253.2,
      gy: 184,
      x0: 253.2,
      y0: 148,
      x1: 253.2,
      y1: 216,
      dir: -1,
      speed: 1.05,
      pauseTimer: 0,
      stridePhase: 4.0,
      style: 'courier',
      alwaysUmbrella: false,
      coatColor: '#29221d',
      umbrellaColor: '#20262e',
    },
    // North Ring Boulevard (y = 108.8 & y = 115.5, clear of corner lamp at y = 114)
    {
      id: 'ped_nr_1',
      gx: 202,
      gy: 108.8,
      x0: 176,
      y0: 108.8,
      x1: 242,
      y1: 108.8,
      dir: 1,
      speed: 0.92,
      pauseTimer: 0,
      stridePhase: 1.6,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#262328',
      umbrellaColor: '#2d2324',
    },
    {
      id: 'ped_nr_2',
      gx: 238,
      gy: 115.5,
      x0: 194,
      y0: 115.5,
      x1: 266,
      y1: 115.5,
      dir: -1,
      speed: 0.86,
      pauseTimer: 0.9,
      stridePhase: 0.2,
      style: 'trenchcoat',
      alwaysUmbrella: false,
      coatColor: '#1f2329',
      umbrellaColor: '#242b33',
    },
    // Cross Avenue South of Yard (y = 174.6 & y = 178.4)
    {
      id: 'ped_ca_1',
      gx: 204,
      gy: 174.6,
      x0: 178,
      y0: 174.6,
      x1: 242,
      y1: 174.6,
      dir: 1,
      speed: 0.9,
      pauseTimer: 0,
      stridePhase: 2.9,
      style: 'bowler',
      alwaysUmbrella: false,
      coatColor: '#23272c',
      umbrellaColor: '#1c242b',
    },
    {
      id: 'ped_ca_2',
      gx: 230,
      gy: 178.4,
      x0: 184,
      y0: 178.4,
      x1: 242,
      y1: 178.4,
      dir: -1,
      speed: 0.96,
      pauseTimer: 0.7,
      stridePhase: 1.4,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#25262c',
      umbrellaColor: '#243133',
    },
    // Clocktower Ave South (Grand Central Crossroads down past Park)
    {
      id: 'ped_cts_w1',
      gx: 246.1,
      gy: 274,
      x0: 246.1,
      y0: 256,
      x1: 246.1,
      y1: 318,
      dir: 1,
      speed: 0.94,
      pauseTimer: 0,
      stridePhase: 0.9,
      style: 'trenchcoat',
      alwaysUmbrella: true,
      hasLantern: true,
      coatColor: '#21262f',
      umbrellaColor: '#242b35',
    },
    {
      id: 'ped_cts_e1',
      gx: 253.2,
      gy: 332,
      x0: 253.2,
      y0: 288,
      x1: 253.2,
      y1: 370,
      dir: -1,
      speed: 0.89,
      pauseTimer: 0.4,
      stridePhase: 2.3,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#262127',
      umbrellaColor: '#2d2224',
    },
    {
      id: 'ped_cts_w2',
      gx: 246.1,
      gy: 382,
      x0: 246.1,
      y0: 342,
      x1: 246.1,
      y1: 416,
      dir: 1,
      speed: 0.85,
      pauseTimer: 0.7,
      stridePhase: 3.4,
      style: 'bowler',
      alwaysUmbrella: false,
      coatColor: '#23272c',
      umbrellaColor: '#1f2830',
    },
    // Harbor Ave E-W West & Central Sidewalks (y = 246.0 & y = 253.2, clear of rails at 247/251)
    {
      id: 'ped_hw_1',
      gx: 132,
      gy: 246.0,
      x0: 92,
      y0: 246.0,
      x1: 176,
      y1: 246.0,
      dir: 1,
      speed: 0.96,
      pauseTimer: 0,
      stridePhase: 1.2,
      style: 'courier',
      alwaysUmbrella: false,
      coatColor: '#2a241e',
      umbrellaColor: '#242930',
    },
    {
      id: 'ped_hw_2',
      gx: 192,
      gy: 253.2,
      x0: 158,
      y0: 253.2,
      x1: 238,
      y1: 253.2,
      dir: -1,
      speed: 0.88,
      pauseTimer: 0.5,
      stridePhase: 2.7,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      hasLantern: true,
      coatColor: '#242129',
      umbrellaColor: '#1f2d2e',
    },
    // Harbor Ave E-W East toward Deepwater Pier
    {
      id: 'ped_he_1',
      gx: 286,
      gy: 246.0,
      x0: 258,
      y0: 246.0,
      x1: 326,
      y1: 246.0,
      dir: 1,
      speed: 0.91,
      pauseTimer: 0.2,
      stridePhase: 0.6,
      style: 'trenchcoat',
      alwaysUmbrella: true,
      hasLantern: true,
      coatColor: '#1f252e',
      umbrellaColor: '#272420',
    },
    {
      id: 'ped_he_2',
      gx: 344,
      gy: 253.2,
      x0: 312,
      y0: 253.2,
      x1: 368,
      y1: 253.2,
      dir: -1,
      speed: 0.86,
      pauseTimer: 0.8,
      stridePhase: 3.8,
      style: 'bowler',
      alwaysUmbrella: false,
      coatColor: '#22262b',
      umbrellaColor: '#252c36',
    },
    // Harbor Waterfront & Park Promenade Passersby
    {
      id: 'ped_harbor_quay',
      gx: 378,
      gy: 274,
      x0: 378,
      y0: 262,
      x1: 378,
      y1: 294,
      dir: 1,
      speed: 0.78,
      pauseTimer: 0.5,
      stridePhase: 1.9,
      style: 'trenchcoat',
      alwaysUmbrella: true,
      hasLantern: true,
      coatColor: '#1d242d',
      umbrellaColor: '#262d36',
    },
  ];

  // Localized low-lying mist ribbons hugging Old Yard, Crossroads, Park, Cellar & Harbor waterfront
  const mistBanks: LocalizedMistBank[] = [
    { gx: 206, gy: 132, rx: 165, ry: 68, phase: 0.2, driftAmp: 46, driftSpeed: 0.17, strength: 0.78 },
    { gx: 222, gy: 146, rx: 150, ry: 62, phase: 1.7, driftAmp: 54, driftSpeed: 0.14, strength: 0.85 },
    { gx: 236, gy: 140, rx: 175, ry: 72, phase: 3.1, driftAmp: 62, driftSpeed: 0.19, strength: 0.92 },
    { gx: 249, gy: 126, rx: 190, ry: 78, phase: 0.9, driftAmp: 58, driftSpeed: 0.15, strength: 0.76 },
    { gx: 249, gy: 164, rx: 195, ry: 82, phase: 2.4, driftAmp: 52, driftSpeed: 0.16, strength: 0.78 },
    { gx: 214, gy: 114, rx: 180, ry: 70, phase: 4.3, driftAmp: 48, driftSpeed: 0.13, strength: 0.72 },
    { gx: 214, gy: 176, rx: 175, ry: 66, phase: 5.1, driftAmp: 50, driftSpeed: 0.18, strength: 0.74 },
    { gx: 201, gy: 152, rx: 155, ry: 64, phase: 1.1, driftAmp: 44, driftSpeed: 0.15, strength: 0.8 },
    // Grand Central Crossroads & Clocktower Ave South
    { gx: 249, gy: 249, rx: 220, ry: 90, phase: 2.2, driftAmp: 64, driftSpeed: 0.13, strength: 0.82 },
    { gx: 249, gy: 320, rx: 190, ry: 78, phase: 4.8, driftAmp: 52, driftSpeed: 0.15, strength: 0.72 },
    // Harbor Ave West & Cellar Approach
    { gx: 152, gy: 249, rx: 185, ry: 74, phase: 3.7, driftAmp: 50, driftSpeed: 0.14, strength: 0.76 },
    { gx: 76, gy: 266, rx: 175, ry: 72, phase: 0.5, driftAmp: 44, driftSpeed: 0.12, strength: 0.84 },
    // Park Gardens & Pondside Mist
    { gx: 288, gy: 284, rx: 215, ry: 88, phase: 1.4, driftAmp: 58, driftSpeed: 0.13, strength: 0.88 },
    { gx: 306, gy: 274, rx: 180, ry: 72, phase: 3.9, driftAmp: 48, driftSpeed: 0.15, strength: 0.78 },
    // Deepwater Harbor Piers & Seafront Mist
    { gx: 374, gy: 264, rx: 230, ry: 96, phase: 0.8, driftAmp: 74, driftSpeed: 0.18, strength: 0.96 },
    { gx: 404, gy: 278, rx: 250, ry: 102, phase: 2.9, driftAmp: 82, driftSpeed: 0.16, strength: 1.0 },
    { gx: 396, gy: 246, rx: 220, ry: 90, phase: 5.3, driftAmp: 68, driftSpeed: 0.14, strength: 0.92 },
  ];

  // Subtle cold-night street-grate & boiler steam vents breathing across major corners
  const steamVents: StreetSteamVent[] = [
    { gx: 234, gy: 138, phase: 0.3, scale: 1.0, warm: true },
    { gx: 245, gy: 141, phase: 2.1, scale: 0.92, warm: false },
    { gx: 245, gy: 244, phase: 1.4, scale: 1.15, warm: true },
    { gx: 254, gy: 254, phase: 3.6, scale: 1.05, warm: false },
    { gx: 152, gy: 245, phase: 4.5, scale: 0.95, warm: false },
    { gx: 245, gy: 372, phase: 2.8, scale: 1.0, warm: true },
    { gx: 372, gy: 245, phase: 0.9, scale: 1.12, warm: false },
    { gx: 386, gy: 268, phase: 5.1, scale: 1.22, warm: false },
    { gx: 276, gy: 264, phase: 1.8, scale: 0.92, warm: true },
    { gx: 212, gy: 154, phase: 3.2, scale: 0.88, warm: true },
  ];

  return { trams, pedestrians, mistBanks, steamVents };
}

/**
 * Gentle micro-weather wave oscillating over time (drizzle <-> steady rain <-> brief squall),
 * layered lightly on top of the nocturnal clock phase so weather breathes naturally.
 */
export function computeMicroWeatherMod(
  nowMs: number,
  baseRain: number,
  baseFog: number
): { rain: number; fog: number } {
  const t = nowMs * 0.001;
  const rainWave = Math.sin(t * 0.085) * 0.13 + Math.sin(t * 0.031 + 1.4) * 0.07;
  const fogWave = Math.sin(t * 0.052 + 0.8) * 0.14 + Math.cos(t * 0.024) * 0.06;
  return {
    rain: Math.max(0.1, Math.min(1, baseRain + rainWave)),
    fog: Math.max(0.12, Math.min(1, baseFog + fogWave)),
  };
}

export function stepLivingYardState(
  state: LivingYardState,
  dt: number,
  playerX: number,
  playerY: number,
  rainIntensity: number,
  railQuery?: RailQuery,
  onTramBell?: (proximity: number) => void
): void {
  const clampedDt = Math.min(dt, 0.08);

  // 1. Update all arterial rail-bound trams (N-S & E-W corridors)
  for (const tram of state.trams) {
    tram.bellCooldown = Math.max(0, tram.bellCooldown - clampedDt);
    tram.yardPassBellCooldown = Math.max(0, tram.yardPassBellCooldown - clampedDt);
    tram.stationCooldown = Math.max(0, tram.stationCooldown - clampedDt);
    tram.bellWaveTimer = Math.max(0, tram.bellWaveTimer - clampedDt);

    if (railQuery) {
      snapTramToContiguousRail(tram, railQuery);
    }

    const { gx, gy } = getTramGridPos(tram);
    const distToPlayer = Math.hypot(playerX - (gx + 0.5), playerY - (gy + 0.5));

    if (tram.dwellTimer > 0) {
      tram.dwellTimer -= clampedDt;
      tram.speed *= Math.max(0, 1 - clampedDt * 8);
      // Departure warning bell right before doors close and tram pulls out
      if (
        tram.phase === 'boarding' &&
        !tram.departBellFired &&
        tram.dwellTimer <= 0.52
      ) {
        tram.departBellFired = true;
        tram.bellWaveDuration = 1.25;
        tram.bellWaveTimer = 1.25;
        tram.bellWaveLabel = '叮叮—— 发车';
        if (distToPlayer < 30) {
          onTramBell?.(Math.max(0.18, (1 - distToPlayer / 34) * 0.58));
        }
      }
      if (tram.dwellTimer <= 0) {
        tram.dwellTimer = 0;
        tram.boarders = [];
        tram.approachingStopPos = null;
        tram.approachBellFired = false;
        tram.departBellFired = false;
        tram.phase = tram.phase === 'boarding' ? 'departing' : 'cruise';
      }
      continue;
    }

    const perpDistToPlayer =
      tram.axis === 'ns'
        ? Math.abs(playerX - (tram.laneCoord + 0.5))
        : Math.abs(playerY - (tram.laneCoord + 0.5));
    const aheadToPlayer =
      tram.axis === 'ns'
        ? (playerY - (tram.pos + 0.5)) * tram.dir
        : (playerX - (tram.pos + 0.5)) * tram.dir;

    // A. Yield gracefully to the player if near the rails ahead
    const yieldForPlayer = perpDistToPlayer < 2.85 && aheadToPlayer > -1.2 && aheadToPlayer < 6.8;

    // B. Same-lane headway check (never clip through another tram on the same track)
    let yieldForTram = false;
    for (const other of state.trams) {
      if (other.id === tram.id) continue;
      if (other.axis === tram.axis && other.laneCoord === tram.laneCoord) {
        const aheadGap = (other.pos - tram.pos) * tram.dir;
        if (aheadGap > 0 && aheadGap < 7.5) {
          yieldForTram = true;
          break;
        }
      }
      // C. Central diamond junction interlocking (wait outside 245..254 if a perpendicular tram is inside)
      if (other.axis !== tram.axis && isInsideJunction(other.pos) && !isInsideJunction(tram.pos)) {
        const distToJunction =
          tram.dir === 1 ? JUNCTION_MIN - tram.pos : tram.pos - JUNCTION_MAX;
        if (distToJunction > -0.5 && distToJunction < 4.5) {
          yieldForTram = true;
          break;
        }
      }
    }

    // D. Terminus turnaround / strict 'grate' railway & obstacle lookahead
    const lookAheadDist = 2.6;
    const lookAheadPos = tram.pos + tram.dir * lookAheadDist;
    const hitSoftBound =
      (tram.dir === 1 && tram.pos >= tram.maxPos) ||
      (tram.dir === -1 && tram.pos <= tram.minPos);
    const railBlockedAhead =
      railQuery !== undefined &&
      !isRailSegmentClear(tram, railQuery, tram.pos, lookAheadPos);

    if (hitSoftBound || railBlockedAhead) {
      tram.speed = 0;
      tram.boarders = [];
      tram.approachingStopPos = null;
      tram.approachBellFired = false;
      tram.departBellFired = false;
      const pairedLane = tram.laneCoord === 247 ? 251 : tram.laneCoord === 251 ? 247 : tram.laneCoord;
      const destX = tram.axis === 'ns' ? pairedLane : tram.pos;
      const destY = tram.axis === 'ns' ? tram.pos : pairedLane;
      const pairedTileClear =
        pairedLane !== tram.laneCoord &&
        (!railQuery || isRailTileClear(railQuery, destX, destY));
      const pairedHasTram =
        pairedLane !== tram.laneCoord &&
        state.trams.some(
          (other) =>
            other.id !== tram.id &&
            other.axis === tram.axis &&
            other.laneCoord === pairedLane &&
            Math.abs(other.pos - tram.pos) < 8.0
        );

      if (hitSoftBound && pairedTileClear) {
        if (pairedHasTram) {
          tram.dwellTimer = 0.8;
          tram.dwellDuration = 0.8;
          tram.phase = 'cruise';
          tram.yielding = true;
          continue;
        }
        // Standard double-track terminus crossover: keep southbound/northbound and westbound/eastbound flowing
        tram.laneCoord = pairedLane;
      }
      tram.dir = tram.dir === 1 ? -1 : 1;
      tram.dwellTimer = 1.6;
      tram.dwellDuration = 1.6;
      tram.phase = 'cruise';
      tram.yielding = false;
      continue;
    }

    // E. Smooth approach deceleration, arrival chime & animated passenger boarding/alighting at stations
    const stops = STATION_STOPS[`${tram.axis}:${tram.laneCoord}`];
    let stationBrakeTarget: number | null = null;
    if (stops && tram.stationCooldown <= 0 && !yieldForPlayer && !yieldForTram) {
      let nearestStop: StationStopSpec | null = null;
      let nearestAhead = Infinity;
      for (const stop of stops) {
        const ahead = (stop.pos - tram.pos) * tram.dir;
        if (ahead >= -0.35 && ahead <= 10.5 && ahead < nearestAhead) {
          nearestAhead = ahead;
          nearestStop = stop;
        }
      }
      if (nearestStop) {
        if (nearestAhead <= 0.45) {
          tram.pos = nearestStop.pos;
          tram.speed = 0;
          tram.phase = 'boarding';
          tram.dwellDuration = 3.8;
          tram.dwellTimer = 3.8;
          tram.stationCooldown = 14;
          tram.approachingStopPos = null;
          tram.approachBellFired = false;
          tram.departBellFired = false;
          tram.bellWaveDuration = 1.65;
          tram.bellWaveTimer = 1.65;
          tram.bellWaveLabel = '叮—— 到站停靠';
          tram.boarders = createStationBoarders(
            nearestStop.pos + tram.laneCoord + tram.swayPhase * 3,
            nearestStop.platformSide
          );
          if (distToPlayer < 34) {
            onTramBell?.(Math.max(0.22, (1 - distToPlayer / 38) * 0.72));
          }
          continue;
        }
        // Gradual square-root braking curve approaching the station shelter
        tram.phase = 'approaching';
        tram.approachingStopPos = nearestStop.pos;
        const frac = Math.max(0, Math.min(1, nearestAhead / 10.5));
        stationBrakeTarget = Math.max(0.55, tram.baseSpeed * Math.sqrt(frac));
        if (!tram.approachBellFired && nearestAhead <= 5.4 && nearestAhead >= 3.2) {
          tram.approachBellFired = true;
          tram.bellWaveDuration = 1.3;
          tram.bellWaveTimer = 1.3;
          tram.bellWaveLabel = '进站减速';
          if (distToPlayer < 32) {
            onTramBell?.(Math.max(0.16, (1 - distToPlayer / 36) * 0.48));
          }
        }
      } else if (tram.phase === 'approaching') {
        tram.phase = 'cruise';
        tram.approachingStopPos = null;
      }
    } else if (tram.phase === 'departing' && tram.speed >= tram.baseSpeed * 0.9) {
      tram.phase = 'cruise';
    }

    tram.yielding = yieldForPlayer || yieldForTram;
    const baseTarget =
      stationBrakeTarget !== null ? stationBrakeTarget : tram.baseSpeed;
    const targetSpeed = yieldForPlayer
      ? aheadToPlayer < 3.6
        ? 0
        : Math.min(baseTarget, tram.baseSpeed * 0.28)
      : yieldForTram
      ? 0
      : baseTarget;
    const accel = tram.yielding
      ? 4.4
      : stationBrakeTarget !== null
      ? 3.2
      : tram.phase === 'departing'
      ? 1.35
      : 1.7;
    tram.speed += (targetSpeed - tram.speed) * Math.min(1, clampedDt * accel);

    // Compute proposed next position and strictly refuse to move off valid railway tiles
    const nextPos = tram.pos + tram.dir * tram.speed * clampedDt;
    const clampedNext = Math.max(tram.minPos, Math.min(tram.maxPos, nextPos));
    const canAdvance =
      !railQuery || isRailSegmentClear(tram, railQuery, tram.pos, clampedNext);

    if (canAdvance) {
      tram.pos = clampedNext;
    } else {
      // Emergency stop strictly on the last verified rail tile & reverse direction
      tram.speed = 0;
      tram.dir = tram.dir === 1 ? -1 : 1;
      tram.dwellTimer = 1.4;
      tram.dwellDuration = 1.4;
      tram.boarders = [];
      tram.phase = 'cruise';
    }

    if (tram.speed > 0.2) {
      tram.swayPhase += clampedDt * (2.6 + tram.speed * 0.6);
      tram.sparkTimer -= clampedDt;
    }

    // Ring brass tram bell gently when yielding for player nearby
    if (yieldForPlayer && tram.bellCooldown <= 0 && distToPlayer < 12) {
      tram.bellCooldown = 6.5;
      tram.bellWaveDuration = 1.15;
      tram.bellWaveTimer = 1.15;
      tram.bellWaveLabel = '叮—— 请避让';
      onTramBell?.(Math.max(0.25, 1 - distToPlayer / 16));
    } else if (
      tram.axis === 'ns' &&
      tram.yardPassBellCooldown <= 0 &&
      Math.abs(tram.pos - 141) < 1.2 &&
      distToPlayer < 26
    ) {
      tram.yardPassBellCooldown = 14;
      onTramBell?.(Math.max(0.2, (1 - distToPlayer / 28) * 0.68));
    }
  }

  // 2. Update distant umbrella & trenchcoat silhouette pedestrians (obstacle-aware turnaround)
  const rainHurry = 0.88 + rainIntensity * 0.32;
  for (const ped of state.pedestrians) {
    if (ped.pauseTimer > 0) {
      ped.pauseTimer -= clampedDt;
      continue;
    }
    const tx = ped.dir === 1 ? ped.x1 : ped.x0;
    const ty = ped.dir === 1 ? ped.y1 : ped.y0;
    const vx = tx - ped.gx;
    const vy = ty - ped.gy;
    const dist = Math.hypot(vx, vy);
    const step = ped.speed * rainHurry * clampedDt;
    if (dist <= step + 0.05) {
      ped.gx = tx;
      ped.gy = ty;
      ped.dir = ped.dir === 1 ? -1 : 1;
      ped.pauseTimer = 0.9 + ((ped.stridePhase * 1.37) % 1.8);
    } else {
      const nx = ped.gx + (vx / dist) * step;
      const ny = ped.gy + (vy / dist) * step;
      const blocked = railQuery?.isCircleBlocked
        ? railQuery.isCircleBlocked(nx, ny, 0.22)
        : railQuery?.isTileBlocked
        ? railQuery.isTileBlocked(Math.floor(nx), Math.floor(ny))
        : false;
      if (blocked) {
        ped.dir = ped.dir === 1 ? -1 : 1;
        ped.pauseTimer = 0.8;
      } else {
        ped.gx = nx;
        ped.gy = ny;
        ped.stridePhase += clampedDt * (4.2 + rainIntensity * 1.4);
      }
    }
  }
}

/**
 * Draw a living 1940s vintage woodcut tram gliding strictly along verified N-S or E-W steel rails,
 * anchored by its bogie wheel centerline, with aligned contact shadow, headlight cone & pantograph spark.
 */
export function drawLivingTram(
  ctx: CanvasRenderingContext2D,
  tram: LivingTram,
  sprite: ProcessedSprite | null,
  now: number,
  lampGlow: number,
  rainIntensity: number
): void {
  const { gx, gy } = getTramGridPos(tram);
  const p = gridToIso(gx + 0.5, gy + 0.5);
  const moveFactor = Math.min(1, tram.speed / tram.baseSpeed);
  const bobY = Math.sin(tram.swayPhase * 2) * 0.8 * moveFactor;
  const tilt = Math.sin(tram.swayPhase) * 0.005 * moveFactor;
  const isEW = tram.axis === 'ew';
  const targetW = 212;
  const drawH = sprite ? (sprite.height / sprite.width) * targetW : 230;
  // Bogie wheel centerline sits at normalized (0.51, 0.765) inside the tightly cropped prop_tram_car sprite
  const anchorU = 0.51;
  const anchorV = 0.765;

  // Exact 2:1 isometric rail travel vector & shadow rotation angle
  // N-S (+Y): down-left (-1, +0.5), slope angle -0.4636 rad
  // E-W (+X): down-right (+1, +0.5), slope angle +0.4636 rad
  const railDirX = isEW ? (tram.dir === 1 ? 1 : -1) : tram.dir === 1 ? -1 : 1;
  const railDirY = tram.dir === 1 ? 0.5 : -0.5;
  const railAngle = isEW ? 0.4636 : -0.4636;

  ctx.save();
  // Grounded elongated tram undercarriage contact shadow strictly parallel to the steel rails
  ctx.fillStyle = 'rgba(6, 9, 14, 0.56)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 4, 82, 20, railAngle, 0, Math.PI * 2);
  ctx.fill();

  // Headlight anchor matches the active front/rear vestibule end along the aligned sprite
  // For N-S (unflipped): front nose is (0.15, 0.78), rear end is (0.83, 0.56)
  // For E-W (mirrored horizontally): front-right nose mirrors (0.15 -> 0.85, 0.78), rear-left mirrors (0.83 -> 0.17, 0.56)
  const localHeadU = tram.dir === 1 ? 0.15 : 0.83;
  const localHeadV = tram.dir === 1 ? 0.78 : 0.56;
  const headX = p.x + (isEW ? -(localHeadU - anchorU) : localHeadU - anchorU) * targetW;
  const headY = p.y + (localHeadV - anchorV) * drawH + bobY;
  const beamLen = 185;
  const beamEndX = headX + railDirX * beamLen;
  const beamEndY = headY + railDirY * beamLen;

  // Authentic 1940s dynamo voltage dip / braking flicker as tram decelerates into a station
  const isApproaching = tram.phase === 'approaching';
  const isBoardingEarly = tram.phase === 'boarding' && tram.dwellTimer > 0;
  const arrivalFlicker = isApproaching
    ? 0.72 + Math.sin(now * 0.022 + tram.swayPhase) * 0.16 + Math.sin(now * 0.053) * 0.12
    : isBoardingEarly
    ? 0.9 + Math.sin(now * 0.0085 + tram.swayPhase) * 0.1
    : 1;

  // Amber headlight beam cone sweeping straight down the tracks across wet cobblestones
  if (lampGlow > 0.12 || isApproaching) {
    const beamStrength = Math.max(lampGlow, isApproaching ? 0.36 : 0) * arrivalFlicker;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const coneGrad = ctx.createLinearGradient(headX, headY, beamEndX, beamEndY);
    coneGrad.addColorStop(0, `rgba(255, 224, 148, ${(0.36 * beamStrength).toFixed(3)})`);
    coneGrad.addColorStop(0.55, `rgba(246, 194, 104, ${(0.15 * beamStrength).toFixed(3)})`);
    coneGrad.addColorStop(1, 'rgba(240, 178, 88, 0)');
    // Perpendicular spread to the 2:1 isometric rail vector
    const spreadX = isApproaching ? 20 : 16;
    const spreadY = isEW ? (isApproaching ? -38 : -32) : isApproaching ? 38 : 32;
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(headX - 3, headY - 5);
    ctx.lineTo(beamEndX + spreadX, beamEndY + spreadY);
    ctx.lineTo(beamEndX - spreadX, beamEndY - spreadY);
    ctx.lineTo(headX + 3, headY + 5);
    ctx.closePath();
    ctx.fill();

    // Twin gleaming amber specular highlights running along the wet steel railheads ahead of the nose
    if (isApproaching || isBoardingEarly) {
      const railGlintLen = isApproaching ? 128 : 88;
      const glintAlpha = (isApproaching ? 0.34 : 0.24) * beamStrength;
      const perpX = isEW ? 3.5 : 3.5;
      const perpY = isEW ? -7 : 7;
      for (const s of [-1, 1] as const) {
        const sx0 = p.x + railDirX * 26 + perpX * s;
        const sy0 = p.y + railDirY * 26 + perpY * s;
        const sx1 = sx0 + railDirX * railGlintLen;
        const sy1 = sy0 + railDirY * railGlintLen;
        const rg = ctx.createLinearGradient(sx0, sy0, sx1, sy1);
        rg.addColorStop(0, `rgba(255, 224, 146, ${glintAlpha.toFixed(3)})`);
        rg.addColorStop(1, 'rgba(255, 200, 102, 0)');
        ctx.strokeStyle = rg;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(sx1, sy1);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Soft warm cabin window reflection cast onto the wet street beside the tram
  // Brightens warmly while stopped at a station with boarding doors open
  const isBoarding = tram.phase === 'boarding' && tram.dwellTimer > 0;
  if (lampGlow > 0.12 || isBoarding) {
    const doorBoost = isBoarding ? 0.16 : 0;
    const winRefGrad = ctx.createRadialGradient(p.x, p.y + 8, 6, p.x, p.y + 8, isBoarding ? 108 : 92);
    winRefGrad.addColorStop(0, `rgba(248, 198, 102, ${Math.min(0.42, 0.22 * lampGlow + doorBoost).toFixed(3)})`);
    winRefGrad.addColorStop(1, 'rgba(232, 162, 68, 0)');
    ctx.fillStyle = winRefGrad;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 8, isBoarding ? 108 : 92, isBoarding ? 35 : 30, railAngle, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated boarding & alighting passengers behind the tram when on the far platform side
  const renderBoarders = (frontSide: boolean) => {
    if (!isBoarding || tram.boarders.length === 0 || tram.dwellDuration <= 0) return;
    const dwellFrac = Math.max(0, Math.min(1, 1 - tram.dwellTimer / tram.dwellDuration));
    for (const cue of tram.boarders) {
      const drawsInFront = cue.platformSide > 0;
      if (drawsInFront !== frontSide) continue;
      if (dwellFrac < cue.startFrac || dwellFrac > cue.endFrac) continue;
      const localT = (dwellFrac - cue.startFrac) / Math.max(0.01, cue.endFrac - cue.startFrac);
      const easedT = localT < 0.5 ? 2 * localT * localT : 1 - Math.pow(-2 * localT + 2, 2) / 2;
      const doorDist = 0.85;
      const perpDist =
        cue.role === 'alight'
          ? doorDist + (cue.curbDist - doorDist) * easedT
          : cue.curbDist + (doorDist - cue.curbDist) * easedT;
      const pgx =
        tram.axis === 'ns'
          ? tram.laneCoord + 0.5 + cue.platformSide * perpDist
          : tram.pos + 0.5 + cue.alongOffset;
      const pgy =
        tram.axis === 'ns'
          ? tram.pos + 0.5 + cue.alongOffset
          : tram.laneCoord + 0.5 + cue.platformSide * perpDist;
      const fadeAlpha =
        cue.role === 'alight'
          ? Math.min(1, localT / 0.16) * (localT > 0.82 ? Math.max(0, 1 - (localT - 0.82) / 0.18) : 1)
          : Math.min(1, localT / 0.18) * (localT > 0.84 ? Math.max(0, 1 - (localT - 0.84) / 0.16) : 1);
      if (fadeAlpha <= 0.04) continue;
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      drawAmbientPedestrian(
        ctx,
        {
          id: `${tram.id}_b${cue.id}`,
          gx: pgx,
          gy: pgy,
          x0: pgx,
          y0: pgy,
          x1: pgx,
          y1: pgy,
          dir: cue.role === 'alight' ? 1 : -1,
          speed: 1,
          pauseTimer: 0,
          stridePhase: now * 0.008 + cue.strideOffset,
          style: cue.style,
          alwaysUmbrella: cue.alwaysUmbrella,
          coatColor: cue.coatColor,
          umbrellaColor: cue.umbrellaColor,
        },
        now,
        lampGlow,
        rainIntensity
      );
      ctx.restore();
    }
  };

  renderBoarders(false);

  if (sprite) {
    // prop_tram_car is natively drawn facing down-left (↙ = N-S ±gy axis).
    // Mirror horizontally ONLY for E-W (±gx axis) so wheels stay strictly parallel to the steel rails!
    ctx.save();
    ctx.translate(p.x, p.y + bobY);
    ctx.rotate(tilt);
    if (isEW) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite.canvas, -targetW * anchorU, -drawH * anchorV, targetW, drawH);
    ctx.restore();

    // Warm headlamp pinpoint aligned with active travel direction (pulses subtly while braking into station)
    if (lampGlow > 0.12 || isApproaching) {
      const pinGain = Math.max(lampGlow, isApproaching ? 0.45 : 0) * arrivalFlicker;
      const pinR = isApproaching ? 28 + Math.sin(now * 0.025) * 4 : 24;
      const hg = ctx.createRadialGradient(headX, headY, 2, headX, headY, pinR);
      hg.addColorStop(0, `rgba(255, 246, 204, ${(0.88 * pinGain).toFixed(3)})`);
      hg.addColorStop(0.5, `rgba(255, 214, 122, ${(0.32 * pinGain).toFixed(3)})`);
      hg.addColorStop(1, 'rgba(255, 200, 102, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(headX, headY, pinR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle breathing warm amber doorway step glow while passengers board & alight
    if (isBoarding) {
      const doorBreath = 0.84 + Math.sin(now * 0.007 + tram.swayPhase) * 0.16;
      const doorX = p.x + (isEW ? 14 : -14);
      const doorY = p.y - 8 + bobY;
      const dg = ctx.createRadialGradient(doorX, doorY, 2, doorX, doorY, 38);
      dg.addColorStop(0, `rgba(255, 234, 172, ${(0.52 * doorBreath).toFixed(3)})`);
      dg.addColorStop(0.55, `rgba(246, 188, 92, ${(0.2 * doorBreath).toFixed(3)})`);
      dg.addColorStop(1, 'rgba(235, 168, 68, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(doorX, doorY, 38, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wet-wire pantograph spark fleck (also triggered briefly by regenerative braking approaching a station)
    if (
      (moveFactor > 0.45 && rainIntensity > 0.25 && tram.sparkTimer <= 0.14) ||
      (isApproaching && Math.sin(now * 0.031 + tram.swayPhase) > 0.92)
    ) {
      const pulse = 0.58 + Math.sin(now * 0.048) * 0.42;
      const sparkOffset = (0.49 - anchorU) * targetW;
      const sx = p.x + (isEW ? -sparkOffset : sparkOffset);
      const sy = p.y + (0.09 - anchorV) * drawH + bobY;
      const sg = ctx.createRadialGradient(sx, sy, 0.8, sx, sy, 18 * pulse);
      sg.addColorStop(0, 'rgba(232, 245, 255, 0.92)');
      sg.addColorStop(0.45, 'rgba(154, 206, 250, 0.48)');
      sg.addColorStop(1, 'rgba(130, 192, 245, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, 18 * pulse, 0, Math.PI * 2);
      ctx.fill();
      if (tram.sparkTimer <= 0) {
        tram.sparkTimer = 2.6 + Math.random() * 3.8;
      }
    }

    // Subtle brake-heat / rain-steam mist puffs rising off warm iron bogies when decelerating into a stop
    if (isApproaching || (isBoarding && tram.dwellTimer > tram.dwellDuration - 1.1)) {
      const puffStamp = getSoftMistStamp('cool');
      if (puffStamp) {
        for (let i = 0; i < 2; i++) {
          const cycle = ((now * 0.00055 + i * 0.5 + tram.swayPhase * 0.1) % 1);
          const px = p.x + (isEW ? 18 : -18) * (i === 0 ? 1 : -0.6) - railDirX * cycle * 24;
          const py = p.y - 4 - cycle * 26;
          const size = 26 + cycle * 42;
          ctx.save();
          ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.24;
          ctx.drawImage(puffStamp, px - size * 0.5, py - size * 0.35, size, size * 0.65);
          ctx.restore();
        }
      }
    }
  } else {
    // Crisp dark-lacquer vintage streetcar loading fallback aligned to rail slope
    ctx.fillStyle = '#3c2d23';
    ctx.strokeStyle = '#12100d';
    ctx.lineWidth = 1.6;
    ctx.fillRect(p.x - 48, p.y - 68 + bobY, 96, 58);
    ctx.strokeRect(p.x - 48, p.y - 68 + bobY, 96, 58);
  }

  // Animated boarding & alighting passengers in front of the tram on the near platform side
  renderBoarders(true);

  // Layered brass arrival/departure bell sound ripples (roof wave crests + ground-plane isometric pulse ring)
  if (tram.bellWaveTimer > 0 && tram.bellWaveDuration > 0) {
    const waveProg = 1 - tram.bellWaveTimer / tram.bellWaveDuration;
    const bellX = p.x;
    const bellY = p.y - drawH * 0.72 + bobY;

    // Soft warm strike flare right on the brass gong when a chime rings out
    if (waveProg < 0.32) {
      const flashAlpha = (1 - waveProg / 0.32) * 0.72;
      const fg = ctx.createRadialGradient(bellX, bellY, 1, bellX, bellY, 22);
      fg.addColorStop(0, `rgba(255, 238, 178, ${flashAlpha.toFixed(3)})`);
      fg.addColorStop(1, 'rgba(244, 198, 96, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(bellX, bellY, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3 expanding concentric brass acoustic crests radiating over the cab roof
    for (let r = 0; r < 3; r++) {
      const rp = waveProg - r * 0.16;
      if (rp <= 0 || rp >= 1) continue;
      const radius = 12 + rp * 54;
      const alpha = (1 - rp) * (r === 0 ? 0.74 : r === 1 ? 0.56 : 0.38);
      ctx.strokeStyle = `rgba(248, 218, 140, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, 2.0 - rp * 1.1);
      ctx.beginPath();
      ctx.arc(bellX, bellY, radius, -Math.PI * 0.88, -Math.PI * 0.12);
      ctx.stroke();
    }

    // Subtle ground-plane isometric sound ripple shimmering over the wet cobblestones
    for (let gr = 0; gr < 2; gr++) {
      const gp = waveProg - gr * 0.24;
      if (gp <= 0 || gp >= 1) continue;
      const rx = 38 + gp * 118;
      const ry = 17 + gp * 50;
      const gAlpha = (1 - gp) * 0.26;
      ctx.strokeStyle = `rgba(242, 206, 122, ${gAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, rx, ry, railAngle, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (tram.bellWaveLabel) {
      const textAlpha = Math.max(0, Math.min(1, (1 - waveProg) * 1.45));
      const floatY = bellY - 14 - waveProg * 18;
      ctx.save();
      ctx.globalAlpha = textAlpha;
      ctx.font = 'bold 11px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(16, 13, 10, 0.82)';
      ctx.fillText(tram.bellWaveLabel, bellX + 1, floatY + 1);
      ctx.fillStyle = '#fae4a4';
      ctx.fillText(tram.bellWaveLabel, bellX, floatY);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Draw a distant 1940s woodcut-style pedestrian silhouette (trenchcoat, bowler, courier,
 * or umbrella lady) with subtle stride cycle, wet-cobble reflection & umbrella rain drip.
 */
export function drawAmbientPedestrian(
  ctx: CanvasRenderingContext2D,
  ped: AmbientPedestrian,
  now: number,
  lampGlow: number,
  rainIntensity: number
): void {
  const p = gridToIso(ped.gx, ped.gy);
  const moving = ped.pauseTimer <= 0;
  const stride = moving ? Math.sin(ped.stridePhase) : 0;
  const bob = moving ? Math.abs(Math.cos(ped.stridePhase)) * 1.4 : 0;
  const hasUmbrella = ped.alwaysUmbrella || rainIntensity > 0.34;
  const scale = 1.36;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(scale, scale);

  // Faint wet-cobblestone silhouette reflection beneath boots
  ctx.fillStyle = 'rgba(10, 14, 20, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 7, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Contact shadow
  ctx.fillStyle = 'rgba(6, 8, 12, 0.46)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 9, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs with gentle pendulum stride
  ctx.strokeStyle = '#14171c';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -11 - bob);
  ctx.lineTo(-2 - stride * 4.5, 0.5);
  ctx.moveTo(2, -11 - bob);
  ctx.lineTo(2 + stride * 4.5, 0.5);
  ctx.stroke();

  // Belted 1940s overcoat / dress silhouette with ink contour
  ctx.fillStyle = ped.coatColor;
  ctx.strokeStyle = '#0e1014';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (ped.style === 'umbrella_lady') {
    ctx.moveTo(-4.8, -28 - bob);
    ctx.lineTo(4.8, -28 - bob);
    ctx.lineTo(8.5, -6 - bob);
    ctx.lineTo(-8.5, -6 - bob);
  } else {
    ctx.moveTo(-6, -29 - bob);
    ctx.lineTo(6, -29 - bob);
    ctx.lineTo(7.5, -8 - bob);
    ctx.lineTo(-7.5, -8 - bob);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle gaslamp shoulder rim highlight
  if (lampGlow > 0.2) {
    ctx.strokeStyle = `rgba(232, 198, 134, ${(0.22 * lampGlow).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5.5, -28.5 - bob);
    ctx.lineTo(5.5, -28.5 - bob);
    ctx.stroke();
  }

  // Head + vintage hat
  ctx.fillStyle = '#c8b498';
  ctx.beginPath();
  ctx.arc(0, -33.5 - bob, 3.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#14171d';
  if (ped.style === 'bowler') {
    ctx.beginPath();
    ctx.ellipse(0, -36 - bob, 5.2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -36.5 - bob, 3.4, Math.PI, 0);
    ctx.fill();
  } else if (ped.style === 'courier') {
    ctx.beginPath();
    ctx.ellipse(0.8, -36 - bob, 4.6, 1.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (ped.style === 'trenchcoat') {
    // Classic fedora brim
    ctx.beginPath();
    ctx.ellipse(0, -35.8 - bob, 6.2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-3, -39.5 - bob, 6, 3.8);
  }

  // Domed 1940s rain umbrella with woodcut ribs & subtle gaslamp sheen
  if (hasUmbrella) {
    const tilt = Math.sin(now * 0.002 + ped.stridePhase * 0.5) * 0.05;
    ctx.save();
    ctx.translate(0, -38 - bob);
    ctx.rotate(tilt);

    ctx.strokeStyle = '#1b1a18';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -9);
    ctx.stroke();

    ctx.fillStyle = ped.umbrellaColor;
    ctx.strokeStyle = '#0d0f12';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(0, 1, 13.5, Math.PI * 1.06, -Math.PI * 0.06);
    ctx.quadraticCurveTo(0, -2.5, -13.2, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle rain-slick rim sheen catching gaslamps
    ctx.strokeStyle = `rgba(196, 212, 226, ${(0.22 + 0.16 * lampGlow).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 1, 12.2, Math.PI * 1.18, Math.PI * 1.62);
    ctx.stroke();

    // Occasional falling rain droplets glistening off umbrella rim
    if (rainIntensity > 0.35) {
      const dropAlpha = Math.min(0.45, rainIntensity * 0.42);
      ctx.fillStyle = `rgba(210, 228, 244, ${dropAlpha.toFixed(3)})`;
      for (let d = 0; d < 2; d++) {
        const dp = ((now * 0.0022 + ped.stridePhase * 0.4 + d * 0.53) % 1);
        const side = d === 0 ? -10.5 : 10.2;
        ctx.fillRect(side - 0.4, 1 + dp * 12, 0.85, 2.4);
      }
    }
    ctx.restore();
  }

  // Optional warm brass hand-lantern carried by dusk/night passersby
  if (ped.hasLantern && lampGlow > 0.2) {
    const swing = moving ? Math.sin(ped.stridePhase) * 2.2 : Math.sin(now * 0.0025 + ped.stridePhase) * 0.6;
    const lx = 6.2 + swing * 0.5;
    const ly = -15.5 - bob;
    const lStamp = getSoftMistStamp('warm');
    if (lStamp) {
      const glowR = 26;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.48 * lampGlow;
      ctx.drawImage(lStamp, lx - glowR, ly - glowR, glowR * 2, glowR * 2);
      ctx.restore();
    }
    ctx.fillStyle = '#fae1a2';
    ctx.beginPath();
    ctx.arc(lx, ly, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw localized low-lying 1940s woodcut mist ribbons pooled around Old Yard alleyways
 * and the surrounding Clocktower Ave storefronts.
 */
let cachedCoolMistStamp: HTMLCanvasElement | null = null;
let cachedWarmSteamStamp: HTMLCanvasElement | null = null;

function getSoftMistStamp(kind: 'cool' | 'warm'): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (kind === 'cool' && cachedCoolMistStamp) return cachedCoolMistStamp;
  if (kind === 'warm' && cachedWarmSteamStamp) return cachedWarmSteamStamp;

  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  if (!c) return null;

  const half = size * 0.5;
  const g = c.createRadialGradient(half, half, 4, half, half, half);
  if (kind === 'warm') {
    g.addColorStop(0, 'rgba(248, 206, 128, 0.9)');
    g.addColorStop(0.45, 'rgba(232, 178, 96, 0.36)');
    g.addColorStop(1, 'rgba(232, 178, 96, 0)');
  } else {
    g.addColorStop(0, 'rgba(182, 202, 220, 0.92)');
    g.addColorStop(0.52, 'rgba(156, 178, 200, 0.44)');
    g.addColorStop(1, 'rgba(156, 178, 200, 0)');
  }
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);

  if (kind === 'warm') cachedWarmSteamStamp = canvas;
  else cachedCoolMistStamp = canvas;
  return canvas;
}

/**
 * Draw localized low-lying 1940s woodcut mist ribbons pooled across Old Yard, Crossroads,
 * Park gardens, Cellar entrance, and Harbor waterfront (using a cached offscreen stamp).
 */
export function drawLocalizedYardMist(
  ctx: CanvasRenderingContext2D,
  mistBanks: LocalizedMistBank[],
  now: number,
  fogIntensity: number,
  camCenterX: number,
  camCenterY: number,
  viewW: number,
  viewH: number,
  zoom: number
): void {
  if (fogIntensity <= 0.08) return;
  const stamp = getSoftMistStamp('cool');
  if (!stamp) return;
  ctx.save();
  const t = now * 0.001;
  for (const bank of mistBanks) {
    const p = gridToIso(bank.gx + 0.5, bank.gy + 0.5);
    const sx = (p.x - camCenterX) * zoom + viewW * 0.5;
    const sy = (p.y - camCenterY) * zoom + viewH * 0.5;
    if (sx < -320 || sx > viewW + 320 || sy < -220 || sy > viewH + 220) continue;

    const driftX = Math.sin(t * bank.driftSpeed + bank.phase) * bank.driftAmp;
    const driftY = Math.cos(t * bank.driftSpeed * 0.72 + bank.phase) * (bank.driftAmp * 0.25);
    const cx = p.x + driftX;
    const cy = p.y + driftY;
    const alpha =
      0.078 * fogIntensity * bank.strength * (0.86 + Math.sin(t * 0.35 + bank.phase) * 0.14);

    ctx.globalAlpha = alpha;
    ctx.drawImage(stamp, cx - bank.rx, cy - bank.ry, bank.rx * 2, bank.ry * 2);
  }
  ctx.restore();
}

/**
 * Draw gentle rising street-grate steam wisps curling up into the rainy night air.
 * Skipped automatically at far zoom-out so wide-view frame rate stays blazing fast.
 */
export function drawStreetSteamWisps(
  ctx: CanvasRenderingContext2D,
  vents: StreetSteamVent[],
  now: number,
  lampGlow: number,
  camCenterX: number,
  camCenterY: number,
  viewW: number,
  viewH: number,
  zoom: number
): void {
  if (zoom < 0.45) return;
  const coolStamp = getSoftMistStamp('cool');
  const warmStamp = getSoftMistStamp('warm');
  if (!coolStamp || !warmStamp) return;

  const t = now * 0.00026;
  ctx.save();
  for (const v of vents) {
    const p = gridToIso(v.gx + 0.5, v.gy + 0.5);
    const sx = (p.x - camCenterX) * zoom + viewW * 0.5;
    const sy = (p.y - camCenterY) * zoom + viewH * 0.5;
    if (sx < -120 || sx > viewW + 120 || sy < -160 || sy > viewH + 80) continue;

    const useWarm = v.warm && lampGlow > 0.22;
    const stamp = useWarm ? warmStamp : coolStamp;
    for (let i = 0; i < 3; i++) {
      const cycle = (t + v.phase + i * 0.333) % 1;
      const sway = Math.sin((t * 3.4 + v.phase + i * 2.1)) * (6 + cycle * 16);
      const cx = p.x + sway;
      const cy = p.y - 4 - cycle * 66 * v.scale;
      const rx = (16 + cycle * 30) * v.scale;
      const ry = (10 + cycle * 19) * v.scale;
      ctx.globalAlpha = Math.sin(cycle * Math.PI) * (useWarm ? 0.14 * lampGlow : 0.13);
      ctx.drawImage(stamp, cx - rx, cy - ry, rx * 2, ry * 2);
    }
  }
  ctx.restore();
}

/**
 * Draw dancing wet-cobblestone storefront light reflections cast directly in front of
 * lit 1940s shop facades; intensity tracks nocturnal phase & ripples faster in heavy rain.
 */
export function drawStorefrontWetReflection(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  targetW: number,
  lampGlow: number,
  rainIntensity: number,
  now: number,
  seed: number
): void {
  if (lampGlow <= 0.14) return;
  const wetGain = 0.48 + rainIntensity * 0.58;
  const flick = 0.9 + Math.sin(now * 0.0046 + seed * 1.7) * 0.1;
  const alpha = Math.min(0.28, 0.17 * lampGlow * wetGain * flick);
  const rx = Math.max(28, targetW * 0.26);
  const ry = Math.max(10, targetW * 0.1);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const refGrad = ctx.createRadialGradient(
    anchorX - targetW * 0.1,
    anchorY + 12,
    3,
    anchorX - targetW * 0.1,
    anchorY + 12,
    rx
  );
  refGrad.addColorStop(0, `rgba(248, 194, 102, ${alpha.toFixed(3)})`);
  refGrad.addColorStop(0.6, `rgba(218, 148, 62, ${(alpha * 0.42).toFixed(3)})`);
  refGrad.addColorStop(1, 'rgba(218, 148, 62, 0)');
  ctx.fillStyle = refGrad;
  ctx.beginPath();
  ctx.ellipse(anchorX - targetW * 0.1, anchorY + 12, rx, ry, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Horizontal rain-rippled reflection shimmer bands across wet cobblestones
  if (rainIntensity > 0.22) {
    ctx.strokeStyle = `rgba(255, 214, 128, ${(alpha * 0.65).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) {
      const shimmer = Math.sin(now * (0.006 + rainIntensity * 0.005) + seed + i * 2.1) * 6;
      const sy = anchorY + 7 + i * 4.5;
      const sw = rx * (0.46 - i * 0.08);
      ctx.beginPath();
      ctx.moveTo(anchorX - targetW * 0.1 - sw + shimmer * 0.4, sy);
      ctx.lineTo(anchorX - targetW * 0.1 + sw + shimmer * 0.4, sy);
      ctx.stroke();
    }
  }
  ctx.restore();
}
