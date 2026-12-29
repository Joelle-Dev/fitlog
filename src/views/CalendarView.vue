<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CalendarMonthCard from '../components/CalendarMonthCard.vue';
import CatMascot from '../components/CatMascot.vue';
import SessionCard from '../components/SessionCard.vue';
import { useSessions } from '../composables/useSessions.js';
import { useExercises } from '../composables/useExercises.js';
import { useCalendarMonth } from '../composables/useCalendarMonth.js';
import { formatCompact } from '../utils/format.js';

const route = useRoute();
const router = useRouter();
const { sessions, ensure } = useSessions();
const { exercises, ensure: ensureExercises } = useExercises();
const ready = ref(false);

const exerciseMuscles = computed(() =>
  Object.fromEntries(exercises.map((exercise) => [exercise.id, exercise.muscle]))
);

const {
  year,
  month,
  selectedKey,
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
} = useCalendarMonth(() => sessions, { emptySummary: '还没有训练记录' });

function goRecord() {
  router.push({ path: '/record', query: { date: selectedKey.value } });
}

function goBack() {
  if (window.history.state?.back) router.back();
  else router.push('/sessions');
}

onMounted(async () => {
  await Promise.all([ensure(), ensureExercises()]);
  if (route.query.date) {
    selectDate(String(route.query.date));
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
      <CalendarMonthCard
        :year="year"
        :month="month"
        :sessions="sessions"
        :selected-key="selectedKey"
        :exercise-muscles="exerciseMuscles"
        :title="monthTitleText"
        :subtitle="monthSubText"
        :is-current-month="isCurrentMonth"
        :selected-is-today="selectedIsToday"
        @prev="stepMonth(-1)"
        @next="stepMonth(1)"
        @today="goToday"
        @select="selectDay"
      >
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
      </CalendarMonthCard>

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
