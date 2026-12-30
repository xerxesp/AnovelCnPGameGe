import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import { DOSSIERS, type DossierDef } from '../data/crpgWorld';
import { CLUE_MAP } from '../data/gameData';
import { playClick } from '../utils/sound';
import { CrpgClueIcon, CrpgDossierIcon, CrpgTruthWebIcon } from './CrpgIcons';
import { EditorialFigurePlate } from './BroadsheetShell';
import menuCasefileDeskUrl from '../assets/images/menu_casefile_desk_1797332638815.jpg';

interface DossierInspectorModalProps {
  open: boolean;
  onClose: () => void;
  collectedDossiers: Set<string>;
  extractedPassages: Set<string>;
  initialDossierId?: string | null;
  onCollectDossier?: (dossierId: string) => void;
  onExtractPassage: (dossierId: string, passageId: string, clueId: number) => void;
  onOpenCanvas: () => void;
}

export const DossierInspectorModal: React.FC<DossierInspectorModalProps> = ({
  open,
  onClose,
  collectedDossiers,
  extractedPassages,
  initialDossierId,
  onCollectDossier,
  onExtractPassage,
  onOpenCanvas,
}) => {
  const ownedList = DOSSIERS.filter((d) => collectedDossiers.has(d.id));
  const previewUncollected =
    initialDossierId && !collectedDossiers.has(initialDossierId)
      ? DOSSIERS.find((d) => d.id === initialDossierId) ?? null
      : null;
  const displayList = previewUncollected ? [previewUncollected, ...ownedList] : ownedList;

  const [selectedId, setSelectedId] = useState<string | null>(
    initialDossierId ?? ownedList[0]?.id ?? null
  );
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (open && initialDossierId) {
      setSelectedId(initialDossierId);
    }
  }, [open, initialDossierId]);

  if (!open) return null;

  const activeDossier: DossierDef | null =
    displayList.find((d) => d.id === selectedId) ?? displayList[0] ?? null;
  const activeIsCollected = Boolean(activeDossier && collectedDossiers.has(activeDossier.id));

  const activeExtractedCount = activeDossier
    ? activeDossier.passages.filter((p) => extractedPassages.has(p.id)).length
    : 0;
  const activeFullyExtracted = Boolean(
    activeDossier &&
      activeDossier.passages.length > 0 &&
      activeExtractedCount === activeDossier.passages.length
  );

  const toggleNote = (id: string) => {
    playClick(480);
    setExpandedNotes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#100e0b]/84 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="档案资料检视台"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="w-full max-w-5xl max-h-[88vh] broadsheet-surface flex flex-col overflow-hidden animate-fade-slide">
        <header className="px-5 sm:px-6 py-3 broadsheet-masthead text-[#f1e7d2] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 shrink-0 bg-[#251f19] border border-[#c59b45]/45 flex items-center justify-center text-[#dfb868]">
              <CrpgDossierIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex items-baseline gap-2.5 flex-wrap">
              <h2 className="font-display text-xl font-bold text-[#f6eedb] tracking-wide">
                案卷检视台
              </h2>
              <span className="text-[11px] font-mono-num font-medium tracking-[0.07em] text-[#c4b89f]">
                已收录 {ownedList.length}/{DOSSIERS.length} 卷
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeDossier && !activeIsCollected && onCollectDossier && (
              <button
                type="button"
                onClick={() => onCollectDossier(activeDossier.id)}
                className="px-3.5 py-1.5 text-xs font-bold bg-[#234d37] border border-[#8fd1ab]/70 text-[#eefaf2] hover:bg-[#2c6246] transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-[0_2px_8px_rgba(35,77,55,0.4)]"
              >
                <Check className="w-3.5 h-3.5" />
                <span>收入背包</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCanvas();
              }}
              className="px-3 py-1.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <CrpgTruthWebIcon className="w-3.5 h-3.5" />
              <span>真相图谱 [T]</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/30 text-[#e6dac3] hover:bg-[#8c2e26] hover:border-[#dfb868] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>关闭</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Left: Narrow Archival Index Directory */}
          <aside className="broadsheet-sidebar w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-[#191612] flex flex-col justify-between overflow-y-auto">
            <div className="p-3.5 space-y-1">
              <div className="text-[10px] font-mono-num text-[#dfb868]/90 px-2 pb-2 mb-1 border-b border-[#c59b45]/20 flex items-center justify-between broadsheet-kicker">
                <span>卷宗目录</span>
                <span className="tabular-nums tracking-[0.06em]">
                  {ownedList.length}/{DOSSIERS.length}
                </span>
              </div>

              {displayList.length === 0 ? (
                <p className="text-xs text-[#b8ae99] px-2 py-4 leading-[1.85] tracking-[0.035em]">
                  尚未拾取任何纸质案卷。
                </p>
              ) : (
                <nav aria-label="已收录卷宗" className="divide-y divide-[#c59b45]/12">
                  {displayList.map((dos) => {
                    const isOwned = collectedDossiers.has(dos.id);
                    const extractedCount = dos.passages.filter((p) =>
                      extractedPassages.has(p.id)
                    ).length;
                    const totalCount = dos.passages.length;
                    const isComplete = totalCount > 0 && extractedCount === totalCount;
                    const isSelected = activeDossier?.id === dos.id;

                    return (
                      <button
                        key={dos.id}
                        type="button"
                        onClick={() => {
                          playClick(500);
                          setSelectedId(dos.id);
                        }}
                        className={`w-full text-left px-2.5 py-3 transition-colors cursor-pointer space-y-1 ${
                          isSelected
                            ? 'bg-[#e7dac1] text-[#191612]'
                            : 'text-[#dfd5c1] hover:bg-[#2a221a]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num tabular-nums tracking-[0.08em]">
                          <span className={isSelected ? 'text-[#8c2e26] font-bold' : 'text-[#d9b66c]'}>
                            {dos.code}
                          </span>
                          <span
                            className={
                              !isOwned
                                ? isSelected
                                  ? 'text-[#8c2e26] font-bold'
                                  : 'text-[#f3d48a]'
                                : isComplete
                                ? isSelected
                                  ? 'text-[#234d37] font-bold'
                                  : 'text-[#8fd1ab]'
                                : isSelected
                                ? 'text-[#5c5243]'
                                : 'text-[#9e9482]'
                            }
                          >
                            {!isOwned ? '待收集' : isComplete ? '已全采' : `${extractedCount}/${totalCount}`}
                          </span>
                        </div>
                        <div className="text-xs font-semibold leading-[1.48] tracking-[0.04em] truncate">
                          {dos.title}
                        </div>
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>

            <div className="hidden md:block p-3.5 pt-0">
              <EditorialFigurePlate
                src={menuCasefileDeskUrl}
                alt="纸质案卷勘验桌面版画"
                caption="图注 · 档案红笔核证桌"
                heightClass="h-24"
              />
            </div>
          </aside>

          {/* Right: Open Double-Page Broadsheet Letter Folio */}
          <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-7 bg-[#d8cab0] shadow-[inset_0_0_26px_rgba(32,24,14,0.16)]">
            {!activeDossier ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-2">
                <CrpgDossierIcon className="w-8 h-8 text-[#8c2e26]/70" />
                <p className="font-display text-base font-bold text-[#191714]">
                  案桌尚未摊开卷宗
                </p>
                <p className="text-xs text-[#574f43]">
                  前往街区收集带有火漆印记的公文与档案。
                </p>
              </div>
            ) : (
              <article className="max-w-3xl mx-auto bg-[#f4ebd8] border border-[#191612]/40 shadow-[0_12px_32px_rgba(24,18,12,0.18)] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
                {/* Left Folio Page: Title, Metadata & Drop-Cap Lead */}
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-[#191612]/18 bg-gradient-to-br from-[#f8f1e1] via-[#f2e8d3] to-[#e9dcc1]">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num font-medium text-[#6a6050] tracking-[0.09em] leading-[1.45]">
                      <span>{activeDossier.code}</span>
                      <span>{activeDossier.locationLabel}</span>
                    </div>

                    <div className="space-y-3">
                      <h3 className="font-display text-2xl font-bold text-[#191714] broadsheet-heading text-balance">
                        {activeDossier.title}
                      </h3>
                      <div className="h-px bg-[#191612]/22" aria-hidden="true" />
                    </div>

                    <p className="text-[13.5px] text-[#3a3329] broadsheet-prose broadsheet-dropcap">
                      {activeDossier.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-dashed border-[#b0a289] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num tracking-[0.05em]">
                    {activeIsCollected ? (
                      <>
                        <span className="text-[#5c5345] tabular-nums">
                          已收进背包 · 已划证 {activeExtractedCount}/{activeDossier.passages.length}
                        </span>
                        <span
                          className={`font-bold ${
                            activeFullyExtracted ? 'text-[#234d37]' : 'text-[#8c2e26]'
                          }`}
                        >
                          {activeFullyExtracted ? '全卷核证完毕' : '待续采证'}
                        </span>
                      </>
                    ) : (
                      <div className="w-full space-y-2">
                        <p className="text-[11px] text-[#6d4515]">
                          这份文档尚未收入背包。点击收集后将作为独立物品存入背包 [C]，并可随时重阅取证。
                        </p>
                        {onCollectDossier && (
                          <button
                            type="button"
                            onClick={() => onCollectDossier(activeDossier.id)}
                            className="w-full py-2 px-3 text-xs font-bold bg-[#234d37] text-[#eefaf2] border border-[#173626] hover:bg-[#2c6246] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>收集并收入背包</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Folio Page: Clean Numbered Excerpts & Expandable Notes */}
                <div className="lg:col-span-7 p-6 sm:p-8 bg-[#f7f0e0] space-y-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-display font-bold text-[#191714] tracking-[0.14em]">
                        原文节选
                      </span>
                      <span className="text-[11px] font-medium text-[#685e4f] tracking-[0.07em]">
                        划出疑点即可入库
                      </span>
                    </div>
                    <div className="h-px bg-[#191612]/22" aria-hidden="true" />
                  </div>

                  <div className="divide-y divide-dashed divide-[#bfb198]">
                    {activeDossier.passages.map((p, idx) => {
                      const extracted = extractedPassages.has(p.id);
                      const clue = CLUE_MAP[p.extractClueId];
                      const noteOpen = expandedNotes.has(p.id);

                      return (
                        <section
                          key={p.id}
                          className="py-5 first:pt-1 last:pb-1 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-baseline gap-2.5 text-xs tracking-[0.07em]">
                              <span className="font-mono-num font-bold text-[#8c2e26] tabular-nums">
                                0{idx + 1}
                              </span>
                              <span className="font-semibold text-[#2a241d]">
                                {p.label}
                              </span>
                            </div>

                            {extracted ? (
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="font-semibold text-[#234d37] inline-flex items-center gap-1">
                                  <Check className="w-3 h-3" />
                                  <span>{clue?.name}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleNote(p.id)}
                                  className="text-[#6d6354] hover:text-[#191714] inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  <span>{noteOpen ? '收起批注' : '批注'}</span>
                                  {noteOpen ? (
                                    <ChevronUp className="w-3 h-3" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            ) : activeIsCollected ? (
                              <button
                                type="button"
                                data-cursor="inspect"
                                onClick={() =>
                                  onExtractPassage(activeDossier.id, p.id, p.extractClueId)
                                }
                                className="px-2.5 py-1 text-[11px] font-bold bg-[#8c2e26] text-[#faf3e3] hover:bg-[#a6372e] transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              >
                                <CrpgClueIcon className="w-3 h-3 text-[#f3d48a]" />
                                <span>划线取证</span>
                              </button>
                            ) : (
                              <span className="text-[10.5px] font-mono-num text-[#8c6b32]">
                                收入背包后可取证
                              </span>
                            )}
                          </div>

                          <blockquote
                            className={`font-display text-[15px] broadsheet-quote transition-colors ${
                              extracted
                                ? 'text-[#191714] underline decoration-[#234d37]/55 decoration-1 underline-offset-[6px]'
                                : 'text-[#241f1a] underline decoration-[#8c2e26]/55 decoration-dashed underline-offset-[6px]'
                            }`}
                          >
                            “{p.quote}”
                          </blockquote>

                          {extracted && noteOpen && (
                            <p className="text-xs text-[#234d37] bg-[#eae4d3] border border-[#234d37]/25 px-3.5 py-2.5 broadsheet-prose">
                              <strong className="mr-2 font-mono-num tracking-[0.08em]">批注 ·</strong>
                              {p.analysis}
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
