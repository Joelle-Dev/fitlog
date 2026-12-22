<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import TrendChart from '../components/TrendChart.vue';
import EmptyState from '../components/EmptyState.vue';
import MuscleTag from '../components/MuscleTag.vue';
import { useSessions } from '../composables/useSessions.js';
import { useExercises } from '../composables/useExercises.js';
import { buildStats, streakWeeks } from '../lib/stats.js';
import { sessionExerciseEntries } from '../utils/progression.js';
import { formatDateShort, formatCompact } from '../utils/format.js';
import { muscleColor } from '../utils/exercises.js';
import { dateKey } from '../utils/calendar.js';

const router = useRouter();
const { sessions, ensure } = useSessions();
const { exercises, ensure: ensureExercises, byId: exerciseById } = useExercises();

const ready = ref(false);
const pickerShow = ref(false);
const pickedId = ref('');

onMounted(async () => {
  await Promise.all([ensure(), ensureExercises()]);
  pickedId.value = exercises[0]?.id || '';
  ready.value = true;
});

const stats = computed(() => buildStats(sessions, { exercises }));
const streak = computed(() => streakWeeks(sessions));
const picked = computed(() => exerciseById(pickedId.value));

const entries = computed(() =>
  pickedId.value ? sessionExerciseEntries([...sessions], pickedId.value) : []
);

const weightValues = computed(() => entries.value.map((entry) => entry.bestWeight));
const weightLabels = computed(() => entries.value.map((entry) => formatDateShort(entry.date)));
const rpeValues = computed(() => stats.value.rpeTrend.map((item) => item.rpe));
const rpeLabels = computed(() => stats.value.rpeTrend.map((item) => formatDateShort(item.date)));

const maxMuscleSets = computed(() =>
  Math.max(1, ...stats.value.muscle.map((item) => item.sets))
);

const trainingDays = computed(() => new Set(sessions.map((session) => dateKey(session.startedAt))).size);

const muscleTotal = computed(() => stats.value.muscle.reduce((sum, item) => sum + item.sets, 0));

function musclePercent(sets) {
  return muscleTotal.value ? Math.round((sets / muscleTotal.value) * 100) : 0;
}

const thisWeekCount = computed(() => {
  const counts = stats.value.weekly.counts;
  return counts.length ? counts[counts.length - 1] : 0;
});

const lastWeekCount = computed(() => {
  const counts = stats.value.weekly.counts;
  return counts.length > 1 ? counts[counts.length - 2] : 0;
});

const thisWeekVolume = computed(() => {
  const volumes = stats.value.weekly.volumes;
  return volumes.length ? volumes[volumes.length - 1] : 0;
});

const lastWeekVolume = computed(() => {
  const volumes = stats.value.weekly.volumes;
  return volumes.length > 1 ? volumes[volumes.length - 2] : 0;
});

const countTrend = computed(() =>
  thisWeekCount.value === lastWeekCount.value ? '' : thisWeekCount.value > lastWeekCount.value ? 'is-up' : 'is-down'
);
const volumeTrend = computed(() =>
  thisWeekVolume.value === lastWeekVolume.value ? '' : thisWeekVolume.value > lastWeekVolume.value ? 'is-up' : 'is-down'
);

const progressDelta = computed(() => {
  const list = entries.value;
  if (list.length < 2) return null;
  return Math.round((list[list.length - 1].bestWeight - list[0].bestWeight) * 10) / 10;
});

const rpeAverage = computed(() => {
  const list = stats.value.rpeTrend;
  if (!list.length) return null;
  const avg = list.reduce((sum, item) => sum + item.rpe, 0) / list.length;
  return Math.round(avg * 10) / 10;
});

const rpeLatest = computed(() => {
  const list = stats.value.rpeTrend;
  return list.length ? list[list.length - 1].rpe : null;
});

function onPick(item) {
  pickedId.value = item.id;
  pickerShow.value = false;
}
</script>

