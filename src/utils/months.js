import { pad2, toValidDate } from './format.js';

export function monthKey(value) {
  const date = toValidDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function monthLabel(key) {
  const [year, month] = String(key).split('-');
  if (!year || !month) return String(key);
  return `${year}年${Number(month)}月`;
}

export function weekStart(value) {
  const date = toValidDate(value) || new Date();
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = start.getDay();
  const diff = day === 0 ? 6 : day - 1; // 周一为一周开始
  start.setDate(start.getDate() - diff);
  return start;
}

export function weekKey(value) {
  const start = weekStart(value);
  return `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`;
}

export function addDays(value, days) {
  const date = toValidDate(value) || new Date();
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function lastWeekKeys(count, now = new Date()) {
  const anchor = weekStart(now);
  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    keys.push(weekKey(addDays(anchor, -7 * i)));
  }
  return keys;
}

export function lastMonthKeys(count, now = new Date()) {
  const keys = [];
  const base = toValidDate(now) || new Date();
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(base.getFullYear(), base.getMonth() - i, 1);
    keys.push(monthKey(date));
  }
  return keys;
}

export function groupByMonth(items, getDate) {
  const groups = new Map();
  for (const item of items) {
    const key = monthKey(getDate(item));
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, list]) => ({ key, label: monthLabel(key), items: list }));
}

export function daysAgo(value, now = new Date()) {
  const date = toValidDate(value);
  if (!date) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((today - target) / 86400000);
}

export function daysAgoLabel(value, now = new Date()) {
  const diff = daysAgo(value, now);
  if (diff == null) return '';
  if (diff <= 0) return '今天';
  if (diff === 1) return '昨天';
  if (diff < 7) return `${diff}天前`;
  if (diff < 30) return `${Math.floor(diff / 7)}周前`;
  return `${Math.floor(diff / 30)}个月前`;
}
