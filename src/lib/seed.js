import { getAll, countOf, putMany, remove, clearAll } from './db.js';
import { parseBackup } from './backupFormat.js';
import { getSetting, setSetting } from './storage.js';
import {
  isSameClass,
  mergeCues,
  mergeEquipmentInto,
  mergeExerciseInto,
  mergeSessionInto,
  nameKey,
  sessionSignature
} from './merge.js';

export const SEED_KEY = 'seed';
export const SEED_VERSION = '2026-12-12';
export const SEED_FILE = 'seeds/fitlog-notes-2026-12.fitlogbackup';

const STORES = ['sessions', 'exercises', 'equipment', 'plans'];

// 整理笔记时改过 id 的预置动作：升级种子时删掉旧 id，避免动作库里出现重复动作。
export const RETIRED_EXERCISES = ['ex-goalpost-retraction'];

// 判断「用户有没有改过这条预置记录」：
//   createdAt 变了，或除了 updatedAt / 要点 id 之外的内容变了，就当成用户改过。
// 要点 id 每次生成种子都会变（随机 id），所以比对时忽略。
function stableKey(item) {
  const copy = { ...item };
  delete copy.updatedAt;
  delete copy.dict;
  delete copy.origin;
  if (Array.isArray(copy.cues)) {
    copy.cues = copy.cues.map((cue) => ({ text: cue.text, source: cue.source }));
  }
  if (Array.isArray(copy.blocks)) {
    copy.blocks = copy.blocks.map((block) => ({
      exerciseId: block.exerciseId,
      name: block.name,
      sets: (block.sets || []).map((set) => ({
        reps: set.reps,
        weightKg: set.weightKg,
        restSec: set.restSec,
        unit: set.unit,
        note: set.note
      }))
    }));
  }
  return JSON.stringify(copy);
}

export function isUntouched(current, preset) {
  if (!preset || !current) return false;
  if (String(current.createdAt || '') !== String(preset.createdAt || '')) return false;
  return stableKey(current) === stableKey(preset);
}

// 在 App 里编辑过的记录会更新 updatedAt（createdAt 不变）；机器写入的记录两者相同
export function isUserCustomized(current) {
  return String(current?.updatedAt || '') !== String(current?.createdAt || '');
}

// 同 id 的预置记录能不能用新版覆盖：
//   - 机器写入、用户没编辑过 → 覆盖（老版本预置写入的内容可能对不上任何历史基线，凭时间戳识别）
//   - 内容能和已知的旧预置对上 → 覆盖
//   - 否则当成用户自己改的，保留
export function canOverwrite(current, previousMap, fallbackMap) {
  if (!current) return true;
  if (!isUserCustomized(current)) return true;
  const id = current.id;
  return isUntouched(current, previousMap.get(id)) || isUntouched(current, fallbackMap.get(id));
}

const emptyPreset = () => ({ sessions: [], exercises: [], equipment: [], plans: [] });

function presetOf(text) {
  if (!text) return emptyPreset();
  try {
    const parsed = parseBackup(text);
    return { sessions: parsed.sessions, exercises: parsed.exercises, equipment: parsed.equipment, plans: parsed.plans };
  } catch (err) {
    return emptyPreset();
  }
}

