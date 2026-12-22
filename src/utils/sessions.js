import { uid } from './id.js';

export const SESSION_KINDS = [
  { value: 'pt', label: '私教课' },
  { value: 'solo', label: '自主训练' },
  { value: 'test', label: '体能测试' }
];

const SESSION_KIND_VALUES = SESSION_KINDS.map((item) => item.value);

export function sessionKindLabel(kind) {
  return SESSION_KINDS.find((item) => item.value === kind)?.label || '训练';
}

export function normalizeSet(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  const unit = input.unit === 'sec' ? 'sec' : 'reps';
  return {
    id: String(input.id || uid('set')),
    reps: Math.max(0, Math.round(Number(input.reps) || 0)),
    weightKg: unit === 'sec' ? 0 : Math.max(0, Number(input.weightKg) || 0),
    restSec: Math.max(0, Math.round(Number(input.restSec) || 0)),
    unit,
    note: String(input.note || '').slice(0, 100)
  };
}

export function makeSets(count, reps, weightKg = 0, restSec = 60) {
  const n = Math.min(20, Math.max(1, Math.round(Number(count) || 1)));
  const r = Math.max(1, Math.round(Number(reps) || 1));
  const w = Math.max(0, Number(weightKg) || 0);
  return Array.from({ length: n }, () =>
    normalizeSet({ reps: r, weightKg: w, restSec, unit: 'reps' })
  );
}

export function normalizeBlock(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  return {
    id: String(input.id || uid('block')),
    exerciseId: String(input.exerciseId || ''),
    name: String(input.name || '').trim().slice(0, 40),
    sets: (Array.isArray(input.sets) ? input.sets : [])
      .map(normalizeSet)
      .filter((set) => set.reps > 0 || set.weightKg > 0 || set.note)
  };
}

export function normalizeSession(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  const now = new Date().toISOString();
  const parsedStartedAt = new Date(input.startedAt || now);
  const startedAt = Number.isNaN(parsedStartedAt.getTime()) ? now : parsedStartedAt.toISOString();
  const kind = SESSION_KIND_VALUES.includes(input.kind) ? input.kind : 'pt';
  const rpe = input.rpe == null || input.rpe === '' ? null : Math.min(10, Math.max(1, Math.round(Number(input.rpe))));
  return {
    id: String(input.id || uid('s')),
    startedAt,
    durationMin: Math.max(0, Math.round(Number(input.durationMin) || 0)),
    kind,
    coach: String(input.coach || '').trim().slice(0, 20),
    muscles: [...new Set((Array.isArray(input.muscles) ? input.muscles : []).map(String))],
    rpe: Number.isFinite(rpe) ? rpe : null,
    notes: String(input.notes || '').slice(0, 1000),
    blocks: (Array.isArray(input.blocks) ? input.blocks : [])
      .map(normalizeBlock)
      .filter((block) => block.name || block.exerciseId),
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now
  };
}

export function createSessionDraft(base = {}) {
  return {
    id: base.id || '',
    startedAt: base.startedAt || new Date().toISOString(),
    durationMin: base.durationMin ?? 60,
    kind: base.kind || 'pt',
    coach: base.coach || '',
    muscles: [...(base.muscles || [])],
    rpe: base.rpe ?? null,
    notes: base.notes || '',
    blocks: [...(base.blocks || [])],
    createdAt: base.createdAt || '',
    updatedAt: base.updatedAt || ''
  };
}

export function draftFromSession(session, { keepId = true } = {}) {
  return createSessionDraft({
    ...session,
    id: keepId ? session.id : '',
    blocks: (session.blocks || []).map((block) => ({
      id: uid('block'),
      exerciseId: block.exerciseId,
      name: block.name,
      sets: (block.sets || []).map((set) => ({ ...set, id: uid('set') }))
    }))
  });
}

export function emptyBlock() {
  return {
    id: uid('block'),
    exerciseId: '',
    name: '',
    sets: []
  };
}

export function emptySet() {
  return { id: uid('set'), reps: 12, weightKg: 0, restSec: 60, unit: 'reps', note: '' };
}

export function validateSession(draft) {
  if (!draft.blocks?.length) return '至少记录一个动作';
  const named = draft.blocks.filter((block) => block.name || block.exerciseId);
  if (!named.length) return '至少记录一个动作';
  if (!draft.startedAt) return '请选择训练时间';
  return '';
}

export function sessionMuscleSummary(session) {
  const muscles = session.muscles || [];
  if (muscles.length) return muscles.join(' · ');
  return '未标记部位';
}
