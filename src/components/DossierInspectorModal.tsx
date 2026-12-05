import React, { useEffect, useState } from 'react';
import { Check, FileSearch, FileText, Search, X } from 'lucide-react';
import { DOSSIERS, type DossierDef } from '../data/crpgWorld';
import { CLUE_MAP } from '../data/gameData';
import { playClick } from '../utils/sound';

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
      className="fixed inset-0 z-40 bg-[#181713]/82 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="档案资料检视台"
    >
      <section className="w-full max-w-4xl max-h-[86vh] bg-[#e9e2d3] border-2 border-[#312e28] shadow-2xl flex flex-col overflow-hidden animate-fade-slide">
        <header className="px-5 py-3.5 bg-[#dfd7c6] border-b border-[#8c8374] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-[#24221d]">资料检视台 · 线索发掘</h2>
            <p className="text-xs text-[#686257] mt-0.5">
              在地图中收集的纸质资料可在此逐段检视，点击高亮可疑段落即可提取线索并送入「真相图谱」。
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCanvas();
              }}
              className="px-3 py-1.5 text-xs font-semibold bg-[#7a2e29] text-[#f3ede0] hover:bg-[#61231f] cursor-pointer whitespace-nowrap"
            >
              前往真相图谱
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs bg-[#f3ede0] border border-[#615c51] text-[#24221d] hover:bg-[#d8cfbe] cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>关闭</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Left: Collected Dossiers List */}
          <aside className="w-full md:w-64 shrink-0 bg-[#e2dac9] border-b md:border-b-0 md:border-r border-[#8c8374] p-3 overflow-y-auto space-y-2">
            <div className="text-xs font-mono-num text-[#5d564b] px-1">
              已收集资料 {ownedList.length}/{DOSSIERS.length}
            </div>
            {ownedList.length === 0 ? (
              <p className="text-xs text-[#686257] p-2 leading-relaxed">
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
                    className={`w-full text-left p-2.5 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#24221d] text-[#f3ede0] border-[#24221d]'
                        : 'bg-[#f3ede0] text-[#24221d] border-[#a59b89] hover:bg-[#e7decb]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num opacity-80">
                      <span>{dos.code}</span>
                      <span>
                        线索 {extractedCount}/{dos.passages.length}
                      </span>
                    </div>
                    <div className="text-xs font-bold mt-0.5 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{dos.title}</span>
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right: Interactive Archival Document Page */}
          <main className="flex-1 min-h-0 overflow-y-auto p-5 bg-[#f4eee1]">
            {!activeDossier ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-[#686257] py-12">
                <FileSearch className="w-8 h-8 mb-2 opacity-60" />
                <p className="text-sm">请先在雾钟镇地图中收集一份资料再进行检视。</p>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto space-y-5">
                <div className="border-b border-[#b7ad9b] pb-3">
                  <div className="text-xs font-mono-num text-[#7a2e29]">
                    {activeDossier.code} · 采集地点：{activeDossier.locationLabel}
                  </div>
                  <h3 className="text-xl font-bold text-[#24221d] mt-1">
                    {activeDossier.title}
                  </h3>
                  <p className="text-xs text-[#5d564b] mt-1 leading-relaxed">
                    {activeDossier.summary}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#4c473e]">
                    点击下方可疑段落进行勘验，提取关联线索：
                  </div>

                  {activeDossier.passages.map((p) => {
                    const extracted = extractedPassages.has(p.id);
                    const clue = CLUE_MAP[p.extractClueId];
                    return (
                      <div
                        key={p.id}
                        className={`p-4 border transition-colors ${
                          extracted
                            ? 'bg-[#edf3ee] border-[#2b5941]'
                            : 'bg-[#faf6ed] border-[#8c8374]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-bold text-[#24221d]">{p.label}</span>
                          {extracted ? (
                            <span className="text-[11px] font-semibold text-[#2b5941] inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              已提取线索：{clue?.name}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onExtractPassage(activeDossier.id, p.id, p.extractClueId)}
                              className="px-2.5 py-1 text-xs font-semibold bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <Search className="w-3 h-3" />
                              <span>检视并提取线索</span>
                            </button>
                          )}
                        </div>
                        <blockquote className="text-sm text-[#24221d] leading-relaxed underline decoration-[#9a6b1f]/60 decoration-dashed underline-offset-4">
                          {p.quote}
                        </blockquote>
                        {extracted && (
                          <p className="text-xs text-[#2b5941] mt-2 pt-2 border-t border-[#b4cab9]">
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
