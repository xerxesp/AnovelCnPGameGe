import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { DOSSIERS, type DossierDef } from '../data/crpgWorld';
import { CLUE_MAP } from '../data/gameData';
import { playClick } from '../utils/sound';
import { CrpgClueIcon, CrpgDossierIcon, CrpgTruthWebIcon } from './CrpgIcons';

interface DossierInspectorModalProps {
  open: boolean;
  onClose: () => void;
  collectedDossiers: Set<string>;
  extractedPassages: Set<string>;
  initialDossierId?: string | null;
  onExtractPassage: (dossierId: string, passageId: string, clueId: number) => void;
  onOpenCanvas: () => void;
}

export const DossierInspectorModal: React.FC<DossierInspectorModalProps> = ({
  open,
  onClose,
  collectedDossiers,
  extractedPassages,
  initialDossierId,
  onExtractPassage,
  onOpenCanvas,
}) => {
  const ownedList = DOSSIERS.filter((d) => collectedDossiers.has(d.id));
  const [selectedId, setSelectedId] = useState<string | null>(
    initialDossierId && collectedDossiers.has(initialDossierId)
      ? initialDossierId
      : ownedList[0]?.id ?? null
  );

  useEffect(() => {
    if (open && initialDossierId && collectedDossiers.has(initialDossierId)) {
      setSelectedId(initialDossierId);
    }
  }, [open, initialDossierId, collectedDossiers]);

  if (!open) return null;

  const activeDossier: DossierDef | null =
    ownedList.find((d) => d.id === selectedId) ?? ownedList[0] ?? null;

  const activeExtractedCount = activeDossier
    ? activeDossier.passages.filter((p) => extractedPassages.has(p.id)).length
    : 0;
  const activeFullyExtracted = Boolean(
    activeDossier &&
      activeDossier.passages.length > 0 &&
      activeExtractedCount === activeDossier.passages.length
  );

  return (
    <div
      className="fixed inset-0 z-40 bg-[#100e0b]/85 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="档案资料检视台"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="w-full max-w-5xl max-h-[88vh] print-paper border-2 border-[#191714] shadow-[8px_8px_0_#191714] ring-1 ring-[#c59b45]/40 flex flex-col overflow-hidden animate-fade-slide">
        <header className="px-5 sm:px-6 py-4 bg-[#161310] text-[#f1e7d2] border-b-2 border-[#8c2e26] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 shrink-0 bg-[#251f19] border border-[#c59b45]/60 flex items-center justify-center text-[#d9b66c] shadow-[inset_0_0_8px_rgba(0,0,0,0.5)]">
              <CrpgDossierIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display italic text-xl font-bold text-[#f1e7d2] tracking-wide truncate">
                物证勘验桌 · 纸质案卷检视台
              </h2>
              <p className="text-xs text-[#c2b8a3] mt-0.5 truncate">
                逐段审阅收集到的市政公文与残页，划出可疑红线批注并提取送入「真相图谱」
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCanvas();
              }}
              className="px-3 py-1.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <CrpgTruthWebIcon className="w-3.5 h-3.5" />
              <span>前往真相图谱</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-bold bg-[#251f19] border border-[#c59b45]/45 text-[#f1e7d2] hover:bg-[#8c2e26] hover:border-[#f1e7d2] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>关闭</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Left: Protruding Manila Binder Index Ears inside Dark Walnut Drawer */}
          <aside className="w-full md:w-72 shrink-0 bg-[#1a1510] border-b-2 md:border-b-0 md:border-r-2 border-[#191714] p-3.5 md:pr-0 overflow-y-auto space-y-2">
            <div className="text-[11px] font-mono-num font-bold text-[#d9b66c] px-1 md:pr-4 flex items-center justify-between border-b border-[#3a3025] pb-2 mb-2.5">
              <span>MANILA FOLDERS · 牛皮卷宗夹</span>
              <span>
                {ownedList.length}/{DOSSIERS.length}
              </span>
            </div>

            {ownedList.length === 0 ? (
              <p className="text-xs text-[#bfb5a3] p-3 md:mr-3.5 border border-dashed border-[#574c3d] bg-[#251f19] leading-relaxed">
                案卷夹尚空。请在等距街区寻找带有羊皮卷与火漆标记的桌案、档案柜或报箱。
              </p>
            ) : (
              <div className="space-y-2 md:pr-0">
                {ownedList.map((dos, idx) => {
                  const extractedCount = dos.passages.filter((p) =>
                    extractedPassages.has(p.id)
                  ).length;
                  const totalCount = dos.passages.length;
                  const isComplete = totalCount > 0 && extractedCount === totalCount;
                  const isSelected = activeDossier?.id === dos.id;
                  const tabShift = idx % 2 === 0 ? 'md:ml-0' : 'md:ml-2';

                  return (
                    <button
                      key={dos.id}
                      type="button"
                      onClick={() => {
                        playClick(500);
                        setSelectedId(dos.id);
                      }}
                      className={`relative w-full text-left pl-3.5 pr-4 py-2.5 transition-all cursor-pointer flex items-start gap-2.5 ${tabShift} ${
                        isSelected
                          ? 'bg-[#f8f1e0] text-[#191714] border-y-2 border-l-2 md:border-r-0 border-[#191714] shadow-[-3px_3px_0_#8c2e26] z-10'
                          : 'bg-[#d8c7a3]/14 text-[#dfd5c1] border border-[#4a3e30] md:mr-3 hover:bg-[#d8c7a3]/24 hover:border-[#c59b45]'
                      }`}
                    >
                      {/* Brass Binder Eyelet */}
                      <span
                        className={`mt-1 w-2.5 h-2.5 rounded-full border shrink-0 ${
                          isSelected
                            ? 'bg-[#8c2e26] border-[#191714]'
                            : isComplete
                            ? 'bg-[#2b5941] border-[#d9b66c]'
                            : 'bg-[#120f0c] border-[#c59b45]/70'
                        }`}
                        aria-hidden="true"
                      />

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num">
                          <span className={isSelected ? 'text-[#8c2e26] font-bold' : 'text-[#d9b66c]'}>
                            {dos.code}
                          </span>
                          <span
                            className={
                              isComplete
                                ? isSelected
                                  ? 'text-[#2b5941] font-bold'
                                  : 'text-[#8fd1ab] font-bold'
                                : 'opacity-80'
                            }
                          >
                            {isComplete ? '全卷采证' : `${extractedCount}/${totalCount} 证`}
                          </span>
                        </div>
                        <div className="text-xs font-bold leading-snug truncate">
                          {dos.title}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right: Continuous 1948 Ruled Courtroom Manuscript Spread (Zero Box-in-Box Cards) */}
          <main className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-8 bg-[#cfc1a5] shadow-[inset_0_0_32px_rgba(25,20,12,0.28)]">
            {!activeDossier ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-[#4c4438] py-12">
                <div className="w-14 h-14 bg-[#efe6d2] border-2 border-[#191714] flex items-center justify-center text-[#8c2e26] mb-3 shadow-[3px_3px_0_rgba(25,23,20,0.2)]">
                  <CrpgDossierIcon className="w-7 h-7" />
                </div>
                <p className="font-display text-base font-bold text-[#191714]">
                  勘验桌尚未摊开任何案卷
                </p>
                <p className="text-xs text-[#544d42] mt-1">
                  请先在雾钟镇等距街区收集纸质资料，随后回到此处逐段采证。
                </p>
              </div>
            ) : (
              <article className="max-w-2xl mx-auto notebook-ruled border-2 border-[#191714] shadow-[7px_7px_0_rgba(25,23,20,0.28)] pl-12 pr-6 sm:pl-14 sm:pr-9 py-6 sm:py-8 space-y-6 relative">
                {/* Masking Tape Corner Strip */}
                <span
                  className="collage-tape absolute -top-2.5 left-12 w-20 h-4 -rotate-2 pointer-events-none"
                  aria-hidden="true"
                />

                {/* Angled Verdigris Archival Stamp when fully extracted */}
                {activeFullyExtracted && (
                  <div
                    className="hidden sm:flex absolute top-6 right-7 border-2 border-[#2b5941] px-2.5 py-1 text-[11px] font-mono-num font-bold text-[#2b5941] bg-[#f8f1e0]/90 -rotate-6 select-none"
                    aria-hidden="true"
                  >
                    ARCHIVED · 全卷采证完结
                  </div>
                )}

                {/* Document Letterhead */}
                <header className="border-b-2 border-[#191714] pb-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num tracking-[0.18em] text-[#8c2e26] font-bold uppercase">
                    <span>FOGBELL MUNICIPAL FOLIO · {activeDossier.code}</span>
                    <span>采集地：{activeDossier.locationLabel}</span>
                  </div>
                  <h3 className="font-display italic text-2xl sm:text-[28px] font-bold text-[#191714] leading-tight">
                    {activeDossier.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#4c4438] leading-relaxed italic">
                    {activeDossier.summary}
                  </p>
                </header>

                {/* Continuous Flowing Excerpts Inside the Manuscript (Separated by Printer Rules) */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between text-xs border-b border-[#9e917b] pb-1.5">
                    <span className="font-bold text-[#191714] inline-flex items-center gap-1.5">
                      <CrpgClueIcon className="w-4 h-4 text-[#8c2e26]" />
                      <span>原文节选与勘验眉批</span>
                    </span>
                    <span className="font-mono-num text-[11px] text-[#686257]">
                      已划证 {activeExtractedCount} / {activeDossier.passages.length} 处
                    </span>
                  </div>

                  <div className="divide-y divide-dashed divide-[#b0a289]">
                    {activeDossier.passages.map((p, idx) => {
                      const extracted = extractedPassages.has(p.id);
                      const clue = CLUE_MAP[p.extractClueId];
                      return (
                        <section key={p.id} className="py-5 first:pt-1 last:pb-1 space-y-3 relative">
                          {/* Margin Section Header */}
                          <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono-num text-xs font-bold text-[#8c2e26]">
                                § 0{idx + 1}
                              </span>
                              <span className="text-xs font-bold text-[#4a4236] tracking-wide">
                                {p.label}
                              </span>
                            </div>

                            {extracted ? (
                              <span className="px-2 py-0.5 text-[11px] font-bold border border-[#2b5941] text-[#2b5941] bg-[#e6f0e9]/85 inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>已入库：{clue?.name}</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  onExtractPassage(activeDossier.id, p.id, p.extractClueId)
                                }
                                className="px-3 py-1 text-xs font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-[2px_2px_0_#191714] whitespace-nowrap"
                              >
                                <CrpgClueIcon className="w-3.5 h-3.5 text-[#f3d48a]" />
                                <span>划红线并提取线索</span>
                              </button>
                            )}
                          </div>

                          {/* Manuscript Quotation with Red Fountain-Pen Underline */}
                          <blockquote
                            className={`font-display text-[15.5px] leading-[28px] transition-colors ${
                              extracted
                                ? 'text-[#191714] underline decoration-[#2b5941]/75 decoration-2 underline-offset-4'
                                : 'text-[#191714] underline decoration-[#8c2e26]/75 decoration-dashed underline-offset-4'
                            }`}
                          >
                            “{p.quote}”
                          </blockquote>

                          {/* Fountain-Pen Handwritten Margin Annotation */}
                          {extracted && (
                            <p className="text-xs text-[#1f4732] pl-3 border-l-2 border-dotted border-[#2b5941] leading-relaxed italic">
                              <strong className="not-italic font-mono-num mr-1.5 text-[#2b5941]">
                                [红笔批注]
                              </strong>
                              {p.analysis}（线索「{clue?.name}」已自动送入真相图谱）
                            </p>
                          )}
                        </section>
                      );
                    })}
                  </div>
                </div>
              </article>
            )}
          </main>
        </div>
      </section>
    </div>
  );
};
