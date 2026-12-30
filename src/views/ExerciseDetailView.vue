<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast, showConfirmDialog } from 'vant';
import MuscleTag from '../components/MuscleTag.vue';
import EmptyState from '../components/EmptyState.vue';
import TrendChart from '../components/TrendChart.vue';
import ExerciseFormSheet from '../components/ExerciseFormSheet.vue';
import { useExercises } from '../composables/useExercises.js';
import { useEquipment } from '../composables/useEquipment.js';
import { useSessions } from '../composables/useSessions.js';
import { sessionExerciseEntries } from '../utils/progression.js';
import { formatDateShort } from '../utils/format.js';
import { formatVolume } from '../utils/volume.js';
import { muscleColor, originOf } from '../utils/exercises.js';

const props = defineProps({
  exerciseId: { type: String, default: '' },
  embedded: { type: Boolean, default: false }
});
const emit = defineEmits(['close']);

const route = useRoute();
const router = useRouter();
const { ensure, byId, remove, addCue, removeCue } = useExercises();
const { ensure: ensureEquipment, namesOf } = useEquipment();
const { ensure: ensureSessions, sessions } = useSessions();

const ready = ref(false);
const exercise = ref(null);
const cueText = ref('');
const editShow = ref(false);
const chartMode = ref('weight');

onMounted(async () => {
  await Promise.all([ensure(), ensureEquipment(), ensureSessions()]);
  exercise.value = byId(props.exerciseId || route.params.id);
  ready.value = true;
});

const equipmentNames = computed(() => namesOf(exercise.value?.equipmentIds));

const entries = computed(() =>
  exercise.value ? sessionExerciseEntries([...sessions], exercise.value.id) : []
);

const entriesWithPr = computed(() => {
  let bestWeight = 0;
  let bestEst = 0;
  return entries.value.map((entry) => {
    const isPr = (bestWeight > 0 || bestEst > 0) && (entry.bestWeight > bestWeight || entry.est1RM > bestEst);
    bestWeight = Math.max(bestWeight, entry.bestWeight);
    bestEst = Math.max(bestEst, entry.est1RM);
    return { ...entry, isPr };
  });
});

const chartValues = computed(() =>
  entries.value.map((entry) =>
    chartMode.value === '1rm' ? Math.round(entry.est1RM) : entry.bestWeight
  )
);

const chartLabels = computed(() => entries.value.map((entry) => formatDateShort(entry.date)));

const avatarStyle = computed(() => {
  const color = muscleColor(exercise.value?.muscle);
  return { background: `${color}22`, color };
});

const bestWeightText = computed(() =>
  entries.value.length ? Math.max(...entries.value.map((entry) => entry.bestWeight)) : 0
);
const bestEstText = computed(() =>
  entries.value.length ? Math.round(Math.max(...entries.value.map((entry) => entry.est1RM))) : 0
);

async function onAddCue() {
  const text = cueText.value.trim();
  if (!text) return;
  try {
    exercise.value = await addCue(exercise.value.id, text);
    cueText.value = '';
    showToast('要点已保存');
  } catch (err) {
    showToast(err.message || '保存失败');
  }
}

async function onRemoveCue(cueId) {
  exercise.value = await removeCue(exercise.value.id, cueId);
}

function onDelete() {
  showConfirmDialog({
    title: `删除「${exercise.value.name}」？`,
    message: '动作要点也会一起删除。',
    confirmButtonText: '删除',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      await remove(exercise.value.id);
      showToast('动作已删除');
      if (props.embedded) emit('close');
      router.replace('/library');
    })
    .catch(() => {});
}
</script>

