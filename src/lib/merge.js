// 备份导入、种子升级、重复记录清理的合并规则：
//   - id 相同 → 同一条记录，按导入语义覆盖
//   - id 不同但内容是「同一个东西」→ 合并进已有记录，不再新增一条
//     · 课程：同一天 + 同样一组动作（自己记的课 vs 导入的课）
//     · 动作 / 器材：名称相同（去掉括号注释后）
//     · 计划：名称相同
import { dateKey } from '../utils/calendar.js';

export function nameKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/（[^（）]*）|\([^)]*\)|【[^【】]*】|\[[^\]]*\]/g, '')
    .replace(/[\s·、，,。.．/／_\-—–~～+＋*＊:：;；'"“”‘’!?！？]/g, '');
}

export function sessionSignature(session) {
  const day = dateKey(session?.startedAt) || String(session?.startedAt || '').slice(0, 10);
  const names = (session?.blocks || [])
    .map((block) => nameKey(block.name))
    .filter(Boolean)
    .sort();
  return { day, names, key: `${day}|${names.join(',')}` };
}

export function isSameClass(a, b) {
  const sigA = sessionSignature(a);
  const sigB = sessionSignature(b);
  return sigA.names.length > 0 && sigA.key === sigB.key;
}

export function mergeCues(base = [], extra = []) {
  const cues = (base || []).map((cue) => ({ ...cue }));
  const seen = new Set(cues.map((cue) => String(cue.text || '').trim()));
  let changed = false;
  for (const cue of extra || []) {
    const text = String(cue?.text || '').trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    cues.push({ ...cue });
    changed = true;
  }
  return { cues, changed };
}

export function mergeExerciseInto(base, extra) {
  const { cues, changed: cuesChanged } = mergeCues(base.cues, extra.cues);
  const baseIds = base.equipmentIds || [];
  const equipmentIds = [...new Set([...baseIds, ...(extra.equipmentIds || [])])];
  const note = base.note ? base.note : extra.note || '';
  return {
    exercise: { ...base, cues, equipmentIds, note },
    changed:
      cuesChanged ||
      equipmentIds.length !== baseIds.length ||
      note !== (base.note || '')
  };
}

export function mergeEquipmentInto(base, extra) {
  const note = base.note ? base.note : extra.note || '';
  return {
    equipment: { ...base, note },
    changed: note !== (base.note || '')
  };
}

// 只补 base 缺的信息，不覆盖 base 已有的值
export function mergeSessionInto(base, extra) {
  const merged = {
    ...base,
    muscles: [...(base.muscles || [])],
    blocks: (base.blocks || []).map((block) => ({ ...block, sets: [...(block.sets || [])] }))
  };
  let changed = false;
  if (!merged.notes && extra.notes) {
    merged.notes = extra.notes;
    changed = true;
  }
  if (!merged.coach && extra.coach) {
    merged.coach = extra.coach;
    changed = true;
  }
  if (merged.rpe == null && extra.rpe != null) {
    merged.rpe = extra.rpe;
    changed = true;
  }
  if (!merged.durationMin && extra.durationMin) {
    merged.durationMin = extra.durationMin;
    changed = true;
  }
  const muscles = [...new Set([...(merged.muscles || []), ...(extra.muscles || [])])];
  if (muscles.length !== (merged.muscles || []).length) {
    merged.muscles = muscles;
    changed = true;
  }
  // 本条没记组次的动作用另一条的组次补上
  const used = new Set();
  for (const block of merged.blocks) {
    if (block.sets.length || !block.name) continue;
    const key = nameKey(block.name);
    const index = (extra.blocks || []).findIndex(
      (item, i) => !used.has(i) && nameKey(item.name) === key && (item.sets || []).length
    );
    if (index < 0) continue;
    used.add(index);
    block.sets = extra.blocks[index].sets.map((set) => ({ ...set }));
    changed = true;
  }
  // 本条缺的动作整块补进来（只补不删）
  const known = new Set(merged.blocks.map((block) => nameKey(block.name)).filter(Boolean));
  for (const [index, block] of (extra.blocks || []).entries()) {
    if (used.has(index)) continue;
    const key = nameKey(block?.name);
    if (!key || known.has(key)) continue;
    known.add(key);
    merged.blocks.push({ ...block, sets: (block.sets || []).map((set) => ({ ...set })) });
    changed = true;
  }
  return { session: merged, changed };
}

// 保留信息更全的一条：组数多 > 小结长 > 时长长 > 记了 RPE；再按 id 稳定排序
export function sessionScore(session) {
  const sets = (session.blocks || []).reduce((sum, block) => sum + (block.sets?.length || 0), 0);
  return (
    sets * 1000 +
    String(session.notes || '').length * 10 +
    (Number(session.durationMin) || 0) +
    (session.rpe != null ? 1 : 0)
  );
}

function pickKeeper(group) {
  return [...group].sort(
    (a, b) => sessionScore(b) - sessionScore(a) || String(a.id).localeCompare(String(b.id))
  )[0];
}

// 同一天、同样动作的课程只留一条（合并组次与小结），返回要写回和要删除的
export function dedupeSessions(sessions = []) {
  const groups = new Map();
  const passthrough = [];
  for (const session of sessions || []) {
    const { names, key } = sessionSignature(session);
    if (!names.length) {
      passthrough.push(session);
      continue;
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(session);
  }

  const keep = [...passthrough];
  const removeIds = [];
  let merged = 0;
  for (const group of groups.values()) {
    const keeper = pickKeeper(group);
    let current = keeper;
    for (const other of group) {
      if (other.id === keeper.id) continue;
      current = mergeSessionInto(current, other).session;
      removeIds.push(other.id);
      merged += 1;
    }
    keep.push(current);
  }
  keep.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)));
  return { sessions: keep, removeIds, merged };
}

