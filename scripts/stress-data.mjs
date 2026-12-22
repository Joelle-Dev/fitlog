// 数据压测：在 Node + fake-indexeddb 里灌入大量训练记录，测量写入/读取/统计耗时。
// 用法：STRESS_TOTAL=5000 npm run stress
import 'fake-indexeddb/auto';
import { putMany, getAll, clearAll } from '../src/lib/db.js';
import { buildStats } from '../src/lib/stats.js';
import { normalizeSession } from '../src/utils/sessions.js';
import { buildBackupPayload, serializeBackup, parseBackup } from '../src/lib/backupFormat.js';

const TOTAL = Number(process.env.STRESS_TOTAL) || 2000;
const MUSCLES = ['胸', '背', '腿', '肩', '臂', '核心'];
const NAMES = ['杠铃深蹲', '卧推', '硬拉', '划船', '推举', '弯举', '卷腹'];

function makeSession(i) {
  const date = new Date(2024, 0, 1 + Math.floor(i / 2), 19, 0);
  return normalizeSession({
    id: `s${i}`,
    startedAt: date.toISOString(),
    durationMin: 60,
    kind: i % 3 === 0 ? 'solo' : 'pt',
    coach: '王教练',
    muscles: [MUSCLES[i % MUSCLES.length]],
    rpe: (i % 10) + 1,
    blocks: Array.from({ length: 5 }, (_, b) => ({
      exerciseId: `ex${b}`,
      name: NAMES[b],
      sets: Array.from({ length: 4 }, (_, s) => ({
        reps: 10 + (s % 3),
        weightKg: 40 + b * 5 + (i % 10),
        restSec: 90,
        note: ''
      }))
    }))
  });
}

function ms(label, startedAt) {
  console.log(`${label}: ${(performance.now() - startedAt).toFixed(1)}ms`);
}

const sessions = Array.from({ length: TOTAL }, (_, i) => makeSession(i));
console.log(`生成 ${TOTAL} 条训练记录（${TOTAL * 20} 组）…`);

let t = performance.now();
await clearAll();
await putMany('sessions', sessions);
ms('写入', t);

t = performance.now();
const loaded = await getAll('sessions');
ms(`读取（${loaded.length} 条）`, t);

t = performance.now();
const stats = buildStats(loaded, { weeks: 26 });
ms(`统计（${stats.totals.sets} 组）`, t);

t = performance.now();
const text = serializeBackup(buildBackupPayload({ sessions: loaded }));
ms(`备份序列化（${(text.length / 1024 / 1024).toFixed(1)}MB）`, t);

t = performance.now();
parseBackup(text);
ms('备份解析', t);

if (global.gc) global.gc();
console.log(`内存占用: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`);
