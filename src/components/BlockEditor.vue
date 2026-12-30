<script setup>
import { computed, ref } from 'vue';
import { showToast } from 'vant';
import SetRow from './SetRow.vue';
import MuscleTag from './MuscleTag.vue';
import ExercisePickerSheet from './ExercisePickerSheet.vue';
import { emptySet, makeSets } from '../utils/sessions.js';
import { useExercises } from '../composables/useExercises.js';
import { useSessions } from '../composables/useSessions.js';
import { uid } from '../utils/id.js';
import { formatDateShort } from '../utils/format.js';

const props = defineProps({
  block: { type: Object, required: true },
  index: { type: Number, default: -1 },
  showCues: { type: Boolean, default: true },
  excludeSessionId: { type: String, default: '' }
});

const emit = defineEmits(['remove', 'exercise-change']);

const { byId, addCue, removeCue } = useExercises();
const { sessions } = useSessions();
const pickerShow = ref(false);
const cueText = ref('');
const quickCount = ref(3);
const quickReps = ref(12);

const exercise = computed(() => byId(props.block.exerciseId));

const lastRecord = computed(() => {
  const exerciseId = props.block.exerciseId;
  if (!exerciseId) return null;
  for (const session of sessions) {
    if (session.id === props.excludeSessionId) continue;
    const block = (session.blocks || []).find(
      (item) => item.exerciseId === exerciseId && (item.sets || []).length
    );
    if (block) return { session, sets: block.sets };
  }
  return null;
});

function formatSet(set) {
  if (set.unit === 'sec') return `${set.reps}秒`;
  if (set.weightKg) return `${set.reps}×${set.weightKg}kg`;
  return `${set.reps}次`;
}

const lastSummary = computed(() => {
  if (!lastRecord.value) return '';
  const parts = lastRecord.value.sets.slice(0, 4).map(formatSet);
  if (lastRecord.value.sets.length > 4) parts.push('…');
  return parts.join(' · ');
});

function applyLast() {
  if (!lastRecord.value) return;
  props.block.sets.splice(
    0,
    props.block.sets.length,
    ...lastRecord.value.sets.map((set) => ({
      id: uid('set'),
      reps: set.reps,
      weightKg: set.unit === 'sec' ? 0 : set.weightKg,
      restSec: set.restSec,
      unit: set.unit === 'sec' ? 'sec' : 'reps',
      note: set.note || ''
    }))
  );
  showToast('已沿用上次的组次');
}

function addSet() {
  const last = props.block.sets[props.block.sets.length - 1];
  const next = emptySet();
  if (last) {
    next.reps = last.reps;
    next.restSec = last.restSec;
    next.unit = last.unit || 'reps';
    next.weightKg = next.unit === 'sec' ? 0 : last.weightKg;
  }
  props.block.sets.push(next);
}

function removeSet(index) {
  props.block.sets.splice(index, 1);
}

function quickFill() {
  const sets = makeSets(quickCount.value, quickReps.value, 0, 60);
  props.block.sets.splice(0, props.block.sets.length, ...sets);
}

function onSelectExercise(picked) {
  props.block.exerciseId = picked.id;
  props.block.name = picked.name;
  pickerShow.value = false;
  emit('exercise-change', picked);
}

async function onAddCue() {
  const text = cueText.value.trim();
  if (!text) return;
  if (!props.block.exerciseId) {
    showToast('先选动作再记要点');
    return;
  }
  try {
    await addCue(props.block.exerciseId, text);
    cueText.value = '';
    showToast('要点已存进动作库');
  } catch (err) {
    showToast(err.message || '要点保存失败');
  }
}
</script>

