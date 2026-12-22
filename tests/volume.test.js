import test from 'node:test';
import assert from 'node:assert/strict';
import { setVolume, blockVolume, sessionVolume, sessionSetCount, formatVolume } from '../src/utils/volume.js';

test('setVolume 用次数乘重量', () => {
  assert.equal(setVolume({ reps: 10, weightKg: 50 }), 500);
  assert.equal(setVolume({ reps: 0, weightKg: 50 }), 0);
  assert.equal(setVolume({ reps: 12 }), 0);
  assert.equal(setVolume(null), 0);
  assert.equal(setVolume({ reps: 30, weightKg: 20, unit: 'sec' }), 0);
});

test('blockVolume 汇总所有组', () => {
  const block = {
    sets: [
      { reps: 5, weightKg: 100 },
      { reps: 5, weightKg: 100 },
      { reps: 8, weightKg: 80 }
    ]
  };
  assert.equal(blockVolume(block), 1640);
  assert.equal(blockVolume({ sets: [] }), 0);
});

test('sessionVolume 与 sessionSetCount 跨动作统计', () => {
  const session = {
    blocks: [
      { sets: [{ reps: 10, weightKg: 40 }, { reps: 10, weightKg: 40 }] },
      { sets: [{ reps: 12, weightKg: 20 }] }
    ]
  };
  assert.equal(sessionVolume(session), 1040);
  assert.equal(sessionSetCount(session), 3);
  assert.equal(sessionVolume({}), 0);
});

test('formatVolume 千分位取整', () => {
  assert.equal(formatVolume(1234.6), '1,235');
  assert.equal(formatVolume(0), '0');
});
