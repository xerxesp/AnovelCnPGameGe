import React from 'react';
import type { TruthTargetOption } from '../data/gameData';

interface TruthEmblemProps {
  emblem?: TruthTargetOption['emblem'] | null;
  verified?: boolean;
}

export const TruthEmblem: React.FC<TruthEmblemProps> = ({ emblem, verified }) => {
  const stroke = verified ? '#2b5941' : '#24221d';
  const accent = verified ? '#7a2e29' : '#8c8374';

  const renderGlyph = () => {
    switch (emblem) {
      case 'neighbor':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 34v-12l12-9 12 9v12" />
            <circle cx="24" cy="24" r="4" />
            <path d="M18 34c1-4 11-4 12 0" />
          </g>
        );
      case 'crow':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 30c4-10 12-16 20-16 3 0 6 2 8 4l-6 2c-1 6-6 12-14 14l-8-4z" />
            <circle cx="28" cy="18" r="1.4" fill={stroke} />
          </g>
        );
      case 'friend':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="19" cy="18" r="5" />
            <path d="M11 35c1-6 15-6 16 0" />
            <path stroke={accent} d="M31 15l5 5-5 5M28 20h8" />
          </g>
        );
      case 'strike':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 35h20M18 35V20l6-7 6 7v15" />
            <path stroke={accent} d="M24 13v-5M17 15l-4-3M31 15l4-3" />
          </g>
        );
      case 'street':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 24l18-9v18l-18-9z" />
            <path d="M17 26l2 8h4l-2-7" />
            <path stroke={accent} d="M34 19c2 2 2 8 0 10" />
          </g>
        );
      case 'academic':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 18l14-6 14 6-14 6-14-6z" />
            <path d="M15 21v9c0 2 18 2 18 0v-9" />
            <path stroke={accent} d="M36 19v11" />
          </g>
        );
      case 'party':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 14h16l-6 12v8h-4v-8l-6-12z" />
            <path d="M19 34h10" />
            <path stroke={accent} d="M24 9v2M19 10l1 2M29 10l-1 2" />
          </g>
        );
      case 'judge':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16h24M24 12v22M16 34h16" />
            <path d="M14 16l-4 9h8l-4-9zM34 16l-4 9h8l-4-9z" />
          </g>
        );
      case 'streamer':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="11" y="13" width="26" height="17" rx="2" />
            <path d="M18 35h12M24 30v5" />
            <path stroke={accent} d="M22 18l6 3.5-6 3.5v-7z" />
          </g>
        );
      case 'phd':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="12" y="12" width="24" height="24" />
            <path d="M17 19h14M17 24h14M17 29h8" />
            <circle cx="31" cy="29" r="3" stroke={accent} />
          </g>
        );
      case 'astro':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="24" cy="24" r="11" />
            <path stroke={accent} d="M24 10v28M10 24h28" />
            <circle cx="24" cy="24" r="3" />
          </g>
        );
      case 'anta':
      case 'mother':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 34h24M15 34V18h18v16" />
            <path d="M12 18l12-7 12 7" />
            <path stroke={accent} d="M20 24h8M24 20v10" />
          </g>
        );
      case 'landlord':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="19" cy="21" r="6" />
            <path d="M24 24l12 10M31 30l-3 3M34 32l-3 3" />
          </g>
        );
      case 'captain':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="24" cy="14" r="3" />
            <path d="M24 17v18M17 22h14M14 27c0 6 4 9 10 9s10-3 10-9" />
          </g>
        );
      case 'none':
        return (
          <g stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="24" cy="24" r="11" strokeDasharray="4 3" />
            <path stroke={accent} d="M17 17l14 14" />
          </g>
        );
      default:
        return (
          <g stroke={accent} strokeWidth="1.8" fill="none" strokeLinecap="round">
            <circle cx="24" cy="20" r="6" strokeDasharray="3 3" />
            <path d="M14 35c2-6 18-6 20 0" strokeDasharray="3 3" />
            <text x="24" y="23" textAnchor="middle" fontSize="10" fill={accent} stroke="none" fontFamily="Noto Serif SC">
              ？
            </text>
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0 bg-[#e7dfd0] border border-[#9e9482]" aria-hidden="true">
      {renderGlyph()}
    </svg>
  );
};
