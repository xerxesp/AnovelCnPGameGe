import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cog,
  Droplets,
  HelpCircle,
  Lock,
  Moon,
  RotateCcw,
  Unlock,
  X,
} from 'lucide-react';
import type {
  CipherTunePuzzleDef,
  CluePuzzleDef,
  DialLockPuzzleDef,
  FragmentAssemblePuzzleDef,
  MechanicalSwitchPuzzleDef,
} from '../data/cluePuzzles';
import { CLUE_MAP } from '../data/gameData';
import {
  playClick,
  playCoinChink,
  playErrorTone,
  playPaperRustle,
  playStampVerify,
} from '../utils/sound';

interface CluePuzzleModalProps {
  puzzle: CluePuzzleDef;
  alreadySolved: boolean;
  onSolved: (puzzle: CluePuzzleDef) => void;
  onClose: () => void;
}

const SYMBOL_RENDER = (value: string, className = 'w-5 h-5') => {
  if (value === '水滴') return <Droplets className={className} />;
  if (value === '齿轮') return <Cog className={className} />;
  if (value === '月亮') return <Moon className={className} />;
  return null;
};

/** 1. Brass Dial Lock / Astrolabe / Sewer Handwheel Tumblers */
const DialLockBoard: React.FC<{
  puzzle: DialLockPuzzleDef;
  values: string[];
  onChangeWheel: (index: number, delta: number) => void;
  disabled: boolean;
}> = ({ puzzle, values, onChangeWheel, disabled }) => {
  const isSewer = puzzle.visualTheme === 'sewer_wheel';
  const isAstrolabe = puzzle.visualTheme === 'astrolabe';

  return (
    <div className="space-y-5">
      {isAstrolabe && (
        <div className="flex justify-center" aria-hidden="true">
          <svg viewBox="0 0 180 180" className="w-36 h-36 select-none">
            <circle cx="90" cy="90" r="80" fill="#181410" stroke="#c59b45" strokeWidth="1.5" />
            <circle
              cx="90"
              cy="90"
              r="72"
              fill="none"
              stroke="#c59b45"
              strokeOpacity="0.45"
              strokeDasharray="4 4"
              style={{
                transform: `rotate(${puzzle.wheelOptions[0].indexOf(values[0]) * 90}deg)`,
                transformOrigin: '90px 90px',
                transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
            <circle
              cx="90"
              cy="90"
              r="50"
              fill="none"
              stroke="#e5c176"
              strokeWidth="1.2"
              strokeDasharray="6 3"
              style={{
                transform: `rotate(${puzzle.wheelOptions[1].indexOf(values[1]) * 90}deg)`,
                transformOrigin: '90px 90px',
                transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
            <circle
              cx="90"
              cy="90"
              r="28"
              fill="#231c15"
              stroke="#8c2e26"
              strokeWidth="1.4"
              style={{
                transform: `rotate(${puzzle.wheelOptions[2].indexOf(values[2]) * 90}deg)`,
                transformOrigin: '90px 90px',
                transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
            <line x1="90" y1="8" x2="90" y2="28" stroke="#c43e31" strokeWidth="2" />
            <text
              x="90"
              y="95"
              textAnchor="middle"
              className="fill-[#f5eedc] font-display text-[15px] font-bold"
            >
              {values[2]}
            </text>
          </svg>
        </div>
      )}

      <div
        className={`grid gap-3 sm:gap-4 justify-center ${
          values.length === 3 ? 'grid-cols-3 max-w-sm mx-auto' : 'grid-cols-2 sm:grid-cols-4 max-w-md mx-auto'
        }`}
      >
        {values.map((val, idx) => {
          const symbol = isSewer ? SYMBOL_RENDER(val, 'w-6 h-6 text-[#e5c176]') : null;
          return (
            <div key={puzzle.wheelLabels[idx]} className="flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#6d6354] tracking-[0.04em]">
                {puzzle.wheelLabels[idx]}
              </span>
              <div className="w-full max-w-[96px] border border-[#191612]/35 bg-[#191612] text-[#f6eedb] flex flex-col items-center overflow-hidden">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeWheel(idx, 1)}
                  aria-label={`${puzzle.wheelLabels[idx]} 向上拨动`}
                  className="w-full h-10 flex items-center justify-center text-[#c59b45] hover:bg-[#2a241d] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <div className="w-full py-3.5 border-y border-[#c59b45]/35 bg-[#14110e] flex flex-col items-center justify-center gap-1 min-h-[64px]">
                  {symbol}
                  <span
                    className={`font-mono-num tabular-nums font-bold ${
                      symbol ? 'text-xs text-[#f6eedb]' : 'text-2xl text-[#f0cf88]'
                    }`}
                  >
                    {val}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeWheel(idx, -1)}
                  aria-label={`${puzzle.wheelLabels[idx]} 向下拨动`}
                  className="w-full h-10 flex items-center justify-center text-[#c59b45] hover:bg-[#2a241d] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 2. Coupled Mechanical Latches / Knife Switches */
const MechanicalSwitchBoard: React.FC<{
  puzzle: MechanicalSwitchPuzzleDef;
  states: boolean[];
  onToggle: (index: number) => void;
  disabled: boolean;
}> = ({ puzzle, states, onToggle, disabled }) => {
  const isPower = puzzle.visualTheme === 'power_breakers';
  const lockedCount = states.filter((s, i) => s === puzzle.targetStates[i]).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#5d5345] font-mono-num tabular-nums">
        <span>{isPower ? '目标：全部通电' : '目标：全部归位'}</span>
        <span className={lockedCount === states.length ? 'text-[#234d37] font-bold' : 'text-[#8c2e26] font-bold'}>
          {lockedCount} / {states.length} 已到位
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {puzzle.switchLabels.map((label, idx) => {
          const on = states[idx];
          const links = puzzle.couplings[idx]
            .filter((n) => n !== idx)
            .map((n) => puzzle.switchLabels[n])
            .join(' · ');
          return (
            <button
              key={label}
              type="button"
              disabled={disabled}
              onClick={() => onToggle(idx)}
              className={`min-h-[120px] p-3 border flex flex-col items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                on
                  ? 'bg-[#191612] border-[#c59b45] text-[#f6eedb]'
                  : 'bg-[#ede2ca] border-[#191612]/30 text-[#191612] hover:border-[#8c2e26]'
              }`}
            >
              <span className="font-display text-sm font-bold">{label}</span>

              <div
                className={`w-10 h-14 border relative flex items-center justify-center ${
                  on ? 'border-[#6db890]/60 bg-[#234d37]/30' : 'border-[#8c2e26]/40 bg-[#f6eedc]'
                }`}
              >
                <div
                  className={`w-6 h-5 transition-transform duration-150 ${
                    on
                      ? '-translate-y-3 bg-[#e5c176] border border-[#191612]'
                      : 'translate-y-3 bg-[#8c2e26] border border-[#191612]'
                  }`}
                />
              </div>

              <div className="text-center space-y-0.5">
                <div
                  className={`text-[11px] font-bold ${
                    on ? 'text-[#8fd1ab]' : 'text-[#8c2e26]'
                  }`}
                >
                  {on ? (isPower ? '通电' : '已归位') : isPower ? '断开' : '未锁'}
                </div>
                <div className={`text-[10px] ${on ? 'text-[#b8ae99]' : 'text-[#756956]'}`}>
                  联动 {links}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/** 3. Click-to-Rotate or Click-to-Swap Evidence Fragment Assembly */
const FragmentCornerSvg: React.FC<{
  pieceId: number;
  theme: FragmentAssemblePuzzleDef['visualTheme'];
}> = ({ pieceId, theme }) => {
  // Each piece draws a corner arc/notch pointing toward the center of the 2x2 board
  const strokeColor =
    theme === 'wax_seal'
      ? '#8c2e26'
      : theme === 'granite_plaque'
      ? '#4e5458'
      : theme === 'old_photo'
      ? '#6e4e2e'
      : '#234d37';
  const accentColor =
    theme === 'wax_seal' ? '#b33c32' : theme === 'old_photo' ? '#c59b45' : '#8c2e26';

  const paths = [
    // 0: Top-left piece -> arc opens bottom-right
    {
      arc: 'M 100 32 A 68 68 0 0 0 32 100',
      inner: 'M 100 62 A 38 38 0 0 0 62 100',
      dot: { cx: 88, cy: 88 },
    },
    // 1: Top-right piece -> arc opens bottom-left
    {
      arc: 'M 68 100 A 68 68 0 0 0 0 32',
      inner: 'M 38 100 A 38 38 0 0 0 0 62',
      dot: { cx: 12, cy: 88 },
    },
    // 2: Bottom-left piece -> arc opens top-right
    {
      arc: 'M 32 0 A 68 68 0 0 0 100 68',
      inner: 'M 62 0 A 38 38 0 0 0 100 38',
      dot: { cx: 88, cy: 12 },
    },
    // 3: Bottom-right piece -> arc opens top-left
    {
      arc: 'M 0 68 A 68 68 0 0 0 68 0',
      inner: 'M 0 38 A 38 38 0 0 0 38 0',
      dot: { cx: 12, cy: 12 },
    },
  ][pieceId];

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full absolute inset-0 pointer-events-none">
      <path d={paths.arc} fill="none" stroke={strokeColor} strokeWidth="3.5" strokeOpacity="0.65" />
      <path
        d={paths.inner}
        fill="none"
        stroke={accentColor}
        strokeWidth="2.5"
        strokeDasharray="4 3"
      />
      <circle cx={paths.dot.cx} cy={paths.dot.cy} r="6.5" fill={accentColor} />
    </svg>
  );
};

const FragmentAssembleBoard: React.FC<{
  puzzle: FragmentAssemblePuzzleDef;
  rotations: [number, number, number, number];
  order: [number, number, number, number];
  selectedSlot: number | null;
  onRotate: (idx: number) => void;
  onClickSlot: (slotIdx: number) => void;
  disabled: boolean;
}> = ({ puzzle, rotations, order, selectedSlot, onRotate, onClickSlot, disabled }) => {
  if (puzzle.mode === 'rotate') {
    const alignedCount = rotations.filter((r) => r === 0).length;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-[#5d5345] font-mono-num tabular-nums">
          <span>点击碎片顺时针旋转 90°</span>
          <span className={alignedCount === 4 ? 'text-[#234d37] font-bold' : 'text-[#8c2e26] font-bold'}>
            {alignedCount} / 4 已对齐
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          {puzzle.pieces.map((piece, idx) => {
            const rot = rotations[idx];
            const isAligned = rot === 0;
            return (
              <button
                key={piece.id}
                type="button"
                disabled={disabled}
                onClick={() => onRotate(idx)}
                className={`relative aspect-square border overflow-hidden transition-colors cursor-pointer disabled:opacity-70 ${
                  isAligned
                    ? 'border-[#234d37] bg-[#e9f0ea]'
                    : 'border-[#191612]/35 bg-[#f4ebd8] hover:border-[#8c2e26]'
                }`}
              >
                <div
                  className="absolute inset-0 transition-transform duration-200"
                  style={{ transform: `rotate(${rot * 90}deg)` }}
                >
                  <FragmentCornerSvg pieceId={piece.id} theme={puzzle.visualTheme} />
                </div>
                <div className="relative z-10 h-full flex flex-col items-center justify-center p-2 text-center">
                  <span className="font-mono-num text-xs font-bold text-[#191612] bg-[#f8f2e4]/90 px-1.5 py-0.5 border border-[#191612]/15">
                    {piece.codeMark} · {piece.label}
                  </span>
                  <span
                    className={`mt-1.5 text-[11px] font-bold bg-[#f8f2e4]/90 px-1.5 py-0.5 ${
                      isAligned ? 'text-[#234d37]' : 'text-[#8c2e26]'
                    }`}
                  >
                    {isAligned ? '已对齐' : `偏转 ${rot * 90}°`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // mode === 'swap'
  const correctCount = order.filter((pieceId, slotIdx) => pieceId === slotIdx).length;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#5d5345] font-mono-num tabular-nums">
        <span>点击两块碎片交换位置</span>
        <span className={correctCount === 4 ? 'text-[#234d37] font-bold' : 'text-[#8c2e26] font-bold'}>
          {correctCount} / 4 已归位
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
        {order.map((pieceId, slotIdx) => {
          const piece = puzzle.pieces[pieceId];
          const isSelected = selectedSlot === slotIdx;
          const isCorrect = pieceId === slotIdx;
          return (
            <button
              key={`slot-${slotIdx}`}
              type="button"
              disabled={disabled}
              onClick={() => onClickSlot(slotIdx)}
              className={`min-h-[108px] p-3.5 border text-left flex flex-col justify-between transition-colors cursor-pointer disabled:opacity-70 ${
                isSelected
                  ? 'border-[#8c2e26] bg-[#191612] text-[#f6eedb]'
                  : isCorrect
                  ? 'border-[#234d37]/60 bg-[#e9f0ea] text-[#191612]'
                  : 'border-[#191612]/30 bg-[#f7f0e0] text-[#191612] hover:border-[#8c2e26]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`font-display text-base font-bold ${
                    isSelected ? 'text-[#e5c176]' : 'text-[#8c2e26]'
                  }`}
                >
                  {piece.codeMark}
                </span>
                <span
                  className={`text-[10px] font-mono-num ${
                    isSelected ? 'text-[#cfc4ae]' : isCorrect ? 'text-[#234d37] font-bold' : 'text-[#756956]'
                  }`}
                >
                  {isSelected ? '已选中' : isCorrect ? '位置正确' : `槽位 ${slotIdx + 1}`}
                </span>
              </div>
              <div className="space-y-0.5">
                <div className="text-sm font-bold">{piece.label}</div>
                <div className={`text-xs ${isSelected ? 'text-[#d8ceba]' : 'text-[#5b5244]'}`}>
                  {piece.caption}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/** 4. Frequency Tuner OR Shift-Cipher Keypad Decoder */
const CipherTuneBoard: React.FC<{
  puzzle: CipherTunePuzzleDef;
  enteredCode: string[];
  onPressKey: (ch: string) => void;
  onBackspace: () => void;
  freq: number;
  speed: number;
  onChangeFreq: (delta: number) => void;
  onSelectSpeed: (rpm: number) => void;
  disabled: boolean;
}> = ({
  puzzle,
  enteredCode,
  onPressKey,
  onBackspace,
  freq,
  speed,
  onChangeFreq,
  onSelectSpeed,
  disabled,
}) => {
  if (puzzle.mode === 'cipher') {
    const targetLen = puzzle.targetCode?.length ?? 4;
    return (
      <div className="space-y-5 max-w-md mx-auto">
        {puzzle.cipherPrompt && (
          <div className="border border-[#191612]/25 bg-[#ede2ca] px-4 py-3 text-center space-y-1">
            <div className="text-xs font-bold text-[#191612] tracking-[0.04em]">
              {puzzle.cipherPrompt}
            </div>
            {puzzle.cipherTable && (
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-[#5c5345] font-mono-num">
                {puzzle.cipherTable.map((row) => (
                  <span key={row.raw}>{row.raw}</span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Entered Code Slots */}
        <div className="flex items-center justify-center gap-3">
          {Array.from({ length: targetLen }).map((_, i) => {
            const ch = enteredCode[i];
            return (
              <div
                key={i}
                className="w-12 h-14 border border-[#191612] bg-[#191612] text-[#f0cf88] font-mono-num tabular-nums text-2xl font-bold flex items-center justify-center"
              >
                {ch ?? '·'}
              </div>
            );
          })}
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-5 gap-2">
          {(puzzle.keypadOptions ?? []).map((key) => (
            <button
              key={key}
              type="button"
              disabled={disabled || enteredCode.length >= targetLen}
              onClick={() => onPressKey(key)}
              className="h-11 border border-[#191612]/35 bg-[#f8f2e4] text-[#191612] hover:bg-[#191612] hover:text-[#f5eedc] font-mono-num text-base font-bold transition-colors disabled:opacity-45 cursor-pointer"
            >
              {key}
            </button>
          ))}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            disabled={disabled || enteredCode.length === 0}
            onClick={onBackspace}
            className="px-4 py-1.5 text-xs font-semibold border border-[#191612]/30 text-[#4a4236] hover:border-[#8c2e26] hover:text-[#8c2e26] disabled:opacity-40 cursor-pointer"
          >
            退格重输
          </button>
        </div>
      </div>
    );
  }

  // mode === 'tune'
  const minF = puzzle.freqMin ?? 72;
  const maxF = puzzle.freqMax ?? 104;
  const targetF = puzzle.targetFreq ?? 88;
  const targetS = puzzle.targetSpeed ?? 45;

  const freqErr = Math.abs(freq - targetF) / Math.max(1, maxF - minF);
  const speedErr = speed === targetS ? 0 : 0.35;
  const clarity = Math.max(8, Math.min(100, Math.round((1 - freqErr * 1.4 - speedErr) * 100)));

  const wavePath = useMemo(() => {
    const pts: string[] = [];
    const jitter = ((100 - clarity) / 100) * 18;
    for (let x = 0; x <= 280; x += 7) {
      const base = Math.sin(x * 0.08) * (clarity >= 95 ? 12 : 10);
      const noise = jitter * Math.sin(x * 0.57 + freq * 0.4 + speed * 0.2);
      const y = 28 + base + noise;
      pts.push(`${x === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [clarity, freq, speed]);

  return (
    <div className="space-y-5 max-w-md mx-auto">
      {/* Oscilloscope Window */}
      <div className="bg-[#14110e] border border-[#c59b45]/45 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs font-mono-num tabular-nums">
          <span className="text-[#c5b9a2]">信号清晰度</span>
          <span className={clarity === 100 ? 'text-[#8fd1ab] font-bold' : 'text-[#e5c176] font-bold'}>
            {clarity}%{clarity === 100 ? ' · 已锁定' : ''}
          </span>
        </div>
        <svg viewBox="0 0 280 56" className="w-full h-14 bg-[#0e0c0a] border border-[#c59b45]/20">
          <line x1="0" y1="28" x2="280" y2="28" stroke="#c59b45" strokeOpacity="0.18" strokeDasharray="3 3" />
          <path
            d={wavePath}
            fill="none"
            stroke={clarity === 100 ? '#7bc29a' : '#e5c176'}
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Frequency Dial */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-bold text-[#191612]">{puzzle.freqLabel ?? '主频段'}</span>
          <span className="font-mono-num tabular-nums font-bold text-[#8c2e26] text-sm">
            {freq}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={disabled || freq <= minF}
            onClick={() => onChangeFreq(-(puzzle.freqStep ?? 4))}
            className="w-11 h-11 border border-[#191612]/40 bg-[#191612] text-[#e5c176] font-bold text-lg hover:bg-[#8c2e26] disabled:opacity-35 cursor-pointer shrink-0"
          >
            −
          </button>
          <div className="flex-1 h-2 bg-[#191612]/15 relative overflow-hidden">
            <div
              className="h-full bg-[#8c2e26] transition-all duration-150"
              style={{ width: `${((freq - minF) / Math.max(1, maxF - minF)) * 100}%` }}
            />
          </div>
          <button
            type="button"
            disabled={disabled || freq >= maxF}
            onClick={() => onChangeFreq(puzzle.freqStep ?? 4)}
            className="w-11 h-11 border border-[#191612]/40 bg-[#191612] text-[#e5c176] font-bold text-lg hover:bg-[#8c2e26] disabled:opacity-35 cursor-pointer shrink-0"
          >
            +
          </button>
        </div>
      </div>

      {/* Speed Selector */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#191612]">{puzzle.speedLabel ?? '磁带转速'}</div>
        <div className="grid grid-cols-4 gap-2">
          {(puzzle.speedOptions ?? [16, 33, 45, 78]).map((rpm) => {
            const active = speed === rpm;
            return (
              <button
                key={rpm}
                type="button"
                disabled={disabled}
                onClick={() => onSelectSpeed(rpm)}
                className={`h-11 border font-mono-num tabular-nums text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                  active
                    ? 'bg-[#191612] border-[#c59b45] text-[#f0cf88]'
                    : 'bg-[#f8f2e4] border-[#191612]/30 text-[#191612] hover:border-[#8c2e26]'
                }`}
              >
                {rpm} RPM
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const CluePuzzleModal: React.FC<CluePuzzleModalProps> = ({
  puzzle,
  alreadySolved,
  onSolved,
  onClose,
}) => {
  const [hintLevel, setHintLevel] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [isJustSolved, setIsJustSolved] = useState(false);

  // Per-mechanic state
  const [dialValues, setDialValues] = useState<string[]>(() =>
    puzzle.kind === 'dial_lock' ? [...puzzle.initialValues] : []
  );
  const [switchStates, setSwitchStates] = useState<boolean[]>(() =>
    puzzle.kind === 'mechanical_switch' ? [...puzzle.initialStates] : []
  );
  const [fragRotations, setFragRotations] = useState<[number, number, number, number]>(() =>
    puzzle.kind === 'fragment_assemble' && puzzle.initialRotations
      ? [...puzzle.initialRotations] as [number, number, number, number]
      : [0, 0, 0, 0]
  );
  const [fragOrder, setFragOrder] = useState<[number, number, number, number]>(() =>
    puzzle.kind === 'fragment_assemble' && puzzle.initialOrder
      ? [...puzzle.initialOrder] as [number, number, number, number]
      : [0, 1, 2, 3]
  );
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [enteredCode, setEnteredCode] = useState<string[]>([]);
  const [freq, setFreq] = useState<number>(
    puzzle.kind === 'cipher_tune' ? puzzle.initialFreq ?? 88 : 88
  );
  const [speed, setSpeed] = useState<number>(
    puzzle.kind === 'cipher_tune' ? puzzle.initialSpeed ?? 33 : 33
  );

  const solved = isJustSolved;

  const triggerSolve = () => {
    if (isJustSolved) return;
    setIsJustSolved(true);
    setFeedback('');
    playStampVerify();
    if (!alreadySolved && puzzle.rewardCoins > 0) {
      window.setTimeout(() => playCoinChink(), 180);
    }
    onSolved(puzzle);
  };

  const handleReset = () => {
    playClick(420);
    setFeedback('');
    setSelectedSlot(null);
    if (puzzle.kind === 'dial_lock') setDialValues([...puzzle.initialValues]);
    if (puzzle.kind === 'mechanical_switch') setSwitchStates([...puzzle.initialStates]);
    if (puzzle.kind === 'fragment_assemble') {
      if (puzzle.initialRotations) {
        setFragRotations([...puzzle.initialRotations] as [number, number, number, number]);
      }
      if (puzzle.initialOrder) {
        setFragOrder([...puzzle.initialOrder] as [number, number, number, number]);
      }
    }
    if (puzzle.kind === 'cipher_tune') {
      setEnteredCode([]);
      setFreq(puzzle.initialFreq ?? 88);
      setSpeed(puzzle.initialSpeed ?? 33);
    }
  };

  // --- Handlers ---
  const handleWheelChange = (index: number, delta: number) => {
    if (puzzle.kind !== 'dial_lock' || solved) return;
    playClick(540 + index * 30);
    setFeedback('');
    const opts = puzzle.wheelOptions[index];
    const next = [...dialValues];
    const curPos = Math.max(0, opts.indexOf(next[index]));
    next[index] = opts[(curPos + delta + opts.length) % opts.length];
    setDialValues(next);
    if (next.every((v, i) => v === puzzle.targetValues[i])) {
      triggerSolve();
    }
  };

  const handleSwitchToggle = (index: number) => {
    if (puzzle.kind !== 'mechanical_switch' || solved) return;
    playClick(480 + index * 40);
    setFeedback('');
    const next = [...switchStates];
    for (const targetIdx of puzzle.couplings[index]) {
      next[targetIdx] = !next[targetIdx];
    }
    setSwitchStates(next);
    if (next.every((s, i) => s === puzzle.targetStates[i])) {
      triggerSolve();
    }
  };

  const handleRotateFragment = (idx: number) => {
    if (puzzle.kind !== 'fragment_assemble' || solved) return;
    playPaperRustle();
    setFeedback('');
    const next = [...fragRotations] as [number, number, number, number];
    next[idx] = (next[idx] + 1) % 4;
    setFragRotations(next);
    if (next.every((r) => r === 0)) {
      triggerSolve();
    }
  };

  const handleClickSwapSlot = (slotIdx: number) => {
    if (puzzle.kind !== 'fragment_assemble' || solved) return;
    if (selectedSlot === null) {
      playClick(500);
      setSelectedSlot(slotIdx);
      return;
    }
    if (selectedSlot === slotIdx) {
      playClick(440);
      setSelectedSlot(null);
      return;
    }
    playPaperRustle();
    setFeedback('');
    const next = [...fragOrder] as [number, number, number, number];
    const tmp = next[selectedSlot];
    next[selectedSlot] = next[slotIdx];
    next[slotIdx] = tmp;
    setFragOrder(next);
    setSelectedSlot(null);
    if (next.every((pieceId, idx) => pieceId === idx)) {
      triggerSolve();
    }
  };

  const handleCipherKey = (ch: string) => {
    if (puzzle.kind !== 'cipher_tune' || solved || !puzzle.targetCode) return;
    playClick(600);
    setFeedback('');
    const next = [...enteredCode, ch];
    setEnteredCode(next);
    if (next.length === puzzle.targetCode.length) {
      if (next.every((c, i) => c === puzzle.targetCode![i])) {
        triggerSolve();
      } else {
        playErrorTone();
        setFeedback('译码与原印暗记不符，请核对提示后重试。');
        window.setTimeout(() => setEnteredCode([]), 380);
      }
    }
  };

  const handleFreqChange = (delta: number) => {
    if (puzzle.kind !== 'cipher_tune' || solved) return;
    playClick(510);
    setFeedback('');
    const minF = puzzle.freqMin ?? 72;
    const maxF = puzzle.freqMax ?? 104;
    const nextFreq = Math.max(minF, Math.min(maxF, freq + delta));
    setFreq(nextFreq);
    if (nextFreq === puzzle.targetFreq && speed === puzzle.targetSpeed) {
      triggerSolve();
    }
  };

  const handleSpeedSelect = (rpm: number) => {
    if (puzzle.kind !== 'cipher_tune' || solved) return;
    playClick(550);
    setFeedback('');
    setSpeed(rpm);
    if (freq === puzzle.targetFreq && rpm === puzzle.targetSpeed) {
      triggerSolve();
    }
  };

  const rewardClueDefs = puzzle.rewardClues
    .map((id) => CLUE_MAP[id])
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0f0d0a]/86 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={puzzle.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="w-full max-w-xl max-h-[90vh] broadsheet-surface flex flex-col overflow-hidden animate-fade-slide">
        {/* Clean Stamp-Free Hairline Masthead */}
        <header className="px-5 py-3.5 broadsheet-masthead text-[#f1e7d2] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 shrink-0 bg-[#251f19] border border-[#c59b45]/50 flex items-center justify-center text-[#dfb868]">
              {solved || alreadySolved ? (
                <Unlock className="w-4 h-4 text-[#8fd1ab]" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f6eedb] tracking-wide truncate">
                {puzzle.title}
              </h2>
              <p className="text-xs text-[#c4b89f] truncate">
                {puzzle.subtitle}
                {alreadySolved && !solved ? ' · 已破解归档' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/35 text-[#e6dac3] hover:bg-[#8c2e26] hover:border-[#dfb868] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>关闭</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </header>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {solved ? (
            <div className="space-y-5 text-center py-2">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#234d37] text-[#faf3e3] flex items-center justify-center">
                <Check className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display text-xl font-bold text-[#191612]">
                  {puzzle.unlocksHarbor ? '检修闸已开启' : '机关破解成功'}
                </h3>
                <p className="text-[13px] text-[#3f382e] leading-[1.7] max-w-md mx-auto">
                  {puzzle.solvedNote}
                </p>
              </div>

              {puzzle.kind === 'cipher_tune' && puzzle.transcriptOnSolve && (
                <blockquote className="text-xs italic text-[#234d37] border-y border-dashed border-[#b8aa90] py-3 px-4 max-w-md mx-auto">
                  {puzzle.transcriptOnSolve}
                </blockquote>
              )}

              {!alreadySolved && (rewardClueDefs.length > 0 || puzzle.rewardCoins > 0) && (
                <div className="border border-[#234d37]/30 bg-[#eaf0ea] p-4 text-left space-y-2 max-w-md mx-auto">
                  <div className="flex items-baseline justify-between text-xs font-bold text-[#234d37]">
                    <span>获得证物与报酬</span>
                    {puzzle.rewardCoins > 0 && (
                      <span className="font-mono-num text-[#8a5d14]">+{puzzle.rewardCoins} 金币</span>
                    )}
                  </div>
                  {rewardClueDefs.map((clue) => (
                    <div key={clue.id} className="text-xs text-[#221d17] space-y-0.5 pt-1 border-t border-[#234d37]/15">
                      <div className="font-bold">线索：「{clue.name}」</div>
                      <div className="text-[#4a524b] leading-[1.55]">{clue.summary}</div>
                    </div>
                  ))}
                </div>
              )}

              {alreadySolved && (
                <p className="text-xs text-[#6d6354]">
                  此机关先前已破解归档，奖励已发放入账。
                </p>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 text-xs font-bold tracking-[0.08em] bg-[#191612] text-[#f5eedc] hover:bg-[#234d37] transition-colors cursor-pointer"
              >
                {puzzle.unlocksHarbor ? '前往雾海码头' : '收起并返回'}
              </button>
            </div>
          ) : (
            <>
              {/* Inscription & Clear Instructions */}
              <div className="space-y-1.5 pb-4 border-b border-dashed border-[#c2b59c]">
                <p className="text-[13px] font-medium text-[#191612] leading-[1.65]">
                  {puzzle.inscription}
                </p>
                <p className="text-xs text-[#655b4c] leading-[1.6]">{puzzle.instructions}</p>
              </div>

              {/* Core Interactive Mechanic Board */}
              {puzzle.kind === 'dial_lock' && (
                <DialLockBoard
                  puzzle={puzzle}
                  values={dialValues}
                  onChangeWheel={handleWheelChange}
                  disabled={solved}
                />
              )}

              {puzzle.kind === 'mechanical_switch' && (
                <MechanicalSwitchBoard
                  puzzle={puzzle}
                  states={switchStates}
                  onToggle={handleSwitchToggle}
                  disabled={solved}
                />
              )}

              {puzzle.kind === 'fragment_assemble' && (
                <FragmentAssembleBoard
                  puzzle={puzzle}
                  rotations={fragRotations}
                  order={fragOrder}
                  selectedSlot={selectedSlot}
                  onRotate={handleRotateFragment}
                  onClickSlot={handleClickSwapSlot}
                  disabled={solved}
                />
              )}

              {puzzle.kind === 'cipher_tune' && (
                <CipherTuneBoard
                  puzzle={puzzle}
                  enteredCode={enteredCode}
                  onPressKey={handleCipherKey}
                  onBackspace={() => {
                    playClick(430);
                    setEnteredCode((prev) => prev.slice(0, -1));
                  }}
                  freq={freq}
                  speed={speed}
                  onChangeFreq={handleFreqChange}
                  onSelectSpeed={handleSpeedSelect}
                  disabled={solved}
                />
              )}

              {feedback && (
                <p className="text-xs text-[#7a2e29] bg-[#f8ecea] border border-[#d3a7a2] px-3 py-2 text-center">
                  {feedback}
                </p>
              )}

              {/* Progressive 3-Tier Hints */}
              {hintLevel > 0 && (
                <div className="border border-[#c59b45]/45 bg-[#f2e8d2] px-4 py-3 space-y-1.5">
                  {puzzle.hints.slice(0, hintLevel).map((h, i) => (
                    <p key={i} className="text-xs text-[#3b3329] leading-[1.65]">
                      <strong className="font-mono-num text-[#8c2e26] mr-1.5">
                        提示 {i + 1}：
                      </strong>
                      {h}
                    </p>
                  ))}
                </div>
              )}

              {/* Clean Footer Actions */}
              <div className="pt-4 border-t border-[#191612]/20 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={hintLevel >= 3}
                    onClick={() => {
                      playClick(480);
                      setHintLevel((lvl) => Math.min(3, lvl + 1));
                    }}
                    className="px-3.5 py-2 text-xs font-bold border border-[#191612]/35 bg-[#f8f2e4] text-[#191612] hover:border-[#8c2e26] disabled:opacity-45 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#8c2e26]" />
                    <span className="font-mono-num tabular-nums">
                      {hintLevel >= 3 ? '提示已展开 (3/3)' : `查看提示 (${hintLevel}/3)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-3.5 py-2 text-xs font-semibold border border-[#191612]/25 text-[#5a5042] hover:text-[#191612] hover:border-[#191612]/55 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>重置</span>
                  </button>
                </div>

                <span className="text-[11px] font-mono-num text-[#7a6f5d]">
                  无惩罚 · 可自由重试
                </span>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
