import React from 'react';

interface SceneArtProps {
  artKey: string;
  sceneName: string;
}

export const SceneArt: React.FC<SceneArtProps> = ({ artKey, sceneName }) => {
  const renderMotif = () => {
    switch (artKey) {
      case 'road-bike':
        return (
          <g transform="translate(300 105)">
            <ellipse cx="205" cy="245" rx="220" ry="18" fill="#827968" fillOpacity="0.22" />
            <circle className="stroke-[#292720] fill-none" strokeWidth="3.2" cx="80" cy="205" r="68" />
            <circle className="stroke-[#292720] fill-none" strokeWidth="1.5" strokeDasharray="6 6" cx="80" cy="205" r="54" />
            <circle className="stroke-[#292720] fill-none" strokeWidth="3.2" cx="330" cy="205" r="68" />
            <circle className="stroke-[#292720] fill-none" strokeWidth="1.5" strokeDasharray="6 6" cx="330" cy="205" r="54" />
            <path
              className="stroke-[#292720] fill-none"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M80 205l90-140 85 140H80l56-95h80l114 95m-140-55 45 55m-25-72 22-16"
            />
            <path className="fill-[#34312b] stroke-[#292720]" strokeWidth="2" d="M145 55h56l15 14h-93z" />
            {/* Broken chain dangling */}
            <path className="stroke-[#7a2e29] fill-none" strokeWidth="2.5" strokeDasharray="4 3" d="M80 205q55 34 115 26" />
          </g>
        );
      case 'yard':
        return (
          <g>
            <path className="fill-[#827968]/25 stroke-[#292720]" strokeWidth="2" d="M65 345V110l245-80 245 80v235z" />
            <path
              className="stroke-[#292720] fill-none"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M50 116 310 13l260 103M91 118v227m123-266v266m124-266v266m123-227v227M75 207h475M75 283h475"
            />
            {/* Crow silhouette on wall & yard tree */}
            <path className="stroke-[#292720] fill-none" strokeWidth="3" d="M740 345q18-120 48 0l45 20H700z" />
            <circle className="fill-[#34312b] stroke-[#292720]" strokeWidth="2" cx="779" cy="190" r="11" />
            <path className="stroke-[#292720] fill-none" strokeWidth="2" d="M788 188l12 4-10 5" />
            {/* Disturbed earth & fallen nest hint */}
            <path className="stroke-[#7a2e29] fill-none" strokeWidth="2" d="M620 342q22-12 44 0t44 0" />
          </g>
        );
      case 'cellar':
        return (
          <g>
            <path className="fill-[#827968]/25 stroke-[#292720]" strokeWidth="2" d="M80 340V93l420-30 420 30v247z" />
            <path
              className="stroke-[#292720] fill-none"
              strokeWidth="3"
              strokeLinecap="round"
              d="M80 93 500 36l420 57M150 102v238m160-249v249m190-263v263m190-249v249m160-238v238M270 255h460v80H270z"
            />
            <circle className="stroke-[#292720] fill-[#e9e2d3]/60" strokeWidth="3" cx="500" cy="147" r="58" />
            <path className="stroke-[#292720] fill-none" strokeWidth="3" strokeLinecap="round" d="M500 92v55l38 26M0 355h1000" />
            {/* Meeting table & TV outline */}
            <rect className="fill-[#34312b]/15 stroke-[#292720]" strokeWidth="2.2" x="425" y="275" width="150" height="58" />
            <path className="stroke-[#292720]" strokeWidth="2" d="M470 275l-15-24M530 275l15-24" />
          </g>
        );
      case 'park':
        return (
          <g>
            <path className="fill-[#827968]/20 stroke-[#292720]" strokeWidth="2" d="M120 345h760v24H120z" />
            {/* Cracked statue pedestal */}
            <path className="fill-[#827968]/30 stroke-[#292720]" strokeWidth="3" d="M415 345V210h170v135z" />
            <path
              className="stroke-[#292720] fill-none"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M445 210l20-95 35-25 45 30 15 90"
            />
            {/* Explosion crack lines */}
            <path className="stroke-[#7a2e29] fill-none" strokeWidth="2.8" d="M500 120l-22 36 18 28-14 26M515 135l34 22-14 34" />
            {/* Park lamps */}
            <path className="stroke-[#292720] fill-none" strokeWidth="2.5" d="M220 345V150m0 0h36m524 195V150m0 0h-36" />
            <circle className="fill-[#e9e2d3] stroke-[#292720]" strokeWidth="2" cx="256" cy="162" r="12" />
            <circle className="fill-[#e9e2d3] stroke-[#292720]" strokeWidth="2" cx="744" cy="162" r="12" />
          </g>
        );
      case 'sewer':
        return (
          <g>
            <path className="fill-[#34312b]/18 stroke-[#292720]" strokeWidth="3" d="M120 365V190a380 175 0 0 1 760 0v175z" />
            <path className="fill-[#e9e2d3]/40 stroke-[#292720]" strokeWidth="2.5" d="M260 365V235a240 120 0 0 1 480 0v130z" />
            <path className="stroke-[#292720] fill-none" strokeWidth="2.5" d="M360 365V270a140 80 0 0 1 280 0v95" />
            {/* Valve wheel */}
            <circle className="stroke-[#7a2e29] fill-none" strokeWidth="3.5" cx="310" cy="240" r="34" />
            <path className="stroke-[#7a2e29]" strokeWidth="3" d="M310 206v68M276 240h68" />
            {/* Water surface */}
            <path className="stroke-[#292720] fill-none" strokeWidth="2" d="M120 335q60-12 120 0t120 0 120 0 120 0 120 0 120 0" />
          </g>
        );
      case 'coast':
      case 'deck':
        return (
          <g>
            <path className="fill-[#827968]/25 stroke-[#292720]" strokeWidth="2" d="M0 290q130-35 270 0t250 0 250 0 230 0v140H0z" />
            <path className="stroke-[#292720] fill-none" strokeWidth="3" d="M80 345h850M250 290V140h470v150M250 140l235-92 235 92M430 145v145m118-145v145M670 180h120v120H670z" />
            <path className="stroke-[#292720] fill-none" strokeWidth="3" d="M735 180q60-95 0-145q-60 50 0 145M710 205h50m-35 25h20" />
            <path className="fill-[#34312b] stroke-[#292720]" strokeWidth="2" d="M810 277l26-53 26 53z" />
          </g>
        );
      case 'cargo':
      case 'dining':
      case 'cabin':
      default:
        return (
          <g>
            <rect className="fill-[#827968]/24 stroke-[#292720]" strokeWidth="2.5" x="190" y="60" width="620" height="300" />
            <path
              className="stroke-[#292720] fill-none"
              strokeWidth="2.8"
              d="M190 130h620M240 130v230m120-230v230m120-230v230m120-230v230m120-230v230M160 360h680M310 245q190-100 380 0v60H310z"
            />
            <circle className="fill-[#34312b] stroke-[#292720]" strokeWidth="2" cx="500" cy="175" r="26" />
            <path className="stroke-[#292720] fill-none" strokeWidth="3" d="M500 202v98m-56-63 56-35 57 35" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 1000 430" className="w-full h-full drop-shadow-[0_6px_2px_rgba(81,74,62,0.2)]" role="img" aria-label={sceneName}>
      <defs>
        <pattern id="ink-hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
          <path d="M0 0v8" stroke="#38342d" strokeOpacity="0.22" />
        </pattern>
      </defs>
      <rect width="1000" height="430" fill="url(#ink-hatch)" />
      {renderMotif()}
    </svg>
  );
};
