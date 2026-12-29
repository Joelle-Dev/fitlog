<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import SessionCard from '../components/SessionCard.vue';
import EmptyState from '../components/EmptyState.vue';
import CatMascot from '../components/CatMascot.vue';
import PawIcon from '../components/PawIcon.vue';
import { useSessions } from '../composables/useSessions.js';
import { usePlans } from '../composables/usePlans.js';
import { buildStats, streakWeeks } from '../lib/stats.js';
import { formatCompact } from '../utils/format.js';
import { weekStart, addDays } from '../utils/months.js';
import { dateKey } from '../utils/calendar.js';
import { logoSrc } from '../utils/assets.js';

const router = useRouter();
const { sessions, ensure } = useSessions();
const { ensure: ensurePlans } = usePlans();
const ready = ref(false);
const logoPreview = ref(false);
const logoUrl = logoSrc();

const QUICK = [
  { to: '/calendar', label: '训练日历', icon: 'calendar-o', color: '#7fb6a0' },
  { to: '/plans', label: '训练计划', icon: 'bookmark-o', color: '#e8935a' },
  { to: '/library', label: '动作库', icon: 'apps-o', color: '#7ba7c7' },
  { to: '/chart', label: '训练分析', icon: 'chart-trending-o', color: '#e3a857' },
  { to: '/nutrition', label: '饮食计算', icon: 'balance-o', color: '#dd8574' }
];

onMounted(async () => {
  await ensure();
  await ensurePlans();
  ready.value = true;
});

const stats = computed(() => buildStats(sessions, { weeks: 4, exercises: [] }));
const streak = computed(() => streakWeeks(sessions));
const lastSession = computed(() => sessions[0] || null);



const weekDays = computed(() => {
  const start = weekStart(new Date());
  const trained = new Set(sessions.map((session) => dateKey(session.startedAt)));
  const todayKey = dateKey(new Date());
  return ['一', '二', '三', '四', '五', '六', '日'].map((label, index) => {
    const date = addDays(start, index);
    const key = dateKey(date);
    return {
      label,
      key,
      day: date.getDate(),
      trained: trained.has(key),
      isToday: key === todayKey
    };
  });
});

const weekTrained = computed(() => weekDays.value.filter((day) => day.trained).length);

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 5) return '夜深了';
  if (hour < 11) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
});

const trainedToday = computed(() => {
  const today = dateKey(new Date());
  return sessions.some((session) => dateKey(session.startedAt) === today);
});

const catMood = computed(() => (trainedToday.value || streak.value >= 2 ? 'cheer' : 'happy'));

const catMessage = computed(() => {
  if (!ready.value) return '果冻正在等你…';
  if (trainedToday.value) return '今天已经记录啦，果冻给你拍拍爪～';
  if (streak.value >= 2) return `已经连续 ${streak.value} 周有记录，今天也来盖个小爪印吧`;
  if (lastSession.value) return '上一节课还在等你复盘，今天想练什么？';
  return '从今天这节课开始，果冻陪你把训练攒起来';
});
</script>

