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
          {/* Left: Dark Walnut Archival Folder Spine Rail */}
          <aside className="w-full md:w-72 shrink-0 bg-[#1c1712] border-b-2 md:border-b-0 md:border-r-2 border-[#191714] p-3.5 overflow-y-auto space-y-2.5">
            <div className="text-[11px] font-mono-num font-bold text-[#d9b66c] px-1 flex items-center justify-between border-b border-[#3a3025] pb-2">
              <span>ARCHIVE BINDERS · 卷宗夹</span>
              <span>
                {ownedList.length}/{DOSSIERS.length}
              </span>
            </div>

            {ownedList.length === 0 ? (
              <p className="text-xs text-[#bfb5a3] p-3 border border-dashed border-[#574c3d] bg-[#251f19] leading-relaxed">
                案卷夹尚空。请在等距街区寻找带有羊皮卷与火漆标记的桌案、档案柜或报箱。
              </p>
            ) : (
              ownedList.map((dos) => {
                const extractedCount = dos.passages.filter((p) =>
                  extractedPassages.has(p.id)
                ).length;
                const totalCount = dos.passages.length;
                const isComplete = totalCount > 0 && extractedCount === totalCount;
                const isSelected = activeDossier?.id === dos.id;
                const pct = totalCount > 0 ? Math.round((extractedCount / totalCount) * 100) : 0;

                return (
                  <button
                    key={dos.id}
                    type="button"
                    onClick={() => {
                      playClick(500);
                      setSelectedId(dos.id);
                    }}
                    className={`w-full text-left p-3 border transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-[#f4ecda] text-[#191714] border-[#e5c176] shadow-[3px_3px_0_#8c2e26]'
                        : 'bg-[#262019] text-[#dfd5c1] border-[#453a2e] hover:border-[#c59b45] hover:bg-[#2f271f]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className={isSelected ? 'text-[#8c2e26] font-bold' : 'text-[#d9b66c]'}>
                        {dos.code}
                      </span>
                      <span
                        className={
                          isComplete
                            ? isSelected
                              ? 'text-[#2b5941] font-bold'
                              : 'text-[#8fd1ab] font-bold'
                            : 'opacity-75'
                        }
                      >
                        {isComplete ? '已采证完毕' : `线索 ${extractedCount}/${totalCount}`}
                      </span>
                    </div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <CrpgDossierIcon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-[#8c2e26]' : 'text-[#c59b45]'
                        }`}
                      />
                      <span className="truncate">{dos.title}</span>
                    </div>
                    <div
                      className={`h-1 w-full overflow-hidden ${
                        isSelected ? 'bg-[#d8cbb2]' : 'bg-[#14110e]'
                      }`}
                    >
                      <div
                        className={isComplete ? 'h-full bg-[#2b5941]' : 'h-full bg-[#c59b45]'}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right: 1948 Archival Broadsheet / Confidential Memorandum Inspection Desk */}
          <main className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-7 bg-[#d8ccb4] shadow-[inset_0_0_28px_rgba(32,24,16,0.22)]">
            {!activeDossier ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-[#5c5345] py-12">
                <div className="w-14 h-14 bg-[#efe6d2] border-2 border-[#191714] flex items-center justify-center text-[#8c2e26] mb-3 shadow-[3px_3px_0_rgba(25,23,20,0.2)]">
                  <CrpgDossierIcon className="w-7 h-7" />
                </div>
                <p className="font-display text-base font-bold text-[#191714]">
                  勘验桌尚未摊开任何案卷
                </p>
                <p className="text-xs text-[#5c5345] mt-1">
                  请先在雾钟镇等距街区收集纸质资料，随后回到此处逐段采证。
                </p>
              </div>
            ) : (
              <article className="max-w-2xl mx-auto bg-[#faf3e3] border-2 border-[#191714] shadow-[6px_6px_0_rgba(25,23,20,0.28)] p-5 sm:p-7 space-y-5 relative">
                {/* Rotated Verdigris Archival Verification Stamp when all passages extracted */}
                {activeFullyExtracted && (
                  <div
                    className="hidden sm:flex absolute top-5 right-5 border-2 border-[#2b5941] px-2.5 py-1 text-[11px] font-mono-num font-bold text-[#2b5941] -rotate-6 select-none"
                    aria-hidden="true"
                  >
                    ARCHIVED · 全卷采证完结
                  </div>
                )}

                {/* Double-Ruled 1948 Municipal Archive Masthead */}
                <div className="border-y-2 border-[#191714] py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num tracking-[0.18em] text-[#8c2e26] font-bold uppercase">
                    <span>FOGBELL ARCHIVE · {activeDossier.code}</span>
                    <span>采集地：{activeDossier.locationLabel}</span>
                  </div>
                  <h3 className="font-display italic text-2xl font-bold text-[#191714] leading-tight">
                    {activeDossier.title}
                  </h3>
                  <p className="text-xs text-[#544d42] leading-relaxed">{activeDossier.summary}</p>
                </div>

                {/* Excerpt Inspection Passages */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#191714] inline-flex items-center gap-1.5">
                      <CrpgClueIcon className="w-4 h-4 text-[#8c2e26]" />
                      <span>可疑原文摘录与红笔批注（点击可疑段落提取线索）</span>
                    </span>
                    <span className="font-mono-num text-[11px] text-[#686257]">
                      已提取 {activeExtractedCount}/{activeDossier.passages.length}
                    </span>
                  </div>

                  {activeDossier.passages.map((p, idx) => {
                    const extracted = extractedPassages.has(p.id);
                    const clue = CLUE_MAP[p.extractClueId];
                    return (
                      <div
                        key={p.id}
                        className={`p-4 border-2 transition-all space-y-2.5 relative ${
                          extracted
                            ? 'bg-[#edf4ef] border-[#2b5941]'
                            : 'bg-[#f4ead4] border-[#8c7d66] hover:border-[#8c2e26]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-mono-num font-bold text-[#8c2e26]">
                            EXCERPT 0{idx + 1} · {p.label}
                          </span>
                          {extracted ? (
                            <span className="px-2 py-0.5 text-[11px] font-bold border border-[#2b5941] text-[#2b5941] bg-[#e2efe6] inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              <span>已采证：{clue?.name}</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onExtractPassage(activeDossier.id, p.id, p.extractClueId)
                              }
                              className="px-3 py-1 text-xs font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-[2px_2px_0_#191714]"
                            >
                              <CrpgClueIcon className="w-3.5 h-3.5 text-[#f3d48a]" />
                              <span>划红线并提取线索</span>
                            </button>
                          )}
                        </div>

                        <blockquote className="font-display text-[15px] text-[#191714] leading-7 underline decoration-[#8c2e26]/70 decoration-dashed underline-offset-4">
                          “{p.quote}”
                        </blockquote>

                        {extracted && (
                          <p className="text-xs text-[#1f4732] pt-2.5 border-t border-dashed border-[#9ab8a4] leading-relaxed">
                            <strong className="font-mono-num mr-1">勘验批注：</strong>
                            {p.analysis}（线索「{clue?.name}」已自动入库至真相图谱）
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </article>
            )}
          </main>
        </div>
      </section>
    </div>
  );
};
