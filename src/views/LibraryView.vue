<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { showConfirmDialog, showToast } from 'vant';
import MuscleTag from '../components/MuscleTag.vue';
import EmptyState from '../components/EmptyState.vue';
import ExerciseFormSheet from '../components/ExerciseFormSheet.vue';
import ExerciseDetailView from './ExerciseDetailView.vue';
import EquipmentFormSheet from '../components/EquipmentFormSheet.vue';
import { MUSCLES, muscleColor, originOf } from '../utils/exercises.js';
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
const origin = ref('');
const eqOrigin = ref('');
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
    if (origin.value && originOf(item) !== origin.value) return false;
    if (muscle.value && item.muscle !== muscle.value) return false;
    if (kw && !item.name.toLowerCase().includes(kw)) return false;
    return true;
  });
});

const ORIGIN_LABELS = { course: '课程', user: '自建', dict: '词典' };
const originCount = computed(() => {
  const counts = { course: 0, user: 0, dict: 0 };
  for (const item of exercises) counts[originOf(item)] += 1;
  return counts;
});

const filteredEquipment = computed(() =>
  equipment.filter((item) => !eqOrigin.value || originOf(item) === eqOrigin.value)
);

const eqOriginCount = computed(() => {
  const counts = { course: 0, user: 0, dict: 0 };
  for (const item of equipment) counts[originOf(item)] += 1;
  return counts;
});

const detailShow = ref(false);
const detailId = ref('');

function openDetail(item) {
  detailId.value = item.id;
  detailShow.value = true;
}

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
  <div class="page page--library">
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

    <van-tabs v-model:active="activeTab" :swipeable="false" class="library-tabs">
      <van-tab name="exercises">
        <template #title>
          动作库 <span class="tab-count">{{ exercises.length }}</span>
        </template>
        <div class="page-body">
          <van-search v-model="keyword" class="lib-search" placeholder="搜索动作" />
          <div class="seg origin-seg">
            <button class="seg-btn" :class="{ 'is-active': !origin }" type="button" @click="origin = ''">全部</button>
            <button
              v-for="key in ['course', 'user', 'dict']"
              :key="key"
              class="seg-btn"
              :class="{ 'is-active': origin === key }"
              type="button"
              @click="origin = key"
            >{{ ORIGIN_LABELS[key] }} {{ originCount[key] }}</button>
          </div>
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
              @click="openDetail(item)"
            >
              <span
                class="row-avatar"
                :style="{ background: `${muscleColor(item.muscle)}22`, color: muscleColor(item.muscle) }"
              >{{ item.name.slice(0, 1) }}</span>
              <div class="row-main">
                <div class="row-name">
                  {{ item.name }}
                  <span class="ex-badge" :class="`is-${originOf(item)}`">{{ ORIGIN_LABELS[originOf(item)] }}</span>
                </div>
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

          <EmptyState v-else-if="ready" cat text="动作库还空着，把教练教的动作交给果冻">
            <van-button size="small" round type="primary" @click="openExercise()">新建动作</van-button>
          </EmptyState>
        </div>
      </van-tab>

      <van-tab name="equipment">
        <template #title>
          器材库 <span class="tab-count">{{ equipment.length }}</span>
        </template>
        <div class="page-body">
          <div class="seg origin-seg">
            <button class="seg-btn" :class="{ 'is-active': !eqOrigin }" type="button" @click="eqOrigin = ''">全部</button>
            <button
              v-for="key in ['course', 'user', 'dict']"
              :key="key"
              class="seg-btn"
              :class="{ 'is-active': eqOrigin === key }"
              type="button"
              @click="eqOrigin = key"
            >{{ ORIGIN_LABELS[key] }} {{ eqOriginCount[key] }}</button>
          </div>
          <template v-if="ready && filteredEquipment.length">
            <div v-for="item in filteredEquipment" :key="item.id" class="card row-card">
              <span class="row-avatar row-avatar--muted">
                <van-icon name="setting-o" />
              </span>
              <div class="row-main">
                <div class="row-name">
                  {{ item.name }}
                  <span class="ex-badge" :class="`is-${originOf(item)}`">{{ ORIGIN_LABELS[originOf(item)] }}</span>
                </div>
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

          <EmptyState v-else-if="ready" cat mood="curious" text="把常用器材记下来，果冻帮你归类">
            <van-button size="small" round type="primary" @click="openEquipment()">新建器材</van-button>
          </EmptyState>
        </div>
      </van-tab>
    </van-tabs>

    <ExerciseFormSheet v-model:show="exerciseSheetShow" :exercise="editingExercise" />
    <EquipmentFormSheet v-model:show="equipmentSheetShow" :equipment="editingEquipment" />

    <!-- 动作详情：下滑弹层查看，列表保持原样 -->
    <van-popup v-model:show="detailShow" position="bottom" round safe-area-inset-bottom>
      <div class="ex-sheet sheet-body" v-swipe-close="() => (detailShow = false)">
        <div class="sheet-handle"></div>
        <ExerciseDetailView
          v-if="detailShow && detailId"
          :key="detailId"
          :exercise-id="detailId"
          embedded
          @close="detailShow = false"
        />
      </div>
    </van-popup>
  </div>
</template>

<style scoped>
.origin-seg {
  display: flex;
  width: 100%;
  margin-bottom: 10px;
}

.origin-seg .seg-btn {
  flex: 1;
}

.tab-count {
  display: inline-block;
  flex: none;
  margin-left: 4px;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 11px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.page--library {
  background: var(--bg);
  background-image: none;
}

.library-tabs {
  background: var(--bg);
}

.library-tabs :deep(.van-tabs__wrap) {
  position: sticky;
  top: calc(46px + env(safe-area-inset-top));
  z-index: 18;
  background: var(--nav-bg);
  box-shadow: 0 1px 0 var(--hairline-soft);
}

.lib-search {
  --van-search-input-height: 22px;
  padding: 2px 0 10px;
  background: transparent;
}

.lib-search :deep(.van-search__content) {
  height: 34px;
  padding: 5px 11px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  box-shadow: 0 1px 2px rgba(120, 78, 52, 0.03);
}

.lib-search :deep(.van-field__left-icon) {
  margin-right: 3px;
  font-size: 15px;
  color: var(--sub);
}

.lib-search :deep(.van-field__control) {
  font-size: 13px;
  line-height: 22px;
  color: var(--ink);
}

.lib-search :deep(.van-field__control::placeholder) {
  font-size: 12.5px;
  color: var(--sub);
}

.lib-search :deep(.van-icon-clear) {
  font-size: 14px;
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
  transform: scale(0.99);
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

.icon-mini--danger:active {
  background: var(--danger-soft);
  color: var(--danger);
}
</style>