// 同名动作 / 器材合并成一条，并给出 id 映射（旧 id → 保留的 id）
function dedupeByName(items = [], mergeInto) {
  const byKey = new Map();
  const keep = [];
  const removeIds = [];
  const idMap = new Map();
  let merged = 0;
  for (const item of items || []) {
    const key = nameKey(item.name) || `id:${item.id}`;
    const match = byKey.get(key);
    if (!match) {
      byKey.set(key, item);
      keep.push(item);
      idMap.set(item.id, item.id);
      continue;
    }
    const { changed, ...rest } = mergeInto(match, item);
    const resultKey = Object.keys(rest)[0];
    if (changed) {
      const index = keep.findIndex((row) => row.id === match.id);
      keep[index] = rest[resultKey];
      byKey.set(key, rest[resultKey]);
    }
    idMap.set(item.id, match.id);
    removeIds.push(item.id);
    merged += 1;
  }
  return { keep, removeIds, idMap, merged };
}

function remapSession(session, exerciseIdMap) {
  if (!exerciseIdMap.size) return session;
  return {
    ...session,
    blocks: (session.blocks || []).map((block) => ({
      ...block,
      exerciseId: exerciseIdMap.get(block.exerciseId) || block.exerciseId
    }))
  };
}

function remapPlan(plan, exerciseIdMap) {
  if (!exerciseIdMap.size) return plan;
  return {
    ...plan,
    blocks: (plan.blocks || []).map((block) => ({
      ...block,
      exerciseId: exerciseIdMap.get(block.exerciseId) || block.exerciseId
    }))
  };
}

function remapExerciseIds(item, equipmentIdMap) {
  if (!equipmentIdMap.size) return item;
  return {
    ...item,
    equipmentIds: [...new Set((item.equipmentIds || []).map((id) => equipmentIdMap.get(id) || id))]
  };
}

// 把本机已有的记录去重：同名动作/器材、同日同动作课程各留一条，其余合并后删除
function dedupeMetrics(metrics = []) {
  const byDate = new Map();
  const removeIds = [];
  let merged = 0;
  for (const item of metrics) {
    const key = item.date || item.id;
    const prev = byDate.get(key);
    if (!prev) {
      byDate.set(key, item);
      continue;
    }
    const keep = String(item.updatedAt || '') > String(prev.updatedAt || '') ? item : prev;
    const drop = keep === item ? prev : item;
    byDate.set(key, keep);
    removeIds.push(drop.id);
    merged += 1;
  }
  return { metrics: [...byDate.values()], removeIds, merged };
}

