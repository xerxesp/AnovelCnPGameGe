import {
  CLUES,
  CLUE_MAP,
  CORE_TRUTH_NODES,
  RELATION_LINKS,
  TRUTH_EXPANSION_RULES,
  TRUTH_MAP,
  TRUTH_NODES,
  type ClueCategory,
  type ClueDef,
  type CoreTruthId,
  type ExtendedTruthId,
  type FactionId,
  type RelationLinkDef,
  type SubTruthId,
  type TruthExpansionRule,
  type TruthId,
  type TruthNodeDef,
} from './gameData';
import {
  BRANCH_QUESTS,
  DIALOGUE_NODES,
  DOSSIERS,
  DOSSIER_MAP,
  type BranchQuestDef,
  type DialogueNode,
  type DossierDef,
} from './crpgWorld';

export const CONTENT_CONFIG_STORAGE_KEY = 'fogbell_custom_content_config_v1';

export interface SerializableExpansionRule {
  id: string;
  targetNodeId: SubTruthId | ExtendedTruthId | string;
  kind: 'sub' | 'extended';
  sourceTruthIds: (CoreTruthId | string)[];
  qualifyingCrossClues: number[];
  /** Template string supporting {sourceCode} and {clueName} placeholders */
  reasonTemplate: string;
}

export interface FogbellContentConfig {
  version: 1;
  meta?: {
    name?: string;
    updatedAt?: string;
    notes?: string;
  };
  clues: ClueDef[];
  truthNodes: TruthNodeDef[];
  expansionRules: SerializableExpansionRule[];
  relationLinks: RelationLinkDef[];
  dossiers: DossierDef[];
  dialogues: Record<string, DialogueNode>;
  branchQuests: BranchQuestDef[];
}

