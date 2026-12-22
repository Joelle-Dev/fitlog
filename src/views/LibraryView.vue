<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { showConfirmDialog, showToast } from 'vant';
import MuscleTag from '../components/MuscleTag.vue';
import EmptyState from '../components/EmptyState.vue';
import ExerciseFormSheet from '../components/ExerciseFormSheet.vue';
import EquipmentFormSheet from '../components/EquipmentFormSheet.vue';
import { MUSCLES, muscleColor } from '../utils/exercises.js';
import { useExercises } from '../composables/useExercises.js';
import { useEquipment } from '../composables/useEquipment.js';

const router = useRouter();
const {
  exercises,
  ensure: ensureExercises,
  remove: removeExercise
} = useExercises();
const {
  equipment,
  ensure: ensureEquipment,
  namesOf,
  remove: removeEquipment
} = useEquipment();

const ready = ref(false);
const activeTab = ref('exercises');
const keyword = ref('');
const muscle = ref('');
const exerciseSheetShow = ref(false);
const equipmentSheetShow = ref(false);
const editingExercise = ref(null);
const editingEquipment = ref(null);

onMounted(async () => {
  await Promise.all([ensureExercises(), ensureEquipment()]);
  ready.value = true;
});

const filteredExercises = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  return exercises.filter((item) => {
    if (muscle.value && item.muscle !== muscle.value) return false;
    if (kw && !item.name.toLowerCase().includes(kw)) return false;
    return true;
  });
});

function openExercise(item = null) {
  editingExercise.value = item;
  exerciseSheetShow.value = true;
}

function openEquipment(item = null) {
  editingEquipment.value = item;
  equipmentSheetShow.value = true;
}

function onDeleteExercise(item) {
  showConfirmDialog({
    title: `删除「${item.name}」？`,
    message: '动作要点也会一起删除，历史课程里的记录不受影响。',
    confirmButtonText: '删除',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      await removeExercise(item.id);
      showToast('动作已删除');
    })
    .catch(() => {});
}

function onDeleteEquipment(item) {
  showConfirmDialog({
    title: `删除「${item.name}」？`,
    message: '引用它的动作会保留，只是不再显示器材名。',
    confirmButtonText: '删除',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      await removeEquipment(item.id);
      showToast('器材已删除');
    })
    .catch(() => {});
}

function usageOf(item) {
  return exercises.filter((exercise) => exercise.equipmentIds.includes(item.id)).length;
}
</script>

