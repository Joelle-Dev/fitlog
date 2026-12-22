<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast, showConfirmDialog } from 'vant';
import ExercisePickerSheet from '../components/ExercisePickerSheet.vue';
import MuscleTag from '../components/MuscleTag.vue';
import { PLAN_SPLITS, createPlanDraft, emptyPlanBlock, validatePlan } from '../utils/plans.js';
import { usePlans } from '../composables/usePlans.js';
import { useExercises } from '../composables/useExercises.js';

const route = useRoute();
const router = useRouter();
const { ensure, byId, save, remove } = usePlans();
const { ensure: ensureExercises, byId: exerciseById } = useExercises();

const draft = ref(createPlanDraft());
const pickerShow = ref(false);
const pickingBlock = ref(null);
const saving = ref(false);
const isNew = ref(true);

onMounted(async () => {
  await Promise.all([ensure(), ensureExercises()]);
  isNew.value = route.params.id === 'new';
  if (!isNew.value) {
    const plan = byId(route.params.id);
    if (plan) {
      draft.value = createPlanDraft({
        ...plan,
        blocks: plan.blocks.map((block) => ({ ...block }))
      });
    }
  }
});

function addBlock() {
  draft.value.blocks.push(emptyPlanBlock());
}

function pickExercise(block) {
  pickingBlock.value = block;
  pickerShow.value = true;
}

function onSelectExercise(exercise) {
  if (pickingBlock.value) {
    pickingBlock.value.exerciseId = exercise.id;
    pickingBlock.value.name = exercise.name;
  }
  pickerShow.value = false;
}

async function onSave() {
  const error = validatePlan(draft.value);
  if (error) {
    showToast(error);
    return;
  }
  saving.value = true;
  try {
    await save(draft.value);
    showToast('计划已保存');
    router.replace('/plans');
  } catch (err) {
    showToast(err.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

function onDelete() {
  if (isNew.value) return;
  showConfirmDialog({
    title: `删除「${draft.value.name || '这个计划'}」？`,
    message: '删除后无法恢复。',
    confirmButtonText: '删除',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      await remove(draft.value.id);
      showToast('计划已删除');
      router.replace('/plans');
    })
    .catch(() => {});
}
</script>

<template>
  <div class="page page--full">
    <van-nav-bar
      :title="isNew ? '新建计划' : '编辑计划'"
      left-text="返回"
      left-arrow
      fixed
      placeholder
      safe-area-inset-top
      @click-left="router.back()"
    >
      <template v-if="!isNew" #right>
        <button class="nav-icon-btn" type="button" aria-label="删除计划" @click="onDelete">
          <van-icon name="delete-o" size="20" />
        </button>
      </template>
    </van-nav-bar>

    <div class="page-body">
      <div class="card">
        <div class="form-label">计划名称</div>
        <van-field v-model="draft.name" class="soft-field" placeholder="如：推日 A / 每周三腿日" maxlength="40" />

        <div class="form-label">分化</div>
        <div class="chip-row">
          <button
            v-for="item in PLAN_SPLITS"
            :key="item"
            class="chip"
            :class="{ 'is-active': draft.split === item }"
            type="button"
            @click="draft.split = draft.split === item ? '' : item"
          >{{ item }}</button>
        </div>
      </div>

      <div class="section-title">
        动作安排
        <span class="count-pill">{{ draft.blocks.length }} 个动作</span>
      </div>

      <div v-for="(block, index) in draft.blocks" :key="block.id" class="card plan-block">
        <div class="block-head">
          <span class="block-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <button class="block-name" type="button" @click="pickExercise(block)">
            <span class="block-name-text">{{ block.name || '选择动作' }}</span>
            <van-icon name="arrow-down" class="block-arrow" />
          </button>
          <MuscleTag v-if="exerciseById(block.exerciseId)" :muscle="exerciseById(block.exerciseId).muscle" />
          <button class="circle-btn" type="button" aria-label="删除动作" @click="draft.blocks.splice(index, 1)">
            <van-icon name="cross" />
          </button>
        </div>

        <div class="target-grid">
          <label class="target-col">
            <span class="target-label">组数</span>
            <input v-model.number="block.targetSets" class="target-input" type="number" inputmode="numeric" />
          </label>
          <label class="target-col">
            <span class="target-label">每组次数</span>
            <input v-model.number="block.targetReps" class="target-input" type="number" inputmode="numeric" />
          </label>
          <label class="target-col">
            <span class="target-label">目标重量 kg</span>
            <input v-model.number="block.targetWeightKg" class="target-input" type="number" inputmode="decimal" />
          </label>
        </div>

        <van-field v-model="block.note" class="soft-field" placeholder="编排备注（递减组、超级组…）" maxlength="200" />
      </div>

      <button class="dashed-btn" type="button" @click="addBlock">
        <van-icon name="plus" /> 添加动作
      </button>
    </div>

    <div class="sticky-bar">
      <van-button type="primary" block round :loading="saving" @click="onSave">保存计划</van-button>
    </div>

    <ExercisePickerSheet v-model:show="pickerShow" @select="onSelectExercise" />
  </div>
</template>

<style scoped>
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

.block-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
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
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: none;
  padding: 0;
  color: var(--ink);
  font-size: 16px;
  font-weight: 800;
  text-align: left;
}

.block-name-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.block-arrow {
  flex: none;
  font-size: 13px;
  color: var(--sub);
}

.circle-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--sub);
  font-size: 12px;
}

.circle-btn:active {
  background: var(--danger-soft);
  color: var(--danger);
}

.target-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 10px;
}

.target-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 4px 6px;
  border-radius: 10px;
  background: var(--surface-2);
  min-width: 0;
}

.target-label {
  font-size: 10px;
  font-weight: 700;
  color: var(--sub);
  letter-spacing: 0.02em;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.target-input {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--ink);
  font-size: 17px;
  font-weight: 800;
  text-align: center;
  padding: 0;
  outline: none;
  font-variant-numeric: tabular-nums;
  -moz-appearance: textfield;
  appearance: textfield;
}

.target-input::-webkit-outer-spin-button,
.target-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.dashed-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 13px 12px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  background: transparent;
  color: var(--ink-soft);
  font-size: 14px;
  font-weight: 700;
}

.dashed-btn:active {
  background: var(--surface);
}

.dashed-btn .van-icon {
  color: var(--accent-strong);
  font-weight: 800;
}
</style>
