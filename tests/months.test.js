import test from 'node:test';
import assert from 'node:assert/strict';
import {
  monthKey,
  monthLabel,
  weekStart,
  weekKey,
  addDays,
  lastWeekKeys,
  lastMonthKeys,
  groupByMonth,
  daysAgo,
  daysAgoLabel
} from '../src/utils/months.js';

test('monthKey 与 monthLabel', () => {
  assert.equal(monthKey(new Date(2026, 0, 15)), '2026-01');
  assert.equal(monthLabel('2026-01'), '2026年1月');
  assert.equal(monthKey('bad'), '');
});

test('weekStart 以周一开始', () => {
  const sunday = new Date(2026, 0, 4); // 2026-01-04 是周日
  const start = weekStart(sunday);
  assert.equal(start.getDay(), 1);
  assert.equal(start.getDate(), 29); // 上周一 2025-12-29
  assert.equal(weekKey(sunday), weekKey(new Date(2026, 0, 3))); // 同一周（周六）
});

test('addDays 与 lastWeekKeys', () => {
  const date = new Date(2026, 0, 5);
  assert.equal(addDays(date, 7).getDate(), 12);
  const keys = lastWeekKeys(3, date);
  assert.equal(keys.length, 3);
  assert.equal(new Set(keys).size, 3);
  assert.equal(keys[2], weekKey(date));
});

test('lastMonthKeys 连续递增', () => {
  const keys = lastMonthKeys(3, new Date(2026, 2, 10));
  assert.deepEqual(keys, ['2026-01', '2026-02', '2026-03']);
});

test('groupByMonth 倒序分组', () => {
  const items = [
    { at: '2026-01-02T10:00:00.000Z' },
    { at: '2026-02-02T10:00:00.000Z' },
    { at: '2026-01-20T10:00:00.000Z' }
  ];
  const groups = groupByMonth(items, (item) => item.at);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].key, '2026-02');
  assert.equal(groups[1].items.length, 2);
});

test('daysAgo 与 daysAgoLabel', () => {
  const now = new Date(2026, 0, 10, 12);
  assert.equal(daysAgo(new Date(2026, 0, 10, 8), now), 0);
  assert.equal(daysAgo(new Date(2026, 0, 9), now), 1);
  assert.equal(daysAgoLabel(new Date(2026, 0, 10), now), '今天');
  assert.equal(daysAgoLabel(new Date(2026, 0, 9), now), '昨天');
  assert.equal(daysAgoLabel(new Date(2026, 0, 4), now), '6天前');
  assert.equal(daysAgoLabel(new Date(2025, 11, 20), now), '3周前');
  assert.equal(daysAgoLabel(new Date(2025, 9, 1), now), '3个月前');
});