<template>
  <div class="page">
    <header class="home-head">
      <div class="home-brand">
        <button class="home-logo-badge" type="button" aria-label="放大查看 FITLOG" @click="logoPreview = true">
          <img class="home-logo" :src="logoUrl" alt="fitlog" />
        </button>
        <div class="home-brand-text">
          <span class="home-logo-text">FITLOG</span>
          <span class="home-logo-sub">果冻陪你记录</span>
        </div>
      </div>
      <button class="home-icon-btn" type="button" aria-label="设置" @click="router.push('/settings')">
        <van-icon name="setting-o" />
      </button>
    </header>

    <div class="page-body">
      <section class="hello-card">
        <div class="hello-cat">
          <CatMascot :mood="catMood" :size="56" animate />
        </div>
        <div class="hello-main">
          <div class="hello-title">{{ greeting }}，果冻陪你练</div>
          <div class="hello-sub">{{ catMessage }}</div>
        </div>
        <PawIcon class="hello-paw" :size="22" />
      </section>

      <section class="hero">
        <div class="hero-title">近 4 周训练</div>
        <div class="hero-metrics">
          <div class="metric">
            <b>{{ stats.totals.sessions }}</b>
            <span>次训练</span>
          </div>
          <div class="metric">
            <b>{{ formatCompact(stats.totals.volume) }}</b>
            <span>容量 kg</span>
          </div>
          <div class="metric">
            <b>{{ streak }}</b>
            <span>周连练</span>
          </div>
        </div>
        <div class="week-strip">
          <div class="week-strip-head">
            <span>本周</span>
            <span class="week-count">{{ weekTrained }}/7 天</span>
          </div>
          <div class="week-days">
            <div
              v-for="day in weekDays"
              :key="day.key"
              class="week-day"
              :class="{ 'is-trained': day.trained, 'is-today': day.isToday }"
            >
              <span class="week-label">{{ day.label }}</span>
              <span class="week-dot">
                <PawIcon v-if="day.trained" :size="13" />
                <template v-else>{{ day.day }}</template>
              </span>
            </div>
          </div>
        </div>
      </section>

      <template v-if="ready">
        <template v-if="lastSession">
          <div class="section-title">
            上一节课
            <button class="text-btn" type="button" @click="router.push('/sessions')">全部课程</button>
          </div>
          <div class="tap" @click="router.push(`/sessions/${lastSession.id}`)">
            <SessionCard :session="lastSession" />
          </div>
          <button
            class="repeat-btn"
            type="button"
            @click="router.push({ path: '/record', query: { copyId: lastSession.id } })"
          >
            <van-icon name="play-circle-o" /> 照这节再练一次
          </button>
        </template>
        <EmptyState v-else cat text="果冻已经坐好啦，记下第一节课吧">
          <van-button size="small" round type="primary" @click="router.push('/record')">记第一节课</van-button>
        </EmptyState>
      </template>

      <div class="section-title">快捷入口</div>
      <div class="quick-grid">
        <button
          v-for="item in QUICK"
          :key="item.to"
          class="quick-item"
          type="button"
          @click="router.push(item.to)"
        >
          <span class="quick-icon" :style="{ color: item.color, background: `${item.color}1f` }">
            <van-icon :name="item.icon" />
          </span>
          <span class="quick-label">{{ item.label }}</span>
        </button>
      </div>
    </div>

    <transition name="logo-pop">
      <div
        v-if="logoPreview"
        class="logo-preview"
        role="dialog"
        aria-modal="true"
        aria-label="FITLOG 大图"
        @click="logoPreview = false"
      >
        <div class="logo-preview-card" @click.stop>
          <img class="logo-preview-img" :src="logoUrl" alt="fitlog" />
          <button class="logo-preview-close" type="button" aria-label="关闭" @click="logoPreview = false">
            <van-icon name="cross" />
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.home-head {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(10px + env(safe-area-inset-top)) var(--pad-x) 10px;
  background: var(--nav-bg);
  border-bottom: 1px solid var(--hairline-soft);
}

.home-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.home-logo-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 6px;
  border: none;
  border-radius: 13px;
  background: var(--brand-cream);
  box-shadow: inset 0 0 0 1px var(--ring), 0 3px 10px rgba(26, 50, 73, 0.05);
  cursor: pointer;
  transition: transform 0.12s ease;
}

.home-logo-badge:active {
  transform: scale(0.94);
}

.home-logo {
  display: block;
  height: 29px;
  width: auto;
}

.home-brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.home-logo-text {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: var(--ink);
  line-height: 1;
  padding-top: 1px;
}

.home-logo-sub {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--sub);
}

.hello-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 14px 14px 12px;
  margin-bottom: 12px;
  border: 1px solid var(--hairline);
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, var(--surface) 0%, var(--surface-2) 100%);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.hello-cat {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 20px;
  background: var(--brand-cream);
}