<template>
  <div class="page">
    <van-nav-bar title="训练分析" fixed placeholder safe-area-inset-top />

    <div class="page-body">
      <template v-if="ready && stats.totals.sessions">
        <section class="hero">
          <div class="hero-title">累计</div>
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
              <b>{{ stats.totals.sets }}</b>
              <span>总组数</span>
            </div>
            <div class="metric">
              <b>{{ streak }}</b>
              <span>周连练</span>
            </div>
          </div>
          <div class="hero-sub">
            累计 {{ trainingDays }} 天 · 私教 {{ stats.totals.ptCount }} 次 · 自主 {{ stats.totals.soloCount }} 次<template v-if="stats.totals.testCount"> · 体测 {{ stats.totals.testCount }} 次</template>
          </div>
        </section>

        <div class="section-title">
          近 12 周训练次数
          <span class="hint" :class="countTrend">本周 {{ thisWeekCount }} 次 · 上周 {{ lastWeekCount }} 次</span>
        </div>
        <div class="card">
          <TrendChart type="bar" :values="stats.weekly.counts" :labels="stats.weekly.labels" :height="130" />
        </div>

        <div class="section-title">
          近 12 周训练容量
          <span class="hint" :class="volumeTrend">本周 {{ formatCompact(thisWeekVolume) }} kg · 上周 {{ formatCompact(lastWeekVolume) }} kg</span>
        </div>
        <div class="card">
          <TrendChart
            :values="stats.weekly.volumes"
            :labels="stats.weekly.labels"
            unit=" kg"
            :height="130"
            color="#2c8cf0"
          />
        </div>

        <div class="section-title">
          部位分布
          <span class="hint">按组数 · 共 {{ muscleTotal }} 组</span>
        </div>
        <div class="card">
          <template v-if="stats.muscle.length">
            <div v-for="item in stats.muscle" :key="item.name" class="muscle-bar">
              <span class="muscle-name">{{ item.name }}</span>
              <div class="bar-track">
                <div
                  class="bar-fill"
                  :style="{ width: `${(item.sets / maxMuscleSets) * 100}%`, background: muscleColor(item.name) }"
                ></div>
              </div>
              <span class="muscle-count">{{ item.sets }} 组 · {{ musclePercent(item.sets) }}%</span>
            </div>
          </template>
          <div v-else class="muted">记录组数后，这里会显示各部位的训练占比</div>
        </div>

        <div class="section-title">
          <span class="picked-title">动作进步曲线</span>
          <button class="chip chip--ghost" type="button" @click="pickerShow = true">
            {{ picked ? picked.name : '选动作' }}
            <van-icon name="arrow-down" />
          </button>
        </div>
        <div class="card">
          <template v-if="entries.length">
            <div class="chart-head">
              <span class="chart-caption">每次课的最大训练重量 (kg)</span>
              <span
                v-if="progressDelta !== null"
                class="trend-delta"
                :class="{ 'is-up': progressDelta > 0, 'is-down': progressDelta < 0 }"
              >{{ progressDelta > 0 ? '+' : '' }}{{ progressDelta }} kg</span>
            </div>
            <TrendChart :values="weightValues" :labels="weightLabels" unit=" kg" :height="140" color="#f59e0b" />
          </template>
          <div v-else class="muted">
            {{ picked ? '这个动作还没有训练记录' : '先选一个动作看看进步' }}
          </div>
        </div>

        <div class="section-title">
          强度感受 RPE
          <span class="hint">1 轻松 – 10 力竭</span>
        </div>
        <div class="card">
          <template v-if="rpeValues.length">
            <div class="chart-head">
              <span class="chart-caption">每次课后记录的主观强度</span>
              <span class="mini-stat">平均 {{ rpeAverage }} · 最近 {{ rpeLatest }}</span>
            </div>
            <TrendChart
              :values="rpeValues"
              :labels="rpeLabels"
              :height="120"
              color="#e5484d"
            />
          </template>
          <div v-else class="muted">课后记下 RPE，就能看到强度趋势</div>
        </div>
      </template>

      <EmptyState v-else-if="ready" emoji="📈" text="先记几节课，这里会画出你的进步">
        <van-button size="small" round type="primary" @click="router.push('/record')">记一节课</van-button>
      </EmptyState>
    </div>

    <van-action-sheet v-model:show="pickerShow" title="看哪个动作？">
      <div class="sheet-list">
        <button
          v-for="item in exercises"
          :key="item.id"
          class="sheet-item"
          type="button"
          @click="onPick(item)"
        >
          <span class="sheet-item-main">{{ item.name }}</span>
          <MuscleTag :muscle="item.muscle" />
        </button>
        <div v-if="!exercises.length" class="empty-wrap">动作库还是空的</div>
      </div>
    </van-action-sheet>
  </div>
</template>

<style scoped>
.section-title .hint.is-up {
  color: var(--accent-strong);
  font-weight: 700;
}

.section-title .hint.is-down {
  color: var(--danger);
  font-weight: 700;
}

.muscle-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
}

.muscle-name {
  width: 42px;
  flex: none;
  font-size: 13px;
  font-weight: 700;
  color: var(--ink-soft);
}

.bar-track {
  flex: 1;
  height: 8px;
  border-radius: 4px;
  background: var(--surface-2);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 4px;
  opacity: 0.85;
}

.muscle-count {
  width: 78px;
  flex: none;
  text-align: right;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--sub);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.picked-title {
  flex: none;
}

.section-title .chip--ghost {
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 700;
  background: var(--surface);
  border-color: var(--line);
  color: var(--accent-strong);
  max-width: 62%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.chart-caption {
  font-size: 12px;
  color: var(--sub);
  line-height: 1.4;
}

.trend-delta,
.mini-stat {
  flex: none;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  padding: 4px 7px;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--sub);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.trend-delta.is-up {
  background: var(--accent-soft);
  color: var(--accent-strong);
}

.trend-delta.is-down {
  background: var(--danger-soft);
  color: var(--danger);
}

.sheet-list {
  padding: 8px 16px calc(24px + env(safe-area-inset-bottom));
  max-height: 58vh;
  overflow-y: auto;
}

.sheet-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 12px;
  margin-bottom: 6px;
  border: none;
  border-radius: 12px;
  background: var(--surface-2);
  color: var(--ink);
  font-size: 14px;
  font-weight: 600;
  text-align: left;
}

.sheet-item:active {
  background: var(--line);
}

.sheet-item-main {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