// 升级种子时只覆盖「用户没动过」的预置记录（见 canOverwrite）：
//   - 本机没有这条记录 → 写入
//   - 机器写入且用户没编辑过、或内容能对上旧预置 → 用新版覆盖
//   - 否则保留用户自己的版本
// 用户新增的记录一律保留。
export async function syncSeed(parsed, previous = emptyPreset(), fallback = emptyPreset()) {
  const result = { sessions: 0, exercises: 0, equipment: 0, plans: 0, removed: 0, kept: 0 };
  const exerciseIdMap = new Map();
  const equipmentIdMap = new Map();

  const keepAsIs = (current, previousMap, fallbackMap) =>
    Boolean(current) && !canOverwrite(current, previousMap, fallbackMap);

  // 器材：同 id 且没改过 → 用新的预置覆盖；本机已有同名器材 → 合并，不新增
  {
    const preset = parsed.equipment || [];
    const existing = await getAll('equipment');
    const byId = new Map(existing.map((item) => [item.id, item]));
    const byName = new Map(existing.map((item) => [nameKey(item.name), item]));
    const previousMap = new Map((previous.equipment || []).map((item) => [item.id, item]));
    const fallbackMap = new Map((fallback.equipment || []).map((item) => [item.id, item]));
    const writes = [];
    for (const item of preset) {
      const current = byId.get(item.id);
      if (current && keepAsIs(current, previousMap, fallbackMap)) {
        equipmentIdMap.set(item.id, current.id);
        result.kept += 1;
        continue;
      }
      const match = byName.get(nameKey(item.name));
      if (current) {
        equipmentIdMap.set(item.id, item.id);
        writes.push({ ...item, createdAt: current.createdAt, updatedAt: current.createdAt });
        result.equipment += 1;
        continue;
      }
      if (match) {
        equipmentIdMap.set(item.id, match.id);
        const { equipment, changed } = mergeEquipmentInto(match, item);
        if (changed) writes.push(equipment);
        result.kept += 1;
        continue;
      }
      equipmentIdMap.set(item.id, item.id);
      writes.push(item);
      byName.set(nameKey(item.name), item);
      result.equipment += 1;
    }
    if (writes.length) await putMany('equipment', writes);
  }

  // 动作：同 id 且没改过 → 覆盖；同名 → 合并要点到已有动作，不新增
  {
    const preset = parsed.exercises || [];
    const existing = await getAll('exercises');
    const byId = new Map(existing.map((item) => [item.id, item]));
    const byName = new Map(existing.map((item) => [nameKey(item.name), item]));
    const previousMap = new Map((previous.exercises || []).map((item) => [item.id, item]));
    const fallbackMap = new Map((fallback.exercises || []).map((item) => [item.id, item]));
    const writes = [];
    for (const raw of preset) {
      const item = {
        ...raw,
        equipmentIds: [...new Set((raw.equipmentIds || []).map((id) => equipmentIdMap.get(id) || id))]
      };
      const current = byId.get(item.id);
      if (current && keepAsIs(current, previousMap, fallbackMap)) {
        exerciseIdMap.set(item.id, current.id);
        const { cues, changed } = mergeCues(current.cues, item.cues);
        if (changed) writes.push({ ...current, cues });
        result.kept += 1;
        continue;
      }
      const match = byName.get(nameKey(item.name));
      if (current) {
        exerciseIdMap.set(item.id, item.id);
        writes.push({ ...item, createdAt: current.createdAt, updatedAt: current.createdAt });
        result.exercises += 1;
        continue;
      }
      if (match) {
        exerciseIdMap.set(item.id, match.id);
        const { exercise, changed } = mergeExerciseInto(match, item);
        if (changed) writes.push(exercise);
        result.kept += 1;
        continue;
      }
      exerciseIdMap.set(item.id, item.id);
      writes.push(item);
      byName.set(nameKey(item.name), item);
      result.exercises += 1;
    }
    if (writes.length) await putMany('exercises', writes);
  }

  // 退役的预置动作：本机这条确实是旧预置版本时才删除，用户自己新建的不动
  const exercises = await getAll('exercises');
  const exerciseById = new Map(exercises.map((item) => [item.id, item]));
  const previousMap = new Map((previous.exercises || []).map((item) => [item.id, item]));
  const fallbackMap = new Map((fallback.exercises || []).map((item) => [item.id, item]));
  for (const exerciseId of RETIRED_EXERCISES) {
    const current = exerciseById.get(exerciseId);
    if (!current) continue;
    if (isUntouched(current, previousMap.get(exerciseId)) || isUntouched(current, fallbackMap.get(exerciseId))) {
      await remove('exercises', exerciseId);
      result.removed += 1;
    } else {
      result.kept += 1;
    }
  }

  // 课程：同 id 且没改过 → 覆盖；同一天同样动作（自己记的）→ 合并进去，不新增
  {
    const preset = parsed.sessions || [];
    const existing = await getAll('sessions');
    const byId = new Map(existing.map((item) => [item.id, item]));
    const sessionPrevious = new Map((previous.sessions || []).map((item) => [item.id, item]));
    const sessionFallback = new Map((fallback.sessions || []).map((item) => [item.id, item]));
    const writes = [];
    for (const raw of preset) {
      const item = {
        ...raw,
        blocks: (raw.blocks || []).map((block) => ({
          ...block,
          exerciseId: exerciseIdMap.get(block.exerciseId) || block.exerciseId
        }))
      };
      const current = byId.get(item.id);
      if (current && keepAsIs(current, sessionPrevious, sessionFallback)) {
        result.kept += 1;
        continue;
      }
      if (current) {
        writes.push({ ...item, createdAt: current.createdAt, updatedAt: current.createdAt });
        result.sessions += 1;
        continue;
      }
      const match = [...byId.values()].find((row) => isSameClass(row, item));
      if (match && sessionSignature(match).names.length) {
        const { session, changed } = mergeSessionInto(match, item);
        if (changed) writes.push(session);
        result.kept += 1;
        continue;
      }
      writes.push(item);
      byId.set(item.id, item);
      result.sessions += 1;
    }
    if (writes.length) await putMany('sessions', writes);
  }

  // 计划：用户没改过的同 id 覆盖；改过的保留；同名 → 跳过
  {
    const preset = parsed.plans || [];
    const existing = await getAll('plans');
    const byId = new Map(existing.map((item) => [item.id, item]));
    const byName = new Map(existing.map((item) => [nameKey(item.name), item]));
    const planPrevious = new Map((previous.plans || []).map((item) => [item.id, item]));
    const planFallback = new Map((fallback.plans || []).map((item) => [item.id, item]));
    const writes = [];
    for (const raw of preset) {
      const item = {
        ...raw,
        blocks: (raw.blocks || []).map((block) => ({
          ...block,
          exerciseId: exerciseIdMap.get(block.exerciseId) || block.exerciseId
        }))
      };
      const current = byId.get(item.id);
      if (current && keepAsIs(current, planPrevious, planFallback)) {
        result.kept += 1;
        continue;
      }
      if (current) {
        writes.push({ ...item, createdAt: current.createdAt, updatedAt: current.createdAt });
        byName.set(nameKey(item.name), item);
        result.plans += 1;
        continue;
      }
      if (byName.has(nameKey(item.name))) {
        result.kept += 1;
        continue;
      }
      writes.push(item);
      byName.set(nameKey(item.name), item);
      result.plans += 1;
    }
    if (writes.length) await putMany('plans', writes);
  }

  return result;
}

