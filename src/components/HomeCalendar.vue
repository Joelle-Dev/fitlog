<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import CalendarMonthCard from './CalendarMonthCard.vue';
import CatMascot from './CatMascot.vue';
import SessionCard from './SessionCard.vue';
import { useCalendarMonth } from '../composables/useCalendarMonth.js';

const props = defineProps({
  sessions: { type: Array, default: () => [] },
  exerciseMuscles: { type: Object, default: () => ({}) }
});

const router = useRouter();
const overviewShow = ref(false);

const {
  year,
  month,
  selectedKey,
  selectedSessions,
  selectedLabel,
  selectedSummary,
  selectedIsToday,
  isCurrentMonth,
  monthTitleText,
  monthSubText,
  stepMonth,
  goToday,
  selectDay
} = useCalendarMonth(() => props.sessions, { emptySummary: '点一天看看练了什么' });

function onSelectDay(day) {
  selectDay(day);
  overviewShow.value = true;
}

function openDetail(session) {
  overviewShow.value = false;
  router.push(`/sessions/${session.id}`);
}

function goRecord() {
  overviewShow.value = false;
  router.push({ path: '/record', query: { date: selectedKey.value } });
}
</script>

<template>
  <CalendarMonthCard
    :year="year"
    :month="month"
    :sessions="props.sessions"
    :selected-key="selectedKey"
    :exercise-muscles="props.exerciseMuscles"
    :title="monthTitleText"
    :subtitle="monthSubText"
    :is-current-month="isCurrentMonth"
    :selected-is-today="selectedIsToday"
    compact
    @prev="stepMonth(-1)"
    @next="stepMonth(1)"
    @today="goToday"
    @select="onSelectDay"
  />

  <van-popup v-model:show="overviewShow" position="bottom" round safe-area-inset-bottom>
    <div class="overview-sheet sheet-body" v-swipe-close="() => (overviewShow = false)">
      <div class="sheet-handle"></div>
      <div class="overview-head">
        <div class="overview-main">
          <div class="overview-title">
            {{ selectedLabel }}
            <span v-if="selectedIsToday" class="today-pill">今天</span>
          </div>
          <div class="overview-sub">{{ selectedSummary || '这天还没有训练记录' }}</div>
        </div>
        <button v-if="selectedSessions.length" class="text-btn" type="button" @click="goRecord">
          <van-icon name="plus" /> 补记
        </button>
      </div>

      <template v-if="selectedSessions.length">
        <button
          v-for="session in selectedSessions"
          :key="session.id"
          class="overview-item"
          type="button"
          @click="openDetail(session)"
        >
          <SessionCard :session="session" />
          <span class="overview-go">
            查看课程详情
            <van-icon name="arrow" />
          </span>
        </button>
      </template>

      <div v-else class="overview-empty">
        <CatMascot mood="curious" :size="64" animate />
        <div class="overview-empty-title">果冻还没等到这一天的记录</div>
        <div class="overview-empty-sub">练完随手记下来，果冻帮你把日子点亮</div>
        <van-button size="small" round type="primary" @click="goRecord">记这一天</van-button>
      </div>
    </div>
  </van-popup>
</template>

<style scoped>
.overview-sheet {
  padding-top: 10px;
}

.overview-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.overview-main {
  min-width: 0;
}

.overview-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
}

.today-pill {
  font-size: 10px;
  font-weight: 700;
  color: var(--accent-strong);
  background: var(--accent-soft);
  padding: 3px 6px;
  border-radius: 999px;
}

.overview-sub {
  margin-top: 3px;
  font-size: 12px;
  color: var(--sub);
}

.overview-item {
  display: block;
  width: 100%;
  padding: 0;
  margin-bottom: 10px;
  border: none;
  background: none;
  text-align: left;
  color: inherit;
}

.overview-item:active {
  transform: scale(0.99);
}

.overview-go {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  padding: 6px 4px 0;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--accent-strong);
}

.overview-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 18px 10px 12px;
}

.overview-empty-title {
  margin-top: 8px;
  font-size: 15px;
  font-weight: 800;
  color: var(--ink);
}

.overview-empty-sub {
  margin: 4px 0 14px;
  font-size: 12px;
  color: var(--sub);
}
</style>
