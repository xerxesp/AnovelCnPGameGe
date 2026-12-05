import React, { useEffect, useRef, useState } from 'react';
import { Compass, FileText, Search, Sparkles } from 'lucide-react';
import {
  CRPG_MAPS,
  DOSSIER_MAP,
  type MapEntityDef,
  type MapId,
} from '../data/crpgWorld';

interface IsometricMapProps {
  mapId: MapId;
  playerPos: { x: number; y: number };
  onMovePlayer: (pos: { x: number; y: number }) => void;
  onInteractEntity: (entity: MapEntityDef) => void;
  collectedDossiers: Set<string>;
  extractedPassages: Set<string>;
  interactedEntities: Set<string>;
  verifiedTargetIds: Set<string>;
  completedBranchKeys: Set<string>;
  activeEntityId: string | null;
  controlsDisabled: boolean;
}

const VIEW_W = 1000;
const VIEW_H = 620;

export const IsometricMap: React.FC<IsometricMapProps> = ({
  mapId,
  playerPos,
  onMovePlayer,
  onInteractEntity,
  collectedDossiers,
  extractedPassages,
  interactedEntities,
  verifiedTargetIds,
  activeEntityId,
  controlsDisabled,
}) => {
  const mapDef = CRPG_MAPS[mapId];
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [walkTarget, setWalkTarget] = useState<{
    x: number;
    y: number;
    entity?: MapEntityDef;
  } | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Reset pending walk destination on map switch
  useEffect(() => {
    setWalkTarget(null);
  }, [mapId]);

  // Smooth step-by-step character walking toward clicked target
  useEffect(() => {
    if (!walkTarget) return;
    let frameId = 0;
    const speed = 6.2;

    const tick = () => {
      const dx = walkTarget.x - playerPos.x;
      const dy = walkTarget.y - playerPos.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= 16) {
        onMovePlayer({ x: walkTarget.x, y: walkTarget.y });
        const arrivedEntity = walkTarget.entity;
        setWalkTarget(null);
        if (arrivedEntity) {
          onInteractEntity(arrivedEntity);
        }
        return;
      }

      const nx = playerPos.x + (dx / dist) * speed;
      const ny = playerPos.y + (dy / dist) * speed;
      onMovePlayer({ x: nx, y: ny });
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [walkTarget, playerPos, onMovePlayer, onInteractEntity]);

  // WASD / Arrow keys strolling
  useEffect(() => {
    if (controlsDisabled) return;
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const step = 22;
      let dx = 0;
      let dy = 0;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') dy = -step;
      else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') dy = step;
      else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') dx = step;
      else return;

      e.preventDefault();
      setWalkTarget(null);
      const { minX, maxX, minY, maxY } = mapDef.walkBounds;
      onMovePlayer({
        x: Math.max(minX, Math.min(maxX, playerPos.x + dx)),
        y: Math.max(minY, Math.min(maxY, playerPos.y + dy)),
      });
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [controlsDisabled, mapDef.walkBounds, playerPos, onMovePlayer]);

  const handleFloorClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (controlsDisabled) return;
    if ((e.target as HTMLElement).closest('[data-entity="true"]')) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    const { minX, maxX, minY, maxY } = mapDef.walkBounds;
    setWalkTarget({
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y)),
    });
  };

  const handleEntityClick = (entity: MapEntityDef) => {
    if (controlsDisabled) return;
    const dist = Math.hypot(entity.x - playerPos.x, entity.y - playerPos.y);
    if (dist <= 95) {
      setWalkTarget(null);
      onInteractEntity(entity);
      return;
    }
    // Walk close to entity then trigger interaction
    const angle = Math.atan2(playerPos.y - entity.y, playerPos.x - entity.x);
    const stopX = entity.x + Math.cos(angle) * 44;
    const stopY = entity.y + Math.sin(angle) * 32;
    const { minX, maxX, minY, maxY } = mapDef.walkBounds;
    setWalkTarget({
      x: Math.max(minX, Math.min(maxX, stopX)),
      y: Math.max(minY, Math.min(maxY, stopY)),
      entity,
    });
  };

  const renderArchitecture = () => {
    switch (mapId) {
      case 'yard':
        return (
          <g>
            {/* Isometric Courtyard Slab */}
            <polygon
              points="500,150 915,355 500,560 85,355"
              fill="#232a32"
              stroke="#4d5966"
              strokeWidth="2"
            />
            <polygon
              points="500,165 895,355 500,545 105,355"
              fill="url(#iso-cobble)"
              opacity="0.7"
            />
            {/* Courtyard House North-West Wall */}
            <polygon
              points="135,280 495,105 495,190 135,365"
              fill="#2d343c"
              stroke="#5c6875"
              strokeWidth="2"
            />
            <polygon
              points="120,275 495,90 520,105 145,290"
              fill="#3d352e"
              stroke="#6e6357"
              strokeWidth="1.5"
            />
            {/* Warm lit neighbor window */}
            <polygon
              points="240,245 305,212 305,260 240,293"
              fill="#d69c4a"
              fillOpacity="0.48"
              stroke="#e8c382"
              strokeWidth="1.5"
            />
            {/* Garden Stone Wall North-East */}
            <polygon
              points="500,155 860,335 860,370 500,190"
              fill="#2a3038"
              stroke="#5a6470"
              strokeWidth="1.8"
            />
            {/* Wrought Iron Yard Gate & Road Curb */}
            <path
              d="M 555,515 L 870,360"
              stroke="#7e8894"
              strokeWidth="4"
              strokeDasharray="16 8"
              opacity="0.45"
            />
            {/* Gas Streetlamp Pool */}
            <circle cx="670" cy="380" r="115" fill="url(#lamp-glow)" />
            <circle cx="370" cy="435" r="85" fill="url(#lamp-glow)" />
          </g>
        );

      case 'cellar':
        return (
          <g>
            {/* Vaulted Underground Brick Floor */}
            <polygon
              points="500,135 925,350 500,565 75,350"
              fill="#26221e"
              stroke="#685b4c"
              strokeWidth="2.5"
            />
            <polygon
              points="500,150 905,350 500,550 95,350"
              fill="url(#iso-brick)"
              opacity="0.65"
            />
            {/* Brick Arch Back Walls */}
            <polygon
              points="110,330 500,135 500,210 110,405"
              fill="#332b24"
              stroke="#6b5d4e"
              strokeWidth="2"
            />
            <polygon
              points="500,135 890,330 890,405 500,210"
              fill="#2c251f"
              stroke="#6b5d4e"
              strokeWidth="2"
            />
            {/* Center Oak Council Table (Isometric) */}
            <polygon
              points="500,285 630,350 500,415 370,350"
              fill="#4d3b2b"
              stroke="#8c7256"
              strokeWidth="2"
            />
            <polygon
              points="370,350 500,415 500,432 370,367"
              fill="#382a1e"
              stroke="#6e5740"
              strokeWidth="1.5"
            />
            <polygon
              points="500,415 630,350 630,367 500,432"
              fill="#2e2218"
              stroke="#6e5740"
              strokeWidth="1.5"
            />
            {/* Warm Overhead Table Lamp Glow & TV Blue-Gray Glow */}
            <circle cx="500" cy="345" r="150" fill="url(#lamp-glow)" />
            <circle cx="495" cy="225" r="65" fill="url(#cold-glow)" />
          </g>
        );

      case 'park':
        return (
          <g>
            {/* Wet Nocturnal Plaza Diamond */}
            <polygon
              points="500,145 920,355 500,565 80,355"
              fill="#1c2529"
              stroke="#485d66"
              strokeWidth="2"
            />
            <polygon
              points="500,160 898,355 500,550 102,355"
              fill="url(#iso-cobble)"
              opacity="0.6"
            />
            {/* Central Circular Marble Plaza */}
            <ellipse
              cx="495"
              cy="345"
              rx="155"
              ry="84"
              fill="#283238"
              stroke="#677a85"
              strokeWidth="2"
            />
            {/* Cracked Pedestal */}
            <polygon
              points="495,295 545,320 495,345 445,320"
              fill="#475159"
              stroke="#8f9ca6"
              strokeWidth="1.8"
            />
            <path d="M 480,308 L 502,326 L 492,340" stroke="#a84b44" strokeWidth="2.5" fill="none" />
            {/* Police Cordon Line */}
            <path
              d="M 355,345 Q 495,435 645,340"
              stroke="#c8964b"
              strokeWidth="2"
              strokeDasharray="10 8"
              fill="none"
              opacity="0.8"
            />
            {/* Storm Drain / Sewer Grate on East Side */}
            <ellipse cx="785" cy="355" rx="46" ry="26" fill="#14191c" stroke="#5b6e78" strokeWidth="2" />
            <circle cx="495" cy="330" r="120" fill="url(#cold-glow)" />
            <circle cx="785" cy="355" r="85" fill="url(#lamp-glow)" />
          </g>
        );

      case 'harbor':
      default:
        return (
          <g>
            {/* Dark Foggy Sea Water */}
            <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="#111920" />
            <path
              d="M 40,180 Q 250,155 460,185 T 960,175 M 20,515 Q 280,490 540,520 T 980,505"
              stroke="#2a3c4a"
              strokeWidth="2"
              fill="none"
              opacity="0.6"
            />
            {/* Wooden Harbor Pier (West) */}
            <polygon
              points="100,320 350,195 450,245 200,370"
              fill="#332b24"
              stroke="#6b5d4e"
              strokeWidth="2"
            />
            {/* Steel Cargo Ship Hull & Deck (Isometric) */}
            <polygon
              points="260,365 650,170 890,290 500,485"
              fill="#242c33"
              stroke="#6f7f8c"
              strokeWidth="2.5"
            />
            <polygon
              points="260,365 500,485 500,520 260,400"
              fill="#192026"
              stroke="#4f5d69"
              strokeWidth="2"
            />
            <polygon
              points="500,485 890,290 890,325 500,520"
              fill="#14191f"
              stroke="#4f5d69"
              strokeWidth="2"
            />
            {/* Ship Cabin Superstructure */}
            <polygon
              points="350,275 510,195 610,245 450,325"
              fill="#313942"
              stroke="#7e8e9c"
              strokeWidth="1.8"
            />
            {/* Warm Ship Lantern Glows */}
            <circle cx="515" cy="275" r="125" fill="url(#lamp-glow)" />
            <circle cx="685" cy="420" r="105" fill="url(#lamp-glow)" />
          </g>
        );
    }
  };

  return (
    <div className="relative w-full h-full bg-[#13181e] overflow-hidden select-none">
      {/* Subtle Top-Left Area Plaque */}
      <div className="absolute top-3 left-3 z-20 pointer-events-none bg-[#161c22]/90 border border-[#59636e] px-3.5 py-2 text-[#e8decb] max-w-md">
        <div className="text-[11px] font-mono-num text-[#b89b6a] tracking-wide">
          {mapDef.district}
        </div>
        <div className="text-sm font-bold text-[#f3ede0] mt-0.5">{mapDef.name}</div>
        <p className="text-[11px] text-[#b9c0c7] mt-0.5 leading-snug">{mapDef.atmosphere}</p>
      </div>

      {/* Subtle Bottom-Left Controls Hint */}
      <div className="absolute bottom-3 left-3 z-20 pointer-events-none bg-[#161c22]/88 border border-[#46505a] px-3 py-1.5 text-[11px] text-[#b9c0c7]">
        点击地面或 WASD 移动 · 点击人物、资料或现场物证直接走近交互
      </div>

      {/* Interactive 2.5D Isometric SVG Map */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid slice"
        onClick={handleFloorClick}
        className="w-full h-full cursor-crosshair"
        role="application"
        aria-label={`${mapDef.name}等距探索地图`}
      >
        <defs>
          <pattern id="iso-cobble" width="44" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 22 0 L 44 12 L 22 24 L 0 12 Z"
              fill="none"
              stroke="#5c6a78"
              strokeWidth="0.8"
              strokeOpacity="0.35"
            />
          </pattern>
          <pattern id="iso-brick" width="44" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 22 0 L 44 12 L 22 24 L 0 12 Z"
              fill="none"
              stroke="#8f785f"
              strokeWidth="0.8"
              strokeOpacity="0.35"
            />
          </pattern>
          <radialGradient id="lamp-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e5aa52" stopOpacity="0.32" />
            <stop offset="55%" stopColor="#c88a3b" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#c88a3b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="cold-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7db2cc" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#7db2cc" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="player-lantern" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f2c478" stopOpacity="0.36" />
            <stop offset="60%" stopColor="#c8964b" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#c8964b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Nocturnal Sky / Fog Base */}
        <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="#14191f" />

        {/* District Isometric Diorama */}
        {renderArchitecture()}

        {/* Walk Target Indicator */}
        {walkTarget && (
          <g transform={`translate(${walkTarget.x}, ${walkTarget.y})`} className="pointer-events-none">
            <ellipse cx="0" cy="0" rx="16" ry="8" fill="none" stroke="#e5b96c" strokeWidth="1.8" strokeDasharray="4 3" />
            <circle cx="0" cy="0" r="2.5" fill="#e5b96c" />
          </g>
        )}

        {/* Map Entities (NPCs, Dossiers, Crime Scene Objects, Portals) */}
        {mapDef.entities.map((ent) => {
          const isHovered = hoveredId === ent.id;
          const isActive = activeEntityId === ent.id;
          const hasBranchBeacon = Boolean(
            ent.highlightOnTargets?.some((tid) => verifiedTargetIds.has(tid))
          );

          let dossierUnfinished = false;
          if (ent.kind === 'dossier' && ent.dossierId) {
            const dos = DOSSIER_MAP[ent.dossierId];
            const collected = collectedDossiers.has(ent.dossierId);
            const allExtracted = dos?.passages.every((p) => extractedPassages.has(p.id));
            dossierUnfinished = !collected || !allExtracted;
          }

          const visited = interactedEntities.has(ent.id);

          return (
            <g
              key={ent.id}
              data-entity="true"
              transform={`translate(${ent.x}, ${ent.y})`}
              onMouseEnter={() => setHoveredId(ent.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === ent.id ? null : prev))}
              onClick={(e) => {
                e.stopPropagation();
                handleEntityClick(ent);
              }}
              className="cursor-pointer"
            >
              {/* Ground Shadow & Selection Ring */}
              <ellipse
                cx="0"
                cy="6"
                rx={isHovered || isActive ? 26 : 21}
                ry={isHovered || isActive ? 12 : 9.5}
                fill="#0b0e12"
                fillOpacity="0.65"
                stroke={
                  hasBranchBeacon
                    ? '#e5aa52'
                    : isHovered || isActive
                    ? '#e8decb'
                    : ent.kind === 'dossier' && dossierUnfinished
                    ? '#d9a452'
                    : 'transparent'
                }
                strokeWidth="1.8"
              />

              {/* Visual Token by Kind */}
              {ent.kind === 'npc' && (
                <g transform="translate(0, -18)">
                  {/* Character cloak / bust */}
                  <path
                    d="M -14,20 Q -12,4 0,2 Q 12,4 14,20 Z"
                    fill={ent.accent || '#5d6b78'}
                    stroke="#e8decb"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="0"
                    cy="-4"
                    r="11"
                    fill="#e8decb"
                    stroke={isHovered || isActive ? '#e5aa52' : '#24221d'}
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#24221d"
                    fontFamily="Noto Serif SC"
                  >
                    {ent.monogram || '人'}
                  </text>
                </g>
              )}

              {ent.kind === 'dossier' && (
                <g transform="translate(0, -14)">
                  <rect
                    x="-13"
                    y="-12"
                    width="26"
                    height="22"
                    fill={dossierUnfinished ? '#e9d8b3' : '#b8ad9a'}
                    stroke={dossierUnfinished ? '#9a6b1f' : '#5d564b'}
                    strokeWidth="2"
                  />
                  <line x1="-8" y1="-5" x2="8" y2="-5" stroke="#5d564b" strokeWidth="1.6" />
                  <line x1="-8" y1="0" x2="6" y2="0" stroke="#5d564b" strokeWidth="1.6" />
                  <line x1="-8" y1="5" x2="4" y2="5" stroke="#7a2e29" strokeWidth="1.6" />
                </g>
              )}

              {ent.kind === 'object' && (
                <g transform="translate(0, -14)">
                  <circle
                    cx="0"
                    cy="0"
                    r="13"
                    fill={visited ? '#2c343d' : '#7a2e29'}
                    stroke="#e8decb"
                    strokeWidth="1.8"
                  />
                  <circle cx="-1" cy="-1" r="4.5" fill="none" stroke="#f3ede0" strokeWidth="1.6" />
                  <line x1="2.5" y1="2.5" x2="6.5" y2="6.5" stroke="#f3ede0" strokeWidth="1.8" />
                </g>
              )}

              {ent.kind === 'portal' && (
                <g transform="translate(0, -10)">
                  <polygon
                    points="0,-14 14,0 0,14 -14,0"
                    fill="#1f2c36"
                    stroke="#c8964b"
                    strokeWidth="2"
                  />
                  <circle cx="0" cy="0" r="3" fill="#e5b96c" />
                </g>
              )}

              {/* Branch Quest Highlight Tag above entity */}
              {hasBranchBeacon && (
                <g transform="translate(0, -48)">
                  <rect
                    x="-34"
                    y="-10"
                    width="68"
                    height="17"
                    fill="#7a2e29"
                    stroke="#e5b96c"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="2"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#f5efe2"
                    fontFamily="Noto Serif SC"
                  >
                    分歧触发
                  </text>
                </g>
              )}

              {/* Crisp Diegetic Name Plate */}
              <g transform="translate(0, 24)">
                <rect
                  x={-(ent.name.length * 6.5 + 14)}
                  y="-10"
                  width={ent.name.length * 13 + 28}
                  height="20"
                  fill={isHovered || isActive ? '#e8decb' : '#161c22'}
                  fillOpacity={isHovered || isActive ? '0.98' : '0.88'}
                  stroke={isHovered || isActive ? '#7a2e29' : '#5c6670'}
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={isHovered || isActive ? '700' : '500'}
                  fill={isHovered || isActive ? '#24221d' : '#e8decb'}
                  fontFamily="Noto Serif SC"
                >
                  {ent.name}
                </text>
              </g>
            </g>
          );
        })}

        {/* Controllable Player Character (Nocturnal Investigator with Lantern Aura) */}
        <g
          transform={`translate(${playerPos.x}, ${playerPos.y})`}
          className="pointer-events-none"
        >
          {/* Moving Lantern Halo */}
          <circle cx="0" cy="-12" r="78" fill="url(#player-lantern)" />
          {/* Ground Shadow */}
          <ellipse cx="0" cy="7" rx="17" ry="8" fill="#090c10" fillOpacity="0.72" />
          {/* Trenchcoat Silhouette */}
          <path
            d="M -11,5 L -8,-16 L 8,-16 L 11,5 Q 0,9 -11,5 Z"
            fill="#2b3138"
            stroke="#e5b96c"
            strokeWidth="1.6"
          />
          {/* Hat / Head */}
          <circle cx="0" cy="-22" r="7" fill="#e8decb" stroke="#24221d" strokeWidth="1.5" />
          <ellipse cx="0" cy="-27" rx="11" ry="3" fill="#24221d" stroke="#c8964b" strokeWidth="1" />
          {/* Held Brass Lantern */}
          <circle cx="11" cy="-8" r="3.5" fill="#f7cf79" />
        </g>
      </svg>

      {/* Subtle Map Legend Pill-Free Strip at Top Right */}
      <div className="absolute top-3 right-3 z-20 pointer-events-none bg-[#161c22]/88 border border-[#46505a] px-2.5 py-1.5 text-[11px] text-[#c7ccd1] flex items-center gap-3">
        <span className="inline-flex items-center gap-1">
          <FileText className="w-3 h-3 text-[#e5b96c]" />
          <span>资料</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Search className="w-3 h-3 text-[#d9776f]" />
          <span>物证</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Compass className="w-3 h-3 text-[#8bb6cc]" />
          <span>通道</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[#e5b96c]" />
          <span>分歧</span>
        </span>
      </div>
    </div>
  );
};
