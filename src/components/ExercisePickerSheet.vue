<script setup>
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import MuscleTag from './MuscleTag.vue';
import { MUSCLES, muscleColor } from '../utils/exercises.js';
import { useExercises } from '../composables/useExercises.js';

const props = defineProps({
  show: { type: Boolean, default: false }
});

const emit = defineEmits(['update:show', 'select']);

const { exercises, ensure, create } = useExercises();
const keyword = ref('');
const muscle = ref('');

watch(
  () => props.show,
  async (visible) => {
    if (visible) {
      await ensure();
      keyword.value = '';
      muscle.value = '';
    }
  }
);

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  return exercises.filter((item) => {
    if (muscle.value && item.muscle !== muscle.value) return false;
    if (kw && !item.name.toLowerCase().includes(kw)) return false;
    return true;
  });
});

const existsElsewhere = computed(() => {
  const name = keyword.value.trim().toLowerCase();
  if (!name) return false;
  return exercises.some((item) => item.name.toLowerCase() === name);
});

const canCreate = computed(() => {
  const name = keyword.value.trim();
  if (!name) return false;
  return !existsElsewhere.value;
});

async function onCreate() {
  try {
    const created = await create({ name: keyword.value.trim(), muscle: muscle.value || '全身' });
    emit('select', created);
  } catch (err) {
    showToast(err.message || '创建失败');
  }
}

function close() {
  emit('update:show', false);
}
</script>

<template>
  <van-popup
    :show="props.show"
    position="bottom"
    round
    :style="{ maxHeight: '78vh', display: 'flex', flexDirection: 'column' }"
    @update:show="close"
  >
    <div class="picker-head" v-swipe-close="() => emit('update:show', false)">
      <div class="sheet-handle"></div>
      <div class="picker-title">选择动作</div>
      <van-search v-model="keyword" placeholder="搜索动作" />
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
    </div>
    <div class="picker-list">
      <button
        v-for="item in filtered"
        :key="item.id"
        class="picker-item"
        type="button"
        @click="emit('select', item)"
      >
        <span
          class="picker-avatar"
          :style="{ background: `${muscleColor(item.muscle)}22`, color: muscleColor(item.muscle) }"
        >{{ item.name.slice(0, 1) }}</span>
        <span class="picker-name">{{ item.name }}</span>
        <MuscleTag :muscle="item.muscle" />
      </button>
      <div v-if="!filtered.length && !canCreate" class="empty-wrap">
        <div>{{ existsElsewhere ? '这个动作在其他部位里，切到「全部」看看' : '还没有动作，输入名字直接新建' }}</div>
      </div>
      <button v-if="canCreate" class="picker-item picker-item--create" type="button" @click="onCreate">
        <span class="picker-plus"><van-icon name="plus" /></span>
        <span class="picker-name">新建「{{ keyword.trim() }}」</span>
      </button>
    </div>
  </van-popup>
</template>

<style scoped>
.picker-head {
  padding: 10px 16px 2px;
  border-bottom: 1px solid var(--line);
}

.picker-title {
  font-size: 16px;
  font-weight: 800;
  text-align: center;
  margin-bottom: 2px;
  color: var(--ink);
}

.picker-head :deep(.van-search) {
  padding: 10px 0 6px;
}

.picker-head :deep(.van-search__content) {
  border-radius: 12px;
  padding: 6px 10px;
}

.picker-list {
  overflow-y: auto;
  padding: 8px 12px calc(24px + env(safe-area-inset-bottom));
}

.picker-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  border: none;
  background: none;
  padding: 10px 6px;
  border-radius: 12px;
  color: var(--ink);
  font-size: 15px;
  text-align: left;
}

.picker-item:active {
  background: var(--surface-2);
}

.picker-avatar {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 800;
}

.picker-name {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.picker-item--create {
  color: var(--accent-strong);
  font-weight: 700;
}

.picker-plus {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 16px;
}
</style>
