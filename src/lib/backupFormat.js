import { normalizeExercise, normalizeEquipment } from '../utils/exercises.js';
import { normalizeSession } from '../utils/sessions.js';
import { normalizePlan } from '../utils/plans.js';
import { normalizeMetric } from '../utils/metrics.js';
import { normalizeNutritionProfile } from '../utils/nutritionProfile.js';

export const BACKUP_APP = 'fitlog';
export const BACKUP_KIND = 'full';
export const BACKUP_SCHEMA_VERSION = 2;
export const BACKUP_EXTENSION = '.fitlogbackup';
export const BACKUP_MAX_SIZE = 100 * 1024 * 1024;

export function isBackupFile(fileName = '') {
  return String(fileName).toLowerCase().endsWith(BACKUP_EXTENSION);
}

export function backupFileName(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `fitlog-${stamp}${BACKUP_EXTENSION}`;
}

export function buildBackupPayload({ sessions = [], exercises = [], equipment = [], plans = [], metrics = [], profile = null }) {
  const data = {
    sessions: sessions.map(normalizeSession),
    exercises: exercises.map(normalizeExercise),
    equipment: equipment.map(normalizeEquipment),
    plans: plans.map(normalizePlan),
    metrics: metrics.map(normalizeMetric)
  };
  if (profile && typeof profile === 'object') data.profile = normalizeNutritionProfile(profile);
  return {
    app: BACKUP_APP,
    kind: BACKUP_KIND,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    counts: {
      sessions: sessions.length,
      exercises: exercises.length,
      equipment: equipment.length,
      plans: plans.length,
      metrics: metrics.length
    },
    data
  };
}

export function serializeBackup(payload) {
  return JSON.stringify(payload, null, 0);
}

export function parseBackup(text) {
  let raw;
  const source = String(text ?? '').replace(/^\uFEFF/, '').trim();
  try {
    raw = JSON.parse(source);
  } catch (err) {
    throw new Error('备份文件读不出来，确认是 fitlog 导出的 .fitlogbackup');
  }
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw.replace(/^\uFEFF/, '').trim());
    } catch (err) {
      raw = null;
    }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('备份文件内容不对');
  if (raw.app !== BACKUP_APP) throw new Error('这不是 fitlog 的备份文件');
  if (raw.kind !== BACKUP_KIND) throw new Error('暂不支持这种备份类型');
  if (Number(raw.schemaVersion) > BACKUP_SCHEMA_VERSION) {
    throw new Error('备份来自更新版本的 fitlog，请先升级再导入');
  }
  const data = raw.data && typeof raw.data === 'object' ? raw.data : {};
  const list = (value) => (Array.isArray(value) ? value : []);
  return {
    manifest: {
      exportedAt: raw.exportedAt || '',
      schemaVersion: Number(raw.schemaVersion) || 1
    },
    sessions: list(data.sessions).map(normalizeSession),
    exercises: list(data.exercises).map(normalizeExercise),
    equipment: list(data.equipment).map(normalizeEquipment),
    plans: list(data.plans).map(normalizePlan),
    metrics: list(data.metrics).map(normalizeMetric),
    profile: data.profile && typeof data.profile === 'object' ? normalizeNutritionProfile(data.profile) : null
  };
}

export function backupSummary(parsed) {
  const base = `${parsed.sessions.length} 条训练 · ${parsed.exercises.length} 个动作 · ${parsed.plans.length} 个计划`;
  return parsed.metrics?.length ? `${base} · ${parsed.metrics.length} 条体重` : base;
}
