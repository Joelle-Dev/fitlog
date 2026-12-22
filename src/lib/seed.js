import { countOf, putMany } from './db.js';
import { parseBackup } from './backupFormat.js';
import { getSetting, setSetting } from './storage.js';

export const SEED_KEY = 'seed';
export const SEED_VERSION = '2026-12';
export const SEED_FILE = 'seeds/fitlog-notes-2026-12.fitlogbackup';

const STORES = ['sessions', 'exercises', 'equipment', 'plans'];

// 首次启动（本机还没有任何数据）时，把预置的训练记录写进数据库。
// 只在空库时执行一次；之后即使清空了数据也不会再自动填回来。
export async function seedIfEmpty({ fetchImpl = fetch, baseUri = document.baseURI } = {}) {
  if (getSetting(SEED_KEY) === SEED_VERSION) return { seeded: false, reason: 'done' };

  const counts = await Promise.all(STORES.map((store) => countOf(store)));
  if (counts.some((count) => count > 0)) {
    setSetting(SEED_KEY, SEED_VERSION);
    return { seeded: false, reason: 'has-data' };
  }

  const url = new URL(SEED_FILE, baseUri).href;
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`预置数据读取失败（${response.status}）`);
  const parsed = parseBackup(await response.text());

  await putMany('sessions', parsed.sessions);
  await putMany('exercises', parsed.exercises);
  await putMany('equipment', parsed.equipment);
  await putMany('plans', parsed.plans);
  setSetting(SEED_KEY, SEED_VERSION);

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
