import { uid } from './id.js';
import { normalizeSession } from './sessions.js';
import { pad2, toValidDate } from './format.js';

export const PLAN_SPLITS = ['推', '拉', '腿', '上肢', '下肢', '全身', '有氧', '自定义'];

export function normalizePlan(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  return {
    id: String(input.id || uid('plan')),
    name: String(input.name || '').trim().slice(0, 40),
    split: String(input.split || '').slice(0, 10),
    blocks: (Array.isArray(input.blocks) ? input.blocks : [])
      .map((block) => {
        if (!block || typeof block !== 'object') block = {};
        const sets = Math.round(Number(block.targetSets));
        const reps = Math.round(Number(block.targetReps));
        const weight = Number(block.targetWeightKg);
        return {
          id: String(block.id || uid('pblock')),
          exerciseId: String(block.exerciseId || ''),
          name: String(block.name || '').trim().slice(0, 40),
          targetSets: Math.max(1, Number.isFinite(sets) ? sets : 3),
          targetReps: Math.max(1, Number.isFinite(reps) ? reps : 12),
          targetWeightKg: Math.max(0, Number.isFinite(weight) ? weight : 0),
          note: String(block.note || '').slice(0, 200)
        };
      })
      .filter((block) => block.name || block.exerciseId),
    sourceSessionId: String(input.sourceSessionId || ''),
    createdAt: input.createdAt || new Date().toISOString(),
    updatedAt: input.updatedAt || new Date().toISOString()
  };
}

export function createPlanDraft(base = {}) {
  return {
    id: base.id || '',
    name: base.name || '',
    split: base.split || '',
    blocks: [...(base.blocks || [])],
    sourceSessionId: base.sourceSessionId || '',
    createdAt: base.createdAt || '',
    updatedAt: base.updatedAt || ''
  };
}

export function emptyPlanBlock() {
  return {
    id: uid('pblock'),
    exerciseId: '',
    name: '',
    targetSets: 3,
    targetReps: 12,
    targetWeightKg: 0,
    note: ''
  };
}

export function validatePlan(draft) {
  if (!String(draft.name || '').trim()) return '给计划起个名字';
  const blocks = (draft.blocks || []).filter((block) => block.name || block.exerciseId);
  if (!blocks.length) return '至少安排一个动作';
  return '';
}

export function planFromSession(session, name = '') {
  const normalized = normalizeSession(session);
  const blocks = normalized.blocks.map((block) => {
    const sets = block.sets || [];
    const reps = sets.length
      ? Math.round(sets.reduce((sum, set) => sum + (Number(set.reps) || 0), 0) / sets.length)
      : 12;
    const weight = sets.reduce((max, set) => Math.max(max, Number(set.weightKg) || 0), 0);
    return {
      id: uid('pblock'),
      exerciseId: block.exerciseId,
      name: block.name,
      targetSets: Math.max(1, sets.length),
      targetReps: Math.max(1, reps),
      targetWeightKg: weight,
      note: ''
    };
  });
  const startedAt = toValidDate(normalized.startedAt);
  const stamp = startedAt
    ? `${startedAt.getFullYear()}-${pad2(startedAt.getMonth() + 1)}-${pad2(startedAt.getDate())}`
    : normalized.startedAt.slice(0, 10);
  return normalizePlan({
    name: name || `训练模板 ${stamp}`,
    blocks,
    sourceSessionId: normalized.id
  });
}

export function sessionFromPlan(plan, startedAt = new Date().toISOString()) {
  return {
    id: '',
    startedAt,
    durationMin: 60,
    kind: 'solo',
    coach: '',
    muscles: [],
    rpe: null,
    notes: `照「${plan.name}」训练`,
    blocks: (plan.blocks || []).map((block) => ({
      id: uid('block'),
      exerciseId: block.exerciseId,
      name: block.name,
      sets: Array.from({ length: Math.max(1, block.targetSets) }, () => ({
        id: uid('set'),
        reps: Math.max(1, block.targetReps),
        weightKg: Math.max(0, block.targetWeightKg),
        restSec: 60,
        unit: 'reps',
        note: ''
      }))
    })),
    createdAt: '',
    updatedAt: ''
  };
}
