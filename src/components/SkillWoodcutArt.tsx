import React from 'react';

export type SkillArtKey =
  | 'talk'
  | 'tripwire'
  | 'sabotage'
  | 'distraction'
  | 'brew_drink'
  | 'smoke'
  | 'power_chaos'
  | 'physical_chaos'
  | 'social_chaos'
  | 'order_t1'
  | 'order_t2'
  | 'order_t3'
  | 'order_t4'
  | 'order_t5'
  | 'innovation_t1'
  | 'innovation_t2'
  | 'innovation_t3'
  | 'innovation_t4'
  | 'innovation_t5'
  | 'economy_t1'
  | 'economy_t2'
  | 'economy_t3'
  | 'economy_t4'
  | 'economy_t5'
  | 'doubt_t1'
  | 'doubt_t2'
  | 'doubt_t3'
  | 'doubt_t4'
  | 'doubt_t5';

interface SkillWoodcutArtProps {
  artKey: SkillArtKey;
  muted?: boolean;
  className?: string;
}

/**
 * 1948 European woodcut ink & sepia-wash vignette illustrations (160x96).
 * Crafted with crisp charcoal contours, cross-hatching lines, and warm newsprint tone washes
 * to match the retro dossier poster cards without external image dependencies.
 */
export const SkillWoodcutArt: React.FC<SkillWoodcutArtProps> = ({
  artKey,
  muted = false,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const hatchId = `wh_${artKey}_${uid}`;
  const paperBg = muted ? '#e4ddd0' : '#efe7d6';
  const washA = muted ? '#cbc2b2' : '#d5c7ae';
  const washB = muted ? '#b5ab9a' : '#b8a68a';
  const ink = muted ? '#564d42' : '#231d17';
  const accent = muted
    ? '#7b7060'
    : artKey.startsWith('economy') || artKey === 'distraction'
    ? '#8e621c'
    : artKey.startsWith('order') || artKey === 'talk' || artKey === 'power_chaos'
    ? '#2b4b66'
    : artKey.startsWith('innovation') ||
      artKey === 'tripwire' ||
      artKey === 'sabotage' ||
      artKey === 'physical_chaos'
    ? '#345e48'
    : '#8a2f27';

  return (
    <svg
      viewBox="0 0 160 96"
      className={`block w-full h-full select-none ${muted ? 'opacity-75' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={hatchId}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <line x1="0" y1="0" x2="0" y2="5" stroke={ink} strokeWidth="0.7" opacity="0.22" />
        </pattern>
      </defs>

      {/* Aged newsprint vignette background */}
      <rect width="160" height="96" fill={paperBg} />
      <rect width="160" height="96" fill={`url(#${hatchId})`} opacity="0.55" />

      {/* Artwork by key */}
      {artKey === 'talk' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="8" y="10" width="144" height="50" fill={washA} opacity="0.45" stroke="none" />
          <line x1="20" y1="16" x2="20" y2="56" strokeWidth="1" opacity="0.4" />
          <line x1="140" y1="16" x2="140" y2="56" strokeWidth="1" opacity="0.4" />
          {/* Overhead lamp */}
          <path d="M80 4 V16 M64 24 H96 L88 16 H72 Z" fill={ink} />
          <path d="M68 24 L42 64 H118 L92 24 Z" fill="#fff7e2" opacity="0.35" stroke="none" />
          {/* Table */}
          <polygon points="34,62 126,62 140,86 20,86" fill={washB} />
          <rect x="64" y="66" width="22" height="10" fill={paperBg} strokeWidth="1.2" />
          {/* Three figures */}
          <circle cx="48" cy="40" r="6" fill={ink} />
          <path d="M36 62 C36 49 60 49 60 62" fill={ink} />
          <circle cx="80" cy="37" r="6.5" fill={accent} />
          <path d="M67 62 C67 47 93 47 93 62" fill={accent} />
          <circle cx="112" cy="40" r="6" fill={ink} />
          <path d="M100 62 C100 49 124 49 124 62" fill={ink} />
          {/* Speech spark lines */}
          <path d="M89 32 L98 28 M89 36 L100 36" stroke={ink} strokeWidth="1.3" />
        </g>
      )}

      {artKey === 'power_chaos' && (
        <g stroke={ink} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {/* Broken iron gear */}
          <circle cx="122" cy="64" r="18" fill={washB} />
          <circle cx="122" cy="64" r="8" fill={paperBg} />
          <path d="M122 42 V47 M122 81 V86 M100 64 H105 M139 64 H144 M107 49 L111 53 M133 75 L137 79 M137 49 L133 53 M111 75 L107 79" strokeWidth="4" />
          {/* Snapping chain */}
          <ellipse cx="32" cy="70" rx="14" ry="8" transform="rotate(-26 32 70)" fill="none" strokeWidth="4.5" />
          <ellipse cx="52" cy="58" rx="13" ry="7.5" transform="rotate(-26 52 58)" fill="none" stroke={accent} strokeWidth="4.2" />
          <ellipse cx="96" cy="32" rx="13" ry="7.5" transform="rotate(-26 96 32)" fill="none" stroke={accent} strokeWidth="4.2" />
          <ellipse cx="118" cy="20" rx="14" ry="8" transform="rotate(-26 118 20)" fill="none" strokeWidth="4.5" />
          {/* Impact burst */}
          <path d="M68 42 L61 28 M75 38 L78 22 M84 44 L96 42 M66 52 L58 60 M76 54 L84 68" stroke={ink} strokeWidth="1.8" />
          <circle cx="74" cy="45" r="3" fill={paperBg} />
        </g>
      )}

      {artKey === 'tripwire' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="54" width="160" height="42" fill={washA} opacity="0.55" stroke="none" />
          {/* Alley walls */}
          <polygon points="0,0 38,16 38,68 0,88" fill={washB} />
          <polygon points="160,0 116,14 116,66 160,86" fill={washB} />
          {/* Wooden posts */}
          <rect x="28" y="34" width="8" height="48" fill={ink} />
          <rect x="118" y="30" width="9" height="52" fill={ink} />
          {/* Taut brass tripwire */}
          <path d="M36 58 L118 52" stroke={accent} strokeWidth="2.8" />
          <path d="M36 58 L118 52" stroke="#fff2c8" strokeWidth="0.9" strokeDasharray="6 4" />
          {/* Tension knot & sparks */}
          <circle cx="36" cy="58" r="3" fill={accent} />
          <circle cx="118" cy="52" r="3" fill={accent} />
          <path d="M74 44 L76 50 M82 43 L80 49 M66 64 L68 59" strokeWidth="1.2" opacity="0.6" />
        </g>
      )}

      {artKey === 'sabotage' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {/* Broken stone pile */}
          <polygon points="24,84 52,58 92,62 128,84" fill={washB} />
          <polygon points="58,66 86,52 114,68 102,82 64,82" fill={washA} />
          <path d="M84 52 L92 68 M72 64 L82 76" strokeWidth="1.4" />
          {/* Pickaxe */}
          <path d="M40 76 L104 28" strokeWidth="4.5" stroke={ink} />
          <path d="M76 22 C96 14 116 24 128 40 C112 34 100 32 88 38 C82 32 76 26 76 22 Z" fill={accent} />
          {/* Flying chips */}
          <polygon points="108,52 114,48 116,54" fill={ink} />
          <polygon points="122,42 128,39 127,45" fill={ink} />
          <path d="M116 58 L132 52 M122 66 L140 66" strokeWidth="1.3" />
        </g>
      )}

      {artKey === 'physical_chaos' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {/* Explosion burst */}
          <polygon
            points="92,16 99,36 122,22 108,42 138,44 110,54 134,74 102,62 96,86 84,62 56,74 74,52 46,42 76,40 66,18 86,36"
            fill="#fff3cf"
            stroke={accent}
            strokeWidth="1.8"
          />
          {/* Shattered oil barrel */}
          <path d="M22 50 L48 40 L60 68 L34 80 Z" fill={washB} />
          <path d="M26 60 L54 48 M30 70 L58 58" strokeWidth="1.4" />
          {/* Flying splinters */}
          <path d="M116 22 L144 14 M126 56 L150 62 M60 22 L42 10 M52 78 L34 88" strokeWidth="2.2" />
          <rect x="128" y="28" width="10" height="4" transform="rotate(28 128 28)" fill={ink} />
          <rect x="114" y="72" width="12" height="4" transform="rotate(-18 114 72)" fill={ink} />
        </g>
      )}

      {artKey === 'distraction' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {/* Alley perspective */}
          <polygon points="0,0 56,20 56,64 0,92" fill={washA} opacity="0.6" stroke="none" />
          <polygon points="160,0 108,18 108,68 160,92" fill={washB} opacity="0.65" stroke="none" />
          {/* Distant trenchcoat silhouette */}
          <circle cx="122" cy="34" r="5" fill={ink} />
          <path d="M114 40 H130 L132 76 H112 Z" fill={ink} />
          <line x1="112" y1="30" x2="132" y2="30" strokeWidth="2" />
          {/* Flicking hand on left */}
          <path d="M6 52 C20 48 34 46 46 48 C50 50 50 56 44 57 C48 59 46 65 39 66 C34 72 22 72 8 68 Z" fill={paperBg} strokeWidth="2" />
          <path d="M36 47 C36 38 44 36 48 41" fill="none" strokeWidth="1.8" />
          {/* Tossed coin & arc */}
          <path d="M46 38 Q78 14 108 42" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="4 3" />
          <circle cx="80" cy="27" r="6" fill={accent} stroke={ink} strokeWidth="1.5" />
          <circle cx="80" cy="27" r="3" fill="#f7e2ab" stroke="none" />
        </g>
      )}

      {artKey === 'brew_drink' && (
        <g stroke={ink} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="70" width="160" height="26" fill={washB} opacity="0.55" stroke="none" />
          {/* Erlenmeyer flask */}
          <path d="M68 24 H92 M72 24 V44 L48 80 H112 L88 44 V24" fill={paperBg} strokeWidth="2.2" />
          <path d="M56 68 Q78 60 104 68 L110 78 H50 Z" fill={accent} opacity="0.72" stroke="none" />
          <path d="M56 68 Q78 60 104 68" fill="none" strokeWidth="1.5" />
          {/* Tilted small vial pouring */}
          <g transform="rotate(38 118 26)">
            <rect x="110" y="14" width="16" height="26" rx="3" fill={washA} />
            <rect x="113" y="6" width="10" height="8" fill={ink} />
          </g>
          {/* Vapor bubbles */}
          <circle cx="76" cy="54" r="3" fill={paperBg} />
          <circle cx="84" cy="46" r="2.2" fill={paperBg} />
          <circle cx="79" cy="14" r="2.5" fill={washB} strokeWidth="1.2" />
          <circle cx="88" cy="10" r="3.2" fill={washB} strokeWidth="1.2" />
        </g>
      )}

      {artKey === 'smoke' && (
        <g stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="160" height="96" fill={washA} opacity="0.45" stroke="none" />
          {/* Silhouetted figure fading inside */}
          <circle cx="82" cy="34" r="7" fill={ink} opacity="0.55" stroke="none" />
          <path d="M70 42 H94 L98 86 H66 Z" fill={ink} opacity="0.45" stroke="none" />
          {/* Swirling smoke billows */}
          <path
            d="M12 78 C4 62 24 46 44 52 C48 34 72 28 84 40 C98 22 128 28 130 48 C150 48 156 72 138 82 C122 90 36 90 12 78 Z"
            fill="#f7f2e7"
            opacity="0.92"
            strokeWidth="1.6"
          />
          <path d="M34 66 C48 56 64 60 72 70 M86 58 C100 46 118 50 124 66 M58 48 C68 42 78 44 82 52" fill="none" stroke={ink} strokeWidth="1.2" opacity="0.55" />
          <circle cx="48" cy="32" r="9" fill="#f7f2e7" opacity="0.7" strokeWidth="1" />
          <circle cx="122" cy="24" r="7" fill="#f7f2e7" opacity="0.65" strokeWidth="1" />
        </g>
      )}

      {artKey === 'order_t1' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 32 H64 L72 40 H128 V82 H32 Z" fill={washB} />
          <rect x="44" y="20" width="72" height="54" transform="rotate(-6 80 47)" fill={paperBg} />
          <path d="M56 36 H102 M56 44 H96 M56 52 H84" strokeWidth="1.3" opacity="0.7" />
          <circle cx="100" cy="60" r="10" fill={accent} />
          <circle cx="100" cy="60" r="6" fill="none" stroke={paperBg} strokeWidth="1.1" />
        </g>
      )}

      {artKey === 'order_t2' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 90 C32 62 56 54 80 54 C104 54 128 62 136 90 Z" fill={washB} />
          <path d="M62 56 L80 86 L98 56" fill={paperBg} />
          <path d="M80 58 V84" stroke={accent} strokeWidth="4" />
          <circle cx="80" cy="40" r="14" fill={paperBg} />
          <path d="M46 32 H114 M58 32 L64 14 L80 18 L96 14 L102 32 Z" fill={ink} />
          <path d="M62 28 H98" stroke={accent} strokeWidth="2.5" />
          <line x1="72" y1="39" x2="77" y2="39" strokeWidth="1.8" />
          <line x1="83" y1="39" x2="88" y2="39" strokeWidth="1.8" />
        </g>
      )}

      {artKey === 'order_t3' && (
        <g stroke={ink} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="10" width="120" height="78" fill={washA} />
          <line x1="20" y1="34" x2="140" y2="34" strokeWidth="2.2" />
          <line x1="20" y1="60" x2="140" y2="60" strokeWidth="2.2" />
          {[26, 36, 46, 56, 70, 82, 94, 108, 120].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y={idx % 2 === 0 ? 15 : 18}
              width="7"
              height={idx % 2 === 0 ? 19 : 16}
              fill={idx % 3 === 0 ? accent : ink}
              opacity="0.82"
            />
          ))}
          {[28, 40, 52, 66, 80, 92, 106, 118].map((x, idx) => (
            <rect
              key={`b_${x}`}
              x={x}
              y={40}
              width="8"
              height="20"
              fill={idx % 4 === 1 ? washB : ink}
              opacity="0.78"
            />
          ))}
          {[32, 46, 60, 74, 88, 104, 116].map((x) => (
            <rect key={`c_${x}`} x={x} y={66} width="9" height="22" fill={ink} opacity="0.7" />
          ))}
        </g>
      )}

      {artKey === 'order_t4' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="70" width="160" height="26" fill={washB} opacity="0.55" stroke="none" />
          {/* Rotary desk phone */}
          <path d="M46 78 L54 44 H96 L104 78 Z" fill={ink} />
          <circle cx="75" cy="60" r="11" fill={paperBg} />
          <circle cx="75" cy="60" r="5" fill={accent} />
          {/* Handset */}
          <path d="M36 32 C50 20 100 20 114 32 C116 38 106 42 100 38 H50 C44 42 34 38 36 32 Z" fill={ink} />
          {/* Dispatch paper */}
          <rect x="108" y="34" width="32" height="42" fill={paperBg} />
          <path d="M114 44 H134 M114 52 H132 M114 60 H126" strokeWidth="1.2" />
        </g>
      )}

      {artKey === 'order_t5' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="18,74 142,74 150,88 10,88" fill={washB} />
          <rect x="38" y="54" width="84" height="24" fill={paperBg} />
          <circle cx="62" cy="66" r="7" fill={accent} />
          {/* Rubber stamp */}
          <rect x="86" y="50" width="38" height="10" rx="2" fill={ink} />
          <path d="M98 50 L96 34 C94 26 92 22 92 16 C92 10 118 10 118 16 C118 22 116 26 114 34 L112 50 Z" fill={washB} />
          <circle cx="105" cy="18" r="7" fill={ink} />
        </g>
      )}

      {artKey === 'innovation_t1' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="18" y="58" width="124" height="24" fill={washB} />
          {/* Gear */}
          <circle cx="114" cy="44" r="14" fill={washA} />
          <circle cx="114" cy="44" r="6" fill={paperBg} />
          {/* Wrench */}
          <path d="M30 68 L78 24 C84 18 94 20 96 28 L86 28 L84 34 L90 36 C86 42 78 42 74 36 L34 74 Z" fill={accent} />
          {/* Screwdriver */}
          <path d="M54 74 L98 38" strokeWidth="3.5" />
          <rect x="44" y="68" width="16" height="9" transform="rotate(-38 52 72)" fill={ink} />
        </g>
      )}

      {artKey === 'innovation_t2' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {/* Brass prism device */}
          <rect x="86" y="34" width="44" height="36" rx="4" fill={washB} />
          <circle cx="108" cy="52" r="9" fill={accent} />
          <circle cx="108" cy="52" r="4" fill={paperBg} />
          {/* Magnifying glass */}
          <circle cx="62" cy="44" r="22" fill="#fbf5e6" opacity="0.88" strokeWidth="3" />
          <circle cx="62" cy="44" r="16" fill="none" strokeWidth="1" opacity="0.5" />
          <path d="M78 60 L98 82" strokeWidth="6" stroke={ink} />
          <path d="M52 38 C56 32 64 30 70 34" fill="none" stroke="#fff" strokeWidth="2.2" />
        </g>
      )}

      {artKey === 'innovation_t3' && (
        <g stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Tactical map board */}
          <polygon points="18,62 66,26 144,32 104,80" fill={paperBg} strokeWidth="2" />
          <path d="M42 46 L122 54 M66 26 L60 72 M100 29 L96 76" strokeDasharray="3 3" opacity="0.55" />
          {/* Tactical pieces */}
          <circle cx="58" cy="48" r="5" fill={ink} />
          <circle cx="96" cy="42" r="5" fill={accent} />
          <circle cx="104" cy="60" r="5" fill={ink} />
          <path d="M62 46 Q78 32 92 40" fill="none" stroke={accent} strokeWidth="1.8" />
          <path d="M98 46 L103 55" stroke={ink} strokeWidth="1.6" />
        </g>
      )}

      {artKey === 'innovation_t4' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="72" width="120" height="12" fill={washB} />
          {/* Pipes & flasks */}
          <path d="M44 72 V44 C44 26 78 26 78 44 V72" fill={washA} />
          <rect x="52" y="18" width="18" height="14" fill={ink} />
          <path d="M70 24 H116 V46" fill="none" strokeWidth="3.5" />
          <path d="M104 46 H128 L134 72 H98 Z" fill={accent} opacity="0.8" />
          <circle cx="116" cy="36" r="4" fill={paperBg} />
        </g>
      )}

      {artKey === 'innovation_t5' && (
        <g stroke={ink} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Architectural blueprint */}
          <polygon points="16,24 128,16 144,78 28,84" fill={washA} strokeWidth="2" />
          <rect x="40" y="34" width="68" height="36" fill="none" stroke={accent} strokeWidth="1.6" />
          <line x1="40" y1="52" x2="108" y2="52" stroke={ink} strokeDasharray="3 3" />
          <circle cx="74" cy="52" r="12" fill="none" stroke={ink} />
          {/* Compass */}
          <path d="M106 18 L92 66 M106 18 L122 64 M98 48 H116" stroke={ink} strokeWidth="2" />
        </g>
      )}

      {artKey === 'economy_t1' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {/* Open palm receiving */}
          <path d="M18 68 C42 62 72 60 100 66 C112 68 122 76 112 80 C86 84 44 82 18 78 Z" fill={paperBg} strokeWidth="2" />
          {/* Dropping coins */}
          <circle cx="78" cy="46" r="9" fill={accent} />
          <circle cx="78" cy="46" r="5" fill="#f7e2ab" stroke="none" />
          <circle cx="96" cy="30" r="8" fill={accent} />
          <circle cx="96" cy="30" r="4.5" fill="#f7e2ab" stroke="none" />
          {/* Giving hand top */}
          <path d="M148 16 C128 18 112 20 98 24 C92 26 94 34 104 34 H148 Z" fill={washB} />
        </g>
      )}

      {artKey === 'economy_t2' && (
        <g stroke={ink} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {/* Antique brass balance scale */}
          <path d="M80 18 V76 M56 80 H104 M64 76 H96" strokeWidth="2.4" />
          <path d="M36 30 L124 26" strokeWidth="2.4" />
          {/* Left pan */}
          <path d="M36 30 L24 54 H48 Z" fill="none" strokeWidth="1.4" />
          <path d="M22 54 Q36 66 50 54 Z" fill={accent} />
          {/* Right pan */}
          <path d="M124 26 L112 50 H136 Z" fill="none" strokeWidth="1.4" />
          <path d="M110 50 Q124 62 138 50 Z" fill={accent} />
          <circle cx="80" cy="20" r="4" fill={accent} />
        </g>
      )}

      {artKey === 'economy_t3' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="160" height="96" fill={washA} opacity="0.4" stroke="none" />
          {/* Two informants exchanging envelope */}
          <circle cx="46" cy="32" r="9" fill={ink} />
          <path d="M28 84 C30 56 40 46 56 46 L68 58 L54 84 Z" fill={ink} />
          <path d="M28 24 H64" strokeWidth="3" />
          <circle cx="114" cy="32" r="9" fill={accent} />
          <path d="M132 84 C130 56 120 46 104 46 L92 58 L106 84 Z" fill={accent} />
          <path d="M96 24 H132" strokeWidth="3" />
          {/* Envelope */}
          <rect x="64" y="48" width="32" height="18" fill={paperBg} strokeWidth="1.8" />
          <path d="M64 48 L80 58 L96 48" fill="none" />
        </g>
      )}

      {artKey === 'economy_t4' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="10,64 150,64 158,92 2,92" fill={washB} />
          {/* Three dice */}
          <g transform="rotate(-12 46 52)">
            <rect x="30" y="36" width="32" height="32" rx="4" fill={paperBg} />
            <circle cx="39" cy="45" r="2.2" fill={ink} />
            <circle cx="53" cy="59" r="2.2" fill={ink} />
            <circle cx="46" cy="52" r="2.2" fill={accent} />
          </g>
          <g transform="rotate(14 96 44)">
            <rect x="80" y="28" width="30" height="30" rx="4" fill={paperBg} />
            <circle cx="88" cy="36" r="2" fill={ink} />
            <circle cx="102" cy="36" r="2" fill={ink} />
            <circle cx="88" cy="50" r="2" fill={ink} />
            <circle cx="102" cy="50" r="2" fill={ink} />
          </g>
          <g transform="rotate(-6 122 62)">
            <rect x="110" y="50" width="24" height="24" rx="3" fill={accent} />
            <circle cx="122" cy="62" r="2.4" fill={paperBg} />
          </g>
        </g>
      )}

      {artKey === 'economy_t5' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {/* Open briefcase */}
          <rect x="28" y="42" width="104" height="44" rx="3" fill={washB} strokeWidth="2" />
          <polygon points="28,42 42,18 118,18 132,42" fill={paperBg} strokeWidth="2" />
          <rect x="66" y="12" width="28" height="8" rx="2" fill="none" strokeWidth="2.4" />
          {/* Deeds & stacked coins */}
          <rect x="42" y="26" width="36" height="16" fill={washA} />
          <circle cx="98" cy="36" r="7" fill={accent} />
          <circle cx="110" cy="38" r="7" fill={accent} />
          <rect x="44" y="54" width="72" height="22" fill={paperBg} strokeWidth="1.2" />
          <path d="M54 62 H102 M54 68 H86" strokeWidth="1.2" />
        </g>
      )}

      {artKey === 'doubt_t1' && (
        <g stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="160" height="96" fill={washA} opacity="0.55" stroke="none" />
          {/* Telegraph pole & tangled wires */}
          <line x1="80" y1="16" x2="80" y2="90" strokeWidth="4" />
          <line x1="42" y1="28" x2="118" y2="28" strokeWidth="3.5" />
          <path d="M4 18 Q44 42 80 28 T156 16" fill="none" strokeWidth="1.5" />
          <path d="M4 38 Q48 16 80 28 T156 46" fill="none" stroke={accent} strokeWidth="1.5" />
          <path d="M4 58 Q40 44 120 28 T156 64" fill="none" strokeWidth="1.1" opacity="0.7" />
        </g>
      )}

      {artKey === 'doubt_t2' && (
        <g stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Rainy night duo silhouettes */}
          <circle cx="54" cy="34" r="10" fill={ink} />
          <path d="M30 88 C32 56 42 46 54 46 C66 46 76 56 78 88 Z" fill={ink} />
          <circle cx="106" cy="40" r="9" fill={accent} />
          <path d="M84 88 C86 60 96 50 106 50 C116 50 126 60 128 88 Z" fill={accent} />
          {/* Diagonal rain ticks */}
          <path d="M18 14 L12 28 M42 12 L36 26 M84 16 L78 30 M124 12 L118 26 M142 26 L136 40" stroke={ink} strokeWidth="1" opacity="0.4" />
        </g>
      )}

      {artKey === 'doubt_t3' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {/* Breaking chain freeing outcome card */}
          <rect x="64" y="18" width="32" height="58" transform="rotate(-10 80 47)" fill={paperBg} strokeWidth="2" />
          <ellipse cx="42" cy="54" rx="14" ry="8" transform="rotate(-24 42 54)" fill="none" strokeWidth="4" />
          <ellipse cx="118" cy="42" rx="14" ry="8" transform="rotate(-24 118 42)" fill="none" stroke={accent} strokeWidth="4" />
          <path d="M56 38 L52 24 M102 62 L112 74 M94 22 L106 14" stroke={accent} strokeWidth="1.8" />
        </g>
      )}

      {artKey === 'doubt_t4' && (
        <g stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Open folder with flying loose pages */}
          <polygon points="18,68 78,52 104,78 44,88" fill={paperBg} strokeWidth="1.8" />
          <polygon points="78,52 136,42 148,70 104,78" fill={washB} strokeWidth="1.8" />
          <rect x="86" y="18" width="26" height="20" transform="rotate(14 99 28)" fill={paperBg} />
          <rect x="44" y="20" width="28" height="22" transform="rotate(-18 58 31)" fill={washA} />
          <path d="M90 26 H106 M50 28 H64" strokeWidth="1.1" />
        </g>
      )}

      {artKey === 'doubt_t5' && (
        <g stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="68" width="160" height="28" fill={washB} opacity="0.55" stroke="none" />
          {[28, 54, 80, 106, 132].map((cx, i) => (
            <g key={cx}>
              <circle
                cx={cx}
                cy={i === 3 ? 32 : 38}
                r={i === 3 ? 8 : 7}
                fill={i === 3 ? accent : ink}
                opacity={i === 3 ? 1 : 0.72}
              />
              <path
                d={`M${cx - 11} 76 C${cx - 10} ${i === 3 ? 46 : 52} ${cx + 10} ${
                  i === 3 ? 46 : 52
                } ${cx + 11} 76 Z`}
                fill={i === 3 ? accent : ink}
                opacity={i === 3 ? 0.95 : 0.65}
              />
            </g>
          ))}
        </g>
      )}

      {artKey === 'social_chaos' && (
        <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="68" width="160" height="28" fill={washB} opacity="0.5" stroke="none" />
          {/* Left whispering / agitating silhouette */}
          <circle cx="38" cy="34" r="9" fill={ink} />
          <path d="M22 86 C22 58 28 46 38 46 C48 46 54 58 54 86 Z" fill={ink} />
          {/* Right reacting silhouette */}
          <circle cx="124" cy="34" r="9" fill={washB} strokeWidth="1.8" />
          <path d="M108 86 C108 58 114 46 124 46 C134 46 140 58 140 86 Z" fill={washB} strokeWidth="1.8" />
          {/* Megaphone / sound burst between them */}
          <polygon points="54,40 86,24 86,56 54,46" fill={accent} />
          <path d="M92 30 Q100 40 92 50" fill="none" stroke={accent} strokeWidth="2" />
          <path d="M98 22 Q110 40 98 58" fill="none" stroke={accent} strokeWidth="1.6" opacity="0.85" />
          {/* Shattered rumor sparks */}
          <path d="M68 18 L64 8 M78 16 L84 6 M72 64 L68 74 M82 62 L88 74" stroke={ink} strokeWidth="1.4" />
        </g>
      )}

      {/* Subtle woodcut frame inner border */}
      <rect
        x="0.75"
        y="0.75"
        width="158.5"
        height="94.5"
        fill="none"
        stroke={ink}
        strokeWidth="1.5"
        opacity="0.7"
      />
    </svg>
  );
};
