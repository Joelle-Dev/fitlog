import test from 'node:test';
import assert from 'node:assert/strict';
import {
  est1RM,
  sessionExerciseEntries,
  sessionPrExercises,
  bestSetOf,
  planVolume
} from '../src/utils/progression.js';

test('est1RM Epley 公式', () => {
  assert.equal(est1RM(100, 1), 100);
  assert.equal(est1RM(100, 5), 100 * (1 + 5 / 30));
  assert.equal(est1RM(0, 5), 0);
  assert.equal(est1RM(100, 0), 0);
});

const sessions = [
  {
    id: 's1',
    startedAt: '2026-01-01T10:00:00.000Z',
    blocks: [
      {
        exerciseId: 'ex-squat',
        sets: [
          { reps: 5, weightKg: 60 },
          { reps: 5, weightKg: 80 }
        ]
      },
      { exerciseId: 'ex-bench', sets: [{ reps: 8, weightKg: 40 }] }
    ]
  },
  {
    id: 's2',
    startedAt: '2026-01-08T10:00:00.000Z',
    blocks: [
      {
        exerciseId: 'ex-squat',
        sets: [{ reps: 3, weightKg: 90 }]
      }
    ]
  }
];

test('sessionExerciseEntries 按时间排序并算最佳组', () => {
  const entries = sessionExerciseEntries(sessions, 'ex-squat');
  assert.equal(entries.length, 2);
  assert.equal(entries[0].sessionId, 's1');
  assert.equal(entries[0].bestWeight, 80);
  assert.equal(entries[0].sets, 2);
  assert.equal(entries[0].volume, 5 * 60 + 5 * 80);
  assert.equal(entries[1].bestWeight, 90);
});

test('bestSetOf 取估算 1RM 最高的一次', () => {
  const best = bestSetOf(sessions, 'ex-squat');
  assert.equal(best.sessionId, 's2');
  assert.ok(best.est1RM > 90);
  assert.equal(bestSetOf(sessions, 'nope'), null);
});

test('sessionPrExercises 只在超过历史最佳时标 PR', () => {
  assert.equal(sessionPrExercises(sessions, 's1').size, 0);
  assert.deepEqual([...sessionPrExercises(sessions, 's2')], ['ex-squat']);
  const withThird = [
    ...sessions,
    {
      id: 's3',
      startedAt: '2026-01-15T10:00:00.000Z',
      blocks: [
        { exerciseId: 'ex-squat', sets: [{ reps: 3, weightKg: 85 }] },
        { exerciseId: 'ex-bench', sets: [{ reps: 8, weightKg: 45 }] }
      ]
    }
  ];
  assert.deepEqual([...sessionPrExercises(withThird, 's3')], ['ex-bench']);
  assert.equal(sessionPrExercises(sessions, 'missing').size, 0);
});

test('planVolume 按目标组次重估算', () => {
  const plan = {
    blocks: [
      { targetSets: 3, targetReps: 10, targetWeightKg: 50 },
      { targetSets: 4, targetReps: 8, targetWeightKg: 0 }
    ]
  };
  assert.equal(planVolume(plan), 1500);
});
