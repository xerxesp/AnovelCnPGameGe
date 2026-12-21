import React from 'react';
import { X } from 'lucide-react';

export type FlourishTone = 'gold-on-dark' | 'ink-on-paper' | 'vermilion-on-paper';

interface BroadsheetFlourishRuleProps {
  tone?: FlourishTone;
  label?: string;
  compact?: boolean;
  className?: string;
}

/**
 * 1948 letterpress floral scrollwork divider (花体分隔线):
 * Symmetric tapered hairlines, mirrored acanthus S-scrolls, and a central engraved rosette.
 */
export const BroadsheetFlourishRule: React.FC<BroadsheetFlourishRuleProps> = ({
  tone = 'ink-on-paper',
  label,
  compact = false,
  className = '',
}) => {
  const strokeColor =
    tone === 'gold-on-dark'
      ? '#d4ad5c'
      : tone === 'vermilion-on-paper'
      ? '#8c2e26'
      : '#2e271f';
  const accentColor =
    tone === 'gold-on-dark'
      ? '#c84b3e'
      : tone === 'vermilion-on-paper'
      ? '#a33b31'
      : '#8c2e26';
  const labelColorClass =
    tone === 'gold-on-dark'
      ? 'text-[#dfc183]'
      : tone === 'vermilion-on-paper'
      ? 'text-[#7c261f]'
      : 'text-[#4c4337]';
  const lineColor =
    tone === 'gold-on-dark'
      ? 'rgba(212, 173, 92, 0.42)'
      : tone === 'vermilion-on-paper'
      ? 'rgba(140, 46, 38, 0.35)'
      : 'rgba(29, 25, 20, 0.32)';

  const glyphSize = compact ? 'w-[104px] h-[16px]' : 'w-[144px] h-[20px]';

  return (
    <div
      className={`flex items-center gap-2.5 select-none ${className}`}
      aria-hidden={label ? undefined : true}
    >
      {/* Left double tapered hairline */}
      <div className="flex-1 flex flex-col gap-[2px] min-w-[16px]">
        <div className="h-[1px]" style={{ background: `linear-gradient(90deg, transparent, ${lineColor} 32%, ${strokeColor} 100%)` }} />
        <div className="h-[0.5px] opacity-60" style={{ background: `linear-gradient(90deg, transparent, ${lineColor} 45%, ${strokeColor} 100%)` }} />
      </div>

      {/* Central engraved floral scrollwork */}
      <div className="flex items-center gap-2 shrink-0">
        {!label ? (
          <svg
            viewBox="0 0 144 20"
            className={`${glyphSize} shrink-0 overflow-visible`}
            aria-hidden="true"
          >
            {/* Left mirrored acanthus scroll */}
            <path
              d="M2 10 C12 10, 18 3.5, 28 3.5 C34 3.5, 36.5 8, 32 10 C29 11.4, 25.5 9.5, 26.5 7.2"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.05"
              strokeLinecap="round"
            />
            <path
              d="M14 10 C24 10, 30 16.5, 42 15.8 C49 15.4, 54 11.2, 60 10"
              fill="none"
              stroke={strokeColor}
              strokeWidth="0.95"
              strokeLinecap="round"
            />
            <path
              d="M36 10 C43 7.5, 49 4.8, 56 6.8 C58.6 7.5, 60 9, 62 10"
              fill="none"
              stroke={strokeColor}
              strokeWidth="0.9"
              strokeLinecap="round"
            />
            <circle cx="9.5" cy="10" r="1.25" fill={strokeColor} />
            <circle cx="48" cy="11.2" r="0.95" fill={accentColor} />

            {/* Right mirrored acanthus scroll */}
            <g transform="translate(144 0) scale(-1 1)">
              <path
                d="M2 10 C12 10, 18 3.5, 28 3.5 C34 3.5, 36.5 8, 32 10 C29 11.4, 25.5 9.5, 26.5 7.2"
                fill="none"
                stroke={strokeColor}
                strokeWidth="1.05"
                strokeLinecap="round"
              />
              <path
                d="M14 10 C24 10, 30 16.5, 42 15.8 C49 15.4, 54 11.2, 60 10"
                fill="none"
                stroke={strokeColor}
                strokeWidth="0.95"
                strokeLinecap="round"
              />
              <path
                d="M36 10 C43 7.5, 49 4.8, 56 6.8 C58.6 7.5, 60 9, 62 10"
                fill="none"
                stroke={strokeColor}
                strokeWidth="0.9"
                strokeLinecap="round"
              />
              <circle cx="9.5" cy="10" r="1.25" fill={strokeColor} />
              <circle cx="48" cy="11.2" r="0.95" fill={accentColor} />
            </g>

            {/* Center engraved diamond rosette fleuron */}
            <polygon
              points="72,3.4 77.2,10 72,16.6 66.8,10"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <polygon
              points="72,6.2 74.7,10 72,13.8 69.3,10"
              fill={accentColor}
            />
            <circle cx="63.5" cy="10" r="1.1" fill={strokeColor} />
            <circle cx="80.5" cy="10" r="1.1" fill={strokeColor} />
          </svg>
        ) : (
          <>
            <svg viewBox="0 0 42 14" className="w-[36px] h-[12px] shrink-0" aria-hidden="true">
              <path
                d="M1 7 C9 7, 13 2, 22 2 C27 2, 29 5.5, 25.5 7 C23.2 8, 21 6.5, 22 4.8"
                fill="none"
                stroke={strokeColor}
                strokeWidth="1"
                strokeLinecap="round"
              />
              <path
                d="M12 7 C20 7, 26 11.8, 35 10.5 C38 10, 39.5 8.5, 41 7"
                fill="none"
                stroke={strokeColor}
                strokeWidth="0.85"
                strokeLinecap="round"
              />
              <circle cx="38" cy="7" r="1.1" fill={accentColor} />
            </svg>
            <span
              className={`font-display text-[10.5px] font-semibold tracking-[0.2em] whitespace-nowrap ${labelColorClass}`}
            >
              {label}
            </span>
            <svg
              viewBox="0 0 42 14"
              className="w-[36px] h-[12px] shrink-0 -scale-x-100"
              aria-hidden="true"
            >
              <path
                d="M1 7 C9 7, 13 2, 22 2 C27 2, 29 5.5, 25.5 7 C23.2 8, 21 6.5, 22 4.8"
                fill="none"
                stroke={strokeColor}
                strokeWidth="1"
                strokeLinecap="round"
              />
              <path
                d="M12 7 C20 7, 26 11.8, 35 10.5 C38 10, 39.5 8.5, 41 7"
                fill="none"
                stroke={strokeColor}
                strokeWidth="0.85"
                strokeLinecap="round"
              />
              <circle cx="38" cy="7" r="1.1" fill={accentColor} />
            </svg>
          </>
        )}
      </div>

      {/* Right double tapered hairline */}
      <div className="flex-1 flex flex-col gap-[2px] min-w-[16px]">
        <div className="h-[1px]" style={{ background: `linear-gradient(270deg, transparent, ${lineColor} 32%, ${strokeColor} 100%)` }} />
        <div className="h-[0.5px] opacity-60" style={{ background: `linear-gradient(270deg, transparent, ${lineColor} 45%, ${strokeColor} 100%)` }} />
      </div>
    </div>
  );
};

