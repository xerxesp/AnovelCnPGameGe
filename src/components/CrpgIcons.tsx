import React from 'react';
import type { MapId, TraitId } from '../data/crpgWorld';
import type { TimePhaseId } from '../engine/clockSchedule';

interface IconProps {
  className?: string;
}

/** Fogbell Archival Crest — 1940s woodcut bell & mist rings */
export const CrpgFogbellIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3V5M7 14C7 9.8 9.1 7 12 7C14.9 7 17 9.8 17 14L19 17H5L7 14Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M9.5 17C9.8 18.7 10.8 20 12 20C13.2 20 14.2 18.7 14.5 17" stroke="currentColor" strokeWidth="1.75" />
    <path d="M3 10.5C3.9 8.7 5.2 7.4 6.7 6.5M21 10.5C20.1 8.7 18.8 7.4 17.3 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
  </svg>
);

/** Truth Graph Web — wax seal & connected evidence nodes */
export const CrpgTruthWebIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="5.5" r="2.4" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="5.5" cy="17.5" r="2.4" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="18.5" cy="17.5" r="2.4" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="12" cy="13" r="1.8" fill="currentColor" />
    <path d="M12 7.9V11.2M10.4 14.1L7.3 16.2M13.6 14.1L16.7 16.2M7.9 17.5H16.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Archival Dossier Folder with magnifying ribbon */
export const CrpgDossierIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 3.5H14.5L19 8V20.5H5V3.5Z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path d="M14 3.5V8.5H19" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M8 11.5H14.5M8 14.8H12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="15.2" cy="16.2" r="2.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M16.9 17.9L18.8 19.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Brass Coin / Investigation Stipend */
export const CrpgCoinIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" />
    <path d="M12 8.2V15.8M9.5 10.5H14.5M9.5 13.5H14.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Clue Evidence Pin / Magnifying Tag */
export const CrpgClueIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeWidth="1.8" />
    <path d="M15.2 15.2L20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M8.2 10.5H12.8M10.5 8.2V12.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Branch Quest Wax-Ribbon Bookmark */
export const CrpgQuestIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6 3.5H18V20.5L12 16.5L6 20.5V3.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M9.5 8.5L12 11L15 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Detective Satchel / Gear & Intel */
export const CrpgSatchelIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M8.5 7V5.2C8.5 4.3 9.2 3.5 10.2 3.5H13.8C14.8 3.5 15.5 4.3 15.5 5.2V7" stroke="currentColor" strokeWidth="1.7" />
    <rect x="3.5" y="7" width="17" height="13" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <path d="M3.5 12H20.5" stroke="currentColor" strokeWidth="1.5" />
    <rect x="10.5" y="10.5" width="3" height="3.2" fill="currentColor" />
  </svg>
);

/** NPC Roster & Pocket Schedule */
export const CrpgRosterIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="9.5" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.7" />
    <path d="M4.2 18.5C4.6 15.3 6.8 13.5 9.5 13.5C12.2 13.5 14.4 15.3 14.8 18.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="17.5" cy="14.5" r="4" stroke="currentColor" strokeWidth="1.5" />
    <path d="M17.5 12.6V14.6L19 15.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Chronicle Ledger Book */
