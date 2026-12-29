import test from 'node:test';
import assert from 'node:assert/strict';
import { useCalendarMonth } from '../src/composables/useCalendarMonth.js';

const today = new Date();
const iso = (date) => new Date(date).toISOString();

test('useCalendarMonth：按日期选中课程并生成当天概览', () => {
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const sessions = [
    {
      id: 's1',
      startedAt: iso(today),
      durationMin: 60,
      blocks: [{ id: 'b1', exerciseId: 'ex1', name: '深蹲', sets: [{ id: 'set1', reps: 10, weightKg: 50, unit: 'reps' }] }]
    }
  ];
  const cal = useCalendarMonth(() => sessions);
  cal.selectDate(key);
  assert.equal(cal.selectedKey.value, key);
  assert.equal(cal.selectedSessions.value.length, 1);
  assert.match(cal.selectedSummary.value, /1 次训练/);
  assert.match(cal.selectedSummary.value, /容量 500 kg/);
  assert.equal(cal.selectedIsToday.value, true);
});

test('useCalendarMonth：月份切换与回到今天', () => {
  const cal = useCalendarMonth(() => []);
  cal.selectDate('2026-01-15');
  assert.equal(cal.year.value, 2026);
  assert.equal(cal.month.value, 0);
  cal.stepMonth(1);
  assert.equal(cal.month.value, 1);
  cal.goToday();
  assert.equal(cal.year.value, today.getFullYear());
  assert.equal(cal.month.value, today.getMonth());
});