<template>
  <div class="page">
    <van-nav-bar title="训练库" fixed placeholder safe-area-inset-top>
      <template #right>
        <button
          class="nav-add"
          type="button"
          :aria-label="activeTab === 'exercises' ? '新建动作' : '新建器材'"
          @click="activeTab === 'exercises' ? openExercise() : openEquipment()"
        >
          <van-icon name="plus" />
          <span>{{ activeTab === 'exercises' ? '新建动作' : '新建器材' }}</span>
        </button>
      </template>
    </van-nav-bar>

    <van-tabs v-model:active="activeTab">
      <van-tab name="exercises">
        <template #title>
          动作库 <span class="tab-count">{{ exercises.length }}</span>
        </template>
        <div class="page-body">
          <van-search v-model="keyword" class="lib-search" placeholder="搜索动作" />
          <div class="chip-scroll">
            <button class="chip" :class="{ 'is-active': !muscle }" type="button" @click="muscle = ''">全部</button>
            <button
              v-for="item in MUSCLES"
              :key="item"
              class="chip"
              :class="{ 'is-active': muscle === item }"
              type="button"
              @click="muscle = item"
            >{{ item }}</button>
          </div>

          <template v-if="ready && filteredExercises.length">
            <div
              v-for="item in filteredExercises"
              :key="item.id"
              class="card row-card"
              @click="router.push(`/exercises/${item.id}`)"
            >
              <span
                class="row-avatar"
                :style="{ background: `${muscleColor(item.muscle)}22`, color: muscleColor(item.muscle) }"
              >{{ item.name.slice(0, 1) }}</span>
              <div class="row-main">
                <div class="row-name">{{ item.name }}</div>
                <div class="row-sub">
                  <MuscleTag :muscle="item.muscle" />
                  <span v-if="namesOf(item.equipmentIds).length" class="row-eq">
                    {{ namesOf(item.equipmentIds).join(' / ') }}
                  </span>
                </div>
              </div>
              <div class="row-side">
                <span v-if="item.cues.length" class="cue-count">{{ item.cues.length }} 要点</span>
                <button class="icon-mini" type="button" aria-label="编辑动作" @click.stop="openExercise(item)">
                  <van-icon name="edit" />
                </button>
                <button class="icon-mini icon-mini--danger" type="button" aria-label="删除动作" @click.stop="onDeleteExercise(item)">
                  <van-icon name="delete-o" />
                </button>
              </div>
            </div>
          </template>

          <EmptyState v-else-if="ready" emoji="🏋️" text="动作库还空着，把教练教的动作记进来">
            <van-button size="small" round type="primary" @click="openExercise()">新建动作</van-button>
          </EmptyState>
        </div>
      </van-tab>

      <van-tab name="equipment">
        <template #title>
          器材库 <span class="tab-count">{{ equipment.length }}</span>
        </template>
        <div class="page-body">
          <template v-if="ready && equipment.length">
            <div v-for="item in equipment" :key="item.id" class="card row-card">
              <span class="row-avatar row-avatar--muted">
                <van-icon name="setting-o" />
              </span>
              <div class="row-main">
                <div class="row-name">{{ item.name }}</div>
                <div class="row-sub">
                  <span class="muscle-tag muscle-tag--muted">{{ item.kind }}</span>
                  <span class="row-eq">{{ usageOf(item) }} 个动作在用</span>
                </div>
              </div>
              <div class="row-side">
                <button class="icon-mini" type="button" aria-label="编辑器材" @click="openEquipment(item)">
                  <van-icon name="edit" />
                </button>
                <button class="icon-mini icon-mini--danger" type="button" aria-label="删除器材" @click="onDeleteEquipment(item)">
                  <van-icon name="delete-o" />
                </button>
              </div>
            </div>
          </template>

          <EmptyState v-else-if="ready" emoji="🛠" text="把常用器材记下来，动作好归类">
            <van-button size="small" round type="primary" @click="openEquipment()">新建器材</van-button>
          </EmptyState>
        </div>
      </van-tab>
    </van-tabs>

    <ExerciseFormSheet v-model:show="exerciseSheetShow" :exercise="editingExercise" />
    <EquipmentFormSheet v-model:show="equipmentSheetShow" :equipment="editingEquipment" />
  </div>
</template>

<style scoped>
.nav-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 32px;
  padding: 0 11px 0 8px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #a9e85f 0%, #89d73a 100%);
  color: var(--accent-ink);
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 6px 14px rgba(95, 165, 20, 0.2);
}

.nav-add .van-icon {
  font-size: 14px;
  font-weight: 800;
}

.nav-add:active {
  transform: scale(0.94);
}

.tab-count {
  display: inline-block;
  margin-left: 4px;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 11px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.lib-search {
  padding: 4px 0 8px;
}

.lib-search :deep(.van-search__content) {
  border-radius: 12px;
  padding: 6px 10px;
}

.row-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 14px;
  cursor: pointer;
  transition: transform 0.12s ease;
}

.row-card:active {
  transform: scale(0.985);
}

.row-avatar {
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  font-weight: 800;
}

.row-avatar--muted {
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 18px;
}

.row-main {
  flex: 1;
  min-width: 0;
}

.row-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.row-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  flex-wrap: wrap;
}

.row-eq {
  font-size: 12px;
  color: var(--sub);
}

.row-side {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
}

.cue-count {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-strong);
  background: var(--accent-soft);
  border-radius: 999px;
  padding: 4px 8px;
  margin-right: 2px;
  white-space: nowrap;
}

.icon-mini {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--sub);
  font-size: 15px;
}

.icon-mini:active {
  background: var(--surface-2);
  color: var(--ink);
}

.icon-mini--danger:active {
  background: var(--danger-soft);
  color: var(--danger);
}
</style>