export const CrpgChronicleIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 4.5H17.5C18.6 4.5 19.5 5.4 19.5 6.5V19.5H6.5C5.7 19.5 5 18.8 5 18V4.5Z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path d="M8.5 4.5V19.5M11.5 9H16.5M11.5 12.5H16.5M11.5 16H14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Character Silhouette & Scales */
export const CrpgCharacterIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 3.5L19 6.5V12.5C19 16.8 15.9 19.7 12 21C8.1 19.7 5 16.8 5 12.5V6.5L12 3.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <circle cx="12" cy="9.8" r="2.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8.4 16C9.2 14.3 10.5 13.5 12 13.5C13.5 13.5 14.8 14.3 15.6 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** 4 Bespoke Woodcut Detective Trait Icons */
export const CrpgTraitIcon: React.FC<{ trait: TraitId; className?: string }> = ({
  trait,
  className = 'w-4 h-4',
}) => {
  switch (trait) {
    case 'order':
      // Order: Gavel / Balance Scale
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4V19.5M7 19.5H17M5.5 8H18.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M5.5 8L3.5 13.5H7.5L5.5 8ZM18.5 8L16.5 13.5H20.5L18.5 8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'doubt':
      // Doubt: Piercing Detective Eye
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M2.5 12C4.8 7.8 8.1 6 12 6C15.9 6 19.2 7.8 21.5 12C19.2 16.2 15.9 18 12 18C8.1 18 4.8 16.2 2.5 12Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.75" />
          <circle cx="12" cy="12" r="0.9" fill="currentColor" />
        </svg>
      );
    case 'economy':
      // Economy: Abacus / Ledger Diamond Coin
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3.2L20.2 12L12 20.8L3.8 12L12 3.2Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M12 7.5V16.5M9.5 10H14.5M9.5 14H14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'innovation':
      // Innovation: Astrolabe Spark / Compass Gear
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.8L14.3 9.7L21.2 12L14.3 14.3L12 21.2L9.7 14.3L2.8 12L9.7 9.7L12 2.8Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
        </svg>
      );
  }
};

/** 4 Bespoke District Emblem Icons */
export const CrpgDistrictIcon: React.FC<{ mapId: MapId; className?: string }> = ({
  mapId,
  className = 'w-4 h-4',
}) => {
  switch (mapId) {
    case 'yard':
      // Old Courtyard Lantern
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3V6M8 6H16L17.5 9H6.5L8 6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7.5 9L9 18H15L16.5 9" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 20.5H14M12 12V15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'park':
      // Fountain Plaza
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4.5 17.5H19.5L18 20.5H6L4.5 17.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 17.5V9.5M8 13.5H16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M12 9.5C12 6.8 9.8 5.2 7.5 6.5M12 9.5C12 6.8 14.2 5.2 16.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'cellar':
      // Underground Culvert / Cellar Arch & Grate
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4.5 19.5V12C4.5 7.9 7.9 4.5 12 4.5C16.1 4.5 19.5 7.9 19.5 12V19.5H4.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M9.5 5.5V19.5M14.5 5.5V19.5M5 13H19" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case 'harbor':
      // Fogsea Harbor Lighthouse / Anchor
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3.5V19.5M8.5 7.5H15.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="12" cy="5.5" r="1.8" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5.5 14C5.5 17.6 8.4 20 12 20C15.6 20 18.5 17.6 18.5 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M4.2 15.2L5.5 13.8L7 15.2M17 15.2L18.5 13.8L19.8 15.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

/** Nocturnal Celestial Phase Dial Icon */
export const CrpgPhaseIcon: React.FC<{ phase: TimePhaseId; className?: string }> = ({
  phase,
  className = 'w-4 h-4',
}) => {
  switch (phase) {
    case 'dusk':
      // Setting sun over fog line
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 16H20M6.5 19.5H17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M7.5 16A4.5 4.5 0 0 1 16.5 16" stroke="currentColor" strokeWidth="1.7" />
          <path d="M12 5.5V8M6.5 9L8 10.5M17.5 9L16 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'evening':
      // Deep evening crescent moon & star
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M16.8 15.2A6.5 6.5 0 0 1 8.8 7.2A6.8 6.8 0 1 0 16.8 15.2Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M16.5 5.5V9M14.8 7.2H18.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'midnight':
      // Midnight fog moon & rain streaks
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="9" r="4.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M5 14H19M8 17.5L7 20M12.5 17.5L11.5 20M17 17.5L16 20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'predawn':
      // Predawn pale horizon
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3.5 17H20.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M7.5 17A4.5 4.5 0 0 1 16.5 17" stroke="currentColor" strokeWidth="1.75" />
          <path d="M12 4.5V8.5M6.2 8.2L8.4 10.4M17.8 8.2L15.6 10.4M12 4.5L10.3 6.2M12 4.5L13.7 6.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};