<template>
  <div class="page page--detail" :class="{ 'page--sheet': embedded }">
    <van-nav-bar
      v-if="!embedded"
      title="动作详情"
      left-text="返回"
      left-arrow
      fixed
      placeholder
      safe-area-inset-top
      @click-left="router.back()"
    >
      <template #right>
        <button
          v-if="ready && exercise"
          class="nav-icon-btn"
          type="button"
          aria-label="删除动作"
          @click="onDelete"
        >
          <van-icon name="delete-o" size="20" />
        </button>
      </template>
    </van-nav-bar>

    <div v-if="ready && exercise" class="page-body">
      <div class="card">
        <div class="detail-head">
          <span class="ex-avatar" :style="avatarStyle">{{ exercise.name.slice(0, 1) }}</span>
          <div class="ex-main">
            <div class="ex-name">{{ exercise.name }}</div>
            <div class="row-sub">
              <span class="ex-badge" :class="`is-${originOf(exercise)}`">{{ { course: '课程精解', user: '自建', dict: '词典' }[originOf(exercise)] }}</span>
              <MuscleTag :muscle="exercise.muscle" />
              <span v-if="equipmentNames.length" class="muted">{{ equipmentNames.join(' / ') }}</span>
            </div>
          </div>
          <div class="head-actions">
            <button class="text-btn edit-btn" type="button" @click="editShow = true">编辑</button>
            <button
              v-if="embedded"
              class="icon-mini icon-mini--danger"
              type="button"
              aria-label="删除动作"
              @click="onDelete"
            >
              <van-icon name="delete-o" />
            </button>
          </div>
        </div>
        <div v-if="exercise.note" class="note">{{ exercise.note }}</div>
        <div v-if="entries.length" class="stat-grid ex-stats">
          <div class="stat-tile stat-tile--accent">
            <b>{{ bestWeightText }}</b>
            <span>最佳重量 kg</span>
          </div>
          <div class="stat-tile">
            <b>{{ bestEstText }}</b>
            <span>估算 1RM kg</span>
          </div>
          <div class="stat-tile">
            <b>{{ entries.length }}</b>
            <span>训练课次</span>
          </div>
        </div>
      </div>

      <div class="section-title">
        要点清单
        <span class="count-pill">{{ exercise.cues.length }} 条</span>
      </div>
      <div class="card">
        <div v-if="!exercise.cues.length" class="muted">还没有要点，把教练说的记下来</div>
        <div v-for="cue in exercise.cues" :key="cue.id" class="cue-row">
          <span class="cue-dot"></span>
          <span class="cue-text">
            {{ cue.text }}
            <span v-if="cue.source" class="cue-source">{{ cue.source }}</span>
          </span>
          <button class="circle-btn" type="button" aria-label="删除要点" @click="onRemoveCue(cue.id)">
            <van-icon name="cross" />
          </button>
        </div>
        <div class="cue-input">
          <input
            v-model="cueText"
            class="cue-field"
            type="text"
            placeholder="发力技巧、常见错误…"
            @keyup.enter="onAddCue"
          />
          <button class="text-btn" type="button" @click="onAddCue">记下</button>
        </div>
      </div>

      <div class="section-title">
        进步曲线
        <span class="seg">
          <button
            class="seg-btn"
            :class="{ 'is-active': chartMode === 'weight' }"
            type="button"
            @click="chartMode = 'weight'"
          >最大重量</button>
          <button
            class="seg-btn"
            :class="{ 'is-active': chartMode === '1rm' }"
            type="button"
            @click="chartMode = '1rm'"
          >估算 1RM</button>
        </span>
      </div>
      <div class="card">
        <template v-if="entries.length">
          <div class="chart-caption">
            {{ chartMode === '1rm' ? '估算 1RM (kg)' : '每次课的最大训练重量 (kg)' }}
          </div>
          <TrendChart :values="chartValues" :labels="chartLabels" unit=" kg" :height="150" color="#f59e0b" />
        </template>
        <div v-else class="muted">还没有这个动作的训练记录</div>
      </div>

      <div class="section-title">
        历史课次
        <span v-if="entries.length" class="hint">{{ entries.length }} 次</span>
      </div>
      <div v-if="entries.length" class="card history-card">
        <div
          v-for="entry in [...entriesWithPr].reverse()"
          :key="entry.sessionId"
          class="history-row"
          @click="router.push(`/sessions/${entry.sessionId}`)"
        >
          <div class="h-date">{{ formatDateShort(entry.date) }}</div>
          <div class="h-main">
            <span class="h-best">
              {{ entry.bestWeight }}kg × {{ entry.bestReps }}
              <span v-if="entry.isPr" class="pr-badge" title="个人最佳">PR</span>
            </span>
            <span class="muted">{{ entry.sets }} 组 · 容量 {{ formatVolume(entry.volume) }} kg</span>
          </div>
          <van-icon name="arrow" class="h-arrow" />
        </div>
      </div>
      <div v-else class="muted history-empty">练过的课会出现在这里</div>
    </div>

    <EmptyState v-else-if="ready" cat mood="curious" text="果冻也没找到这个动作" />

    <ExerciseFormSheet
      v-model:show="editShow"
      :exercise="exercise"
      @saved="(saved) => (exercise = saved)"
    />
  </div>