interface LetterpressStampMarkProps {
  label: string;
  year?: string;
  variant?: 'square' | 'oval';
  tone?: 'vermilion' | 'gold' | 'verdigris' | 'ink';
  size?: 'xs' | 'sm' | 'md';
  tiltDeg?: number;
  className?: string;
}

/**
 * Engraved 1948 letterpress woodcut seal / stamp mark (铅字版画印章装饰):
 * Double-ruled carved frame, notched corners, tiny press-hatch accents, and serif relief ink.
 */
export const LetterpressStampMark: React.FC<LetterpressStampMarkProps> = ({
  label,
  year = '1948',
  variant = 'square',
  tone = 'vermilion',
  size = 'sm',
  tiltDeg = 0,
  className = '',
}) => {
  const palette =
    tone === 'gold'
      ? { stroke: '#d9b568', text: '#f0d596', fill: 'rgba(197, 155, 69, 0.1)', blendClass: 'woodcut-stamp-gold' }
      : tone === 'verdigris'
      ? { stroke: '#234d37', text: '#234d37', fill: 'rgba(35, 77, 55, 0.08)', blendClass: 'woodcut-stamp-ink' }
      : tone === 'ink'
      ? { stroke: '#241f19', text: '#1e1914', fill: 'rgba(29, 25, 20, 0.06)', blendClass: 'woodcut-stamp-ink' }
      : { stroke: '#8c2e26', text: '#8c2e26', fill: 'rgba(140, 46, 38, 0.075)', blendClass: 'woodcut-stamp-ink' };

  const style: React.CSSProperties = tiltDeg ? { transform: `rotate(${tiltDeg}deg)` } : {};

  if (variant === 'oval') {
    const dims =
      size === 'xs'
        ? 'w-[66px] h-[24px]'
        : size === 'md'
        ? 'w-[86px] h-[42px]'
        : 'w-[76px] h-[36px]';
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 select-none ${dims} ${palette.blendClass} ${className}`}
        style={style}
        aria-hidden="true"
      >
        <svg viewBox="0 0 88 42" className="w-full h-full overflow-visible">
          <ellipse
            cx="44"
            cy="21"
            rx="41"
            ry="18.5"
            fill={palette.fill}
            stroke={palette.stroke}
            strokeWidth="1.9"
          />
          <ellipse
            cx="44"
            cy="21"
            rx="36.5"
            ry="14.5"
            fill="none"
            stroke={palette.stroke}
            strokeWidth="0.9"
            strokeDasharray="3 1.4"
          />
          <circle cx="11.5" cy="21" r="1.3" fill={palette.stroke} />
          <circle cx="76.5" cy="21" r="1.3" fill={palette.stroke} />
          <text
            x="44"
            y={year ? '20.5' : '24.5'}
            textAnchor="middle"
            fill={palette.text}
            style={{
              fontFamily: "'Noto Serif SC', 'Cormorant Garamond', Georgia, serif",
              fontSize: label.length > 2 ? '10.5px' : '12.5px',
              fontWeight: 700,
              letterSpacing: '0.16em',
            }}
          >
            {label}
          </text>
          {year && (
            <text
              x="44"
              y="30.5"
              textAnchor="middle"
              fill={palette.text}
              opacity="0.86"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '7.5px',
                fontWeight: 700,
                letterSpacing: '0.18em',
              }}
            >
              {year}
            </text>
          )}
        </svg>
      </span>
    );
  }

  const dims =
    size === 'xs'
      ? 'w-[28px] h-[28px]'
      : size === 'md'
      ? 'w-[48px] h-[48px]'
      : 'w-[38px] h-[38px]';
  const charCount = label.length;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${dims} ${palette.blendClass} ${className}`}
      style={style}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
        {/* Outer carved frame with subtle corner notches */}
        <path
          d="M5 2 H43 L46 5 V43 L43 46 H5 L2 43 V5 Z"
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth="2.1"
        />
        {/* Inner woodcut hairline */}
        <rect
          x="6.5"
          y="6.5"
          width="35"
          height="35"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="0.85"
          strokeDasharray="12 1.6 10 1.4 14 1.6"
        />
        {/* Corner relief dots */}
        <circle cx="9.8" cy="9.8" r="1" fill={palette.stroke} />
        <circle cx="38.2" cy="9.8" r="1" fill={palette.stroke} />
        <circle cx="9.8" cy="38.2" r="1" fill={palette.stroke} />
        <circle cx="38.2" cy="38.2" r="1" fill={palette.stroke} />

        {/* Subtle carved hatch ticks on vertical edges */}
        <line x1="2" y1="24" x2="5.5" y2="24" stroke={palette.stroke} strokeWidth="0.9" />
        <line x1="42.5" y1="24" x2="46" y2="24" stroke={palette.stroke} strokeWidth="0.9" />

        <text
          x="24"
          y={year && size !== 'xs' ? '23.5' : '29.2'}
          textAnchor="middle"
          fill={palette.text}
          style={{
            fontFamily: "'Noto Serif SC', 'Cormorant Garamond', Georgia, serif",
            fontSize: charCount >= 2 ? '13.5px' : '20px',
            fontWeight: 700,
            letterSpacing: charCount >= 2 ? '0.05em' : '0',
          }}
        >
          {label}
        </text>
        {year && size !== 'xs' && (
          <text
            x="24"
            y="36.5"
            textAnchor="middle"
            fill={palette.text}
            opacity="0.88"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '7.5px',
              fontWeight: 700,
              letterSpacing: '0.12em',
            }}
          >
            {year}
          </text>
        )}
      </svg>
    </span>
  );
};

