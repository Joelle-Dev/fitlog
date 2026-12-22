import { weekKey, monthKey, lastWeekKeys, lastMonthKeys } from '../utils/months.js';
import { sessionVolume, sessionSetCount } from '../utils/volume.js';

export function buildStats(sessions = [], { weeks = 12, months = 6, now = new Date(), exercises = [] } = {}) {
  const sorted = [...sessions].sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1));
  const exerciseMuscle = new Map((exercises || []).map((item) => [item.id, item.muscle]));

  const weekKeys = lastWeekKeys(weeks, now);
  const weekBuckets = new Map(weekKeys.map((key) => [key, { count: 0, volume: 0, minutes: 0 }]));
  const monthKeys = lastMonthKeys(months, now);
  const monthBuckets = new Map(monthKeys.map((key) => [key, { count: 0, volume: 0, minutes: 0 }]));

  const muscle = new Map();
  const rpeTrend = [];
  let totalVolume = 0;
  let totalMinutes = 0;
  let ptCount = 0;
  let soloCount = 0;
  let testCount = 0;

  for (const session of sorted) {
    const volume = sessionVolume(session);
    const minutes = Number(session.durationMin) || 0;
    totalVolume += volume;
    totalMinutes += minutes;
    if (session.kind === 'solo') soloCount += 1;
    else if (session.kind === 'test') testCount += 1;
    else ptCount += 1;

    const wk = weekKey(session.startedAt);
    if (weekBuckets.has(wk)) {
      const bucket = weekBuckets.get(wk);
      bucket.count += 1;
      bucket.volume += volume;
      bucket.minutes += minutes;
    }

    const mk = monthKey(session.startedAt);
    if (monthBuckets.has(mk)) {
      const bucket = monthBuckets.get(mk);
      bucket.count += 1;
      bucket.volume += volume;
      bucket.minutes += minutes;
    }

    for (const block of session.blocks || []) {
      const setCount = (block.sets || []).length;
      if (!setCount) continue;
      const name =
        exerciseMuscle.get(block.exerciseId) ||
        session.muscles?.[0] ||
        '未标记';
      muscle.set(name, (muscle.get(name) || 0) + setCount);
    }

    if (session.rpe != null) {
      rpeTrend.push({ date: session.startedAt, rpe: session.rpe });
    }
  }

  return {
    totals: {
      sessions: sorted.length,
      volume: totalVolume,
      minutes: totalMinutes,
      sets: sorted.reduce((sum, session) => sum + sessionSetCount(session), 0),
      ptCount,
      soloCount,
      testCount
    },
    weekly: {
      labels: weekKeys.map((key) => key.slice(5).replace('-', '/')),
      counts: weekKeys.map((key) => weekBuckets.get(key).count),
      volumes: weekKeys.map((key) => Math.round(weekBuckets.get(key).volume)),
      minutes: weekKeys.map((key) => weekBuckets.get(key).minutes)
    },
    monthly: {
      labels: monthKeys.map((key) => key.slice(5).replace('-', '/')),
      counts: monthKeys.map((key) => monthBuckets.get(key).count),
      volumes: monthKeys.map((key) => Math.round(monthBuckets.get(key).volume))
    },
    muscle: [...muscle.entries()]
      .map(([name, sets]) => ({ name, sets }))
      .sort((a, b) => b.sets - a.sets),
    rpeTrend: rpeTrend.slice(-20)
  };
}

export function streakWeeks(sessions = [], now = new Date()) {
  const active = new Set(sessions.map((session) => weekKey(session.startedAt)));
  let streak = 0;
  const anchor = new Date(now);
  for (let i = 0; i < 52; i += 1) {
    const key = weekKey(anchor);
    if (active.has(key)) {
      streak += 1;
      anchor.setDate(anchor.getDate() - 7);
    } else if (i === 0) {
      // 本周还没练，从上周接着数。
      anchor.setDate(anchor.getDate() - 7);
    } else {
      break;
    }
  }
  return streak;
}