export function dedupeAll({ sessions = [], exercises = [], equipment = [], plans = [], metrics = [] }) {
  const equipmentResult = dedupeByName(equipment, mergeEquipmentInto);
  const exerciseResult = dedupeByName(
    (exercises || []).map((item) => remapExerciseIds(item, equipmentResult.idMap)),
    mergeExerciseInto
  );
  const remappedSessions = (sessions || []).map((session) =>
    remapSession(session, exerciseResult.idMap)
  );
  const remappedPlans = (plans || []).map((plan) => remapPlan(plan, exerciseResult.idMap));
  const sessionResult = dedupeSessions(remappedSessions);
  const metricResult = dedupeMetrics(metrics);

  return {
    data: {
      sessions: sessionResult.sessions,
      exercises: exerciseResult.keep.map((item) => remapExerciseIds(item, equipmentResult.idMap)),
      equipment: equipmentResult.keep,
      plans: remappedPlans,
      metrics: metricResult.metrics
    },
    remove: {
      sessions: sessionResult.removeIds,
      exercises: exerciseResult.removeIds,
      equipment: equipmentResult.removeIds,
      metrics: metricResult.removeIds
    },
    merged: {
      sessions: sessionResult.merged,
      exercises: exerciseResult.merged,
      equipment: equipmentResult.merged,
      metrics: metricResult.merged
    }
  };
}

