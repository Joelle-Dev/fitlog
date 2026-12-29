<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast, showConfirmDialog } from 'vant';
import MuscleTag from '../components/MuscleTag.vue';
import EmptyState from '../components/EmptyState.vue';
import { useSessions } from '../composables/useSessions.js';
import { useExercises } from '../composables/useExercises.js';
import { usePlans } from '../composables/usePlans.js';
import { formatDate, formatTime, formatWeekday, formatDuration } from '../utils/format.js';
import { sessionKindLabel } from '../utils/sessions.js';
import { sessionVolume, sessionSetCount, formatVolume } from '../utils/volume.js';
import { sessionPrExercises } from '../utils/progression.js';

const props = defineProps({
  sessionId: { type: String, default: '' },
  embedded: { type: Boolean, default: false }
});
const emit = defineEmits(['close']);

const route = useRoute();
const router = useRouter();
const { sessions, ensure, byId, remove } = useSessions();
const { ensure: ensureExercises, byId: exerciseById } = useExercises();
const { createFromSession } = usePlans();

const ready = ref(false);
const session = ref(null);

onMounted(async () => {
  await Promise.all([ensure(), ensureExercises()]);
  session.value = byId(props.sessionId || route.params.id);
  ready.value = true;
});

// 弹层模式下的跳转：先关弹层再走，回到列表就是原样
function leaveTo(path) {
  if (props.embedded) emit('close');
  router.push(path);
}

const volume = computed(() => (session.value ? formatVolume(sessionVolume(session.value)) : '0'));
const prExercises = computed(() =>
  session.value ? sessionPrExercises([...sessions], session.value.id) : new Set()
);
const setCount = computed(() => (session.value ? sessionSetCount(session.value) : 0));

const tiles = computed(() => {
  const current = session.value;
  if (!current) return [];
  return [
    { label: '动作', value: current.blocks.length },
    { label: '组数', value: setCount.value || '—' },
    { label: '容量 kg', value: sessionVolume(current) > 0 ? volume.value : '—' },
    { label: '时长', value: current.durationMin ? formatDuration(current.durationMin) : '—' }
  ];
});

function cueTextOf(block) {
  const exercise = exerciseById(block.exerciseId);
  return exercise?.cues || [];
}

function onRepeat() {
  if (!session.value) return;
  leaveTo(`/record?copyId=${session.value.id}`);
}

async function onSaveTemplate() {
  if (!session.value) return;
  try {
    const plan = await createFromSession(session.value);
    showToast(`已存为模板「${plan.name}」`);
    leaveTo('/plans');
  } catch (err) {
    showToast(err.message || '保存模板失败');
  }
}

function onDelete() {
  if (!session.value) return;
  showConfirmDialog({
    title: '删除这节课？',
    message: '删除后无法恢复，记得先导出备份。',
    confirmButtonText: '删除',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      await remove(session.value.id);
      showToast('已删除');
      if (props.embedded) emit('close');
      router.replace('/sessions');
    })
    .catch(() => {});
}
</script>

<template>
  <div class="page page--full" :class="{ 'page--sheet': embedded }">
    <van-nav-bar
      v-if="!embedded"
      title="课程详情"
      left-text="返回"
      left-arrow
      fixed
      placeholder
      safe-area-inset-top
      @click-left="router.back()"
    />

    <div v-if="ready && session" class="page-body">
      <div class="card">
        <div class="detail-head">
          <div class="detail-main">
            <div class="detail-date">{{ formatDate(session.startedAt) }}</div>
            <div class="detail-sub">
              {{ formatWeekday(session.startedAt) }} · {{ formatTime(session.startedAt) }}
              <template v-if="session.coach"> · 教练 {{ session.coach }}</template>
            </div>
          </div>
          <span
            class="kind-badge"
            :class="{
              'kind-badge--solo': session.kind === 'solo',
              'kind-badge--test': session.kind === 'test'
            }"
          >{{ sessionKindLabel(session.kind) }}</span>
        </div>

        <div class="tags">
          <MuscleTag v-for="m in session.muscles" :key="m" :muscle="m" />
          <MuscleTag v-if="!session.muscles.length" :muscle="'未标记'" />
          <span v-if="session.rpe" class="rpe-pill">RPE {{ session.rpe }}</span>
        </div>

        <div class="stat-grid">
          <div v-for="tile in tiles" :key="tile.label" class="stat-tile">
            <b>{{ tile.value }}</b>
            <span>{{ tile.label }}</span>
          </div>
        </div>

        <div v-if="session.notes" class="notes">
          <div class="notes-label">课后小结</div>
          <div class="notes-text">{{ session.notes }}</div>
        </div>

        <button class="detail-repeat" type="button" @click="onRepeat">
          <van-icon name="replay" />
          按照这节课再练一次
        </button>
      </div>

      <div class="section-title">
        动作明细
        <span class="count-pill">{{ session.blocks.length }} 个动作</span>
      </div>

      <div v-for="(block, index) in session.blocks" :key="block.id" class="card">
        <div class="block-head">
          <span class="block-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="block-name">{{ block.name || '未命名动作' }}</span>
          <span v-if="prExercises.has(block.exerciseId)" class="pr-badge" title="个人最佳">PR</span>
          <span v-if="block.sets.length" class="block-sets">{{ block.sets.length }} 组</span>
          <MuscleTag v-if="exerciseById(block.exerciseId)" :muscle="exerciseById(block.exerciseId).muscle" />
          <button
            v-if="exerciseById(block.exerciseId)"
            class="text-btn block-cue-btn"
            type="button"
            @click="router.push(`/exercises/${block.exerciseId}`)"
          >要点</button>
        </div>

        <div v-if="block.sets.length" class="set-table">
          <div v-for="(set, i) in block.sets" :key="set.id" class="set-line">
            <span class="set-no">{{ i + 1 }}</span>
            <span class="set-main">
              <template v-if="set.unit === 'sec'">{{ set.reps }} 秒</template>
              <template v-else>
                {{ set.reps }} 次
                <span v-if="set.weightKg" class="set-weight">× {{ set.weightKg }} kg</span>
              </template>
            </span>
            <span class="set-extra">
              <template v-if="set.restSec">休 {{ set.restSec }}s</template>
              <template v-if="set.note"> · {{ set.note }}</template>
            </span>
          </div>
        </div>
        <div v-else class="muted">只记了要点，没记组次</div>

        <div v-if="cueTextOf(block).length" class="cue-box">
          <div class="cue-title">
            <van-icon name="bulb-o" />
            动作要点
          </div>
          <div v-for="cue in cueTextOf(block)" :key="cue.id" class="cue-item">
            <span class="cue-dot"></span>
            <span class="cue-text">
              {{ cue.text }}
              <span v-if="cue.source" class="cue-source">{{ cue.source }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>

    <EmptyState v-else-if="ready" cat mood="curious" text="果冻也没找到这节课" />

    <div v-if="ready && session" class="sticky-bar" :class="{ 'sticky-bar--inline': embedded }">
      <van-button round plain type="default" class="btn-sm" @click="leaveTo(`/record?id=${session.id}`)">编辑</van-button>
      <van-button round type="primary" @click="onSaveTemplate">存为模板</van-button>
      <van-button round plain type="danger" class="btn-sm" @click="onDelete">删除</van-button>
    </div>
  </div>
</template>

<style scoped>
.detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.detail-main {
  min-width: 0;
}

.detail-date {
  font-size: 20px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.2;
}

.detail-sub {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--sub);
}

.tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.rpe-pill {
  font-size: 12px;
  font-weight: 800;
  color: #b45309;
  background: rgba(245, 158, 11, 0.14);
  padding: 3px 8px;
  border-radius: 999px;
  white-space: nowrap;
}

[data-theme='dark'] .rpe-pill {
  color: #fbbf24;
}

.notes {
  margin-top: 15px;
  padding: 12px 13px;
  border-radius: 15px;
  background: var(--surface-2);
}

.notes-label {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--sub);
  margin-bottom: 5px;
}

.notes-text {
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--ink-soft);
  white-space: pre-wrap;
}

.detail-repeat {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin-top: 14px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--surface-2);
  color: var(--accent-strong);
  font-size: 13px;
  font-weight: 800;
}

.detail-repeat .van-icon {
  font-size: 15px;
}

.detail-repeat:active {
  transform: scale(0.99);
  background: var(--accent-soft);
}

.block-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 13px;
}

.block-index {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 11px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-variant-numeric: tabular-nums;
}

[data-theme='dark'] .block-index {
  background: var(--accent-soft);
  color: var(--accent);
}

.block-name {
  flex: 1 1 120px;
  min-width: 0;
  font-size: 15.5px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.35;
}

.pr-badge {
  flex: none;
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
  padding: 4px 6px;
  border-radius: 6px;
  background: rgba(245, 158, 11, 0.16);
  color: #b45309;
  letter-spacing: 0.02em;
}

[data-theme='dark'] .pr-badge {
  color: #fbbf24;
}

.block-sets {
  flex: none;
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  padding: 4px 7px;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--sub);
  font-variant-numeric: tabular-nums;
}

.block-cue-btn {
  padding: 4px 2px;
  font-size: 12.5px;
}

.set-table {
  border-radius: 14px;
  background: var(--surface-2);
  padding: 2px 12px;
}

.set-line {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr) auto;
  column-gap: 8px;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
  font-size: 14px;
}

.set-line:last-child {
  border-bottom: none;
  padding-bottom: 8px;
}

.set-no {
  width: 20px;
  height: 20px;
  border-radius: 7px;
  background: var(--surface);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  color: var(--sub);
  font-variant-numeric: tabular-nums;
}

.set-main {
  font-weight: 700;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.set-weight {
  display: inline-block;
  margin-left: 4px;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 12px;
  font-weight: 800;
  line-height: 1.3;
}

.set-extra {
  text-align: right;
  font-size: 12px;
  color: var(--sub);
}

.cue-box {
  margin-top: 12px;
  padding: 11px 12px;
  border-radius: 14px;
  background: var(--surface-2);
}

.cue-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ink-soft);
  margin-bottom: 4px;
}

.cue-title .van-icon {
  color: var(--amber);
  font-size: 13px;
}

.cue-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 3px 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ink-soft);
}

.cue-dot {
  flex: none;
  width: 5px;
  height: 5px;
  margin-top: 7px;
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

.sticky-bar .van-button {
  min-width: 0;
  height: 46px;
}

.sticky-bar .btn-sm {
  flex: 0 0 76px;
}
</style>
