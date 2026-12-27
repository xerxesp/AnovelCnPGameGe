import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import slideCityUrl from '../assets/images/prologue_fogbell_city_1798388147376.jpg';
import slideSocietyUrl from '../assets/images/prologue_nameless_society_1798388147487.jpg';
import slidePowerUrl from '../assets/images/prologue_power_shadow_1798388147656.jpg';
import slideYardUrl from '../assets/images/prologue_yard_incident_1798388180510.jpg';
import {
  isAudioMuted,
  playClick,
  playFogbellChime,
  playPaperRustle,
  setAmbienceEnabled,
  setAudioMuted,
  setSceneMusicContext,
  updateAmbienceWeather,
  type BgmTrackId,
} from '../utils/sound';

interface PrologueSlideDef {
  id: string;
  numeral: string;
  chapter: string;
  title: string;
  body: string[];
  stamp: string;
  imageUrl: string;
  alt: string;
  /** Slightly crops thin generated parchment rims so all 4 plates share unified cinema-frame edges */
  baseScale: number;
  panFrom: string;
  panTo: string;
  trackId: BgmTrackId;
  rainIntensity: number;
}

const SLIDE_DURATION_MS = 6800;

const PROLOGUE_SLIDES: readonly PrologueSlideDef[] = [
  {
    id: 'city',
    numeral: '01',
    chapter: '雾钟夜城',
    title: '一九四八年深秋，雾钟市',
    body: [
      '潮冷的海雾日夜压在中央钟楼与双塔大教堂之间。',
      '有轨电车拖着青白电弧穿过玄武岩主干道，港口铁吊车在暗礁尽头缓慢晃动，整座城市像一卷还没干透的木刻版画。',
    ],
    stamp: '卷首 · 1948 年 10 月',
    imageUrl: slideCityUrl,
    alt: '雨夜雾气笼罩的雾钟市全景木刻版画，中央钟楼与双塔教堂矗立于电车街道之上',
    baseScale: 1.12,
    panFrom: 'translate3d(-1.4%, 0.6%, 0)',
    panTo: 'translate3d(1.4%, -0.8%, 0)',
    trackId: 'prologue_city',
    rainIntensity: 0.55,
  },
  {
    id: 'society',
    numeral: '02',
    chapter: '无名者地库',
    title: '铅字、油墨与隐秘同盟',
    body: [
      '当官方报纸越来越整齐划一，一群抹去姓名的人仍守在西城旧印书坊的铁门之下。',
      '在昏黄钨丝灯与油墨气味中，他们拼凑被删改的档案、证词与黑账——你便是其中之一。',
    ],
    stamp: '档案 · 无名者名册',
    imageUrl: slideSocietyUrl,
    alt: '地下印书坊木刻版画，四道剪影围坐在钨丝吊灯下的木桌旁查看档案与铅印机',
    baseScale: 1.12,
    panFrom: 'translate3d(1.2%, 0.8%, 0)',
    panTo: 'translate3d(-1.2%, -0.6%, 0)',
    trackId: 'prologue_society',
    rainIntensity: 0.25,
  },
  {
    id: 'power',
    numeral: '03',
    chapter: '暗流与封锁',
    title: '夜禁收紧，警灯压境',
    body: [
      '钟声未停，市政官署已悄然接管街角与深水港。',
      '穿着长风衣的巡警与精英督察提着风灯巡过湿漉石板路，传单被雨水冲进暗沟——社会裂隙、流言与权力暗链正在逼近临界点。',
    ],
    stamp: '通告 · 宵禁令生效',
    imageUrl: slidePowerUrl,
    alt: '雨夜市政广场木刻版画，提灯风衣警官踩过湿石板路，旧报纸在夜风中四散',
    baseScale: 1.12,
    panFrom: 'translate3d(-1.1%, -0.5%, 0)',
    panTo: 'translate3d(1.3%, 0.8%, 0)',
    trackId: 'prologue_power',
    rainIntensity: 0.78,
  },
  {
    id: 'yard',
    numeral: '04',
    chapter: '北巷变故',
    title: '倒下的脚踏车，响个不停的电话亭',
    body: [
      '就在今晚，你原本只需穿过旧院北巷，骑车赶往无名者地库核对最新名单。',
      '然而脚踏车却蹊跷地歪倒在湿冷路沿，街角公用电话亭亮着不安的暖光，铃声穿透雨幕——第一幕，就此开始。',
    ],
    stamp: '第一幕 · 即将启程',
    imageUrl: slideYardUrl,
    alt: '雨夜旧院北巷木刻版画，一辆受损脚踏车歪倒在砖巷石板路边，远处公用电话亭透出暖黄灯光',
    baseScale: 1.04,
    panFrom: 'translate3d(0.6%, 0.9%, 0)',
    panTo: 'translate3d(-0.6%, -0.7%, 0)',
    trackId: 'prologue_yard',
    rainIntensity: 0.62,
  },
];