// 只在 Vite 构建时加载原始预置文件；node（测试 / 脚本）里没有 ?raw 导入，返回空。
async function baselineText() {
  if (!import.meta.env) return '';
  const module = await import('../../scripts/seed-baseline-2026-12-6.fitlogbackup?raw');
  return module.default || '';
}

export async function loadBaseline(loader = baselineText) {
  try {
    return presetOf(await loader());
  } catch (err) {
    return emptyPreset();
  }
}

// 恢复默认数据：清空后重新载入预置种子（3 节课 + 默认动作库 / 器材库 / 模板）。
// 「初始化只有默认内容」的保证：任何演示 / 测试残留都会被清掉。
export async function resetToDefaults({ fetchImpl = fetch, baseUri = document.baseURI } = {}) {
  const text = await fetchSeed(fetchImpl, baseUri);
  const parsed = parseBackup(text);
  await clearAll();
  await putMany('sessions', parsed.sessions);
  await putMany('exercises', parsed.exercises);
  await putMany('equipment', parsed.equipment);
  await putMany('plans', parsed.plans);
  setSetting(SEED_KEY, { version: SEED_VERSION, backup: text });
  return {
    counts: {
      sessions: parsed.sessions.length,
      exercises: parsed.exercises.length,
      equipment: parsed.equipment.length,
      plans: parsed.plans.length
    }
  };
}

async function fetchSeed(fetchImpl, baseUri) {
  const url = new URL(SEED_FILE, baseUri).href;
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`预置数据读取失败（${response.status}）`);
  return response.text();
}

const readStored = () => {
  const stored = getSetting(SEED_KEY);
  if (!stored) return { version: '', backup: '' };
  if (typeof stored === 'string') return { version: stored, backup: '' };
  return { version: stored.version || '', backup: stored.backup || '' };
};

// 首次启动（本机还没有任何数据）时，把预置的训练记录写进数据库。
// 之后种子版本升级时，只把用户没改过的预置记录更新成新的整理结果。
export async function seedIfEmpty({ fetchImpl = fetch, baseUri = document.baseURI, baseline } = {}) {
  const stored = readStored();
  if (stored.version === SEED_VERSION) return { seeded: false, reason: 'done' };

  const counts = await Promise.all(STORES.map((store) => countOf(store)));
  const hasData = counts.some((count) => count > 0);
  if (hasData && !stored.version) {
    // 用户已经自己导入或记录过数据，且没有载入过预置记录：不打扰
    setSetting(SEED_KEY, { version: SEED_VERSION, backup: '' });
    return { seeded: false, reason: 'has-data' };
  }

  const text = await fetchSeed(fetchImpl, baseUri);
  const parsed = parseBackup(text);

  if (hasData) {
    const previous = presetOf(stored.backup);
    const fallback = baseline || (await loadBaseline());
    const synced = await syncSeed(parsed, previous, fallback);
    setSetting(SEED_KEY, { version: SEED_VERSION, backup: text });
    return { seeded: false, reason: 'updated', synced };
  }

  await putMany('sessions', parsed.sessions);
  await putMany('exercises', parsed.exercises);
  await putMany('equipment', parsed.equipment);
  await putMany('plans', parsed.plans);
  setSetting(SEED_KEY, { version: SEED_VERSION, backup: text });

  return {
    seeded: true,
    counts: {
      sessions: parsed.sessions.length,
      exercises: parsed.exercises.length,
      equipment: parsed.equipment.length,
      plans: parsed.plans.length
    }
  };
}
