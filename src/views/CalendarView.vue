<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MonthCalendar from '../components/MonthCalendar.vue';
import CatMascot from '../components/CatMascot.vue';
import SessionCard from '../components/SessionCard.vue';
import { useSessions } from '../composables/useSessions.js';
import { useExercises } from '../composables/useExercises.js';
import {
  dateKey,
  sessionsByDay,
  monthTitle,
  shiftMonth,
  monthSummary
} from '../utils/calendar.js';
import { formatWeekday, formatCompact, formatDuration } from '../utils/format.js';
import { sessionSetCount, sessionVolume, formatVolume } from '../utils/volume.js';

const route = useRoute();
const router = useRouter();
const { sessions, ensure } = useSessions();
const { exercises, ensure: ensureExercises } = useExercises();

const ready = ref(false);
const now = new Date();
const year = ref(now.getFullYear());
const month = ref(now.getMonth());
const selectedKey = ref(dateKey(now));

const byDay = computed(() => sessionsByDay([...sessions]));

const exerciseMuscles = computed(() =>
  Object.fromEntries(exercises.map((exercise) => [exercise.id, exercise.muscle]))
);

const summary = computed(() => monthSummary(sessions, year.value, month.value));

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

function monthSessionsOf(y, m) {
  return sessions.filter((session) => {
    const date = new Date(session.startedAt);
    return date.getFullYear() === y && date.getMonth() === m;
  });
}

function defaultSelectedKey(y, m) {
  const today = new Date();
  const todayKey = dateKey(today);
  const items = monthSessionsOf(y, m);
  if (y === today.getFullYear() && m === today.getMonth()) {
    if (items.some((session) => dateKey(session.startedAt) === todayKey)) return todayKey;
  }
  if (items.length) {
    const latest = items.reduce((best, session) =>
      session.startedAt > best.startedAt ? session : best
    );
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

function onSelectDay(day) {
  if (!day.inMonth) {
    year.value = day.year;
    month.value = day.month;
  }
  selectedKey.value = day.key;
}

function goRecord() {
  router.push({ path: '/record', query: { date: selectedKey.value } });
}

function goBack() {
  if (window.history.state?.back) router.back();
  else router.push('/sessions');
}

onMounted(async () => {
  await Promise.all([ensure(), ensureExercises()]);
  const queryDate = route.query.date ? new Date(`${route.query.date}T00:00:00`) : null;
  if (queryDate && !Number.isNaN(queryDate.getTime())) {
    applyMonth(queryDate.getFullYear(), queryDate.getMonth(), dateKey(queryDate));
  } else {
    applyMonth(year.value, month.value, defaultSelectedKey(year.value, month.value));
  }
  ready.value = true;
});
</script>

<template>
  <div class="page">
    <van-nav-bar title="训练日历" left-text="返回" left-arrow fixed placeholder safe-area-inset-top @click-left="goBack">
      <template #right>
        <button class="nav-today" type="button" :class="{ 'is-muted': isCurrentMonth && selectedIsToday }" @click="goToday">
          今天
        </button>
      </template>
    </van-nav-bar>

    <div class="page-body">
      <div class="card cal-card">
        <div class="cal-toolbar">
          <button class="month-btn" type="button" aria-label="上个月" @click="stepMonth(-1)">
            <van-icon name="arrow-left" />
          </button>
          <div class="month-label">
            <div class="month-title">
              {{ monthTitle(year, month) }}
              <span v-if="isCurrentMonth" class="month-now">本月</span>
            </div>
            <div class="month-sub">
              {{ ready && summary.sessions ? `练了 ${summary.days} 天 · ${summary.sessions} 次` : '还没有训练记录' }}
            </div>
          </div>
          <button class="month-btn" type="button" aria-label="下个月" @click="stepMonth(1)">
            <van-icon name="arrow" />
          </button>
        </div>

        <MonthCalendar
          :year="year"
          :month="month"
          :sessions="sessions"
          :selected-key="selectedKey"
          :exercise-muscles="exerciseMuscles"
          @select="onSelectDay"
        />

        <div class="cal-legend">
          <span class="legend-item"><i class="legend-mark">臀</i>显示当天部位</span>
          <span class="legend-item"><i class="legend-ring"></i>描边 = 今天</span>
        </div>

        <div class="month-stats">
          <div class="month-stat">
            <b>{{ summary.days }}</b>
            <span>训练天数</span>
          </div>
          <div class="month-stat">
            <b>{{ summary.sessions }}</b>
            <span>训练次数</span>
          </div>
          <div class="month-stat">
            <b>{{ summary.sets }}</b>
            <span>总组数</span>
          </div>
          <div class="month-stat">
            <b>{{ formatCompact(summary.volume) }}</b>
            <span>容量 kg</span>
          </div>
        </div>
      </div>

      <div class="day-head">
        <div class="day-main">
          <div class="day-title">
            {{ selectedLabel }}
            <span v-if="selectedIsToday" class="today-pill">今天</span>
          </div>
          <div class="day-summary">
            {{ selectedSummary || '这天还是空白，练完记得记一笔' }}
          </div>
        </div>
        <button v-if="selectedSessions.length" class="text-btn day-add" type="button" @click="goRecord">
          <van-icon name="plus" /> 补记
        </button>
      </div>

      <template v-if="ready && selectedSessions.length">
        <div
          v-for="session in selectedSessions"
          :key="session.id"
          class="session-wrap"
          @click="router.push(`/sessions/${session.id}`)"
        >
          <SessionCard :session="session" />
        </div>
      </template>

      <div v-else-if="ready" class="card day-empty">
        <div class="day-empty-icon"><CatMascot mood="curious" :size="48" /></div>
        <div class="day-empty-title">果冻还没等到这一天的记录</div>
        <div class="day-empty-sub">练完随手记下来，果冻帮你把日子点亮</div>
        <van-button size="small" round type="primary" @click="goRecord">记这一天</van-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nav-today {
  border: none;
  background: none;
  padding: 6px 8px;
  font-size: 14px;
  font-weight: 700;
  color: var(--accent-strong);
}

.nav-today.is-muted {
  color: var(--sub);
  font-weight: 500;
}

.cal-card {
  padding: 14px 12px 14px;
}

.cal-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 2px 12px;
}

.month-btn {
  flex: none;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--ink-soft);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.month-btn:active {
  background: var(--accent-soft);
  color: var(--accent-strong);
  transform: scale(0.94);
}

.month-btn {
  border-radius: 14px;
}

.month-label {
  flex: 1;
  min-width: 0;
  text-align: center;
}

.month-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 18px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.month-now {
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
}

.month-sub {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--sub);
}

