// 把手机里的训练笔记整理成 fitlog 可导入的备份文件，并同步生成可读的课程文档。
//
//   node scripts/build-seed.mjs
//
// 数据在 build-seed-data.mjs（动作 / 器材 / 要点）与 build-seed-sessions.mjs（课程 / 模板）。
// 生成产物：
//   seeds/fitlog-notes-2026-12.fitlogbackup   + public/seeds/ 同名文件（App 首次启动自动载入）
//   notes/训练记录整理.md                        可读版课程文档（由 build-notes.mjs 生成）
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { normalizeExercise, normalizeEquipment } from '../src/utils/exercises.js';
import { makeSets, normalizeSession, normalizeSet } from '../src/utils/sessions.js';
import { normalizePlan } from '../src/utils/plans.js';
import { buildBackupPayload, serializeBackup } from '../src/lib/backupFormat.js';
import { COACH, EQUIPMENT, EXERCISES } from './build-seed-data.mjs';
import { nameKey } from '../src/lib/merge.js';
import { SESSIONS, TEMPLATES } from './build-seed-sessions.mjs';
import { buildNotes } from './build-notes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SEED_FILE_NAME = 'fitlog-notes-2026-12.fitlogbackup';

// EXTRA_FIELDS 只用于生成文档，不进备份文件
const EXTRA_FIELDS = [
  'group', 'originalName', 'targetMuscles', 'coachCues', 'regression', 'progression',
  'dosage', 'testCriteria', 'selfCheck', 'restSec', 'dict', 'origin'
];

export const equipment = EQUIPMENT.map(normalizeEquipment);
export const exercises = EXERCISES.map((input) => ({
  ...normalizeExercise({ ...input, cues: [...(input.coachCues || []), ...(input.cues || [])] }),
  ...Object.fromEntries(EXTRA_FIELDS.map((key) => [key, input[key]]))
}));
const exerciseById = new Map(exercises.map((item) => [item.id, item]));

const startedAtOf = (session, time = session.time) => {
  const [year, month, day] = session.date;
  const [hour, minute] = String(time).split(':').map(Number);
  return new Date(year, month, day, hour || 0, minute || 0).toISOString();
};

const timedSets = (seconds, count, restSec) =>
  Array.from({ length: count }, () => normalizeSet({ reps: seconds, unit: 'sec', restSec }));

export const sessions = [...SESSIONS].sort((a, b) => (a.date.join('-') < b.date.join('-') ? 1 : -1)).map((session) =>
  normalizeSession({
    id: session.id,
    startedAt: startedAtOf(session),
    durationMin: session.durationMin,
    kind: session.kind,
    muscles: session.muscles,
    notes: session.notes,
    blocks: session.groups.flatMap((group) =>
      group.items.map(([exerciseId, setCount = 0, reps = 0, setNote = '', unit = 'reps']) => {
        const exercise = exerciseById.get(exerciseId);
        const restSec = exercise?.restSec ?? 60;
        const sets =
          unit === 'sec'
            ? timedSets(reps, setCount, restSec)
            : setCount && reps
              ? makeSets(setCount, reps, 0, restSec).map((set, index) =>
                  index === 0 && setNote ? { ...set, note: setNote } : set
                )
              : [];
        return {
          exerciseId,
          name: exercise?.name || '',
          sets: unit === 'sec' && setNote && sets.length ? [{ ...sets[0], note: setNote }, ...sets.slice(1)] : sets
        };
      })
    )
  })
);

export const plans = TEMPLATES.map((template) =>
  normalizePlan({
    id: template.id,
    name: template.name,
    split: template.split,
    sourceSessionId: template.sourceSessionId,
    blocks: template.blocks.map(([exerciseId, targetSets, targetReps, note = '']) => ({
      exerciseId,
      name: exerciseById.get(exerciseId)?.name || '',
      targetSets,
      targetReps,
      targetWeightKg: 0,
      note
    }))
  })
);

export const payload = buildBackupPayload({ sessions, exercises, equipment, plans });