interface MastheadOrnamentStripProps {
  editionLabel?: string;
  stampLabel?: string;
  stampYear?: string;
}

/**
 * Slim 1948 broadsheet decorative bar directly below dark masthead titles:
 * Pairs vintage floral scrollwork dividers with a tiny engraved woodcut stamp seal.
 */
export const MastheadOrnamentStrip: React.FC<MastheadOrnamentStripProps> = ({
  editionLabel = '雾钟特刊 · 一九四八',
  stampLabel,
  stampYear = '1948',
}) => (
  <div
    className="broadsheet-ornament-bar shrink-0 px-5 sm:px-6 h-8 flex items-center gap-3 select-none relative"
    aria-hidden="true"
  >
    <span className="text-[8px] text-[#c59b45]/60 shrink-0 leading-none">◆</span>
    <div className="flex-1 min-w-0">
      <BroadsheetFlourishRule
        tone="gold-on-dark"
        label={editionLabel}
        compact
      />
    </div>
    {stampLabel ? (
      <div className="shrink-0 flex items-center gap-2 pl-2.5 border-l border-[#c59b45]/30">
        <LetterpressStampMark
          label={stampLabel}
          year={stampYear}
          variant="oval"
          tone="gold"
          size="xs"
          tiltDeg={-3}
        />
      </div>
    ) : (
      <span className="text-[8px] text-[#c59b45]/60 shrink-0 leading-none">◆</span>
    )}
  </div>
);