</template>

<style scoped>
.ex-badge {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.4;
}

.ex-badge.is-course {
  color: var(--accent-strong);
  background: var(--accent-soft);
}

.ex-badge.is-user {
  color: var(--blue);
  background: rgba(61, 151, 240, 0.13);
}

.ex-badge.is-dict {
  color: var(--sub);
  background: var(--surface-2);
}

.nav-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-soft);
}

.nav-icon-btn:active {
  background: var(--surface-2);
  color: var(--ink);
}

.detail-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.ex-avatar {
  flex: none;
  width: 48px;
  height: 48px;
  border-radius: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 800;
}

.ex-main {
  flex: 1;
  min-width: 0;
}

.ex-name {
  font-size: 19px;
  font-weight: 800;
  line-height: 1.3;
  color: var(--ink);
  margin-bottom: 6px;
}

.row-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.edit-btn {
  flex: none;
  min-height: 36px;
  padding: 6px 10px;
}

.note {
  margin-top: 14px;
  padding: 11px 12px;
  border-radius: 12px;
  background: var(--surface-2);
  font-size: 13.5px;
  color: var(--ink-soft);
  white-space: pre-wrap;
}

.ex-stats {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.cue-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid var(--line);
  font-size: 14px;
  line-height: 1.55;
  color: var(--ink-soft);
}

.cue-row:last-of-type {
  border-bottom: none;
}

.cue-dot {
  flex: none;
  width: 5px;
  height: 5px;
  margin-top: 8px;
  border-radius: 50%;
  background: var(--accent-strong);
}

.cue-text {
  flex: 1;
  min-width: 0;
}

.cue-source {
  display: inline-block;
  margin-left: 6px;
  font-size: 10px;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 4px;
  background: var(--line);
  color: var(--sub);
  vertical-align: 1px;
}

.circle-btn {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--sub);
  font-size: 11px;
}

.circle-btn::after {
  content: '';
  position: absolute;
  inset: -4px;
}

.circle-btn:active {
  background: var(--danger-soft);
  color: var(--danger);
}

.cue-input {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}

.cue-field {
  flex: 1;
  min-width: 0;
  border: none;
  border-radius: 10px;
  background: var(--surface-2);
  padding: 10px 12px;
  font-size: 16px;
  color: var(--ink);
  outline: none;
}

.cue-field::placeholder {
  color: var(--sub);
  opacity: 0.8;
}

.chart-caption {
  font-size: 12px;
  color: var(--sub);
  margin-bottom: 8px;
}

.history-card {
  padding: 4px 16px;
}

.history-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
}

.history-row:last-child {
  border-bottom: none;
}

.history-row:active {
  opacity: 0.7;
}

.h-date {
  flex: none;
  min-width: 48px;
  font-size: 15px;
  font-weight: 800;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.h-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.h-best {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
}

.pr-badge {
  display: inline-block;
  margin-left: 4px;
  padding: 2px 5px;
  border-radius: 5px;
  background: rgba(245, 158, 11, 0.16);
  color: #b45309;
  font-size: 9px;
  font-weight: 800;
  line-height: 1.2;
  vertical-align: 1px;
}

[data-theme='dark'] .pr-badge {
  color: #fbbf24;
}

.h-arrow {
  flex: none;
  font-size: 13px;
  color: var(--sub);
  opacity: 0.7;
}

.history-empty {
  margin: 2px 4px;
}
</style>
