import { pad2, toValidDate } from './format.js';
import { sessionSetCount, sessionVolume } from './volume.js';

export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

export function dateKey(value) {
  const date = toValidDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function sessionsByDay(sessions = []) {
  const map = new Map();
  for (const session of sessions) {
    const key = dateKey(session.startedAt);
    if (!key) continue;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(session);
  }
  for (const list of map.values()) {
    list.sort((a, b) => (a.startedAt > b.startedAt ? 1 : -1));
  }
  return map;
}

export function monthTitle(year, month) {
  return `${year}年${month + 1}月`;
}

export function shiftMonth(year, month, delta) {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function buildMonthCalendar(year, month, sessions = [], today = new Date()) {
  const byDay = sessionsByDay(sessions);
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  const todayKey = dateKey(today);
  const days = [];

  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = dateKey(date);
    const items = byDay.get(key) || [];
    days.push({
      key,
      year: date.getFullYear(),
      month: date.getMonth(),
      day: date.getDate(),
      weekday: date.getDay(),
      inMonth: date.getMonth() === month,
      isToday: key === todayKey,
      sessions: items,
      count: items.length,
      kinds: [...new Set(items.map((session) => session.kind))],
      muscles: [...new Set(items.flatMap((session) => session.muscles || []))],
      volume: items.reduce((sum, session) => sum + sessionVolume(session), 0)
    });
  }

  return days;
}

export function monthSummary(sessions = [], year, month) {
  const items = sessions.filter((session) => {
    const date = toValidDate(session.startedAt);
    return date && date.getFullYear() === year && date.getMonth() === month;
  });
  return {
    sessions: items.length,
    days: new Set(items.map((session) => dateKey(session.startedAt))).size,
    sets: items.reduce((sum, session) => sum + sessionSetCount(session), 0),
    minutes: items.reduce((sum, session) => sum + (Number(session.durationMin) || 0), 0),
    volume: items.reduce((sum, session) => sum + sessionVolume(session), 0)
  };
}
