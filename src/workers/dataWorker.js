import { getAll, putMany, clearStore, remove } from '../lib/db.js';
import { mergeImport, dedupeAll } from '../lib/merge.js';
import { buildBackupPayload, serializeBackup, parseBackup, backupFileName } from '../lib/backupFormat.js';
import { buildSessionsCsv, buildSetsCsv } from '../utils/csv.js';

async function collectData() {
  const [sessions, exercises, equipment, plans, metrics] = await Promise.all([
    getAll('sessions'),
    getAll('exercises'),
    getAll('equipment'),
    getAll('plans'),
    getAll('metrics')
  ]);
  return {
    sessions: sessions.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1)),
    exercises,
    equipment,
    plans,
    metrics: metrics.sort((a, b) => String(b.date).localeCompare(String(a.date)))
  };
}

async function backupExport(message) {
  const data = await collectData();
  const payload = buildBackupPayload({ ...data, profile: message.profile || null });
  const text = serializeBackup(payload);
  const blob = new Blob([text], { type: 'application/json' });
  self.postMessage({
    type: 'backupExportDone',
    requestType: 'backupExport',
    blob,
    filename: backupFileName(),
    count: data.sessions.length
  });
}

async function backupImport(message) {
  const parsed = parseBackup(message.text);
  self.postMessage({ type: 'importProgress', requestType: 'backupImport', step: 'parsed' });

  const mode = message.mode === 'merge' ? 'merge' : 'replace';
  if (mode === 'replace') {
    for (const store of ['sessions', 'exercises', 'equipment', 'plans', 'metrics']) {
      await clearStore(store);
    }
    await putMany('sessions', parsed.sessions);
    self.postMessage({ type: 'importProgress', requestType: 'backupImport', step: 'sessions' });
    await putMany('exercises', parsed.exercises);
    await putMany('equipment', parsed.equipment);
    await putMany('plans', parsed.plans);
    await putMany('metrics', parsed.metrics);
    self.postMessage({
      type: 'backupImportDone',
      requestType: 'backupImport',
      mode,
      profile: parsed.profile,
      counts: {
        sessions: parsed.sessions.length,
        exercises: parsed.exercises.length,
        equipment: parsed.equipment.length,
        plans: parsed.plans.length,
        metrics: parsed.metrics.length
      }
    });
    return;
  }

  // merge：同 id 覆盖；同名动作/器材和同日重复课程合并进已有记录，不再新增重复
  const existing = await collectData();
  const { writes, stats } = mergeImport(existing, parsed);
  await putMany('sessions', writes.sessions);
  self.postMessage({ type: 'importProgress', requestType: 'backupImport', step: 'sessions' });
  await putMany('exercises', writes.exercises);
  await putMany('equipment', writes.equipment);
  await putMany('plans', writes.plans);
  await putMany('metrics', writes.metrics);

  self.postMessage({
    type: 'backupImportDone',
    requestType: 'backupImport',
    mode,
    profile: parsed.profile,
    counts: {
      sessions: stats.sessions.added,
      exercises: stats.exercises.added,
      equipment: stats.equipment.added,
      plans: stats.plans.added,
      metrics: stats.metrics.added
    },
    stats
  });
}

// 把本机已有的重复记录合并成一条：同名动作/器材、同日同动作课程
async function dataDedupe() {
  const existing = await collectData();
  const { data, remove: removeIds, merged } = dedupeAll(existing);
  await putMany('sessions', data.sessions);
  await putMany('exercises', data.exercises);
  await putMany('equipment', data.equipment);
  await putMany('plans', data.plans);
  await putMany('metrics', data.metrics);
  for (const store of ['sessions', 'exercises', 'equipment', 'metrics']) {
    for (const id of removeIds[store]) await remove(store, id);
  }
  self.postMessage({
    type: 'dataDedupeDone',
    requestType: 'dataDedupe',
    merged,
    removed: {
      sessions: removeIds.sessions.length,
      exercises: removeIds.exercises.length,
      equipment: removeIds.equipment.length,
      metrics: removeIds.metrics.length
    }
  });
}

async function csvExport(message) {
  const data = await collectData();
  const kind = message.kind === 'sets' ? 'sets' : 'sessions';
  const text = kind === 'sets' ? buildSetsCsv(data.sessions) : buildSessionsCsv(data.sessions);
  const blob = new Blob([text], { type: 'text/csv' });
  self.postMessage({
    type: 'csvExportDone',
    requestType: 'csvExport',
    kind,
    blob,
    filename: `fitlog-${kind === 'sets' ? 'sets' : 'sessions'}-${Date.now()}.csv`,
    count: data.sessions.length
  });
}

self.onmessage = async (event) => {
  const message = event.data || {};
  try {
    if (message.type === 'backupExport') await backupExport(message);
    else if (message.type === 'backupImport') await backupImport(message);
    else if (message.type === 'csvExport') await csvExport(message);
    else if (message.type === 'dataDedupe') await dataDedupe();
    else throw new Error(`未知任务：${message.type}`);
  } catch (err) {
    self.postMessage({ type: 'error', requestType: message.type, error: err?.message || '处理失败' });
  }
};
