import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStats, streakWeeks } from '../src/lib/stats.js';

function session(id, date, muscles, sets = 2, rpe = null) {
  return {
    id,
    startedAt: date.toISOString(),
    durationMin: 60,
    kind: 'pt',
    muscles,
    rpe,
    blocks: [
      {
        exerciseId: 'ex1',
        sets: Array.from({ length: sets }, () => ({ reps: 10, weightKg: 50 }))
      }
    ]
  };
}

const now = new Date(2026, 0, 14, 20); // 周三
const sessions = [
  session('a', new Date(2026, 0, 13), ['腿'], 2, 7),
  session('b', new Date(2026, 0, 7), ['胸'], 3, 8),
  session('c', new Date(2025, 11, 30), ['背'], 2, null)
];

const exercises = [{ id: 'ex1', muscle: '腿' }];

test('buildStats 汇总与周月分布', () => {
  const stats = buildStats(sessions, { weeks: 4, months: 3, now, exercises });
  assert.equal(stats.totals.sessions, 3);
  assert.equal(stats.totals.volume, 50 * 10 * 7);
  assert.equal(stats.totals.ptCount, 3);
  assert.equal(stats.weekly.counts.length, 4);
  assert.equal(stats.weekly.counts.reduce((a, b) => a + b, 0), 3);
  assert.equal(stats.monthly.counts.reduce((a, b) => a + b, 0), 3);
});

test('buildStats 区分体测与私教课', () => {
  const stats = buildStats(
    [
      { ...session('a', new Date(2026, 0, 13), ['腿']), kind: 'pt' },
      { ...session('b', new Date(2026, 0, 12), ['腿']), kind: 'solo' },
      { ...session('c', new Date(2026, 0, 11), ['腿']), kind: 'test' }
    ],
    { weeks: 4, now, exercises }
  );
  assert.equal(stats.totals.ptCount, 1);
  assert.equal(stats.totals.soloCount, 1);
  assert.equal(stats.totals.testCount, 1);
});

test('buildStats 肌群分布按动作肌群', () => {
  const stats = buildStats(sessions, { weeks: 4, now, exercises });
  assert.deepEqual(stats.muscle, [{ name: '腿', sets: 7 }]);
});

test('buildStats RPE 趋势', () => {
  const stats = buildStats(sessions, { weeks: 4, now, exercises });
  assert.equal(stats.rpeTrend.length, 2);
  assert.deepEqual(stats.rpeTrend.map((item) => item.rpe), [8, 7]); // 按时间升序
});

test('streakWeeks 连续周数', () => {
  // 本周（1/12-1/18）练过、上周（1/5-1/11）练过、再上周（12/29-1/4）练过
  assert.equal(streakWeeks(sessions, now), 3);
  assert.equal(streakWeeks([sessions[1]], now), 1);
  assert.equal(streakWeeks([], now), 0);
});
