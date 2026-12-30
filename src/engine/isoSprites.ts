/**
 * 1940s Woodcut Printmaking Isometric Sprite Atlas Loader & Alpha Extractor
 * Slices 2x2 generated sprite sheets on pure white paper into razor-sharp,
 * halo-free, tightly cropped offscreen HTMLCanvasElement sprites for 60fps Canvas 2D rendering.
 */

import isoMainAtlasUrl from '../assets/images/atlas_iso_main.jpg';
import isoPropsAtlasUrl from '../assets/images/atlas_iso_props.jpg';
import isoWalksAtlasUrl from '../assets/images/atlas_iso_walks.jpg';
import cityLandmarksAtlasUrl from '../assets/images/atlas_city_landmarks_1798302820409.jpg';
import cityTransitAtlasUrl from '../assets/images/atlas_city_transit_1798302820450.jpg';
import cityStreetPropsAAtlasUrl from '../assets/images/atlas_city_street_props_a_1798302865503.jpg';
import cityStreetPropsBAtlasUrl from '../assets/images/atlas_city_street_props_b_1798302824006.jpg';
import cityStorefrontsAtlasUrl from '../assets/images/atlas_city_storefronts_1798341129834.jpg';
import citySignsLampsAtlasUrl from '../assets/images/atlas_city_signs_lamps_1798341127646.jpg';
import shopFacadesExtraAtlasUrl from '../assets/images/atlas_shop_facades_extra_1798388831318.jpg';
import interiorDecorAtlasUrl from '../assets/images/atlas_interior_decor_1798388827689.jpg';
import parkGardenAtlasUrl from '../assets/images/atlas_park_garden_1798390424966.jpg';
import harborVesselsAtlasUrl from '../assets/images/atlas_harbor_vessels_1798390425700.jpg';
import alleyAtmosphereAtlasUrl from '../assets/images/atlas_alley_atmosphere_1798390425449.jpg';
import streetGreeneryAtlasUrl from '../assets/images/atlas_street_greenery_1798396767453.jpg';
import interiorUpstairsAtlasUrl from '../assets/images/atlas_interior_upstairs_1798598867257.jpg';
import districtRichesAtlasUrl from '../assets/images/atlas_district_riches_1798598867479.jpg';
import livingCityPropsAtlasUrl from '../assets/images/atlas_living_city_props_1798598884677.jpg';
import {
  buildRiggedCharacterSprite,
  type CharacterRigSpec,
  type RiggedCharacterSprite,
} from './spriteAnimator';

export type CharacterSpriteKey =
  | 'char_protagonist'
  | 'char_friend'
  | 'char_judge'
  | 'char_phd'
  | 'char_neighbor'
  | 'char_astro'
  | 'char_streamer'
  | 'char_captain'
  | 'char_blogger'
  | 'char_merchant'
  | 'char_police'
  | 'char_police_elite';

export type RiggedCharacterKey = CharacterSpriteKey | 'char_protagonist_back';

export type IsoSpriteKey =
  // Characters (9 full cast)
  | CharacterSpriteKey
  // Scene Landmarks & Interactive Props (15)
  | 'prop_phone_booth'
  | 'prop_statue'
  | 'prop_bike'
  | 'prop_townhouse'
  | 'prop_clocktower'
  | 'prop_freighter'
  | 'prop_cellar_arch'
  | 'prop_gaslamp'
  | 'prop_tree'
  | 'prop_tv_radio'
  | 'prop_sewer_gate'
  | 'prop_warehouse'
  | 'prop_conference_table'
  | 'prop_bench'
  | 'prop_crates'
  | 'prop_archway_gate'
  | 'prop_dossier_stack'
  | 'prop_brick_wall'
  | 'prop_lion_fountain'
  // Bespoke District & Interactive Story Items (12)
  | 'prop_brick_pillar'
  | 'prop_printing_press'
  | 'prop_filing_cabinet'
  | 'prop_typewriter_desk'
  | 'prop_newsstand'
  | 'prop_crime_scene'
  | 'prop_notice_board'
  | 'prop_gate_post'
  | 'prop_shortwave_radio'
  | 'prop_smuggler_ledger'
  | 'prop_secret_strongbox'
  | 'prop_bollard_anchor'
  // Variety & District-Specific Architecture/Street Props (8)
  | 'prop_gabled_shop'
  | 'prop_chestnut_tree'
  | 'prop_double_lamp'
  | 'prop_barrel_cluster'
  | 'prop_merchant_stall'
  | 'prop_iron_fence'
  | 'prop_mail_pillar'
  | 'prop_cask_rack'
  // Town-scale Woodcut Landmarks, Transit & Street Furniture (16)
  | 'prop_cathedral'
  | 'prop_civic_hall'
  | 'prop_lighthouse'
  | 'prop_rail_depot'
  | 'prop_tram_shelter'
  | 'prop_canal_bridge'
  | 'prop_harbor_crane'
  | 'prop_cemetery_gate'
  | 'prop_tram_car'
  | 'prop_handcart'
  | 'prop_hydrant'
  | 'prop_brazier'
  | 'prop_planter_box'
  | 'prop_bike_rack'
  | 'prop_gravestone'
  | 'prop_sentry_booth'
  // 1940s Woodcut Storefront Facades, Vintage Signs & Boulevard Lamps (8)
  | 'prop_apothecary_shop'
  | 'prop_bakery_cafe'
  | 'prop_bookshop_facade'
  | 'prop_tobacco_corner'
  | 'prop_hanging_sign'
  | 'prop_poster_kiosk'
  | 'prop_triple_lamp'
  | 'prop_street_clock'
  // Expanded Core District Shopfront Facades & Interior Decor (8)
  | 'prop_tailor_shop'
  | 'prop_clockmaker_shop'
  | 'prop_tavern_pub'
  | 'prop_antique_shop'
  | 'prop_cellar_bookshelf'
  | 'prop_wood_stove'
  | 'prop_map_table'
  | 'prop_gramophone_stand'
  // Scene Atmosphere Enrichment Atlases (Park, Harbor, Alley — 12 props)
  | 'prop_park_gazebo'
  | 'prop_willow_tree'
  | 'prop_garden_urn'
  | 'prop_park_balustrade'
  | 'prop_moored_rowboat'
  | 'prop_tarp_cargo'
  | 'prop_steam_winch'
  | 'prop_fishing_net_rack'
  | 'prop_coal_shed'
  | 'prop_market_stall'
  | 'prop_stone_well'
  | 'prop_alley_arch_gate'
  // Street Greenery & Sidewalk Utility Woodcut Atlas (4 ground/curb details)
  | 'prop_greenery_strip'
  | 'prop_pocket_flowerbed'
  | 'prop_iron_tree_grate'
  | 'prop_manhole_cover'
  // Two-story Interior, Basement Bulkhead & District Riches Atlases (12 props)
  | 'prop_wooden_stairs'
  | 'prop_attic_bed'
  | 'prop_tavern_bar'
  | 'prop_brass_telescope'
  | 'prop_buoy_lantern'
  | 'prop_conservatory_bench'
  | 'prop_cellar_bulkhead'
  | 'prop_wine_vault'
  | 'prop_boiler_tank'
  | 'prop_detective_desk'
  | 'prop_street_sign_clock'
  | 'prop_lifebuoy_post';

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Natural horizontal facing direction in the source illustration (1 = right, -1 = left) */
  defaultFacing: 1 | -1;
  /** Optional normalized horizontal pivot ratio (0..1, defaults to 0.5) for jitter-free walk cycles */
  anchorX?: number;
  /** Optional shared reference height across animation frames to keep scale consistent */
  refHeight?: number;
}