// 导入备份（merge）·「只补不覆盖」：
//   - 同 id → 合并进本机这条（本机内容优先，只补空缺字段与缺失要点）
//   - 同名动作/器材、同日同动作课程 → 合并进已有记录，不新增重复
//   - 其余 → 新增。完整覆盖式恢复用「清空数据 / 恢复默认」再导入
export function mergeImport(existing, incoming) {
  const stats = {
    sessions: { added: 0, merged: 0 },
    exercises: { added: 0, merged: 0 },
    equipment: { added: 0, merged: 0 },
    plans: { added: 0, merged: 0 },
    metrics: { added: 0, merged: 0 }
  };
  const writes = { sessions: [], exercises: [], equipment: [], plans: [], metrics: [] };
  const equipmentIdMap = new Map();
  const exerciseIdMap = new Map();

  // 器材：同 id 覆盖，同名合并
  {
    const byId = new Map((existing.equipment || []).map((item) => [item.id, item]));
    const byName = new Map((existing.equipment || []).map((item) => [nameKey(item.name), item]));
    for (const item of incoming.equipment || []) {
      const sameId = byId.get(item.id);
      if (sameId) {
        equipmentIdMap.set(item.id, item.id);
        const result = mergeEquipmentInto(sameId, item);
        if (result.changed) pushOrReplace(writes.equipment, result.equipment);
        for (const [key, value] of byName) if (value.id === item.id) byName.delete(key);
        byId.set(item.id, result.equipment);
        byName.set(nameKey(result.equipment.name), result.equipment);
        stats.equipment.merged += 1;
        continue;
      }
      const match = byName.get(nameKey(item.name));
      if (!match) {
        equipmentIdMap.set(item.id, item.id);
        writes.equipment.push(item);
        byId.set(item.id, item);
        byName.set(nameKey(item.name), item);
        stats.equipment.added += 1;
        continue;
      }
      equipmentIdMap.set(item.id, match.id);
      const { equipment, changed } = mergeEquipmentInto(match, item);
      if (changed) {
        byId.set(match.id, equipment);
        pushOrReplace(writes.equipment, equipment);
      }
      stats.equipment.merged += 1;
    }
  }

  // 动作：同 id 覆盖，同名合并要点，并把旧 id 映射到保留的 id
  {
    const byId = new Map((existing.exercises || []).map((item) => [item.id, item]));
    const byName = new Map((existing.exercises || []).map((item) => [nameKey(item.name), item]));
    for (const raw of incoming.exercises || []) {
      const item = remapExerciseIds(raw, equipmentIdMap);
      const sameId = byId.get(item.id);
      if (sameId) {
        exerciseIdMap.set(item.id, item.id);
        // 本机内容优先，只补空缺：备注、器材关联，以及本机没记的要点
        const result = mergeExerciseInto(sameId, item);
        if (result.changed) pushOrReplace(writes.exercises, result.exercise);
        for (const [key, value] of byName) if (value.id === item.id) byName.delete(key);
        byId.set(item.id, result.exercise);
        byName.set(nameKey(result.exercise.name), result.exercise);
        stats.exercises.merged += 1;
        continue;
      }
      const match = byName.get(nameKey(item.name));
      if (!match) {
        exerciseIdMap.set(item.id, item.id);
        writes.exercises.push(item);
        byId.set(item.id, item);
        byName.set(nameKey(item.name), item);
        stats.exercises.added += 1;
        continue;
      }
      exerciseIdMap.set(item.id, match.id);
      const { exercise, changed } = mergeExerciseInto(match, item);
      if (changed) {
        byId.set(match.id, exercise);
        pushOrReplace(writes.exercises, exercise);
      }
      stats.exercises.merged += 1;
    }
  }

  // 课程：同 id 覆盖；同一天同样动作的（自己记的 vs 导入的）合并进已有那条
  {
    const byId = new Map((existing.sessions || []).map((item) => [item.id, item]));
    for (const raw of incoming.sessions || []) {
      const item = remapSession(raw, exerciseIdMap);
      const sameId = byId.get(item.id);
      if (sameId) {
        const result = mergeSessionInto(sameId, item);
        if (result.changed) pushOrReplace(writes.sessions, result.session);
        byId.set(item.id, result.session);
        stats.sessions.merged += 1;
        continue;
      }
      const match = [...byId.values()].find((row) => isSameClass(row, item));
      if (match) {
        const { session, changed } = mergeSessionInto(match, item);
        if (changed) {
          byId.set(match.id, session);
          pushOrReplace(writes.sessions, session);
        }
        stats.sessions.merged += 1;
        continue;
      }
      writes.sessions.push(item);
      byId.set(item.id, item);
      stats.sessions.added += 1;
    }
  }

  // 计划：同 id 覆盖，同名跳过
  {
    const byId = new Map((existing.plans || []).map((item) => [item.id, item]));
    const byName = new Map((existing.plans || []).map((item) => [nameKey(item.name), item]));
    for (const raw of incoming.plans || []) {
      const item = remapPlan(raw, exerciseIdMap);
      if (byId.has(item.id)) {
        // 模板同 id：保留本机版本
        stats.plans.merged += 1;
        continue;
      }
      if (byName.has(nameKey(item.name))) {
        stats.plans.merged += 1;
        continue;
      }
      writes.plans.push(item);
      byId.set(item.id, item);
      byName.set(nameKey(item.name), item);
      stats.plans.added += 1;
    }
  }

  // 体重记录：同 id / 同日期只补不覆盖
  {
    const byId = new Map((existing.metrics || []).map((item) => [item.id, item]));
    const byDate = new Map((existing.metrics || []).map((item) => [item.date, item]));
    for (const item of incoming.metrics || []) {
      if (byId.has(item.id)) {
        stats.metrics.merged += 1;
        continue;
      }
      const match = byDate.get(item.date);
      if (match) {
        const merged = { ...match };
        let changed = false;
        if (!merged.weightKg && item.weightKg) {
          merged.weightKg = item.weightKg;
          changed = true;
        }
        if (!merged.note && item.note) {
          merged.note = item.note;
          changed = true;
        }
        if (changed) {
          merged.updatedAt = new Date().toISOString();
          byId.set(match.id, merged);
          byDate.set(match.date, merged);
          pushOrReplace(writes.metrics, merged);
        }
        stats.metrics.merged += 1;
        continue;
      }
      writes.metrics.push(item);
      byId.set(item.id, item);
      byDate.set(item.date, item);
      stats.metrics.added += 1;
    }
  }

  return { writes, stats };
}

function pushOrReplace(list, record) {
  const index = list.findIndex((item) => item.id === record.id);
  if (index >= 0) list[index] = record;
  else list.push(record);
}