export interface ConfigValidationResult {
  ok: boolean;
  config?: FogbellContentConfig;
  errors: string[];
  warnings: string[];
  stats?: {
    clues: number;
    truthNodes: number;
    expansionRules: number;
    relationLinks: number;
    dossiers: number;
    dialogues: number;
    branchQuests: number;
  };
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function serializeExpansionRules(rules: TruthExpansionRule[]): SerializableExpansionRule[] {
  return rules.map((r) => ({
    id: r.id,
    targetNodeId: r.targetNodeId,
    kind: r.kind,
    sourceTruthIds: [...r.sourceTruthIds],
    qualifyingCrossClues: [...r.qualifyingCrossClues],
    reasonTemplate: r.reasonTemplate('{clueName}', '{sourceCode}'),
  }));
}

function captureCurrentConfigSnapshot(): FogbellContentConfig {
  return {
    version: 1,
    meta: {
      name: '无名者：雾钟档案 · 标准内容配置',
      updatedAt: new Date().toISOString(),
      notes: '可直接修改线索、真相图谱核验规则、交叉扩展规则、跨真相联动、资料与对话脚本，导入后实时热生效。',
    },
    clues: deepClone(CLUES),
    truthNodes: deepClone(TRUTH_NODES),
    expansionRules: serializeExpansionRules(TRUTH_EXPANSION_RULES),
    relationLinks: deepClone(RELATION_LINKS),
    dossiers: deepClone(DOSSIERS),
    dialogues: deepClone(DIALOGUE_NODES),
    branchQuests: deepClone(BRANCH_QUESTS),
  };
}

/** Immutable factory baseline captured once before any custom override is hydrated */
export const DEFAULT_CONTENT_CONFIG: FogbellContentConfig = captureCurrentConfigSnapshot();

let activeCustomFlag = false;

export function isUsingCustomContentConfig(): boolean {
  return activeCustomFlag;
}

export function getActiveContentConfig(): FogbellContentConfig {
  return captureCurrentConfigSnapshot();
}

const VALID_CLUE_CATEGORIES = new Set<ClueCategory>([
  '物证',
  '证词',
  '主张',
  '人物档案',
  '政局材料',
]);
const VALID_FACTIONS = new Set<FactionId>(['order', 'economy', 'doubt', 'innovation']);
const VALID_TRUTH_KINDS = new Set(['core', 'sub', 'extended']);

/**
 * Validates either a full FogbellContentConfig or a partial section override merged onto baseConfig.
 */
export function validateAndMergeContentConfig(
  raw: unknown,
  options?: {
    baseConfig?: FogbellContentConfig;
    mergeDialoguesIncrementally?: boolean;
  }
): ConfigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      errors: ['顶层 JSON 必须是一个对象（{ ... }）。'],
      warnings,
    };
  }

  const input = raw as Record<string, unknown>;
  const base = deepClone(options?.baseConfig ?? getActiveContentConfig());

  const allowedKeys = [
    'version',
    'meta',
    'clues',
    'truthNodes',
    'expansionRules',
    'relationLinks',
    'dossiers',
    'dialogues',
    'branchQuests',
  ];
  const hasAnyContentKey = [
    'clues',
    'truthNodes',
    'expansionRules',
    'relationLinks',
    'dossiers',
    'dialogues',
    'branchQuests',
  ].some((k) => input[k] !== undefined);

  if (!hasAnyContentKey) {
    return {
      ok: false,
      errors: [
        `未检测到任何可识别的配置段落。请至少包含以下字段之一：clues / truthNodes / expansionRules / relationLinks / dossiers / dialogues / branchQuests。`,
      ],
      warnings,
    };
  }

  Object.keys(input).forEach((k) => {
    if (!allowedKeys.includes(k)) {
      warnings.push(`忽略未识别的顶层字段「${k}」。`);
    }
  });

  // 1. Clues
  let nextClues: ClueDef[] = base.clues;
  if (input.clues !== undefined) {
    if (!Array.isArray(input.clues)) {
      errors.push('clues 必须是数组。');
    } else {
      const seenIds = new Set<number>();
      const parsed: ClueDef[] = [];
      input.clues.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`clues[${idx}] 必须是对象。`);
          return;
        }
        const c = item as Record<string, unknown>;
        if (typeof c.id !== 'number' || !Number.isInteger(c.id) || c.id < 0) {
          errors.push(`clues[${idx}].id 必须是非负整数。`);
        } else if (seenIds.has(c.id)) {
          errors.push(`clues[${idx}].id (${c.id}) 存在重复。`);
        } else {
          seenIds.add(c.id);
        }
        if (typeof c.name !== 'string' || !c.name.trim()) {
          errors.push(`clues[${idx}].name 不能为空字符串。`);
        }
        if (typeof c.summary !== 'string' || !c.summary.trim()) {
          errors.push(`clues[${idx}].summary 不能为空字符串。`);
        }
        if (!VALID_CLUE_CATEGORIES.has(c.category as ClueCategory)) {
          errors.push(
            `clues[${idx}].category 无效（需为 物证 / 证词 / 主张 / 人物档案 / 政局材料）。`
          );
        }
        const chapter = Number(c.chapter);
        if (![0, 1, 2, 3].includes(chapter)) {
          errors.push(`clues[${idx}].chapter 必须是 0 / 1 / 2 / 3。`);
        }
        parsed.push({
          id: Number(c.id),
          name: String(c.name ?? '').trim(),
          chapter: ([0, 1, 2, 3].includes(chapter) ? chapter : 0) as 0 | 1 | 2 | 3,
          category: (VALID_CLUE_CATEGORIES.has(c.category as ClueCategory)
            ? c.category
            : '物证') as ClueCategory,
          source: typeof c.source === 'string' ? c.source : '未知来源',
          summary: String(c.summary ?? '').trim(),
          price: typeof c.price === 'number' && c.price >= 0 ? c.price : 4,
        });
      });
      nextClues = parsed;
    }
  }

  const clueIdSet = new Set(nextClues.map((c) => c.id));

  // 2. Truth Nodes
  let nextTruthNodes: TruthNodeDef[] = base.truthNodes;
  if (input.truthNodes !== undefined) {
    if (!Array.isArray(input.truthNodes)) {
      errors.push('truthNodes 必须是数组。');
    } else {
      const seenTruthIds = new Set<string>();
      const parsed: TruthNodeDef[] = [];
      input.truthNodes.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`truthNodes[${idx}] 必须是对象。`);
          return;
        }
        const n = item as Record<string, unknown>;
        const id = typeof n.id === 'string' ? n.id.trim() : '';
        if (!id) {
          errors.push(`truthNodes[${idx}].id 不能为空。`);
        } else if (seenTruthIds.has(id)) {
          errors.push(`truthNodes[${idx}].id (${id}) 存在重复。`);
        } else {
          seenTruthIds.add(id);
        }
        if (!VALID_TRUTH_KINDS.has(String(n.kind))) {
          errors.push(`truthNodes[${idx}].kind 必须是 core / sub / extended。`);
        }
        if (typeof n.title !== 'string' || !n.title.trim()) {
          errors.push(`truthNodes[${idx}].title 不能为空。`);
        }
        if (
          !Array.isArray(n.slotLabels) ||
          n.slotLabels.length !== 3 ||
          !n.slotLabels.every((s) => typeof s === 'string')
        ) {
          errors.push(`truthNodes[${idx}].slotLabels 必须是包含 3 个字符串的数组。`);
        }
        if (
          !n.position ||
          typeof (n.position as Record<string, unknown>).x !== 'number' ||
          typeof (n.position as Record<string, unknown>).y !== 'number'
        ) {
          errors.push(`truthNodes[${idx}].position 必须包含数字 x 和 y。`);
        }
        if (!Array.isArray(n.targets) || n.targets.length === 0) {
          errors.push(`truthNodes[${idx}].targets 必须至少包含 1 个结论选项。`);
        } else {
          n.targets.forEach((tRaw, tIdx) => {
            if (!tRaw || typeof tRaw !== 'object') {
              errors.push(`truthNodes[${idx}].targets[${tIdx}] 必须是对象。`);
              return;
            }
            const t = tRaw as Record<string, unknown>;
            if (typeof t.id !== 'string' || !t.id.trim()) {
              errors.push(`truthNodes[${idx}].targets[${tIdx}].id 不能为空。`);
            }
            if (typeof t.label !== 'string' || !t.label.trim()) {
              errors.push(`truthNodes[${idx}].targets[${tIdx}].label 不能为空。`);
            }
            if (!VALID_FACTIONS.has(t.factionShift as FactionId)) {
              errors.push(
                `truthNodes[${idx}].targets[${tIdx}].factionShift 需为 order / economy / doubt / innovation。`
              );
            }
            if (!Array.isArray(t.requiredAny) || t.requiredAny.length === 0) {
              errors.push(`truthNodes[${idx}].targets[${tIdx}].requiredAny 必须是非空线索 ID 数组。`);
            } else {
              t.requiredAny.forEach((cid) => {
                if (typeof cid !== 'number' || !clueIdSet.has(cid)) {
                  warnings.push(
                    `真相「${id}」选项「${String(t.label)}」的 requiredAny 引用了不存在的线索 ID: ${String(cid)}。`
                  );
                }
              });
            }
            if (!Array.isArray(t.validPool) || t.validPool.length < 2) {
              errors.push(`truthNodes[${idx}].targets[${tIdx}].validPool 需至少包含 2 个线索 ID。`);
            } else {
              t.validPool.forEach((cid) => {
                if (typeof cid !== 'number' || !clueIdSet.has(cid)) {
                  warnings.push(
                    `真相「${id}」选项「${String(t.label)}」的 validPool 引用了不存在的线索 ID: ${String(cid)}。`
                  );
                }
              });
            }
          });
        }
        parsed.push(deepClone(item) as TruthNodeDef);
      });

      const coreIds = ['TRUTH_0', 'TRUTH_1', 'TRUTH_2', 'TRUTH_3'];
      coreIds.forEach((cid) => {
        if (!seenTruthIds.has(cid)) {
          errors.push(`缺少核心真相节点「${cid}」（主线推进与结局合成依赖 TRUTH_0 ~ TRUTH_3）。`);
        }
      });

      nextTruthNodes = parsed;
    }
  }

  const truthIdSet = new Set(nextTruthNodes.map((t) => t.id));

  // 3. Expansion Rules
  let nextExpansionRules: SerializableExpansionRule[] = base.expansionRules;
  if (input.expansionRules !== undefined) {
    if (!Array.isArray(input.expansionRules)) {
      errors.push('expansionRules 必须是数组。');
    } else {
      const parsed: SerializableExpansionRule[] = [];
      input.expansionRules.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`expansionRules[${idx}] 必须是对象。`);
          return;
        }
        const r = item as Record<string, unknown>;
        if (typeof r.id !== 'string' || !r.id.trim()) {
          errors.push(`expansionRules[${idx}].id 不能为空。`);
        }
        if (typeof r.targetNodeId !== 'string' || !truthIdSet.has(r.targetNodeId as TruthId)) {
          errors.push(`expansionRules[${idx}].targetNodeId 引用了不存在的真相节点「${String(r.targetNodeId)}」。`);
        }
        if (r.kind !== 'sub' && r.kind !== 'extended') {
          errors.push(`expansionRules[${idx}].kind 必须是 sub 或 extended。`);
        }
        if (!Array.isArray(r.sourceTruthIds) || r.sourceTruthIds.length === 0) {
          errors.push(`expansionRules[${idx}].sourceTruthIds 必须是非空数组。`);
        }
        if (!Array.isArray(r.qualifyingCrossClues)) {
          errors.push(`expansionRules[${idx}].qualifyingCrossClues 必须是线索 ID 数组。`);
        }
        parsed.push({
          id: String(r.id ?? `EXP_${idx}`),
          targetNodeId: String(r.targetNodeId) as SubTruthId | ExtendedTruthId,
          kind: r.kind === 'extended' ? 'extended' : 'sub',
          sourceTruthIds: Array.isArray(r.sourceTruthIds) ? r.sourceTruthIds.map(String) : [],
          qualifyingCrossClues: Array.isArray(r.qualifyingCrossClues)
            ? r.qualifyingCrossClues.map(Number)
            : [],
          reasonTemplate:
            typeof r.reasonTemplate === 'string' && r.reasonTemplate.trim()
              ? r.reasonTemplate
              : '{sourceCode}交叉槽填入「{clueName}」，已解锁扩展真相！',
        });
      });
      nextExpansionRules = parsed;
    }
  }

  // 4. Relation Links
  let nextRelationLinks: RelationLinkDef[] = base.relationLinks;
  if (input.relationLinks !== undefined) {
    if (!Array.isArray(input.relationLinks)) {
      errors.push('relationLinks 必须是数组。');
    } else {
      const parsed: RelationLinkDef[] = [];
      input.relationLinks.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`relationLinks[${idx}] 必须是对象。`);
          return;
        }
        const l = item as Record<string, unknown>;
        if (typeof l.id !== 'string' || !l.id.trim()) {
          errors.push(`relationLinks[${idx}].id 不能为空。`);
        }
        if (typeof l.from !== 'string' || !truthIdSet.has(l.from as TruthId)) {
          errors.push(`relationLinks[${idx}].from 引用了不存在的真相节点「${String(l.from)}」。`);
        }
        if (typeof l.to !== 'string' || !truthIdSet.has(l.to as TruthId)) {
          errors.push(`relationLinks[${idx}].to 引用了不存在的真相节点「${String(l.to)}」。`);
        }
        if (typeof l.title !== 'string' || !l.title.trim()) {
          errors.push(`relationLinks[${idx}].title 不能为空。`);
        }
        parsed.push({
          id: String(l.id),
          from: l.from as TruthId,
          to: l.to as TruthId,
          title: String(l.title),
          subtitle: typeof l.subtitle === 'string' ? l.subtitle : '',
          recommendedBridges: Array.isArray(l.recommendedBridges)
            ? l.recommendedBridges.map(Number)
            : [],
        });
      });
      nextRelationLinks = parsed;
    }
  }

  // 5. Dossiers
  let nextDossiers: DossierDef[] = base.dossiers;
  if (input.dossiers !== undefined) {
    if (!Array.isArray(input.dossiers)) {
      errors.push('dossiers 必须是数组。');
    } else {
      const parsed: DossierDef[] = [];
      input.dossiers.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`dossiers[${idx}] 必须是对象。`);
          return;
        }
        const d = item as Record<string, unknown>;
        if (typeof d.id !== 'string' || !d.id.trim()) {
          errors.push(`dossiers[${idx}].id 不能为空。`);
        }
        if (typeof d.title !== 'string' || !d.title.trim()) {
          errors.push(`dossiers[${idx}].title 不能为空。`);
        }
        if (!Array.isArray(d.passages)) {
          errors.push(`dossiers[${idx}].passages 必须是数组。`);
        } else {
          d.passages.forEach((pRaw, pIdx) => {
            const p = pRaw as Record<string, unknown>;
            if (typeof p?.extractClueId === 'number' && !clueIdSet.has(p.extractClueId)) {
              warnings.push(
                `资料「${String(d.title)}」段落[${pIdx}] 引用了不存在的线索 ID: ${p.extractClueId}。`
              );
            }
          });
        }
        parsed.push(deepClone(item) as DossierDef);
      });
      nextDossiers = parsed;
    }
  }

  // 6. Dialogues
  let nextDialogues: Record<string, DialogueNode> = base.dialogues;
  if (input.dialogues !== undefined) {
    if (!input.dialogues || typeof input.dialogues !== 'object' || Array.isArray(input.dialogues)) {
      errors.push('dialogues 必须是以对话节点 ID 为键的对象（{ "dlg_xxx": { ... } }）。');
    } else {
      const incoming = input.dialogues as Record<string, unknown>;
      const merged: Record<string, DialogueNode> = options?.mergeDialoguesIncrementally
        ? deepClone(base.dialogues)
        : {};

      Object.entries(incoming).forEach(([key, val]) => {
        if (!val || typeof val !== 'object' || Array.isArray(val)) {
          errors.push(`dialogues["${key}"] 必须是对象。`);
          return;
        }
        const node = val as Record<string, unknown>;
        if (typeof node.speaker !== 'string' || !node.speaker.trim()) {
          errors.push(`dialogues["${key}"].speaker 不能为空。`);
        }
        if (typeof node.text !== 'string' || !node.text.trim()) {
          errors.push(`dialogues["${key}"].text 不能为空。`);
        }
        if (!Array.isArray(node.choices)) {
          errors.push(`dialogues["${key}"].choices 必须是数组。`);
        } else {
          node.choices.forEach((cRaw, cIdx) => {
            if (!cRaw || typeof cRaw !== 'object') {
              errors.push(`dialogues["${key}"].choices[${cIdx}] 必须是对象。`);
              return;
            }
            const ch = cRaw as Record<string, unknown>;
            if (typeof ch.id !== 'string' || !ch.id.trim()) {
              errors.push(`dialogues["${key}"].choices[${cIdx}].id 不能为空。`);
            }
            if (typeof ch.label !== 'string' || !ch.label.trim()) {
              errors.push(`dialogues["${key}"].choices[${cIdx}].label 不能为空。`);
            }
            if (ch.check && typeof ch.check === 'object') {
              const ck = ch.check as Record<string, unknown>;
              if (!VALID_FACTIONS.has(ck.trait as FactionId)) {
                errors.push(
                  `dialogues["${key}"].choices[${cIdx}].check.trait 需为 order / doubt / economy / innovation。`
                );
              }
              if (ck.kind !== 'white' && ck.kind !== 'red') {
                errors.push(`dialogues["${key}"].choices[${cIdx}].check.kind 必须是 white 或 red。`);
              }
            }
          });
        }
        merged[key] = {
          ...(deepClone(val) as DialogueNode),
          id: typeof node.id === 'string' && node.id.trim() ? node.id : key,
        };
      });

      // Cross-check dialogue jump targets & clue grants as helpful warnings
      Object.entries(merged).forEach(([key, node]) => {
        (node.grantClues ?? []).forEach((cid) => {
          if (!clueIdSet.has(cid)) {
            warnings.push(`对话「${key}」grantClues 引用了不存在的线索 ID: ${cid}。`);
          }
        });
        (node.choices ?? []).forEach((ch) => {
          if (ch.nextNodeId && !merged[ch.nextNodeId]) {
            warnings.push(`对话「${key}」选项「${ch.label}」跳转到了未知节点「${ch.nextNodeId}」。`);
          }
          if (ch.check) {
            if (ch.check.successNodeId && !merged[ch.check.successNodeId]) {
              warnings.push(
                `对话「${key}」检定成功跳转到了未知节点「${ch.check.successNodeId}」。`
              );
            }
            if (ch.check.failNodeId && !merged[ch.check.failNodeId]) {
              warnings.push(`对话「${key}」检定失败跳转到了未知节点「${ch.check.failNodeId}」。`);
            }
          }
        });
      });

      nextDialogues = merged;
    }
  }

  // 7. Branch Quests
  let nextBranchQuests: BranchQuestDef[] = base.branchQuests;
  if (input.branchQuests !== undefined) {
    if (!Array.isArray(input.branchQuests)) {
      errors.push('branchQuests 必须是数组。');
    } else {
      nextBranchQuests = deepClone(input.branchQuests) as BranchQuestDef[];
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  const finalConfig: FogbellContentConfig = {
    version: 1,
    meta: {
      name:
        typeof (input.meta as Record<string, unknown> | undefined)?.name === 'string'
          ? String((input.meta as Record<string, unknown>).name)
          : base.meta?.name ?? '无名者：雾钟档案 · 自定义配置',
      updatedAt: new Date().toISOString(),
      notes:
        typeof (input.meta as Record<string, unknown> | undefined)?.notes === 'string'
          ? String((input.meta as Record<string, unknown>).notes)
          : base.meta?.notes,
    },
    clues: nextClues,
    truthNodes: nextTruthNodes,
    expansionRules: nextExpansionRules,
    relationLinks: nextRelationLinks,
    dossiers: nextDossiers,
    dialogues: nextDialogues,
    branchQuests: nextBranchQuests,
  };

  return {
    ok: true,
    config: finalConfig,
    errors: [],
    warnings,
    stats: {
      clues: finalConfig.clues.length,
      truthNodes: finalConfig.truthNodes.length,
      expansionRules: finalConfig.expansionRules.length,
      relationLinks: finalConfig.relationLinks.length,
      dossiers: finalConfig.dossiers.length,
      dialogues: Object.keys(finalConfig.dialogues).length,
      branchQuests: finalConfig.branchQuests.length,
    },
  };
}

/**
 * Mutates all shared runtime game data tables in place so every screen, dialogue drawer,
 * dossier inspector, and Truth Graph canvas reflects edits instantly with zero reload.
 */
export function applyContentConfigInPlace(
  config: FogbellContentConfig,
  opts?: { persist?: boolean; isDefault?: boolean }
): void {
  const cloned = deepClone(config);

  // 1. Clues + CLUE_MAP
  CLUES.splice(0, CLUES.length, ...cloned.clues);
  Object.keys(CLUE_MAP).forEach((k) => delete CLUE_MAP[Number(k)]);
  cloned.clues.forEach((c) => {
    CLUE_MAP[c.id] = c;
  });

  // 2. Truth Nodes + CORE_TRUTH_NODES + TRUTH_MAP
  TRUTH_NODES.splice(0, TRUTH_NODES.length, ...cloned.truthNodes);
  CORE_TRUTH_NODES.splice(
    0,
    CORE_TRUTH_NODES.length,
    ...cloned.truthNodes.filter((t) => t.kind === 'core')
  );
  (Object.keys(TRUTH_MAP) as TruthId[]).forEach((k) => delete TRUTH_MAP[k]);
  cloned.truthNodes.forEach((t) => {
    TRUTH_MAP[t.id] = t;
  });

  // 3. Expansion Rules
  const compiledRules: TruthExpansionRule[] = cloned.expansionRules.map((r) => ({
    id: r.id,
    targetNodeId: r.targetNodeId as SubTruthId | ExtendedTruthId,
    kind: r.kind,
    sourceTruthIds: r.sourceTruthIds as CoreTruthId[],
    qualifyingCrossClues: r.qualifyingCrossClues,
    reasonTemplate: (clueName: string, sourceCode: string) =>
      r.reasonTemplate.replace(/\{clueName\}/g, clueName).replace(/\{sourceCode\}/g, sourceCode),
  }));
  TRUTH_EXPANSION_RULES.splice(0, TRUTH_EXPANSION_RULES.length, ...compiledRules);

  // 4. Relation Links
  RELATION_LINKS.splice(0, RELATION_LINKS.length, ...cloned.relationLinks);

  // 5. Dossiers + DOSSIER_MAP
  DOSSIERS.splice(0, DOSSIERS.length, ...cloned.dossiers);
  Object.keys(DOSSIER_MAP).forEach((k) => delete DOSSIER_MAP[k]);
  cloned.dossiers.forEach((d) => {
    DOSSIER_MAP[d.id] = d;
  });

  // 6. Dialogues
  Object.keys(DIALOGUE_NODES).forEach((k) => delete DIALOGUE_NODES[k]);
  Object.entries(cloned.dialogues).forEach(([k, v]) => {
    DIALOGUE_NODES[k] = v;
  });

  // 7. Branch Quests
  BRANCH_QUESTS.splice(0, BRANCH_QUESTS.length, ...cloned.branchQuests);

  activeCustomFlag = !opts?.isDefault;

  if (opts?.persist !== false) {
    try {
      if (opts?.isDefault) {
        window.localStorage.removeItem(CONTENT_CONFIG_STORAGE_KEY);
      } else {
        window.localStorage.setItem(CONTENT_CONFIG_STORAGE_KEY, JSON.stringify(cloned));
      }
    } catch {
      // Ignore storage quota issues cleanly
    }
  }
}

export function resetToDefaultContentConfig(): FogbellContentConfig {
  const fresh = deepClone(DEFAULT_CONTENT_CONFIG);
  applyContentConfigInPlace(fresh, { persist: true, isDefault: true });
  return fresh;
}

/**
 * Hydrates any previously saved custom JSON configuration from localStorage on app startup.
 */
export function hydrateSavedContentConfig(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const rawStr = window.localStorage.getItem(CONTENT_CONFIG_STORAGE_KEY);
    if (!rawStr) return false;
    const parsed = JSON.parse(rawStr);
    const res = validateAndMergeContentConfig(parsed, {
      baseConfig: DEFAULT_CONTENT_CONFIG,
      mergeDialoguesIncrementally: false,
    });
    if (res.ok && res.config) {
      applyContentConfigInPlace(res.config, { persist: false, isDefault: false });
      return true;
    }
  } catch {
    // Ignore corrupted storage gracefully
  }
  return false;
}
