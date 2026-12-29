import { uid } from './id.js';

export function normalizeMetric(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  const now = new Date().toISOString();
  const rawDate = String(input.date || '').slice(0, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : now.slice(0, 10);
  const weight = Number(input.weightKg);
  return {
    id: String(input.id || uid('m')),
    date,
    weightKg: Number.isFinite(weight) && weight > 0 ? Math.min(500, Math.round(weight * 10) / 10) : 0,
    note: String(input.note || '').slice(0, 100),
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now
  };
}

export function validateMetric(input = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.date || ''))) return '选一下日期';
  const weight = Number(input.weightKg);
  if (!(weight >= 25 && weight <= 350)) return '体重请填 25-350 kg';
  return '';
}