interface BroadsheetModalShellProps {
  title: string;
  issueMeta?: string;
  subtitle?: string;
  editionLabel?: string;
  stampLabel?: string;
  icon?: React.ReactNode;
  headerActions?: React.ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  ariaLabel?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Shared 1940s Broadsheet Special-Edition modal frame:
 * Deep charcoal ink masthead + 1948 floral scrollwork & seal strip + warm newsprint body.
 */
export const BroadsheetModalShell: React.FC<BroadsheetModalShellProps> = ({
  title,
  issueMeta,
  subtitle,
  editionLabel,
  stampLabel,
  icon,
  headerActions,
  maxWidthClass = 'max-w-5xl',
  zIndexClass = 'z-40',
  ariaLabel,
  onClose,
  children,
  footer,
}) => {
  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-[#0c0a08]/84 p-3 sm:p-5 backdrop-blur-[2px]`}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel ?? title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className={`broadsheet-surface flex max-h-[89vh] w-full ${maxWidthClass} flex-col overflow-hidden text-[#1d1914] animate-fade-slide`}
      >
        {/* Top Masthead Bar */}
        <header className="broadsheet-masthead shrink-0 px-5 py-3.5 text-[#f0e5ce]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {icon && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#c59b45]/50 bg-[#251f18] text-[#dfb868]">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <h2 className="font-display text-xl sm:text-[22px] font-bold tracking-wide text-[#f6eedb] truncate">
                    {title}
                  </h2>
                  {issueMeta && (
                    <span className="hidden sm:inline shrink-0 font-mono-num text-[11px] font-medium tracking-[0.08em] text-[#cfbe98] whitespace-nowrap">
                      {issueMeta}
                    </span>
                  )}
                </div>
                {subtitle && (
                  <p className="mt-0.5 truncate text-xs font-medium tracking-[0.06em] leading-[1.45] text-[#c4b89f]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {headerActions}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 items-center gap-1 border border-[#c59b45]/35 bg-[#231d17] px-2.5 text-xs font-semibold text-[#e6dac3] transition-colors hover:border-[#dfb868] hover:bg-[#8c2e26] hover:text-[#faf2e1] cursor-pointer whitespace-nowrap"
                title="关闭 [Esc]"
              >
                <span>关闭</span>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>

        <MastheadOrnamentStrip
          editionLabel={editionLabel ?? `${title} · 一九四八`}
          stampLabel={stampLabel ?? title.slice(0, 2)}
        />

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>

        {/* Optional quiet editorial footer */}
        {footer && (
          <footer className="shrink-0 border-t border-[#1d1914]/22 bg-[#d5c6aa] px-5 py-2.5 text-xs text-[#3f362b]">
            {footer}
          </footer>
        )}
      </section>
    </div>
  );
};

interface EditorialFigurePlateProps {
  src: string;
  alt: string;
  caption?: string;
  heightClass?: string;
}

/**
 * Newspaper woodcut illustration plate with quiet editorial caption beneath.
 * Gives left/side columns tactile visual weight instead of pale empty space.
 */
export const EditorialFigurePlate: React.FC<EditorialFigurePlateProps> = ({
  src,
  alt,
  caption,
  heightClass = 'h-32',
}) => {
  const [failed, setFailed] = React.useState(false);
  if (failed || !src) return null;
  return (
    <figure className="overflow-hidden bg-[#1b1713] p-1 shadow-[0_3px_10px_rgba(14,11,8,0.3)]">
      <div className={`w-full overflow-hidden ${heightClass} bg-[#14110e]`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-center woodcut-tone block"
        />
      </div>
      {caption && (
        <figcaption className="px-1.5 pt-1 pb-0.5 text-[10.5px] leading-snug text-[#c9bca2] flex items-center justify-between gap-2">
          <span className="truncate">{caption}</span>
        </figcaption>
      )}
    </figure>
  );
};
