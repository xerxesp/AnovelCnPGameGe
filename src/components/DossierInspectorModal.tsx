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
      <section className="w-full max-w-4xl max-h-[86vh] print-paper border-2 border-[#191714] shadow-[8px_8px_0_#191714] ring-1 ring-[#c59b45]/40 flex flex-col overflow-hidden animate-fade-slide">
        <header className="px-5 sm:px-6 py-4 bg-[#161310] text-[#f1e7d2] border-b-2 border-[#8c2e26] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 shrink-0 bg-[#251f19] border border-[#c59b45]/60 flex items-center justify-center text-[#d9b66c] shadow-[inset_0_0_8px_rgba(0,0,0,0.5)]">
              <CrpgDossierIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display italic text-xl font-bold text-[#f1e7d2] tracking-wide truncate">
                档案资料检视台 · 线索发掘
              </h2>
              <p className="text-xs text-[#c2b8a3] mt-0.5 truncate">
                逐段勘验拾取的纸质案卷，点击高亮可疑段落提取线索并送入「真相图谱」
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
          {/* Left: Collected Dossiers List */}
          <aside className="w-full md:w-64 shrink-0 bg-[#ded3bc] border-b-2 md:border-b-0 md:border-r-2 border-[#191714] p-3.5 overflow-y-auto space-y-2">
            <div className="text-xs font-mono-num font-bold text-[#4a4236] px-1 flex items-center justify-between">
              <span>已收集资料</span>
              <span className="text-[#8c2e26]">
                {ownedList.length}/{DOSSIERS.length}
              </span>
            </div>
            {ownedList.length === 0 ? (
              <p className="text-xs text-[#686257] p-2.5 border border-dashed border-[#a59b89] bg-[#ebe2ce] leading-relaxed">
                尚未在场景中拾取任何资料。请在等距地图中寻找带有羊皮卷标示的桌案、档案柜或报箱。
              </p>
            ) : (
              ownedList.map((dos) => {
                const extractedCount = dos.passages.filter((p) =>
                  extractedPassages.has(p.id)
                ).length;
                const isSelected = activeDossier?.id === dos.id;
                return (
                  <button
                    key={dos.id}
                    type="button"
                    onClick={() => {
                      playClick(500);
                      setSelectedId(dos.id);
                    }}
                    className={`w-full text-left p-2.5 border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#161310] text-[#f3ead8] border-[#191714] shadow-[2px_2px_0_#8c2e26]'
                        : 'bg-[#f4ecda] text-[#191714] border-[#8c8374] hover:border-[#191714] hover:bg-[#ece1c8]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num opacity-80">
                      <span className={isSelected ? 'text-[#d9b66c]' : 'text-[#8c2e26]'}>
                        {dos.code}
                      </span>
                      <span>
                        线索 {extractedCount}/{dos.passages.length}
                      </span>
                    </div>
                    <div className="text-xs font-bold mt-1 flex items-center gap-1.5">
                      <CrpgDossierIcon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-[#d9b66c]' : 'text-[#5c5345]'
                        }`}
                      />
                      <span className="truncate">{dos.title}</span>
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right: Interactive Archival Document Page */}
          <main className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 bg-[#f4ecda]">
            {!activeDossier ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-[#686257] py-12">
                <div className="w-12 h-12 bg-[#e5dac2] border border-[#a59b89] flex items-center justify-center text-[#8c2e26]/70 mb-3">
                  <CrpgDossierIcon className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-[#4a4236]">
                  请先在雾钟镇地图中收集一份资料再进行检视。
                </p>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto space-y-5">
                <div className="border-b-2 border-[#191714]/80 pb-3.5">
                  <div className="text-xs font-mono-num font-bold text-[#8c2e26]">
                    {activeDossier.code} · 采集地点：{activeDossier.locationLabel}
                  </div>
                  <h3 className="font-display italic text-2xl font-bold text-[#191714] mt-1">
                    {activeDossier.title}
                  </h3>
                  <p className="text-xs text-[#544d42] mt-1 leading-relaxed">
                    {activeDossier.summary}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-bold text-[#433d35] flex items-center gap-1.5">
                    <CrpgClueIcon className="w-3.5 h-3.5 text-[#8c2e26]" />
                    <span>点击下方可疑段落进行勘验，提取关联线索：</span>
                  </div>

                  {activeDossier.passages.map((p) => {
                    const extracted = extractedPassages.has(p.id);
                    const clue = CLUE_MAP[p.extractClueId];
                    return (
                      <div
                        key={p.id}
                        className={`p-4 border transition-colors ${
                          extracted
                            ? 'bg-[#e9f1eb] border-[#2b5941]'
                            : 'bg-[#fbf6ea] border-[#8c8374]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                          <span className="text-xs font-bold text-[#191714]">{p.label}</span>
                          {extracted ? (
                            <span className="text-[11px] font-bold text-[#2b5941] inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              已提取线索：{clue?.name}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onExtractPassage(activeDossier.id, p.id, p.extractClueId)}
                              className="px-2.5 py-1 text-xs font-bold bg-[#161310] text-[#f3ead8] border border-[#191714] hover:bg-[#8c2e26] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <CrpgClueIcon className="w-3.5 h-3.5 text-[#d9b66c]" />
                              <span>检视并提取线索</span>
                            </button>
                          )}
                        </div>
                        <blockquote className="text-sm text-[#191714] leading-relaxed underline decoration-[#9a6b1f]/65 decoration-dashed underline-offset-4">
                          {p.quote}
                        </blockquote>
                        {extracted && (
                          <p className="text-xs text-[#234b36] mt-2.5 pt-2 border-t border-[#b4cab9] leading-relaxed">
                            勘验批注：{p.analysis}（已自动收录「{clue?.name}」至真相图谱线索库）
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </main>
        </div>
      </section>
    </div>
  );
};
