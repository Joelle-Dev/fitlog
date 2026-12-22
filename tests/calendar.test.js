import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WEEKDAY_LABELS,
  dateKey,
  sessionsByDay,
  monthTitle,
  shiftMonth,
  buildMonthCalendar,
  monthSummary
} from '../src/utils/calendar.js';

test('WEEKDAY_LABELS 从周一开始', () => {
  assert.deepEqual(WEEKDAY_LABELS, ['一', '二', '三', '四', '五', '六', '日']);
});

test('dateKey 使用本地日期', () => {
  assert.equal(dateKey(new Date(2026, 11, 22, 23, 30)), '2026-12-22');
  assert.equal(dateKey(new Date(2026, 0, 5, 0, 5)), '2026-01-05');
  assert.equal(dateKey('bad'), '');
});

test('sessionsByDay 按本地日期分组并按时间正序', () => {
  const sessions = [
    { id: 'b', startedAt: new Date(2026, 11, 22, 19, 0).toISOString() },
    { id: 'a', startedAt: new Date(2026, 11, 22, 9, 0).toISOString() },
    { id: 'c', startedAt: new Date(2026, 11, 18, 10, 0).toISOString() }
  ];
  const map = sessionsByDay(sessions);
  assert.equal(map.get('2026-12-22').length, 2);
  assert.deepEqual(map.get('2026-12-22').map((item) => item.id), ['a', 'b']);
  assert.equal(map.get('2026-12-18').length, 1);
});

test('monthTitle 与 shiftMonth 跨年', () => {
  assert.equal(monthTitle(2026, 11), '2026年12月');
  assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, month: 0 });
  assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, month: 11 });
});

test('buildMonthCalendar 生成周一对齐的 42 天网格', () => {
  const sessions = [
    {
      id: 's1',
      startedAt: new Date(2026, 11, 22, 10, 0).toISOString(),
      kind: 'pt',
      muscles: ['肩', '背'],
      blocks: [{ sets: [{ reps: 10, weightKg: 20 }] }]
    },
    {
      id: 's2',
      startedAt: new Date(2026, 11, 22, 18, 0).toISOString(),
      kind: 'solo',
      muscles: ['肩'],
      blocks: []
    }
  ];
  const days = buildMonthCalendar(2026, 11, sessions, new Date(2026, 11, 22, 12));
  assert.equal(days.length, 42);
  assert.equal(days[0].weekday, 1); // 2026-12-01 是周二，网格从 11-30 周一开始
  assert.equal(days[0].inMonth, false);
  assert.equal(days[0].key, '2026-11-30');
  assert.equal(days[1].key, '2026-12-01');
  assert.equal(days[1].inMonth, true);

  const target = days.find((day) => day.key === '2026-12-22');
  assert.equal(target.count, 2);
  assert.equal(target.isToday, true);
  assert.equal(target.volume, 200);
  assert.deepEqual(target.muscles, ['肩', '背']);
  assert.deepEqual(target.kinds, ['pt', 'solo']);

  const empty = days.find((day) => day.key === '2026-12-23');
  assert.equal(empty.count, 0);
  assert.equal(empty.isToday, false);
});

test('monthSummary 汇总当月训练天数、组数、时长与容量', () => {
  const sessions = [
    {
      startedAt: new Date(2026, 11, 1, 10, 0).toISOString(),
      durationMin: 60,
      blocks: [{ sets: [{ reps: 10, weightKg: 20 }, { reps: 8, weightKg: 30 }] }]
    },
    {
      startedAt: new Date(2026, 11, 1, 18, 0).toISOString(),
      durationMin: 30,
      blocks: [{ sets: [{ reps: 5, weightKg: 60 }] }]
    },
    {
      startedAt: new Date(2026, 10, 30, 10, 0).toISOString(),
      durationMin: 90,
      blocks: [{ sets: [{ reps: 10, weightKg: 100 }] }]
    }
  ];
  const summary = monthSummary(sessions, 2026, 11);
  assert.equal(summary.sessions, 2);
  assert.equal(summary.days, 1);
  assert.equal(summary.sets, 3);
  assert.equal(summary.minutes, 90);
  assert.equal(summary.volume, 740);
});
