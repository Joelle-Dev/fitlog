import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import 'fake-indexeddb/auto';
import { parseBackup } from '../src/lib/backupFormat.js';
import { sessionSetCount, sessionVolume } from '../src/utils/volume.js';
import { seedIfEmpty } from '../src/lib/seed.js';
import { countOf } from '../src/lib/db.js';

globalThis.localStorage = {
  store: {},
  getItem(key) {
    return Object.prototype.hasOwnProperty.call(this.store, key) ? this.store[key] : null;
  },
  setItem(key, value) {
    this.store[key] = String(value);
  },
  removeItem(key) {
    delete this.store[key];
  }
};

const text = readFileSync(
  new URL('../seeds/fitlog-notes-2026-12.fitlogbackup', import.meta.url),
  'utf8'
);

test('种子备份可被解析且数量正确', () => {
  const parsed = parseBackup(text);
  assert.equal(parsed.sessions.length, 3);
  assert.equal(parsed.exercises.length, 20);
  assert.equal(parsed.equipment.length, 10);
  const equipmentIds = new Set(parsed.equipment.map((item) => item.id));
  for (const exercise of parsed.exercises) {
    for (const id of exercise.equipmentIds) assert.ok(equipmentIds.has(id), `缺少器材 ${id}`);
  }
});

test('12.21 以要点为主，不记组次', () => {
  const parsed = parseBackup(text);
  const session = parsed.sessions.find((item) => item.id === 's-20261221');
  assert.equal(session.blocks.length, 6);
  assert.equal(sessionSetCount(session), 0);
  assert.equal(session.kind, 'pt');
  const rdl = parsed.exercises.find((item) => item.id === 'ex-kickstand-rdl');
  assert.equal(rdl.cues.length, 2);
  assert.equal(rdl.muscle, '臀');
});

test('12.18 组次与计时动作', () => {
  const parsed = parseBackup(text);
  const session = parsed.sessions.find((item) => item.id === 's-20261218');
  const dumbbell = session.blocks.find((block) => block.exerciseId === 'ex-dumbbell');
  assert.equal(dumbbell.sets.length, 3);
  assert.equal(dumbbell.sets[0].reps, 20);
  const rope = session.blocks.find((block) => block.exerciseId === 'ex-battle-rope');
  assert.equal(rope.name, '战绳波浪');
  assert.equal(rope.sets.length, 2);
  assert.equal(rope.sets[0].unit, 'sec');
  assert.equal(rope.sets[0].reps, 30);
  const ropeExercise = parsed.exercises.find((item) => item.id === 'ex-battle-rope');
  assert.equal(ropeExercise.name, '战绳波浪');
  assert.equal(ropeExercise.cues.length, 3);
  assert.ok(ropeExercise.cues.every((cue) => cue.source === '补充'));
  // 12.18 七个动作都有要点
  for (const block of session.blocks) {
    const exercise = parsed.exercises.find((item) => item.id === block.exerciseId);
    assert.ok(exercise.cues.length > 0, `${block.name} 缺少要点`);
  }
  assert.equal(sessionVolume(session), 0);
  assert.equal(sessionSetCount(session), 3 + 2 + 2 + 2 + 2 + 2 + 2 + 2);
});

test('通用要点写入肩胛后缩与双手举棍', () => {
  const parsed = parseBackup(text);
  const session = parsed.sessions.find((item) => item.id === 's-20261218');
  const stick = parsed.exercises.find((item) => item.id === 'ex-stick');
  assert.equal(stick.name, '双手举棍（体操棍）');
  assert.equal(stick.cues.length, 9);
  assert.ok(stick.cues.some((cue) => cue.text.includes('膝盖微屈不绷直')));
  assert.ok(stick.cues.some((cue) => cue.text.includes('缓慢上举')));
  const stickBlock = session.blocks.find((block) => block.exerciseId === 'ex-stick');
  assert.equal(stickBlock.name, '双手举棍（体操棍）');

  const goalpost = parsed.exercises.find((item) => item.id === 'ex-goalpost-retraction');
  assert.equal(goalpost.cues.length, 9);
  assert.ok(goalpost.cues.some((cue) => cue.text.includes('肩胛骨向中间挤')));
  assert.ok(goalpost.cues.some((cue) => cue.text.includes('发力时呼气')));
  assert.ok(goalpost.cues.every((cue) => cue.source === '补充'));
});

test('12.15 为体能测试类型', () => {
  const parsed = parseBackup(text);
  const session = parsed.sessions.find((item) => item.id === 's-20261215');
  assert.equal(session.kind, 'test');
  assert.equal(session.blocks.length, 6);
  assert.equal(sessionSetCount(session), 0);
});

const fetchImpl = async () => ({ ok: true, status: 200, text: async () => text });
const baseUri = 'http://localhost/fitlog/';
const failFetch = async () => {
  throw new Error('不该再请求');
};

test('首次启动自动载入预置记录', async () => {
  const first = await seedIfEmpty({ fetchImpl, baseUri });
  assert.equal(first.seeded, true);
  assert.deepEqual(first.counts, { sessions: 3, exercises: 20, equipment: 10, plans: 0 });
  assert.equal(await countOf('sessions'), 3);
  assert.equal(await countOf('exercises'), 20);
  assert.equal(await countOf('equipment'), 10);
});

test('再次启动不重复写', async () => {
  const again = await seedIfEmpty({ fetchImpl: failFetch, baseUri });
  assert.equal(again.seeded, false);
  assert.equal(again.reason, 'done');
  assert.equal(await countOf('sessions'), 3);
});

test('已有数据时不覆盖', async () => {
  localStorage.store = {};
  const result = await seedIfEmpty({ fetchImpl: failFetch, baseUri });
  assert.equal(result.seeded, false);
  assert.equal(result.reason, 'has-data');
  assert.equal(await countOf('sessions'), 3);
});
