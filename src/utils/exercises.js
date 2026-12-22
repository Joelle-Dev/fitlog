import { uid } from './id.js';

export const MUSCLES = ['胸', '背', '腿', '臀', '肩', '臂', '核心', '有氧', '全身'];

export const MUSCLE_COLORS = {
  胸: '#e5484d',
  背: '#3b82f6',
  腿: '#88d632',
  臀: '#f97316',
  肩: '#f59e0b',
  臂: '#a855f7',
  核心: '#06b6d4',
  有氧: '#ec4899',
  全身: '#64748b',
  未标记: '#94a3b8'
};

export function muscleColor(name) {
  return MUSCLE_COLORS[name] || '#6fbb1c';
}

export const EQUIPMENT_KINDS = ['自由重量', '固定器械', '绳索', '有氧', '自重', '其他'];

export function normalizeCue(input) {
  if (!input) return null;
  const text = String(input.text ?? input ?? '').trim();
  if (!text) return null;
  return {
    id: String(input.id || uid('cue')),
    text: text.slice(0, 200),
    source: String(input.source || '').slice(0, 40)
  };
}

export function normalizeExercise(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  const name = String(input.name || '').trim();
  const muscle = MUSCLES.includes(input.muscle) ? input.muscle : '全身';
  const cues = (Array.isArray(input.cues) ? input.cues : [])
    .map(normalizeCue)
    .filter(Boolean);
  return {
    id: String(input.id || uid('ex')),
    name: name.slice(0, 40),
    muscle,
    equipmentIds: [...new Set((Array.isArray(input.equipmentIds) ? input.equipmentIds : []).map(String))],
    cues,
    note: String(input.note || '').slice(0, 500),
    createdAt: input.createdAt || new Date().toISOString(),
    updatedAt: input.updatedAt || new Date().toISOString()
  };
}

export function validateExerciseName(name, exercises, selfId = null) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '动作名称不能为空';
  if (trimmed.length > 40) return '动作名称太长了';
  const dup = (exercises || []).some(
    (item) => item.id !== selfId && item.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (dup) return '已经有同名动作了';
  return '';
}

export function normalizeEquipment(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  const name = String(input.name || '').trim();
  const kind = EQUIPMENT_KINDS.includes(input.kind) ? input.kind : '其他';
  return {
    id: String(input.id || uid('eq')),
    name: name.slice(0, 40),
    kind,
    note: String(input.note || '').slice(0, 500),
    createdAt: input.createdAt || new Date().toISOString(),
    updatedAt: input.updatedAt || new Date().toISOString()
  };
}

export function validateEquipmentName(name, equipment, selfId = null) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '器材名称不能为空';
  if (trimmed.length > 40) return '器材名称太长了';
  const dup = (equipment || []).some(
    (item) => item.id !== selfId && item.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (dup) return '已经有同名器材了';
  return '';
}
