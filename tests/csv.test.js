import test from 'node:test';
import assert from 'node:assert/strict';
import {
  csvEscape,
  toCsv,
  buildSessionsCsv,
  buildSetsCsv,
  CSV_BOM
} from '../src/utils/csv.js';

test('csvEscape 处理逗号、引号与换行', () => {
  assert.equal(csvEscape('深蹲'), '深蹲');
  assert.equal(csvEscape('a,b'), '"a,b"');
  assert.equal(csvEscape('say "hi"'), '"say ""hi"""');
  assert.equal(csvEscape('line\nbreak'), '"line\nbreak"');
  assert.equal(csvEscape(null), '');
});

test('toCsv 按行拼接', () => {
  assert.equal(toCsv([['a', 'b'], ['c', 'd']]), 'a,b\r\nc,d');
});

const sessions = [
  {
    id: 's1',
    startedAt: '2026-01-01T10:00:00.000Z',
    kind: 'pt',
    coach: '王教练',
    muscles: ['腿'],
    durationMin: 60,
    rpe: 8,
    notes: '状态不错\n下次加量',
    blocks: [
      {
        name: '杠铃深蹲',
        sets: [
          { reps: 5, weightKg: 60, restSec: 90, note: '' },
          { reps: 5, weightKg: 80, restSec: 120, note: '稳' }
        ]
      }
    ]
  }
];

test('buildSessionsCsv 带 BOM 与表头', () => {
  const csv = buildSessionsCsv(sessions);
  assert.ok(csv.startsWith(CSV_BOM));
  const lines = csv.slice(CSV_BOM.length).split('\r\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].includes('训练时间'));
  assert.ok(lines[1].includes('s1'));
  assert.ok(lines[1].includes('状态不错'));
  assert.ok(lines[1].includes('下次加量'));
});

test('buildSetsCsv 每组一行', () => {
  const csv = buildSetsCsv(sessions);
  const lines = csv.slice(CSV_BOM.length).split('\r\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[1].includes('杠铃深蹲'));
  assert.ok(lines[2].includes('稳'));
});
