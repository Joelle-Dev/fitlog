import { getAll, putMany, clearStore } from '../lib/db.js';
import { buildBackupPayload, serializeBackup, parseBackup, backupFileName } from '../lib/backupFormat.js';
import { buildSessionsCsv, buildSetsCsv } from '../utils/csv.js';

async function collectData() {
  const [sessions, exercises, equipment, plans] = await Promise.all([
    getAll('sessions'),
    getAll('exercises'),
    getAll('equipment'),
    getAll('plans')
  ]);
  return {
    sessions: sessions.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1)),
    exercises,
    equipment,
    plans
  };
}

async function backupExport() {
  const data = await collectData();
  const payload = buildBackupPayload(data);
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
    for (const store of ['sessions', 'exercises', 'equipment', 'plans']) {
      await clearStore(store);
    }
  }

  await putMany('sessions', parsed.sessions);
  self.postMessage({ type: 'importProgress', requestType: 'backupImport', step: 'sessions' });
  await putMany('exercises', parsed.exercises);
  await putMany('equipment', parsed.equipment);
  await putMany('plans', parsed.plans);

  self.postMessage({
    type: 'backupImportDone',
    requestType: 'backupImport',
    mode,
    counts: {
      sessions: parsed.sessions.length,
      exercises: parsed.exercises.length,
      equipment: parsed.equipment.length,
      plans: parsed.plans.length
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
    if (message.type === 'backupExport') await backupExport();
    else if (message.type === 'backupImport') await backupImport(message);
    else if (message.type === 'csvExport') await csvExport(message);
    else throw new Error(`未知任务：${message.type}`);
  } catch (err) {
    self.postMessage({ type: 'error', requestType: message.type, error: err?.message || '处理失败' });
  }
};
