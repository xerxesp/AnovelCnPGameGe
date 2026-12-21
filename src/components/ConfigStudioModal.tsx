import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  FileJson,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { MastheadOrnamentStrip } from './BroadsheetShell';
import {
  getActiveContentConfig,
  isUsingCustomContentConfig,
  validateAndMergeContentConfig,
  type ConfigValidationResult,
  type FogbellContentConfig,
} from '../data/contentConfig';
import { playClick, playErrorTone, playStampVerify } from '../utils/sound';

interface ConfigStudioModalProps {
  onApplyConfig: (config: FogbellContentConfig) => void;
  onResetDefault: () => void;
  onClose: () => void;
}

type StudioTab = 'io' | 'editor' | 'schema';
type EditorSlice =
  | 'clues'
  | 'truthNodes'
  | 'expansionRules'
  | 'relationLinks'
  | 'singleDialogue'
  | 'dialogues'
  | 'dossiers'
  | 'all';

const SLICE_LABELS: { id: EditorSlice; label: string }[] = [
  { id: 'truthNodes', label: '真相与核验规则' },
  { id: 'clues', label: '线索库' },
  { id: 'expansionRules', label: '交叉扩展规则' },
  { id: 'relationLinks', label: '跨真相联动' },
  { id: 'singleDialogue', label: '单条对话编辑' },
  { id: 'dialogues', label: '全部对话' },
  { id: 'dossiers', label: '档案资料' },
  { id: 'all', label: '完整 JSON' },
];