interface PrologueSlideshowProps {
  open: boolean;
  mode: 'new_game' | 'replay';
  onComplete: () => void;
}

export const PrologueSlideshow: React.FC<PrologueSlideshowProps> = ({
  open,
  mode,
  onComplete,
}) => {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0); // 0..1 within current slide
  const [kenBurnsActive, setKenBurnsActive] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [reducedMotion, setReducedMotion] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => isAudioMuted());

  const lastTickRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const hasPlayedChimeRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Reset slideshow state & sync mute status whenever opened
  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setPlaying(true);
    setProgress(0);
    setKenBurnsActive(false);
    setMuted(isAudioMuted());
    hasPlayedChimeRef.current = false;
    setSceneMusicContext(PROLOGUE_SLIDES[0].trackId);
    setAmbienceEnabled(true, PROLOGUE_SLIDES[0].rainIntensity);
    playPaperRustle();
    const t = window.requestAnimationFrame(() => setKenBurnsActive(true));
    return () => window.cancelAnimationFrame(t);
  }, [open]);

  // Trigger gentle Ken Burns pan reset, per-slide BGM movement & rain intensity
  useEffect(() => {
    if (!open) return;
    const activeSlide = PROLOGUE_SLIDES[index];
    setSceneMusicContext(activeSlide.trackId);
    updateAmbienceWeather(activeSlide.rainIntensity);
    setKenBurnsActive(false);
    const id = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setKenBurnsActive(true));
    });
    if (index === PROLOGUE_SLIDES.length - 1 && !hasPlayedChimeRef.current) {
      hasPlayedChimeRef.current = true;
      playFogbellChime();
    }
    return () => window.cancelAnimationFrame(id);
  }, [open, index]);

  const goToSlide = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(PROLOGUE_SLIDES.length - 1, nextIdx));
    setIndex((curr) => {
      if (curr !== clamped) {
        playPaperRustle();
      }
      return clamped;
    });
    setProgress(0);
    lastTickRef.current = performance.now();
  }, []);

  const handleFinish = useCallback(() => {
    playClick(600);
    if (mode === 'new_game') {
      playFogbellChime();
    }
    onComplete();
  }, [mode, onComplete]);

  const handleNext = useCallback(() => {
    if (index < PROLOGUE_SLIDES.length - 1) {
      goToSlide(index + 1);
    } else {
      handleFinish();
    }
  }, [index, goToSlide, handleFinish]);

  const handlePrev = useCallback(() => {
    if (index > 0) {
      goToSlide(index - 1);
    }
  }, [index, goToSlide]);

  // Smooth auto-play loop — pauses cleanly on final slide so user clicks to enter Act 1
  useEffect(() => {
    if (!open || !playing) return;
    if (index >= PROLOGUE_SLIDES.length - 1) {
      setProgress(1);
      return;
    }

    lastTickRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.max(0, now - lastTickRef.current);
      lastTickRef.current = now;
      setProgress((prev) => {
        const next = prev + dt / SLIDE_DURATION_MS;
        if (next >= 1) {
          playPaperRustle();
          setIndex((curr) => Math.min(PROLOGUE_SLIDES.length - 1, curr + 1));
          return 0;
        }
        return next;
      });
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [open, playing, index]);

  // Keyboard shortcuts: Left/Right flip, Space toggle auto-play, Esc skip, Enter advance/finish
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleFinish();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        playClick(520);
        setPlaying((p) => !p);
      } else if (e.key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleFinish, handleNext, handlePrev]);

  if (!open) return null;

  const slide = PROLOGUE_SLIDES[index];
  const isLast = index === PROLOGUE_SLIDES.length - 1;
  const finishLabel = mode === 'new_game' ? '踏入旧院北巷' : '返回主菜单';

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#070605] text-[#f2e8d4] flex flex-col justify-between overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="雾钟档案 开场序幕剧情"
    >
      {/* Full-bleed crossfading woodcut storyboard stage */}
      <div className="absolute inset-0 overflow-hidden bg-[#090806]" aria-hidden="true">
        {PROLOGUE_SLIDES.map((s, i) => {
          const active = i === index;
          const zoomEnd = s.baseScale + 0.055;
          const transform = reducedMotion
            ? `scale(${s.baseScale})`
            : active && kenBurnsActive
            ? `${s.panTo} scale(${zoomEnd})`
            : `${s.panFrom} scale(${s.baseScale})`;

          return (
            <div
              key={s.id}
              className="absolute inset-0 overflow-hidden transition-opacity duration-700 ease-out"
              style={{ opacity: active ? 1 : 0 }}
            >
              {!failedImages[s.id] ? (
                <img
                  src={s.imageUrl}
                  alt={s.alt}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, [s.id]: true }))}
                  className="w-full h-full object-cover object-center will-change-transform"
                  style={{
                    transform,
                    transition: reducedMotion
                      ? 'none'
                      : `transform ${SLIDE_DURATION_MS + 1400}ms linear`,
                  }}
                />
              ) : (
                <div className="w-full h-full bg-[radial-gradient(ellipse_at_50%_40%,rgba(146,108,52,0.22)_0%,rgba(24,28,32,0.92)_48%,#090806_90%)]" />
              )}
            </div>
          );
        })}

        {/* Atmospheric archival readability scrims */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,7,6,0.06)_36%,rgba(5,4,3,0.72)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#070605]/86 via-[#070605]/36 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-[#070605]/96 via-[#070605]/74 to-transparent" />

        {/* Subtle copperplate outer framing hairline */}
        <div className="pointer-events-none absolute inset-3 sm:inset-5 border border-[#c59b45]/24" />
      </div>

      {/* Top thin progress rail & minimalist controls */}
      <header className="relative z-10 px-6 sm:px-10 pt-5 sm:pt-7 flex flex-col gap-3">
        {/* 4-segment thin hairline auto-play progress bar */}
        <div className="grid grid-cols-4 gap-2 max-w-[1280px] w-full mx-auto" aria-hidden="true">
          {PROLOGUE_SLIDES.map((s, i) => {
            const fillPct =
              i < index ? 100 : i === index ? Math.round(Math.min(1, Math.max(0, progress)) * 100) : 0;
            return (
              <div key={s.id} className="h-[2px] w-full bg-[#e6d6b4]/18 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#b8893c] to-[#f0d28b]"
                  style={{ width: `${fillPct}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="max-w-[1280px] w-full mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[11.5px] font-mono-num tracking-[0.22em] text-[#e0c482]/90">
            <span>{slide.numeral} / 0{PROLOGUE_SLIDES.length}</span>
            <span aria-hidden="true" className="text-[#c59b45]/55">·</span>
            <span className="font-display text-[12.5px] tracking-[0.24em] text-[#efe3c6]">
              {slide.chapter}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextMuted = !muted;
                setAudioMuted(nextMuted);
                setMuted(nextMuted);
                if (!nextMuted) {
                  setSceneMusicContext(slide.trackId);
                  setAmbienceEnabled(true, slide.rainIntensity);
                  playClick(540);
                }
              }}
              aria-label={muted ? '开启配乐与雨声' : '静音序幕配乐'}
              className="min-h-[34px] px-2.5 border border-[#c59b45]/34 bg-[#0d0a07]/72 hover:border-[#ebd08c]/70 hover:text-[#fff6e0] text-[#dfd1b2] text-[12px] tracking-[0.14em] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-[#a99b80]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#dfc078]" />
              )}
              <span className="hidden sm:inline">{muted ? '已静音' : '配乐'}</span>
            </button>
            {!isLast && (
              <button
                type="button"
                onClick={() => {
                  playClick(520);
                  setPlaying((p) => !p);
                }}
                aria-label={playing ? '暂停自动播放' : '继续自动播放'}
                className="min-h-[34px] px-3 border border-[#c59b45]/34 bg-[#0d0a07]/72 hover:border-[#ebd08c]/70 hover:text-[#fff6e0] text-[#dfd1b2] text-[12px] tracking-[0.14em] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#dfc078]" />
                    <span>暂停</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#dfc078]" />
                    <span>自动播放</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleFinish}
              aria-label="跳过序幕"
              className="min-h-[34px] px-3 border border-[#c59b45]/34 bg-[#0d0a07]/72 hover:border-[#ebd08c]/70 hover:text-[#fff6e0] text-[#dfd1b2] text-[12px] tracking-[0.14em] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>{mode === 'new_game' ? '跳过序幕' : '关闭'}</span>
              <SkipForward className="w-3.5 h-3.5 text-[#dfc078]" />
            </button>
          </div>
        </div>
      </header>

      {/* Bottom editorial caption band + manual slide navigation */}
      <footer className="relative z-10 px-6 sm:px-10 pb-6 sm:pb-9">
        <div className="max-w-[980px] w-full mx-auto flex flex-col gap-5">
          {/* Animated woodcut caption copy (keyed by slide id for smooth vertical reveal) */}
          <div key={slide.id} className="animate-fade-slide flex flex-col gap-2.5 max-w-[780px]">
            <div className="flex items-center gap-2.5 text-[11px] font-mono-num tracking-[0.28em] text-[#d8b468]/82">
              <span aria-hidden="true" className="w-5 h-[1px] bg-[#d8b468]/65" />
              <span>{slide.stamp}</span>
            </div>

            <h2 className="font-display text-[26px] sm:text-[34px] font-bold tracking-[0.12em] text-[#faf1dd] leading-snug drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
              {slide.title}
            </h2>

            <div className="space-y-1.5 text-[14.5px] sm:text-[16px] leading-relaxed text-[#e6dac0]/92 tracking-[0.04em] drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
              {slide.body.map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
            </div>
          </div>

          {/* Ruled control rail: Prev / 4 indexed markers / Next or Enter Act 1 */}
          <div className="pt-3 border-t border-[#c59b45]/24 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-5">
              {PROLOGUE_SLIDES.map((s, i) => {
                const active = i === index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToSlide(i)}
                    className={`group flex items-center gap-1.5 text-[12px] font-mono-num tracking-[0.16em] py-1 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#f6de9e]'
                        : 'text-[#a99b80]/75 hover:text-[#e6d7b6]'
                    }`}
                    aria-current={active ? 'step' : undefined}
                  >
                    <span
                      className={`inline-block w-1.5 h-1.5 rotate-45 transition-colors ${
                        active
                          ? 'bg-[#e8c370]'
                          : 'border border-[#b99f68]/55 group-hover:border-[#e8c370]'
                      }`}
                    />
                    <span className="hidden sm:inline">{s.chapter}</span>
                    <span className="sm:hidden">{s.numeral}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={handlePrev}
                disabled={index === 0}
                className="min-h-[38px] px-3.5 border border-[#c59b45]/30 bg-[#0e0b08]/75 text-[#dfd1b2] hover:border-[#e8c370]/70 hover:text-[#fff6e2] disabled:opacity-35 disabled:cursor-not-allowed text-[13px] tracking-[0.14em] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>上一页</span>
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={handleFinish}
                  className="crpg-lead-cta min-h-[38px] px-5 border border-[#e3c072]/80 hover:border-[#fff1cc] text-[#fff8e8] font-display text-[14.5px] font-semibold tracking-[0.18em] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{finishLabel}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[38px] px-4 border border-[#c59b45]/55 bg-[#1b140d]/85 hover:border-[#f0d28b] hover:text-[#fff7e4] text-[#f2dfb0] text-[13px] tracking-[0.14em] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>下一页</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