.hello-main {
  min-width: 0;
  flex: 1;
}

.hello-title {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--ink);
}

.hello-sub {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ink-soft);
}

.hello-paw {
  position: absolute;
  right: -4px;
  bottom: -6px;
  color: var(--accent);
  opacity: 0.18;
  transform: rotate(-16deg);
}

.home-icon-btn {
  width: 38px;
  height: 38px;
  border-radius: 13px;
  border: 1px solid var(--hairline);
  background: var(--surface);
  box-shadow: 0 3px 10px rgba(120, 78, 52, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-soft);
  font-size: 18px;
  transition: transform 0.12s ease, background 0.15s ease;
}

.home-icon-btn:active {
  transform: scale(0.95);
  background: var(--surface-2);
}

.week-strip {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--hero-line);
}

.week-strip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 600;
  opacity: 0.72;
  margin-bottom: 8px;
}

.week-count {
  font-variant-numeric: tabular-nums;
  color: var(--accent-strong);
  opacity: 1;
}

.week-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.week-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.week-label {
  font-size: 10px;
  font-weight: 600;
  opacity: 0.62;
}

.week-dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  color: var(--hero-text); opacity: 0.6;
  background: rgba(255, 255, 255, 0.3);
  border: 1px solid var(--hero-line);
  font-variant-numeric: tabular-nums;
}

.week-dot .van-icon,
.week-dot .paw-icon {
  font-size: 12px;
  font-weight: 800;
}

.week-day.is-trained .week-dot {
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  border-color: var(--accent);
  color: var(--cat-ink);
}

.week-day.is-today .week-dot {
  box-shadow: 0 0 0 2px rgba(243, 161, 102, 0.55);
}

.week-day.is-today .week-label {
  opacity: 1;
  color: var(--accent-strong);
}

.tap {
  cursor: pointer;
  transition: transform 0.12s ease;
}

.tap:active {
  transform: scale(0.985);
}

.repeat-btn {
  width: 100%;
  height: 42px;
  margin-top: -2px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid var(--hairline);
  border-radius: 16px;
  background: var(--surface);
  color: var(--accent-strong);
  font-size: 13px;
  font-weight: 800;
  box-shadow: var(--shadow-sm);
}

.repeat-btn .van-icon {
  font-size: 16px;
}

.repeat-btn:active {
  transform: scale(0.985);
  background: var(--surface-2);
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 12px 2px 11px;
  border: 1px solid var(--hairline-soft);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  color: var(--ink);
  min-width: 0;
  transition: transform 0.12s ease, border-color 0.15s ease;
}

.quick-item:active {
  transform: scale(0.96);
}

.quick-icon {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.quick-label {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--ink-soft);
  white-space: nowrap;
}

.logo-preview {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  background: rgba(61, 39, 28, 0.5);
}

.logo-preview-card {
  position: relative;
  width: min(320px, 82vw);
  aspect-ratio: 1 / 1;
  border-radius: 30px;
  background: var(--brand-cream);
  box-shadow: 0 24px 60px rgba(15, 31, 48, 0.32), inset 0 0 0 1px var(--ring);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 30px;
}

.logo-preview-img {
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
}

.logo-preview-close {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 34px;
  height: 34px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--wash);
  color: var(--ink-soft);
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.logo-preview-close:active {
  transform: scale(0.94);
  background: var(--wash-strong);
}

.logo-pop-enter-active,
.logo-pop-leave-active {
  transition: opacity 0.2s ease;
}

.logo-pop-enter-active .logo-preview-card,
.logo-pop-leave-active .logo-preview-card {
  transition: transform 0.2s ease;
}

.logo-pop-enter-from,
.logo-pop-leave-to {
  opacity: 0;
}

.logo-pop-enter-from .logo-preview-card,
.logo-pop-leave-to .logo-preview-card {
  transform: scale(0.92);
}
</style>