function downloadJsonFile(filename: string, payload: unknown) {
  const text = JSON.stringify(payload, null, 2);
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ConfigStudioModal: React.FC<ConfigStudioModalProps> = ({
  onApplyConfig,
  onResetDefault,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<StudioTab>('io');
  const [slice, setSlice] = useState<EditorSlice>('truthNodes');
  const [mergeDialogues, setMergeDialogues] = useState(true);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const activeConfig = useMemo(() => getActiveContentConfig(), [tab, slice]);
  const dialogueIds = useMemo(() => Object.keys(activeConfig.dialogues).sort(), [activeConfig]);
  const [selectedDialogueId, setSelectedDialogueId] = useState<string>(
    () => Object.keys(getActiveContentConfig().dialogues).sort()[0] ?? 'dlg_yard_bike'
  );

  const buildEditorText = (targetSlice: EditorSlice, dlgId: string): string => {
    const cfg = getActiveContentConfig();
    if (targetSlice === 'all') return JSON.stringify(cfg, null, 2);
    if (targetSlice === 'singleDialogue') {
      const node = cfg.dialogues[dlgId] ?? Object.values(cfg.dialogues)[0];
      return JSON.stringify(node ? { dialogues: { [dlgId]: node } } : { dialogues: {} }, null, 2);
    }
    return JSON.stringify({ [targetSlice]: cfg[targetSlice] }, null, 2);
  };

  const [editorText, setEditorText] = useState<string>(() =>
    buildEditorText('truthNodes', selectedDialogueId)
  );
  const [validation, setValidation] = useState<ConfigValidationResult | null>(null);
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const [pendingUploadJson, setPendingUploadJson] = useState<unknown | null>(null);

  const isCustom = isUsingCustomContentConfig();

  const handleSwitchSlice = (nextSlice: EditorSlice, nextDlgId = selectedDialogueId) => {
    playClick(500);
    setSlice(nextSlice);
    setSelectedDialogueId(nextDlgId);
    setEditorText(buildEditorText(nextSlice, nextDlgId));
    setValidation(null);
  };

  const handleValidateEditor = (): ConfigValidationResult => {
    try {
      const parsed = JSON.parse(editorText);
      const res = validateAndMergeContentConfig(parsed, {
        mergeDialoguesIncrementally: slice === 'singleDialogue' ? true : mergeDialogues,
      });
      setValidation(res);
      if (res.ok) {
        playClick(640);
      } else {
        playErrorTone();
      }
      return res;
    } catch (err) {
      const res: ConfigValidationResult = {
        ok: false,
        errors: [`JSON 语法解析失败：${err instanceof Error ? err.message : String(err)}`],
        warnings: [],
      };
      setValidation(res);
      playErrorTone();
      return res;
    }
  };

  const handleFormatEditor = () => {
    try {
      const parsed = JSON.parse(editorText);
      setEditorText(JSON.stringify(parsed, null, 2));
      playClick(540);
    } catch (err) {
      setValidation({
        ok: false,
        errors: [`无法格式化，JSON 语法有误：${err instanceof Error ? err.message : String(err)}`],
        warnings: [],
      });
      playErrorTone();
    }
  };

  const handleApplyEditor = () => {
    const res = handleValidateEditor();
    if (!res.ok || !res.config) return;
    playStampVerify();
    onApplyConfig(res.config);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const parsed = JSON.parse(text);
        const res = validateAndMergeContentConfig(parsed, {
          mergeDialoguesIncrementally: mergeDialogues,
        });
        setUploadedFilename(file.name);
        setPendingUploadJson(parsed);
        setValidation(res);
        if (res.ok) {
          playClick(620);
        } else {
          playErrorTone();
        }
      } catch (err) {
        setUploadedFilename(file.name);
        setPendingUploadJson(null);
        setValidation({
          ok: false,
          errors: [`文件不是合法 JSON：${err instanceof Error ? err.message : String(err)}`],
          warnings: [],
        });
        playErrorTone();
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleApplyUploaded = () => {
    if (!pendingUploadJson) return;
    const res = validateAndMergeContentConfig(pendingUploadJson, {
      mergeDialoguesIncrementally: mergeDialogues,
    });
    setValidation(res);
    if (!res.ok || !res.config) {
      playErrorTone();
      return;
    }
    playStampVerify();
    onApplyConfig(res.config);
    setPendingUploadJson(null);
    setUploadedFilename(null);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(editorText);
      setCopiedNotice(true);
      playClick(600);
      window.setTimeout(() => setCopiedNotice(false), 1800);
    } catch {
      playErrorTone();
    }
  };

  const handleReset = () => {
    playClick(420);
    onResetDefault();
    setPendingUploadJson(null);
    setUploadedFilename(null);
    setValidation(null);
    setEditorText(buildEditorText(slice, selectedDialogueId));
  };

  const currentStats = useMemo(() => {
    const cfg = getActiveContentConfig();
    return {
      clues: cfg.clues.length,
      truthNodes: cfg.truthNodes.length,
      expansionRules: cfg.expansionRules.length,
      relationLinks: cfg.relationLinks.length,
      dossiers: cfg.dossiers.length,
      dialogues: Object.keys(cfg.dialogues).length,
    };
  }, [tab, slice, validation, isCustom]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#100e0b]/85 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="配置工坊 · JSON 导入导出与实时热生效"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90vh] broadsheet-surface flex flex-col overflow-hidden animate-fade-slide">
        {/* Header */}
        <header className="shrink-0 broadsheet-masthead text-[#f1e7d2] px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 shrink-0 bg-[#251f19] border border-[#c59b45]/50 flex items-center justify-center text-[#dfb868]">
              <FileJson className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold tracking-wide truncate text-[#f6eedb]">
                  配置工坊
                </h2>
                {isCustom && (
                  <span className="text-[11px] font-mono-num font-semibold text-[#dfb868] shrink-0">
                    · 已覆写
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono-num font-medium tracking-[0.045em] text-[#ccc2ae] mt-0.5 truncate">
                当前生效：线索 {currentStats.clues} · 真相节点 {currentStats.truthNodes} · 扩展规则{' '}
                {currentStats.expansionRules} · 联动线 {currentStats.relationLinks} · 资料{' '}
                {currentStats.dossiers} · 对话 {currentStats.dialogues}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCustom && (
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1.5 text-xs font-bold bg-[#251f19] border border-[#8c2e26] text-[#f0a59f] hover:bg-[#8c2e26] hover:text-[#f3ead8] transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>恢复默认数据</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-bold bg-[#251f19] border border-[#c59b45]/45 text-[#f1e7d2] hover:bg-[#8c2e26] hover:border-[#f1e7d2] transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>关闭</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <MastheadOrnamentStrip
          editionLabel="排印工坊 · 校样编排 · 一九四八"
          stampLabel="校样"
        />

        {/* Tabs */}
        <nav className="shrink-0 bg-[#ded3bc] border-b-2 border-[#191714] px-5 pt-2.5 flex items-center gap-2">
          {(
            [
              ['io', '文件导入 / 导出（推荐）', Upload],
              ['editor', '在线分区编辑 · 实时生效', Code2],
              ['schema', '标准字段速查手册', BookOpen],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  playClick(520);
                  setTab(id);
                  if (id === 'editor') {
                    setEditorText(buildEditorText(slice, selectedDialogueId));
                    setValidation(null);
                  }
                }}
                className={`px-3.5 py-2 text-xs font-bold border-t-2 border-x-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 -mb-[2px] ${
                  active
                    ? 'bg-[#f4ecda] text-[#191714] border-[#191714]'
                    : 'bg-[#d0c3a8] text-[#534b3f] border-[#8c816f] hover:bg-[#e4d9c2]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 bg-[#f4ecda] space-y-5">
          {/* TAB 1: PRINTSHOP GALLEY EXPORT & PRESS-PROOF INTAKE */}
          {tab === 'io' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Export Galley Tray */}
              <section className="relative bg-[#fbf5e6] border-2 border-[#191714] shadow-[4px_4px_0_#191714] p-5 pt-6 space-y-3.5">
                <span
                  className="collage-tape absolute -top-2 left-8 w-16 h-4 rotate-1 pointer-events-none"
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between text-xs font-mono-num text-[#8c2e26] font-bold border-b border-dashed border-[#b0a289] pb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Download className="w-4 h-4" />
                    <span>GALLEY 01 · 印版样张导出</span>
                  </span>
                  <span className="text-[#686257]">JSON TEMPLATE</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#191714]">
                  导出当前全量或分卷配置模板
                </h3>
                <p className="text-xs text-[#4a4236] leading-relaxed">
                  导出的 JSON 与运行期数据结构完全一致。你可以在本地增删线索、修改对话树或重设真相规则，再于右侧交付热印生效。
                </p>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playClick(600);
                      downloadJsonFile('fogbell-content-config.json', getActiveContentConfig());
                    }}
                    className="w-full py-2.5 px-3 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>下载完整标准配置（fogbell-content-config.json）</span>
                  </button>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playClick(540);
                        const cfg = getActiveContentConfig();
                        downloadJsonFile('fogbell-truth-clues.json', {
                          version: 1,
                          clues: cfg.clues,
                          truthNodes: cfg.truthNodes,
                          expansionRules: cfg.expansionRules,
                          relationLinks: cfg.relationLinks,
                        });
                      }}
                      className="flex-1 py-2 px-2.5 text-xs font-bold bg-[#ebe1cc] border border-[#191714] text-[#191714] hover:bg-[#dfd2b6] cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>仅导出真相与线索</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playClick(540);
                        const cfg = getActiveContentConfig();
                        downloadJsonFile('fogbell-dialogues-dossiers.json', {
                          version: 1,
                          dossiers: cfg.dossiers,
                          dialogues: cfg.dialogues,
                        });
                      }}
                      className="flex-1 py-2 px-2.5 text-xs font-bold bg-[#ebe1cc] border border-[#191714] text-[#191714] hover:bg-[#dfd2b6] cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>仅导出对话与资料</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Import Proofing Press */}
              <section className="relative bg-[#fbf5e6] border-2 border-[#191714] shadow-[4px_4px_0_#191714] p-5 pt-6 space-y-3.5">
                <span
                  className="collage-tape absolute -top-2 right-8 w-16 h-4 -rotate-1 pointer-events-none"
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between text-xs font-mono-num text-[#2b5941] font-bold border-b border-dashed border-[#b0a289] pb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Upload className="w-4 h-4" />
                    <span>GALLEY 02 · 送审排印热生效</span>
                  </span>
                  <span className="text-[#686257]">HOT RELOAD</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#191714]">
                  导入完整或局部修改的 JSON 文件
                </h3>
                <p className="text-xs text-[#4a4236] leading-relaxed">
                  支持只含单个模块字段的精简 JSON（如仅含 <code className="px-1 bg-[#e8dec9]">dialogues</code> 或 <code className="px-1 bg-[#e8dec9]">truthNodes</code>），其余模块自动保留现行版并持久化。
                </p>

                <label className="flex items-start gap-2 text-xs text-[#2f2a22] border-y border-dashed border-[#b7aa93] py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mergeDialogues}
                    onChange={(e) => setMergeDialogues(e.target.checked)}
                    className="mt-0.5 accent-[#8c2e26]"
                  />
                  <span>
                    <strong>对话增量合并模式</strong>：导入含 <code className="px-1 bg-[#e2d6bc]">dialogues</code> 时，仅覆盖或新增对应 ID 节点，保留其余对话。
                  </span>
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 py-2.5 px-3 text-xs font-bold bg-[#191714] text-[#f1e7d2] border border-[#191714] hover:bg-[#332e27] transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4 text-[#c59b45]" />
                    <span>{uploadedFilename ? `重新选择（${uploadedFilename}）` : '选择本地 .json 配置文件'}</span>
                  </button>

                  {pendingUploadJson !== null && validation?.ok && (
                    <button
                      type="button"
                      onClick={handleApplyUploaded}
                      className="py-2.5 px-4 text-xs font-bold bg-[#2b5941] text-[#f3ead8] border border-[#191714] hover:brightness-110 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>立即热生效</span>
                    </button>
                  )}
                </div>

                {validation && (
                  <ValidationBanner validation={validation} filename={uploadedFilename} />
                )}
              </section>
            </div>
          )}

          {/* TAB 2: LIVE IN-BROWSER JSON EDITOR */}
          {tab === 'editor' && (
            <div className="space-y-3">
              {/* Slice Selector Strip */}
              <div className="flex flex-wrap items-center gap-1.5">
                {SLICE_LABELS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSwitchSlice(item.id)}
                    className={`px-2.5 py-1.5 text-xs border transition-all cursor-pointer ${
                      slice === item.id
                        ? 'bg-[#161310] text-[#f3ead8] border-[#191714] font-bold shadow-[2px_2px_0_#8c2e26]'
                        : 'bg-[#fbf6ea] text-[#2b2620] border-[#8c816f] hover:border-[#191714] hover:bg-[#e5dac2]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Single Dialogue Picker when editing 1 dialogue node */}
              {slice === 'singleDialogue' && (
                <div className="flex flex-wrap items-center gap-2 bg-[#ebe1cc] border border-[#8c816f] px-3 py-2 text-xs">
                  <span className="font-bold text-[#191714]">选择对话节点：</span>
                  <select
                    value={selectedDialogueId}
                    onChange={(e) => handleSwitchSlice('singleDialogue', e.target.value)}
                    className="px-2.5 py-1 bg-[#fffdf7] border border-[#5c5345] text-[#191714] font-mono-num text-xs focus:outline-none focus:border-[#8c2e26]"
                  >
                    {dialogueIds.map((id) => (
                      <option key={id} value={id}>
                        {id} — {activeConfig.dialogues[id]?.speaker}
                      </option>
                    ))}
                  </select>
                  <span className="text-[#5c5345]">
                    （修改后会自动以增量合并写入，不影响其他对话）
                  </span>
                </div>
              )}

              {/* Code Editor */}
              <textarea
                value={editorText}
                onChange={(e) => {
                  setEditorText(e.target.value);
                  setValidation(null);
                }}
                spellCheck={false}
                className="w-full h-[380px] p-3.5 font-mono text-xs leading-relaxed bg-[#1a1815] text-[#efe5d0] border-2 border-[#191714] focus:outline-none focus:border-[#8c2e26] resize-y"
              />

              {/* Editor Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleFormatEditor}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#ebe1cc] border border-[#191714] text-[#191714] hover:bg-[#ded2b6] cursor-pointer"
                  >
                    格式化 JSON
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#ebe1cc] border border-[#191714] text-[#191714] hover:bg-[#ded2b6] cursor-pointer inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedNotice ? '已复制' : '复制当前段落'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleValidateEditor}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#24201b] text-[#f1e7d2] border border-[#191714] hover:bg-[#3a332a] cursor-pointer inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5 text-[#c59b45]" />
                    <span>仅校验语法与引用</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleApplyEditor}
                  className="px-4 py-2 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>校验并立即热生效</span>
                </button>
              </div>

              {validation && <ValidationBanner validation={validation} />}
            </div>
          )}

          {/* TAB 3: TYPE-FOUNDRY RULED SPECIMEN SHEET (Zero 2x2 Box Grid) */}
          {tab === 'schema' && (
            <article className="notebook-ruled border-2 border-[#191714] pl-12 pr-6 sm:pr-8 py-6 shadow-[4px_4px_0_rgba(25,23,20,0.2)] space-y-5 text-xs text-[#2b2620]">
              <header className="border-b-2 border-[#191714] pb-2.5 flex items-baseline justify-between gap-2">
                <h3 className="font-display italic text-xl font-bold text-[#191714]">
                  雾钟排印工坊 · 标准字段铅字样张
                </h3>
                <span className="font-mono-num text-[10px] font-bold text-[#8c2e26]">
                  SPECIMEN SHEET · REV. 1
                </span>
              </header>

              <div className="md:columns-2 md:gap-8 broadsheet-columns space-y-5">
                <section className="break-inside-avoid space-y-1.5 pb-4 border-b border-dashed border-[#b0a289]">
                  <h4 className="font-display font-bold text-sm text-[#8c2e26]">
                    § 1. 线索配置 (clues[])
                  </h4>
                  <ul className="space-y-1.5 leading-relaxed list-disc pl-4">
                    <li><code>id</code>：非负整数，全局唯一（例如新增从 35 开始）。</li>
                    <li><code>chapter</code>：<code>0 | 1 | 2 | 3</code>（对应卷一至卷四筛选页签）。</li>
                    <li><code>category</code>：<code>物证 | 证词 | 主张 | 人物档案 | 政局材料</code>。</li>
                    <li><code>price</code>：在「装备与情报」商店中兜底购买该线索的金币价格。</li>
                  </ul>
                </section>

                <section className="break-inside-avoid space-y-1.5 pb-4 border-b border-dashed border-[#b0a289]">
                  <h4 className="font-display font-bold text-sm text-[#8c2e26]">
                    § 2. 真相图谱节点 (truthNodes[])
                  </h4>
                  <ul className="space-y-1.5 leading-relaxed list-disc pl-4">
                    <li><code>kind</code>：<code>core</code>（主案卷，须保留 TRUTH_0~3）、<code>sub</code>（子真相）、<code>extended</code>（延申新真相）。</li>
                    <li><code>targets[].requiredAny</code>：线索 ID 数组，核验时<strong>至少命中 1 条</strong>。</li>
                    <li><code>targets[].validPool</code>：线索 ID 数组，已填线索需<strong>至少命中 2 条</strong>。</li>
                    <li><code>targets[].factionShift</code>：<code>order | economy | doubt | innovation</code>。</li>
                  </ul>
                </section>

                <section className="break-inside-avoid space-y-1.5 pb-4 border-b border-dashed border-[#b0a289]">
                  <h4 className="font-display font-bold text-sm text-[#8c2e26]">
                    § 3. 交叉扩展与联动 (expansionRules / relationLinks)
                  </h4>
                  <ul className="space-y-1.5 leading-relaxed list-disc pl-4">
                    <li><code>expansionRules[].qualifyingCrossClues</code>：主案卷核验后，槽 3 填入其中任一线索即自动派生 <code>targetNodeId</code>。</li>
                    <li><code>reasonTemplate</code>：支持 <code>{'{sourceCode}'}</code> 与 <code>{'{clueName}'}</code> 占位符。</li>
                    <li><code>relationLinks[].recommendedBridges</code>：两份案卷连线时判定自洽的推荐桥梁线索 ID 列表。</li>
                  </ul>
                </section>

                <section className="break-inside-avoid space-y-1.5 pb-2">
                  <h4 className="font-display font-bold text-sm text-[#8c2e26]">
                    § 4. 对话与检定脚本 (dialogues)
                  </h4>
                  <ul className="space-y-1.5 leading-relaxed list-disc pl-4">
                    <li>键名为对话节点 ID（如 <code>dlg_yard_bike</code>），可直接修改 <code>speaker / text / innerVoice / choices</code>。</li>
                    <li><code>choices[].check</code>：2d6 检定，<code>kind</code> 为 <code>white</code>（白检定可重试）或 <code>red</code>（红检定一次性）。</li>
                    <li>支持条件显示：<code>requireTargetId</code>、<code>requireClueId</code>、<code>requireGearTag</code>、<code>requireTimePhases</code>。</li>
                    <li>支持即时效果：<code>grantClues</code>、<code>unlockTruth</code>、<code>grantCoins</code>、<code>costCoins</code>、<code>openModal</code>。</li>
                  </ul>
                </section>
              </div>
            </article>
          )}
        </div>
      </div>
    </div>
  );
};

const ValidationBanner: React.FC<{
  validation: ConfigValidationResult;
  filename?: string | null;
}> = ({ validation, filename }) => {
  if (validation.ok) {
    return (
      <div className="p-3 bg-[#e6f0e9] border-2 border-[#2b5941] text-[#1b3d2b] text-xs space-y-1.5">
        <div className="font-bold flex items-center gap-1.5">
          <Check className="w-4 h-4 shrink-0" />
          <span>
            {filename ? `文件「${filename}」校验通过` : 'JSON 配置校验通过'}
            {validation.stats
              ? `（线索 ${validation.stats.clues} · 真相 ${validation.stats.truthNodes} · 对话 ${validation.stats.dialogues} · 资料 ${validation.stats.dossiers}）`
              : ''}
          </span>
        </div>
        {validation.warnings.length > 0 && (
          <ul className="list-disc pl-5 text-[#6d480e] space-y-0.5">
            {validation.warnings.slice(0, 6).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
            {validation.warnings.length > 6 && (
              <li>另有 {validation.warnings.length - 6} 条引用提醒…</li>
            )}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="p-3 bg-[#f8e7e4] border-2 border-[#8c2e26] text-[#8c2e26] text-xs space-y-1.5">
      <div className="font-bold flex items-center gap-1.5">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>配置校验未通过（共 {validation.errors.length} 处错误）</span>
      </div>
      <ul className="list-disc pl-5 space-y-0.5">
        {validation.errors.slice(0, 8).map((err, i) => (
          <li key={i}>{err}</li>
        ))}
        {validation.errors.length > 8 && <li>另有 {validation.errors.length - 8} 处错误…</li>}
      </ul>
    </div>
  );
};