.cal-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 10px;
  font-size: 11px;
  color: var(--sub);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.legend-mark {
  font-style: normal;
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
  color: var(--accent-strong);
  background: var(--accent-soft);
  border-radius: 4px;
  padding: 2px 3px;
}

.legend-ring {
  width: 8px;
  height: 8px;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1.5px var(--accent-strong);
}

.month-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
}

.month-stat {
  min-width: 0;
  text-align: center;
}

.month-stat b {
  display: block;
  font-size: 17px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.month-stat:first-child b {
  color: var(--accent-strong);
}

.month-stat span {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  color: var(--sub);
  white-space: nowrap;
}

.day-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  margin: 22px 2px 12px;
}

.day-main {
  min-width: 0;
}

.day-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 17px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.25;
}

.today-pill {
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  padding: 4px 7px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
}

.day-summary {
  margin-top: 4px;
  font-size: 12px;
  color: var(--sub);
  line-height: 1.45;
}

.day-add {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 6px 6px;
  font-size: 13px;
}

.session-wrap {
  cursor: pointer;
  transition: transform 0.12s ease;
}

.session-wrap:active {
  transform: scale(0.985);
}

.day-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 28px 16px 26px;
}

.day-empty-icon {
  width: 60px;
  height: 60px;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--surface-2), var(--cat-peach));
  display: flex;
  align-items: center;
  justify-content: center;
}

.day-empty-title {
  margin-top: 12px;
  font-size: 15px;
  font-weight: 800;
  color: var(--ink);
}

.day-empty-sub {
  margin-top: 5px;
  margin-bottom: 16px;
  font-size: 12.5px;
  color: var(--sub);
}
</style>
