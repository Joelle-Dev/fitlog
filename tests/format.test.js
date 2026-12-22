import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDate,
  formatDateShort,
  formatTime,
  formatWeekday,
  formatDuration,
  formatNumber,
  dateToInputValue,
  timeToInputValue,
  combineDateTime,
  formatCompact
} from '../src/utils/format.js';

test('日期时间格式化', () => {
  const date = new Date(2026, 0, 5, 9, 8);
  assert.equal(formatDate(date), '2026年01月05日');
  assert.equal(formatDateShort(date), '01/05');
  assert.equal(formatTime(date), '09:08');
  assert.equal(formatWeekday(date), '周一');
  assert.equal(formatDate('bad'), '');
});

test('formatDuration', () => {
  assert.equal(formatDuration(45), '45分钟');
  assert.equal(formatDuration(60), '1小时');
  assert.equal(formatDuration(95), '1小时35分');
});

test('formatNumber 千分位', () => {
  assert.equal(formatNumber(12345), '12,345');
});

test('输入值与 ISO 互转', () => {
  const date = new Date(2026, 0, 5, 9, 8);
  assert.equal(dateToInputValue(date), '2026-01-05');
  assert.equal(timeToInputValue(date), '09:08');
  const iso = combineDateTime('2026-01-05', '09:08');
  assert.equal(new Date(iso).getHours(), 9);
  assert.equal(new Date(iso).getDate(), 5);
});

test('formatCompact 大数缩写', () => {
  assert.equal(formatCompact(0), '0');
  assert.equal(formatCompact(9999), '9,999');
  assert.equal(formatCompact(12345), '1.2万');
  assert.equal(formatCompact(10000), '1万');
  assert.equal(formatCompact(123456789), '1.2亿');
});