<template>
  <div class="card block-card">
    <div class="block-head">
      <span v-if="index >= 0" class="block-index">{{ index + 1 }}</span>
      <button class="block-name" type="button" @click="pickerShow = true">
        <span class="block-name-text">{{ block.name || '选择动作' }}</span>
        <van-icon name="arrow-down" class="block-name-arrow" />
      </button>
      <MuscleTag v-if="exercise" :muscle="exercise.muscle" />
      <button class="circle-btn" type="button" aria-label="删除动作" @click="emit('remove')">
        <van-icon name="cross" />
      </button>
    </div>

    <div v-if="lastRecord" class="last-perf">
      <div class="last-perf-main">
        <span class="last-perf-tag">上次</span>
        <span class="last-perf-text">{{ lastSummary }}</span>
        <span class="last-perf-date">{{ formatDateShort(lastRecord.session.startedAt) }}</span>
      </div>
      <button v-if="!block.sets.length" class="last-perf-apply" type="button" @click="applyLast">沿用</button>
    </div>

    <template v-if="block.sets.length">
      <SetRow
        v-for="(set, index) in block.sets"
        :key="set.id"
        :set="set"
        :index="index"
        @remove="removeSet(index)"
      />
      <button class="add-row-btn" type="button" @click="addSet">＋ 添加一组（沿用上一组）</button>
    </template>

    <template v-else>
      <div class="quick-box">
        <span class="quick-label">快填组次</span>
        <div class="quick-controls">
          <input v-model.number="quickCount" class="quick-input" type="number" inputmode="numeric" aria-label="组数" />
          <span>组 ×</span>
          <input v-model.number="quickReps" class="quick-input" type="number" inputmode="numeric" aria-label="次数" />
          <span>次</span>
          <button class="quick-btn" type="button" @click="quickFill">铺组</button>
        </div>
      </div>
      <div class="quick-hint">只记动作和要点也行，组次可以留空</div>
    </template>

    <div v-if="showCues && block.exerciseId" class="cue-box">
      <div class="cue-title">
        <van-icon name="bulb-o" />
        教练要点 · 存进动作库
      </div>
      <div v-for="cue in exercise?.cues || []" :key="cue.id" class="cue-item">
        <span class="cue-dot"></span>
        <span class="cue-text">{{ cue.text }}</span>
        <span v-if="cue.source" class="cue-source">{{ cue.source }}</span>
        <button class="cue-del" type="button" aria-label="删除要点" @click="removeCue(block.exerciseId, cue.id)">
          <van-icon name="cross" />
        </button>
      </div>
      <div class="cue-input">
        <input
          v-model="cueText"
          class="cue-field"
          type="text"
          placeholder="教练说的发力点、易错点…"
          @keyup.enter="onAddCue"
        />
        <button class="text-btn" type="button" @click="onAddCue">记下</button>
      </div>
    </div>

    <ExercisePickerSheet v-model:show="pickerShow" @select="onSelectExercise" />
  </div>
</template>

<style scoped>
.block-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.block-index {
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 12.5px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.block-name {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: none;
  padding: 0;
  text-align: left;
  color: var(--ink);
  font-size: 16px;
  font-weight: 800;
}

.block-name-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.block-name-arrow {
  flex: none;
  font-size: 13px;
  color: var(--sub);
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
  background: var(--surface-2);
  color: var(--sub);
  font-size: 12px;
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

.last-perf {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  margin-bottom: 10px;
  border-radius: 10px;
  background: var(--surface-2);
}

.last-perf-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.last-perf-tag {
  flex: none;
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
  color: var(--accent-strong);
  background: var(--accent-soft);
  padding: 3px 6px;
  border-radius: 5px;
}

.last-perf-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
}

.last-perf-date {
  flex: none;
  font-size: 10.5px;
  color: var(--sub);
}

.last-perf-apply {
  flex: none;
  border: none;
  border-radius: 999px;
  padding: 6px 11px;
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  color: var(--cat-ink);
  font-size: 11.5px;
  font-weight: 800;
}

.last-perf-apply:active {
  transform: scale(0.94);
}

.add-row-btn {
  width: 100%;
  padding: 9px 12px;
  border: 1px dashed var(--line-strong);
  border-radius: 10px;
  background: transparent;
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 600;
}

.add-row-btn:active {
  background: var(--surface-2);
}

.quick-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
  flex-wrap: wrap;
  background: var(--surface-2);
  border-radius: 12px;
  padding: 10px 12px;
}

.quick-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--sub);
}

.quick-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--sub);
}

.quick-input {
  width: 44px;
  height: 34px;
  border: none;
  border-radius: 8px;
  background: var(--surface);
  color: var(--ink);
  font-size: 14px;
  font-weight: 700;
  text-align: center;
  outline: none;
  -moz-appearance: textfield;
  appearance: textfield;
}

.quick-input::-webkit-outer-spin-button,
.quick-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.quick-btn {
  border: none;
  height: 34px;
  padding: 0 12px;
  border-radius: 8px;
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  color: var(--cat-ink);
  font-size: 13px;
  font-weight: 700;
}

.quick-btn:active {
  transform: scale(0.96);
}

.quick-hint {
  margin-top: 8px;
  font-size: 12px;
  color: var(--sub);
}

.cue-box {
  margin-top: 14px;
  padding: 12px;
  border-radius: 12px;
  background: var(--surface-2);
}

.cue-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-soft);
  margin-bottom: 4px;
}

.cue-title .van-icon {
  color: var(--amber);
  font-size: 14px;
}

.cue-item {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 5px 0;
  font-size: 13px;
  line-height: 1.5;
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
  flex: none;
  margin-top: 1px;
  font-size: 10px;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 4px;
  background: var(--line);
  color: var(--sub);
}

.cue-del {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--sub);
  font-size: 11px;
  border-radius: 50%;
}

.cue-del::after {
  content: '';
  position: absolute;
  inset: -6px;
}

.cue-del:active {
  color: var(--danger);
  background: var(--danger-soft);
}

.cue-input {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}

.cue-field {
  flex: 1;
  min-width: 0;
  border: none;
  border-radius: 9px;
  background: var(--surface);
  padding: 9px 10px;
  font-size: 16px;
  color: var(--ink);
  outline: none;
}

.cue-field::placeholder {
  color: var(--sub);
  opacity: 0.8;
}
</style>
