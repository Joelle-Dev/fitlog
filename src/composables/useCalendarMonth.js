import { computed, ref } from 'vue';
import { dateKey, sessionsByDay, monthTitle, shiftMonth, monthSummary } from '../utils/calendar.js';
import { formatWeekday, formatDuration } from '../utils/format.js';
import { sessionSetCount, sessionVolume, formatVolume } from '../utils/volume.js';

export function useCalendarMonth(getSessions, { emptySummary = '还没有训练记录' } = {}) {
  const now = new Date();
  const year = ref(now.getFullYear());
  const month = ref(now.getMonth());
  const selectedKey = ref(dateKey(now));

  const sessions = computed(() => getSessions?.() || []);
  const byDay = computed(() => sessionsByDay([...sessions.value]));
  const summary = computed(() => monthSummary(sessions.value, year.value, month.value));
  const selectedSessions = computed(() => byDay.value.get(selectedKey.value) || []);

  const selectedDate = computed(() => {
    const [y, m, d] = String(selectedKey.value).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  });

  const selectedLabel = computed(() => {
    const date = selectedDate.value;
    return `${date.getMonth() + 1}月${date.getDate()}日 · ${formatWeekday(date)}`;
  });

  const selectedIsToday = computed(() => selectedKey.value === dateKey(new Date()));

  const selectedSummary = computed(() => {
    const items = selectedSessions.value;
    if (!items.length) return '';
    const sets = items.reduce((sum, session) => sum + sessionSetCount(session), 0);
    const volume = items.reduce((sum, session) => sum + sessionVolume(session), 0);
    const minutes = items.reduce((sum, session) => sum + (Number(session.durationMin) || 0), 0);
    const parts = [`${items.length} 次训练`];
    if (sets) parts.push(`${sets} 组`);
    if (volume > 0) parts.push(`容量 ${formatVolume(volume)} kg`);
    if (minutes) parts.push(formatDuration(minutes));
    return parts.join(' · ');
  });

  const isCurrentMonth = computed(() => {
    const today = new Date();
    return year.value === today.getFullYear() && month.value === today.getMonth();
  });

  const monthTitleText = computed(() => monthTitle(year.value, month.value));
  const monthSubText = computed(() =>
    summary.value.sessions
      ? `练了 ${summary.value.days} 天 · ${summary.value.sessions} 次`
      : emptySummary
  );

  function defaultSelectedKey(y, m) {
    const today = new Date();
    const todayKey = dateKey(today);
    const items = sessions.value.filter((session) => {
      const date = new Date(session.startedAt);
      return date.getFullYear() === y && date.getMonth() === m;
    });
    if (
      y === today.getFullYear() &&
      m === today.getMonth() &&
      items.some((session) => dateKey(session.startedAt) === todayKey)
    ) {
      return todayKey;
    }
    if (items.length) {
      const latest = items.reduce((best, session) => (session.startedAt > best.startedAt ? session : best));
      return dateKey(latest.startedAt);
    }
    if (y === today.getFullYear() && m === today.getMonth()) return todayKey;
    return dateKey(new Date(y, m, 1));
  }

  function applyMonth(nextYear, nextMonth, preferredKey = '') {
    year.value = nextYear;
    month.value = nextMonth;
    selectedKey.value = preferredKey || defaultSelectedKey(nextYear, nextMonth);
  }

  function stepMonth(delta) {
    const next = shiftMonth(year.value, month.value, delta);
    applyMonth(next.year, next.month);
  }

  function goToday() {
    const today = new Date();
    applyMonth(today.getFullYear(), today.getMonth(), dateKey(today));
  }

  function selectDay(day) {
    if (!day.inMonth) {
      year.value = day.year;
      month.value = day.month;
    }
    selectedKey.value = day.key;
  }

  function selectDate(value) {
    const date = value instanceof Date ? value : new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return;
    applyMonth(date.getFullYear(), date.getMonth(), dateKey(date));
  }

  return {
    year,
    month,
    selectedKey,
    sessions,
    summary,
    selectedSessions,
    selectedLabel,
    selectedSummary,
    selectedIsToday,
    isCurrentMonth,
    monthTitleText,
    monthSubText,
    defaultSelectedKey,
    applyMonth,
    stepMonth,
    goToday,
    selectDay,
    selectDate
  };
}
