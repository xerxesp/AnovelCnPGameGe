/**
 * WoodcutItemArt — 1940s European woodcut engraving sprite cropper for gear, dossiers & coins.
 * Slices two 3x2 merged item atlases using exact CSS positioning inside a square viewport,
 * multiplying black ink directly onto antique parchment so white paper backgrounds disappear seamlessly.
 */

import React, { useState } from 'react';
import gearItemsAAtlasUrl from '../assets/images/atlas_gear_items_a_1798302823276.jpg';
import gearItemsBAtlasUrl from '../assets/images/atlas_gear_items_b_1798302823459.jpg';

export type WoodcutItemKey =
  | 'gear_trenchcoat'
  | 'gear_brass_lantern'
  | 'gear_pocket_watch'
  | 'gear_press_pass'
  | 'gear_harbor_oilskin'
  | 'gear_velvet_cloak'
  | 'gear_cipher_loupe'
  | 'gear_magistrate_seal'
  | 'gear_union_badge'
  | 'gear_silver_chronometer'
  | 'item_dossier_wax'
  | 'item_brass_coin';

interface ItemAtlasCell {
  url: string;
  col: number;
  row: number;
  /** Slight crop zoom hides hairline grid dividers on sheet A while keeping artwork centered */
  zoom: number;
  alt: string;
}

const ITEM_ATLAS_MAP: Record<WoodcutItemKey, ItemAtlasCell> = {
  // atlas_gear_items_a (3x2 with thin hairline divider — zoom 1.14 trims dividers cleanly)
  gear_trenchcoat: { url: gearItemsAAtlasUrl, col: 0, row: 0, zoom: 1.14, alt: '旧羊绒风衣' },
  gear_brass_lantern: { url: gearItemsAAtlasUrl, col: 1, row: 0, zoom: 1.14, alt: '黄铜风灯' },
  gear_pocket_watch: { url: gearItemsAAtlasUrl, col: 2, row: 0, zoom: 1.14, alt: '裂面铜怀表' },
  gear_press_pass: { url: gearItemsAAtlasUrl, col: 0, row: 1, zoom: 1.14, alt: '旧报社采访证' },
  gear_harbor_oilskin: { url: gearItemsAAtlasUrl, col: 1, row: 1, zoom: 1.14, alt: '港务防雨油布衣' },
  gear_velvet_cloak: { url: gearItemsAAtlasUrl, col: 2, row: 1, zoom: 1.14, alt: '暗巷墨色披风' },
  // atlas_gear_items_b (3x2 clean borderless sheet — mild zoom 1.06 frames artwork snugly)
  gear_cipher_loupe: { url: gearItemsBAtlasUrl, col: 0, row: 0, zoom: 1.06, alt: '双镜片勘验放大镜' },
  gear_magistrate_seal: { url: gearItemsBAtlasUrl, col: 1, row: 0, zoom: 1.06, alt: '旧法务铜印信物' },
  gear_union_badge: { url: gearItemsBAtlasUrl, col: 2, row: 0, zoom: 1.06, alt: '港务工会旧徽章' },
  gear_silver_chronometer: { url: gearItemsBAtlasUrl, col: 0, row: 1, zoom: 1.06, alt: '雾钟天文银怀表' },
  item_dossier_wax: { url: gearItemsBAtlasUrl, col: 1, row: 1, zoom: 1.06, alt: '火漆卷宗档案袋' },
  item_brass_coin: { url: gearItemsBAtlasUrl, col: 2, row: 1, zoom: 1.06, alt: '雾钟旧铜币' },
};

export function hasWoodcutItemArt(key: string): key is WoodcutItemKey {
  return key in ITEM_ATLAS_MAP;
}

interface WoodcutItemArtProps {
  itemKey: string;
  /** Tailwind size class for the square plate container (default w-10 h-10) */
  className?: string;
  /** Set true on dark velvet/walnut panels to mount engraving inside a warm parchment plate */
  framed?: boolean;
  /** Optional fallback element rendered if the image fails to load or key is unknown */
  fallback?: React.ReactNode;
}

export const WoodcutItemArt: React.FC<WoodcutItemArtProps> = ({
  itemKey,
  className = 'w-10 h-10',
  framed = true,
  fallback = null,
}) => {
  const [failed, setFailed] = useState(false);
  const spec = hasWoodcutItemArt(itemKey) ? ITEM_ATLAS_MAP[itemKey] : null;

  if (!spec || failed) {
    return fallback ? <>{fallback}</> : null;
  }

  const widthPct = 300 * spec.zoom;
  const heightPct = 200 * spec.zoom;
  const cx = (spec.col + 0.5) / 3;
  const cy = (spec.row + 0.5) / 2;
  const leftPct = 50 - cx * widthPct;
  const topPct = 50 - cy * heightPct;

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden select-none ${
        framed
          ? 'bg-[#efe6d2] border border-[#8f7e60]/55 shadow-[inset_0_0_8px_rgba(45,35,20,0.12)]'
          : ''
      } ${className}`}
      aria-label={spec.alt}
    >
      <img
        src={spec.url}
        alt={spec.alt}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailed(true)}
        className="pointer-events-none absolute max-w-none max-h-none mix-blend-multiply"
        style={{
          width: `${widthPct}%`,
          height: `${heightPct}%`,
          left: `${leftPct}%`,
          top: `${topPct}%`,
        }}
      />
    </span>
  );
};