// 检查：要点格式「类别：内容」、长度限制、每节课用到的动作都在动作库里
export function validateSeed() {
  const problems = [];
  const ids = new Set(exercises.map((item) => item.id));
  const names = new Map();
  for (const item of exercises) {
    const key = nameKey(item.name);
    if (names.has(key)) problems.push(`动作名重复：${item.name} 与 ${names.get(key)}`);
    names.set(key, item.name);
  }
  const gearNames = new Map();
  for (const item of equipment) {
    const key = nameKey(item.name);
    if (gearNames.has(key)) problems.push(`器材名重复：${item.name} 与 ${gearNames.get(key)}`);
    gearNames.set(key, item.name);
  }
  for (const item of exercises) {
    if (!item.name) problems.push(`${item.id} 缺少名称`);
    if (!item.targetMuscles) problems.push(`${item.name} 缺少目标肌群`);
    if (!item.selfCheck && !item.dict) problems.push(`${item.name} 缺少自检`);
    if (!item.note) problems.push(`${item.name} 缺少动作说明`);
    if (!item.dosage && !item.testCriteria) problems.push(`${item.name} 缺少建议组次`);
    const coachCues = item.cues.filter((cue) => cue.source === COACH);
    const extraCues = item.cues.filter((cue) => cue.source !== COACH);
    if (!coachCues.length && !extraCues.length) problems.push(`${item.name} 没有要点`);
    if (coachCues.length !== (item.coachCues || []).length) {
      problems.push(`${item.name} 的教练要点条数对不上`);
    }
    if (extraCues.some((cue) => cue.source !== '补充')) {
      problems.push(`${item.name} 有要点既不是教练原话也不是补充`);
    }
    for (const cue of extraCues) {
      const kind = cue.text.split('：')[0];
      if (!cue.text.includes('：') || !['姿势', '发力', '呼吸', '感觉', '易错点', '原理'].includes(kind)) {
        problems.push(`${item.name} 的补充要点缺少「类别：」前缀：${cue.text}`);
      }
      if (cue.text.length > 60) problems.push(`${item.name} 的要点偏长（${cue.text.length} 字）：${cue.text}`);
    }
    for (const cue of coachCues) {
      if (cue.text.length > 60) problems.push(`${item.name} 的教练要点偏长：${cue.text}`);
    }
  }
  for (const session of sessions) {
    for (const block of session.blocks) {
      if (!ids.has(block.exerciseId)) problems.push(`${session.id} 引用了不存在的动作 ${block.exerciseId}`);
    }
    if (session.notes.length > 1000) problems.push(`${session.id} 课后小结超过 1000 字`);
  }
  for (const plan of plans) {
    for (const block of plan.blocks) {
      if (!ids.has(block.exerciseId)) problems.push(`${plan.id} 引用了不存在的动作 ${block.exerciseId}`);
    }
  }
  return problems;
}

// 内容指纹：忽略每次生成都会变的 id / 时间戳，只看真正的内容
const fingerprint = (value) =>
  JSON.stringify(value, (key, item) =>
    ['exportedAt', 'createdAt', 'updatedAt', 'id'].includes(key) ? undefined : item
  );

export function writeSeed() {
  const text = serializeBackup(payload);
  const outDir = join(root, 'seeds');
  mkdirSync(outDir, { recursive: true });
  const outFile = join(outDir, SEED_FILE_NAME);
  const previous = existsSync(outFile) ? readFileSync(outFile, 'utf8') : '';
  let changed = false;
  try {
    changed = fingerprint(JSON.parse(previous)) !== fingerprint(payload);
  } catch (err) {
    changed = Boolean(previous);
  }
  writeFileSync(outFile, text);

  // 同步一份到 public/seeds，App 首次启动会自动读取（见 src/lib/seed.js）
  const publicDir = join(root, 'public', 'seeds');
  mkdirSync(publicDir, { recursive: true });
  writeFileSync(join(publicDir, SEED_FILE_NAME), text);

  const notesDir = join(root, 'notes');
  mkdirSync(notesDir, { recursive: true });
  const notesFile = join(notesDir, '训练记录整理.md');
  writeFileSync(notesFile, buildNotes({ equipment, exercises, sessions, plans, COACH }));

  return { outFile, notesFile, payload, changed };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const problems = validateSeed();
  if (problems.length) {
    console.error('种子数据有问题：');
    for (const problem of problems) console.error(' -', problem);
    process.exit(1);
  }
  const { outFile, notesFile, changed } = writeSeed();
  console.log(`已生成 ${outFile}（并同步到 public/seeds/）`);
  console.log(`已生成 ${notesFile}`);
  console.log(payload.counts);
  if (changed) {
    console.log('⚠ 预置内容有变化：记得把 src/lib/seed.js 的 SEED_VERSION 加一，老设备才会同步到新版');
  }
}