interface CellSpec {
  key: IsoSpriteKey;
  col: number;
  row: number;
  defaultFacing: 1 | -1;
  /** Remove all enclosed pure-white gaps (ideal for spokes, rigging, bench slats, open frames) */
  removeAllInteriorWhite: boolean;
  /** Minimum pixel count for interior pure-white pockets when removeAllInteriorWhite is false */
  minInteriorPocketPx?: number;
}

interface AtlasRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SheetSpec {
  url: string;
  rect: AtlasRect;
  cols: number;
  rows: number;
  /** Optional inner pixel inset per cell edge to skip hairline grid dividers in generated sheets */
  padInset?: number;
  cells: CellSpec[];
}

interface WalkRowSpec {
  key: CharacterSpriteKey;
  row: number;
  defaultFacing: 1 | -1;
  minInteriorPocketPx: number;
  /** Optional explicit frame playback order across the 4 extracted columns */
  frameOrder?: [number, number, number, number];
}

interface WalkSheetSpec {
  url: string;
  rect: AtlasRect;
  cols: number;
  rows: number;
  entries: WalkRowSpec[];
}

const SHEET_SPECS: SheetSpec[] = [
  // atlas_iso_main.jpg (4x2 slots of 1024x1024 inside 4096x2048)
  {
    url: isoMainAtlasUrl,
    rect: { x: 0, y: 0, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'char_protagonist', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_friend', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_judge', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_phd', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 36 },
    ],
  },
  {
    url: isoMainAtlasUrl,
    rect: { x: 0.25, y: 0, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'char_neighbor', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_astro', col: 1, row: 0, defaultFacing: -1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_streamer', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 26 },
      { key: 'char_captain', col: 1, row: 1, defaultFacing: -1, removeAllInteriorWhite: false, minInteriorPocketPx: 28 },
    ],
  },
  {
    url: isoMainAtlasUrl,
    rect: { x: 0.5, y: 0, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'char_blogger', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 32 },
      { key: 'prop_phone_booth', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_statue', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_bike', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: isoMainAtlasUrl,
    rect: { x: 0.75, y: 0, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_townhouse', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_clocktower', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 140 },
      { key: 'prop_freighter', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: isoMainAtlasUrl,
    rect: { x: 0, y: 0.5, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_gaslamp', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_tree', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_tv_radio', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 160 },
      { key: 'prop_sewer_gate', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: isoMainAtlasUrl,
    rect: { x: 0.25, y: 0.5, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_warehouse', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_conference_table', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 95 },
      { key: 'prop_bench', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_crates', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: isoMainAtlasUrl,
    rect: { x: 0.5, y: 0.5, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_archway_gate', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_dossier_stack', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 65 },
      { key: 'prop_brick_wall', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_lion_fountain', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
    ],
  },
  {
    url: isoMainAtlasUrl,
    rect: { x: 0.75, y: 0.5, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_brick_pillar', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 45 },
      { key: 'prop_printing_press', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_filing_cabinet', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 60 },
      { key: 'prop_typewriter_desk', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 70 },
    ],
  },
  // atlas_iso_props.jpg (4x2 slots of 1024x1024 inside 4096x2048)
  {
    url: isoPropsAtlasUrl,
    rect: { x: 0, y: 0, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_newsstand', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 75 },
      { key: 'prop_crime_scene', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_notice_board', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_gate_post', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 45 },
    ],
  },
  {
    url: isoPropsAtlasUrl,
    rect: { x: 0.25, y: 0, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_shortwave_radio', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 75 },
      { key: 'prop_smuggler_ledger', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_secret_strongbox', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_bollard_anchor', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 45 },
    ],
  },
  {
    url: isoPropsAtlasUrl,
    rect: { x: 0.5, y: 0, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_gabled_shop', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_chestnut_tree', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_double_lamp', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_barrel_cluster', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: isoPropsAtlasUrl,
    rect: { x: 0.75, y: 0, w: 0.25, h: 0.5 },
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_merchant_stall', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 65 },
      { key: 'prop_iron_fence', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_mail_pillar', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 45 },
      { key: 'prop_cask_rack', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: isoPropsAtlasUrl,
    rect: { x: 0, y: 0.5, w: 0.25, h: 0.5 },
    cols: 1,
    rows: 1,
    cells: [
      { key: 'prop_cellar_arch', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 28 },
    ],
  },
  {
    url: isoPropsAtlasUrl,
    rect: { x: 0.25, y: 0.5, w: 0.25, h: 0.5 },
    cols: 1,
    rows: 1,
    cells: [
      { key: 'char_merchant', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
    ],
  },
  {
    url: isoPropsAtlasUrl,
    rect: { x: 0.5, y: 0.5, w: 0.25, h: 0.5 },
    cols: 1,
    rows: 1,
    cells: [
      { key: 'char_police', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 26 },
    ],
  },
  {
    url: isoPropsAtlasUrl,
    rect: { x: 0.75, y: 0.5, w: 0.25, h: 0.5 },
    cols: 1,
    rows: 1,
    cells: [
      { key: 'char_police_elite', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 26 },
    ],
  },
  // atlas_city_landmarks_1798302820409.jpg (2x2 monumental quarter landmarks, clean borderless sheet)
  {
    url: cityLandmarksAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 4,
    cells: [
      { key: 'prop_cathedral', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 140 },
      { key: 'prop_civic_hall', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 140 },
      { key: 'prop_lighthouse', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
      { key: 'prop_rail_depot', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 140 },
    ],
  },
  // atlas_city_transit_1798302820450.jpg (2x2 transit/waterfront structures with thin hairline grid divider)
  {
    url: cityTransitAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 14,
    cells: [
      { key: 'prop_tram_shelter', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 220 },
      { key: 'prop_canal_bridge', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_harbor_crane', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_cemetery_gate', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  // atlas_city_street_props_a_1798302865503.jpg (2x2 street props A with thin hairline grid divider)
  {
    url: cityStreetPropsAAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 14,
    cells: [
      { key: 'prop_tram_car', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
      { key: 'prop_handcart', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_hydrant', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_brazier', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  // atlas_city_street_props_b_1798302824006.jpg (2x2 street props B, clean borderless sheet)
  {
    url: cityStreetPropsBAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 4,
    cells: [
      { key: 'prop_planter_box', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 100 },
      { key: 'prop_bike_rack', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_gravestone', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 100 },
      { key: 'prop_sentry_booth', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
    ],
  },
  // atlas_city_storefronts_1798341129834.jpg (2x2 1940s woodcut shopfront facades, clean borderless sheet)
  {
    url: cityStorefrontsAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 4,
    cells: [
      { key: 'prop_apothecary_shop', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
      { key: 'prop_bakery_cafe', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
      { key: 'prop_bookshop_facade', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
      { key: 'prop_tobacco_corner', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
    ],
  },
  // atlas_city_signs_lamps_1798341127646.jpg (2x2 vintage street signage, poster kiosk, triple candelabra & clock post with hairline grid)
  {
    url: citySignsLampsAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 14,
    cells: [
      { key: 'prop_hanging_sign', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_poster_kiosk', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_triple_lamp', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_street_clock', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
    ],
  },
  // atlas_shop_facades_extra_1798388831318.jpg (2x2 clean white sheet — 4 new 1940s shopfront facades)
  {
    url: shopFacadesExtraAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 4,
    cells: [
      { key: 'prop_tailor_shop', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
      { key: 'prop_clockmaker_shop', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 110 },
      { key: 'prop_tavern_pub', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
      { key: 'prop_antique_shop', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 110 },
    ],
  },
  // atlas_interior_decor_1798388827689.jpg (2x2 hairline-divided sheet — 4 new cellar interior decor props)
  {
    url: interiorDecorAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 14,
    cells: [
      { key: 'prop_cellar_bookshelf', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_wood_stove', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_map_table', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_gramophone_stand', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
    ],
  },
  // atlas_park_garden_1798390424966.jpg (2x2 clean borderless sheet — Victorian park gazebo, willow, urn & balustrade)
  {
    url: parkGardenAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 4,
    cells: [
      { key: 'prop_park_gazebo', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_willow_tree', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_garden_urn', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_park_balustrade', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  // atlas_harbor_vessels_1798390425700.jpg (2x2 black hairline-divided sheet — rowboat, tarp cargo, steam winch & net rack)
  {
    url: harborVesselsAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 14,
    cells: [
      { key: 'prop_moored_rowboat', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_tarp_cargo', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_steam_winch', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_fishing_net_rack', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  // atlas_alley_atmosphere_1798390425449.jpg (2x2 clean borderless sheet — coal shed, market stall, stone well & alley arch gate)
  {
    url: alleyAtmosphereAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 4,
    cells: [
      { key: 'prop_coal_shed', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 100 },
      { key: 'prop_market_stall', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_stone_well', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_alley_arch_gate', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  // atlas_street_greenery_1798396767453.jpg (2x2 clean borderless sheet — boulevard greenery strip, flowerbed, drain grate & manhole)
  {
    url: streetGreeneryAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 4,
    cells: [
      { key: 'prop_greenery_strip', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 140 },
      { key: 'prop_pocket_flowerbed', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 140 },
      { key: 'prop_iron_tree_grate', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
      { key: 'prop_manhole_cover', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 120 },
    ],
  },
  // atlas_interior_upstairs_1798598867257.jpg (2x2 hairline-divided sheet — stairs, attic bed, tavern bar & telescope)
  {
    url: interiorUpstairsAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 14,
    cells: [
      { key: 'prop_wooden_stairs', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_attic_bed', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_tavern_bar', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_brass_telescope', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  // atlas_district_riches_1798598867479.jpg (2x2 borderless sheet — buoy lantern, conservatory bench, cellar bulkhead & wine vault)
  {
    url: districtRichesAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 6,
    cells: [
      { key: 'prop_buoy_lantern', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_conservatory_bench', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_cellar_bulkhead', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 110 },
      { key: 'prop_wine_vault', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 95 },
    ],
  },
  // atlas_living_city_props_1798598884677.jpg (2x2 borderless sheet — boiler tank, detective desk, hanging clock sign & lifebuoy post)
  {
    url: livingCityPropsAtlasUrl,
    rect: { x: 0, y: 0, w: 1, h: 1 },
    cols: 2,
    rows: 2,
    padInset: 6,
    cells: [
      { key: 'prop_boiler_tank', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
      { key: 'prop_detective_desk', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 85 },
      { key: 'prop_street_sign_clock', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_lifebuoy_post', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
];

// atlas_iso_walks.jpg (2x3 blocks of 1376x768 inside 2752x2304)
const WALK_SHEET_SPECS: WalkSheetSpec[] = [
  {
    url: isoWalksAtlasUrl,
    rect: { x: 0, y: 0, w: 0.5, h: 1 / 3 },
    cols: 4,
    rows: 1,
    entries: [
      { key: 'char_protagonist', row: 0, defaultFacing: 1, minInteriorPocketPx: 22 },
    ],
  },
  {
    url: isoWalksAtlasUrl,
    rect: { x: 0, y: 1 / 3, w: 0.5, h: 1 / 3 },
    cols: 4,
    rows: 2,
    entries: [
      { key: 'char_friend', row: 0, defaultFacing: 1, minInteriorPocketPx: 18 },
      { key: 'char_judge', row: 1, defaultFacing: 1, minInteriorPocketPx: 18 },
    ],
  },
  {
    url: isoWalksAtlasUrl,
    rect: { x: 0.5, y: 1 / 3, w: 0.5, h: 1 / 3 },
    cols: 4,
    rows: 2,
    entries: [
      { key: 'char_phd', row: 0, defaultFacing: 1, minInteriorPocketPx: 20 },
      { key: 'char_blogger', row: 1, defaultFacing: 1, minInteriorPocketPx: 18, frameOrder: [1, 0, 2, 3] },
    ],
  },
  {
    url: isoWalksAtlasUrl,
    rect: { x: 0, y: 2 / 3, w: 0.5, h: 1 / 3 },
    cols: 4,
    rows: 2,
    entries: [
      { key: 'char_neighbor', row: 0, defaultFacing: 1, minInteriorPocketPx: 18 },
      { key: 'char_astro', row: 1, defaultFacing: 1, minInteriorPocketPx: 20 },
    ],
  },
  {
    url: isoWalksAtlasUrl,
    rect: { x: 0.5, y: 2 / 3, w: 0.5, h: 1 / 3 },
    cols: 4,
    rows: 2,
    entries: [
      { key: 'char_streamer', row: 0, defaultFacing: 1, minInteriorPocketPx: 16 },
      { key: 'char_captain', row: 1, defaultFacing: 1, minInteriorPocketPx: 18 },
    ],
  },
];

const BACK_WALK_SHEET_SPECS: WalkSheetSpec[] = [
  {
    url: isoWalksAtlasUrl,
    rect: { x: 0.5, y: 0, w: 0.5, h: 1 / 3 },
    cols: 4,
    rows: 1,
    entries: [
      { key: 'char_protagonist', row: 0, defaultFacing: 1, minInteriorPocketPx: 22 },
    ],
  },
];

const CHARACTER_RIG_SPECS: Record<RiggedCharacterKey, CharacterRigSpec> = {
  char_protagonist: {
    legCutY: 0.78,
    legCutYRight: 0.75,
    legBandX: [0, 1],
    hipCenterX: 0.44,
    hipSpacingRatio: 0.068,
    hipHeightRatio: 0.27,
    trouserColor: '#4a3e31',
    trouserShadow: '#322920',
    bootColor: '#2a1f18',
    coatShear: 0.055,
  },
  char_protagonist_back: {
    legCutY: 0.675,
    legCutYRight: 0.706,
    legBandX: [0, 1],
    hipCenterX: 0.51,
    hipSpacingRatio: 0.072,
    hipHeightRatio: 0.33,
    trouserColor: '#463c30',
    trouserShadow: '#2f271f',
    bootColor: '#2f2219',
    coatShear: 0.055,
  },
  char_friend: {
    legCutY: 0.735,
    legCutYRight: 0.705,
    legBandX: [0, 1],
    hipCenterX: 0.5,
    hipSpacingRatio: 0.072,
    hipHeightRatio: 0.3,
    trouserColor: '#3b4248',
    trouserShadow: '#262b30',
    bootColor: '#1a1c1e',
    coatShear: 0.048,
  },
  char_judge: {
    legCutY: 0.77,
    legBandX: [0.34, 1],
    fullCutBelowY: 0.86,
    hipCenterX: 0.57,
    hipSpacingRatio: 0.064,
    hipHeightRatio: 0.26,
    trouserColor: '#2f3742',
    trouserShadow: '#1f242c',
    bootColor: '#18191b',
    coatShear: 0.036,
  },
  char_phd: {
    legCutY: 0.59,
    legBandX: [0, 1],
    hipCenterX: 0.56,
    hipSpacingRatio: 0.072,
    hipHeightRatio: 0.43,
    trouserColor: '#4d4534',
    trouserShadow: '#342e22',
    bootColor: '#3d2c1e',
    coatShear: 0.03,
  },
  char_neighbor: {
    legCutY: 0.56,
    legBandX: [0, 1],
    hipCenterX: 0.5,
    hipSpacingRatio: 0.075,
    hipHeightRatio: 0.45,
    trouserColor: '#545042',
    trouserShadow: '#3a372d',
    bootColor: '#26221e',
    coatShear: 0.024,
  },
  char_astro: {
    legCutY: 0.63,
    legBandX: [0.33, 0.65],
    fullCutBelowY: 0.85,
    hipCenterX: 0.5,
    hipSpacingRatio: 0.072,
    hipHeightRatio: 0.37,
    trouserColor: '#313842',
    trouserShadow: '#1f242c',
    bootColor: '#16171a',
    tallBoots: true,
    coatShear: 0.072,
  },
  char_streamer: {
    legCutY: 0.62,
    legBandX: [0, 1],
    hipCenterX: 0.37,
    hipSpacingRatio: 0.074,
    hipHeightRatio: 0.4,
    trouserColor: '#3d4c59',
    trouserShadow: '#29343e',
    bootColor: '#6e2c26',
    bootAccent: '#e2d8c5',
    legWidthScale: 0.94,
    coatShear: 0.032,
  },
  char_captain: {
    legCutY: 0.69,
    legBandX: [0.4, 1],
    fullCutBelowY: 0.81,
    hipCenterX: 0.62,
    hipSpacingRatio: 0.075,
    hipHeightRatio: 0.34,
    trouserColor: '#5b4d3b',
    trouserShadow: '#3e3427',
    bootColor: '#171a1e',
    tallBoots: true,
    legWidthScale: 1.08,
    coatShear: 0.042,
  },
  char_blogger: {
    legCutY: 0.76,
    legBandX: [0, 1],
    hipCenterX: 0.43,
    hipSpacingRatio: 0.07,
    hipHeightRatio: 0.27,
    trouserColor: '#35393e',
    trouserShadow: '#222529',
    bootColor: '#17181a',
    coatShear: 0.052,
  },
  char_merchant: {
    legCutY: 0.69,
    legBandX: [0.36, 0.72],
    fullCutBelowY: 0.84,
    hipCenterX: 0.54,
    hipSpacingRatio: 0.072,
    hipHeightRatio: 0.34,
    trouserColor: '#48453d',
    trouserShadow: '#2f2c27',
    bootColor: '#2d2219',
    coatShear: 0.044,
  },
  char_police: {
    legCutY: 0.77,
    legBandX: [0.3, 0.72],
    fullCutBelowY: 0.84,
    hipCenterX: 0.5,
    hipSpacingRatio: 0.072,
    hipHeightRatio: 0.25,
    trouserColor: '#25313d',
    trouserShadow: '#182028',
    bootColor: '#151618',
    tallBoots: true,
    legWidthScale: 1.04,
    coatShear: 0.046,
  },
  char_police_elite: {
    legCutY: 0.72,
    legBandX: [0.3, 0.74],
    fullCutBelowY: 0.84,
    hipCenterX: 0.5,
    hipSpacingRatio: 0.08,
    hipHeightRatio: 0.29,
    trouserColor: '#2d241f',
    trouserShadow: '#1b1613',
    bootColor: '#121315',
    tallBoots: true,
    legWidthScale: 1.1,
    coatShear: 0.052,
  },
};

const spriteCache: Partial<Record<IsoSpriteKey, ProcessedSprite>> = {};
const walkSpriteCache: Partial<Record<CharacterSpriteKey, ProcessedSprite[]>> = {};
const backWalkSpriteCache: Partial<Record<CharacterSpriteKey, ProcessedSprite[]>> = {};
const riggedCharacterCache: Partial<Record<RiggedCharacterKey, RiggedCharacterSprite>> = {};
let loadingStarted = false;
const listeners = new Set<() => void>();

/**
 * Flood-fill removes pure white background from any cols x rows sprite sheet cell,
 * clears interior white holes (spokes, rigging, between legs/arms), defringes light JPEG halos
 * against dark nocturnal stone, and returns a tightly cropped offscreen canvas.
 */
function extractGridCellSprite(
  img: HTMLImageElement,
  col: number,
  row: number,
  cols: number,
  rows: number,
  opts: {
    defaultFacing: 1 | -1;
    removeAllInteriorWhite: boolean;
    minInteriorPocketPx?: number;
    computeTorsoAnchor?: boolean;
    rect?: AtlasRect;
    padInset?: number;
  }
): ProcessedSprite | null {
  const rx = opts.rect ? Math.round(opts.rect.x * img.naturalWidth) : 0;
  const ry = opts.rect ? Math.round(opts.rect.y * img.naturalHeight) : 0;
  const rw = opts.rect ? Math.round(opts.rect.w * img.naturalWidth) : img.naturalWidth;
  const rh = opts.rect ? Math.round(opts.rect.h * img.naturalHeight) : img.naturalHeight;
  const cellW = Math.floor(rw / cols);
  const cellH = Math.floor(rh / rows);
  if (cellW <= 8 || cellH <= 8) return null;

  // Slight inset avoids any pixel bleeding across grid midlines or atlas block borders
  const padInset = opts.padInset ?? 2;
  const sx = rx + col * cellW + (col > 0 || rx > 0 ? padInset : 0);
  const sy = ry + row * cellH + (row > 0 || ry > 0 ? padInset : 0);
  const sw =
    cellW -
    (col > 0 || rx > 0 ? padInset : 0) -
    (col < cols - 1 || rx + rw < img.naturalWidth ? padInset : 0);
  const sh =
    cellH -
    (row > 0 || ry > 0 ? padInset : 0) -
    (row < rows - 1 || ry + rh < img.naturalHeight ? padInset : 0);
  if (sw <= 8 || sh <= 8) return null;

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const wCtx = work.getContext('2d', { willReadFrequently: true });
  if (!wCtx) return null;

  wCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const imgData = wCtx.getImageData(0, 0, sw, sh);
  const data = imgData.data;
  const total = sw * sh;
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);

  const isExteriorWhite = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const chroma = maxC - minC;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum >= 224 && chroma <= 30;
  };

  // Pass 1: Border BFS flood-fill for all exterior paper pixels
  let qHead = 0;
  let qTail = 0;
  const enqueue = (idx: number) => {
    if (bgMask[idx]) return;
    if (!isExteriorWhite(idx)) return;
    bgMask[idx] = 1;
    queue[qTail++] = idx;
  };

  for (let x = 0; x < sw; x++) {
    enqueue(x);
    enqueue((sh - 1) * sw + x);
  }
  for (let y = 1; y < sh - 1; y++) {
    enqueue(y * sw);
    enqueue(y * sw + (sw - 1));
  }

  while (qHead < qTail) {
    const cur = queue[qHead++];
    const cx = cur % sw;
    const cy = (cur - cx) / sw;
    if (cx > 0) enqueue(cur - 1);
    if (cx < sw - 1) enqueue(cur + 1);
    if (cy > 0) enqueue(cur - sw);
    if (cy < sh - 1) enqueue(cur + sw);
  }

  // Pass 2: Interior pure-white pocket removal (between spokes, legs, bench slats, rigging)
  const visitedInterior = new Uint8Array(total);
  const pocketIndices = new Int32Array(total);
  const minPocket = opts.removeAllInteriorWhite ? 1 : (opts.minInteriorPocketPx ?? 32);

  const isPureInteriorWhite = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    return minC >= 238 && maxC - minC <= 14;
  };

  for (let i = 0; i < total; i++) {
    if (bgMask[i] || visitedInterior[i] || !isPureInteriorWhite(i)) continue;
    let pHead = 0;
    let pTail = 0;
    visitedInterior[i] = 1;
    pocketIndices[pTail++] = i;

    while (pHead < pTail) {
      const cur = pocketIndices[pHead++];
      const cx = cur % sw;
      const cy = (cur - cx) / sw;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < sw - 1 ? cur + 1 : -1,
        cy > 0 ? cur - sw : -1,
        cy < sh - 1 ? cur + sw : -1,
      ];
      for (let n = 0; n < 4; n++) {
        const nb = neighbors[n];
        if (nb < 0 || bgMask[nb] || visitedInterior[nb]) continue;
        if (isPureInteriorWhite(nb)) {
          visitedInterior[nb] = 1;
          pocketIndices[pTail++] = nb;
        }
      }
    }

    if (pTail >= minPocket) {
      for (let k = 0; k < pTail; k++) {
        bgMask[pocketIndices[k]] = 1;
      }
    }
  }

  // Pass 3: Apply transparency & anti-aliased dark-ink edge defringing
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Smooth 1px outer contour fringe so white JPEG compression edges never halo on dark stone
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const idx = y * sw + x;
      if (bgMask[idx]) continue;

      const touchesBg =
        bgMask[idx - 1] ||
        bgMask[idx + 1] ||
        bgMask[idx - sw] ||
        bgMask[idx + sw] ||
        bgMask[idx - sw - 1] ||
        bgMask[idx - sw + 1] ||
        bgMask[idx + sw - 1] ||
        bgMask[idx + sw + 1];

      if (!touchesBg) continue;

      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
      const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
      const chroma = maxC - minC;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (lum > 170 && chroma < 38) {
        const fade = Math.max(0, Math.min(1, (236 - lum) / 68));
        data[o] = Math.round(r * 0.45 + 20 * 0.55);
        data[o + 1] = Math.round(g * 0.45 + 22 * 0.55);
        data[o + 2] = Math.round(b * 0.45 + 26 * 0.55);
        data[o + 3] = Math.round(255 * fade);
      } else if (lum > 125 && chroma < 28) {
        data[o] = Math.round(r * 0.72);
        data[o + 1] = Math.round(g * 0.72);
        data[o + 2] = Math.round(b * 0.72);
      }
    }
  }

  wCtx.putImageData(imgData, 0, 0);

  // Pass 4: Compute tight bounding box of non-transparent artwork
  let minX = sw;
  let minY = sh;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (data[(y * sw + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  const pad = 2;
  const contentW = maxX - minX + 1;
  const contentH = maxY - minY + 1;
  const cropW = contentW + pad * 2;
  const cropH = contentH + pad * 2;

  // Compute upper-body/head horizontal center of mass so walk frames never wobble sideways
  let anchorX: number | undefined;
  if (opts.computeTorsoAnchor) {
    const torsoMaxY = minY + Math.max(8, Math.floor(contentH * 0.42));
    let sumX = 0;
    let count = 0;
    for (let y = minY; y <= torsoMaxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (data[(y * sw + x) * 4 + 3] > 60) {
          sumX += x - minX + pad;
          count++;
        }
      }
    }
    if (count > 0) {
      anchorX = Math.max(0.32, Math.min(0.68, sumX / count / cropW));
    }
  }

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = cropW;
  finalCanvas.height = cropH;
  const fCtx = finalCanvas.getContext('2d');
  if (!fCtx) return null;

  fCtx.drawImage(
    work,
    minX,
    minY,
    contentW,
    contentH,
    pad,
    pad,
    contentW,
    contentH
  );

  return {
    canvas: finalCanvas,
    width: cropW,
    height: cropH,
    defaultFacing: opts.defaultFacing,
    anchorX,
  };
}

/**
 * Kick off asynchronous loading & slicing of all idle/prop atlases AND 4-frame walk-cycle sheets.
 */
export function ensureIsoSpritesLoaded(onUpdate?: () => void): void {
  if (onUpdate) {
    listeners.add(onUpdate);
  }
  if (loadingStarted) return;
  loadingStarted = true;

  const pendingTasks: Array<() => void> = [];
  let flushScheduled = false;

  const flushTaskQueue = () => {
    flushScheduled = false;
    const start = performance.now();
    while (pendingTasks.length > 0) {
      const task = pendingTasks.shift();
      if (task) task();
      // Keep each main-thread slice under ~8ms for crisp 60fps startup responsiveness
      if (performance.now() - start >= 8) break;
    }
    listeners.forEach((fn) => fn());
    if (pendingTasks.length > 0) {
      scheduleFlush();
    }
  };

  const scheduleFlush = () => {
    if (flushScheduled) return;
    flushScheduled = true;
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => window.setTimeout(flushTaskQueue, 0));
    } else {
      setTimeout(flushTaskQueue, 0);
    }
  };

  const enqueueTasks = (tasks: Array<() => void>, highPriority = false) => {
    if (highPriority) {
      pendingTasks.unshift(...tasks);
    } else {
      pendingTasks.push(...tasks);
    }
    scheduleFlush();
  };

  // Deduplicate image fetches so each merged atlas URL is downloaded strictly once (3 requests total)
  const atlasCallbacks = new Map<string, Array<(img: HTMLImageElement) => void>>();
  const registerAtlas = (url: string, cb: (img: HTMLImageElement) => void) => {
    const list = atlasCallbacks.get(url);
    if (list) list.push(cb);
    else atlasCallbacks.set(url, [cb]);
  };

  for (const sheet of SHEET_SPECS) {
    registerAtlas(sheet.url, (img) => {
      const cellTasks = sheet.cells.map((cell) => () => {
        const processed = extractGridCellSprite(img, cell.col, cell.row, sheet.cols, sheet.rows, {
          defaultFacing: cell.defaultFacing,
          removeAllInteriorWhite: cell.removeAllInteriorWhite,
          minInteriorPocketPx: cell.minInteriorPocketPx,
          rect: sheet.rect,
          padInset: sheet.padInset,
        });
        if (processed) {
          spriteCache[cell.key] = processed;
          const rigSpec = CHARACTER_RIG_SPECS[cell.key as RiggedCharacterKey];
          if (rigSpec) {
            riggedCharacterCache[cell.key as RiggedCharacterKey] = buildRiggedCharacterSprite(
              processed,
              rigSpec
            );
          }
        }
      });
      // Prioritize core characters & primary buildings/props ahead of walk frames
      enqueueTasks(cellTasks, sheet.url === isoMainAtlasUrl);
    });
  }

  for (const walkSheet of WALK_SHEET_SPECS) {
    registerAtlas(walkSheet.url, (img) => {
      const rowTasks = walkSheet.entries.map((entry) => () => {
        const extracted: ProcessedSprite[] = [];
        for (let col = 0; col < walkSheet.cols; col++) {
          const frame = extractGridCellSprite(img, col, entry.row, walkSheet.cols, walkSheet.rows, {
            defaultFacing: entry.defaultFacing,
            removeAllInteriorWhite: false,
            minInteriorPocketPx: entry.minInteriorPocketPx,
            computeTorsoAnchor: true,
            rect: walkSheet.rect,
          });
          if (frame) extracted.push(frame);
        }
        if (extracted.length > 0) {
          // Normalize reference height across all 4 frames so scale remains rock-steady during strides
          const maxFrameH = Math.max(...extracted.map((f) => f.height));
          extracted.forEach((f) => {
            f.refHeight = maxFrameH;
          });
          const ordered =
            entry.frameOrder && extracted.length === 4
              ? entry.frameOrder.map((idx) => extracted[idx])
              : extracted;
          walkSpriteCache[entry.key] = ordered;
        }
      });
      enqueueTasks(rowTasks, false);
    });
  }

  for (const walkSheet of BACK_WALK_SHEET_SPECS) {
    registerAtlas(walkSheet.url, (img) => {
      const rowTasks = walkSheet.entries.map((entry) => () => {
        const extracted: ProcessedSprite[] = [];
        for (let col = 0; col < walkSheet.cols; col++) {
          const frame = extractGridCellSprite(img, col, entry.row, walkSheet.cols, walkSheet.rows, {
            defaultFacing: entry.defaultFacing,
            removeAllInteriorWhite: false,
            minInteriorPocketPx: entry.minInteriorPocketPx,
            computeTorsoAnchor: true,
            rect: walkSheet.rect,
          });
          if (frame) extracted.push(frame);
        }
        if (extracted.length > 0) {
          const maxFrameH = Math.max(...extracted.map((f) => f.height));
          extracted.forEach((f) => {
            f.refHeight = maxFrameH;
          });
          const ordered =
            entry.frameOrder && extracted.length === 4
              ? entry.frameOrder.map((idx) => extracted[idx])
              : extracted;
          backWalkSpriteCache[entry.key] = ordered;

          if (entry.key === 'char_protagonist') {
            riggedCharacterCache.char_protagonist_back = buildRiggedCharacterSprite(
              ordered[0],
              CHARACTER_RIG_SPECS.char_protagonist_back
            );
          }
        }
      });
      enqueueTasks(rowTasks, false);
    });
  }

  atlasCallbacks.forEach((cbs, url) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      for (const cb of cbs) cb(img);
    };
    img.src = url;
  });
}

export function getIsoSprite(key: IsoSpriteKey): ProcessedSprite | null {
  return spriteCache[key] ?? null;
}

export function getIsoWalkFrames(key: IsoSpriteKey): ProcessedSprite[] | null {
  return walkSpriteCache[key as CharacterSpriteKey] ?? null;
}

export function getIsoBackWalkFrames(key: IsoSpriteKey): ProcessedSprite[] | null {
  return backWalkSpriteCache[key as CharacterSpriteKey] ?? null;
}

export function getRiggedCharacter(key: RiggedCharacterKey): RiggedCharacterSprite | null {
  return riggedCharacterCache[key] ?? null;
}

/**
 * Map any world entity ID to its dedicated 1940s woodcut character or interactive prop sprite.
 */
export function resolveEntitySpriteKey(entityId: string): IsoSpriteKey | null {
  switch (entityId) {
    // NPCs
    case 'ent_yard_neighbor':
      return 'char_neighbor';
    case 'ent_cel_judge':
      return 'char_judge';
    case 'ent_cel_astro':
      return 'char_astro';
    case 'ent_cel_streamer':
      return 'char_streamer';
    case 'ent_cel_phd':
      return 'char_phd';
    case 'ent_cel_friend':
    case 'ent_harbor_friend':
      return 'char_friend';
    case 'ent_park_blogger':
      return 'char_blogger';
    case 'ent_harbor_captain':
      return 'char_captain';
    case 'ent_yard_clue_merchant':
      return 'char_merchant';

    // Iconic Interactive Scene Objects
    case 'ent_yard_friend_phone':
      return 'prop_phone_booth';
    case 'ent_yard_bike':
      return 'prop_bike';
    case 'ent_cel_tv':
      return 'prop_tv_radio';
    case 'ent_harbor_radio':
      return 'prop_shortwave_radio';
    case 'ent_park_statue':
      return 'prop_crime_scene';
    case 'ent_park_sewer':
      return 'prop_sewer_gate';

    // Bespoke Archival Dossier Stations (each district has its own physical prop!)
    case 'ent_yard_dossier':
      return 'prop_dossier_stack';
    case 'ent_cel_minutes':
      return 'prop_typewriter_desk';
    case 'ent_cel_logbook':
      return 'prop_filing_cabinet';
    case 'ent_park_press':
      return 'prop_newsstand';
    case 'ent_harbor_ledger':
      return 'prop_smuggler_ledger';
    case 'ent_harbor_secret_doc':
      return 'prop_secret_strongbox';

    // Interactive Clue Puzzle Stations
    case 'ent_puz_yard_lock':
    case 'ent_puz_harb_crate':
      return 'prop_secret_strongbox';
    case 'ent_puz_yard_wax':
    case 'ent_puz_cel_receipt':
    case 'ent_puz_harb_photo':
      return 'prop_dossier_stack';
    case 'ent_puz_yard_phone':
      return 'prop_phone_booth';
    case 'ent_puz_cel_tape':
    case 'ent_puz_harb_radio':
      return 'prop_shortwave_radio';
    case 'ent_puz_cel_cabinet':
    case 'ent_puz_park_watch':
      return 'prop_filing_cabinet';
    case 'ent_puz_cel_astrolabe':
      return 'prop_smuggler_ledger';
    case 'ent_puz_park_statue':
      return 'prop_crime_scene';
    case 'ent_puz_park_cipher':
      return 'prop_newsstand';

    default:
      return null;
  }
}
