<script setup>
import { ref, watch } from 'vue';
import { showToast } from 'vant';
import { MUSCLES, validateExerciseName } from '../utils/exercises.js';
import { useExercises } from '../composables/useExercises.js';
import { useEquipment } from '../composables/useEquipment.js';

const props = defineProps({
  show: { type: Boolean, default: false },
  exercise: { type: Object, default: null }
});

const emit = defineEmits(['update:show', 'saved']);

const { exercises, create, update } = useExercises();
const { equipment, ensure: ensureEquipment, create: createEquipment } = useEquipment();

const form = ref({ name: '', muscle: '全身', equipmentIds: [], note: '' });
const newEquipmentName = ref('');

watch(
  () => props.show,
  async (visible) => {
    if (!visible) return;
    await ensureEquipment();
    form.value = {
      name: props.exercise?.name || '',
      muscle: props.exercise?.muscle || '全身',
      equipmentIds: [...(props.exercise?.equipmentIds || [])],
      note: props.exercise?.note || ''
    };
    newEquipmentName.value = '';
  }
);

function toggleEquipment(id) {
  const index = form.value.equipmentIds.indexOf(id);
  if (index >= 0) form.value.equipmentIds.splice(index, 1);
  else form.value.equipmentIds.push(id);
}

async function onAddEquipment() {
  const name = newEquipmentName.value.trim();
  if (!name) return;
  try {
    const created = await createEquipment({ name, kind: '其他' });
    form.value.equipmentIds.push(created.id);
    newEquipmentName.value = '';
  } catch (err) {
    showToast(err.message || '器材创建失败');
  }
}

async function onSave() {
  const selfId = props.exercise?.id || null;
  const error = validateExerciseName(form.value.name, exercises, selfId);
  if (error) {
    showToast(error);
    return;
  }
  try {
    const payload = { ...form.value };
    const saved = props.exercise ? await update(props.exercise.id, payload) : await create(payload);
    emit('saved', saved);
    emit('update:show', false);
    showToast(props.exercise ? '动作已更新' : '动作已加入库');
  } catch (err) {
    showToast(err.message || '保存失败');
  }
}
</script>

<template>
  <van-popup
    :show="props.show"
    position="bottom"
    round
    @update:show="emit('update:show', $event)"
  >
    <div class="form-sheet">
      <div class="sheet-handle"></div>
      <div class="form-title">{{ props.exercise ? '编辑动作' : '新建动作' }}</div>

      <div class="form-label">动作名称</div>
      <van-field v-model="form.name" class="soft-field" placeholder="如：杠铃深蹲" maxlength="40" />

      <div class="form-label">目标部位</div>
      <div class="chip-row">
        <button
          v-for="item in MUSCLES"
          :key="item"
          class="chip"
          :class="{ 'is-active': form.muscle === item }"
          type="button"
          @click="form.muscle = item"
        >{{ item }}</button>
      </div>

      <div class="form-label">使用器材</div>
      <div class="chip-row">
        <button
          v-for="item in equipment"
          :key="item.id"
          class="chip"
          :class="{ 'is-active': form.equipmentIds.includes(item.id) }"
          type="button"
          @click="toggleEquipment(item.id)"
        >{{ item.name }}</button>
      </div>
      <div class="inline-add">
        <van-field v-model="newEquipmentName" placeholder="没有？顺手加一个器材" @keyup.enter="onAddEquipment" />
        <button class="text-btn" type="button" @click="onAddEquipment">添加</button>
      </div>

      <div class="form-label">备注</div>
      <van-field v-model="form.note" type="textarea" rows="2" class="soft-field" placeholder="动作版本、变式说明…" maxlength="500" />

      <van-button type="primary" block round class="save-btn" @click="onSave">
        {{ props.exercise ? '保存修改' : '加入动作库' }}
      </van-button>
    </div>
  </van-popup>
</template>

<style scoped>
.form-sheet {
  padding: 10px 16px calc(24px + env(safe-area-inset-bottom));
  max-height: 84vh;
  overflow-y: auto;
}

.form-title {
  font-size: 16px;
  font-weight: 800;
  text-align: center;
  color: var(--ink);
  margin-bottom: 4px;
}

.form-title + .form-label {
  margin-top: 12px;
}

.save-btn {
  margin-top: 22px;
  height: 46px;
  font-size: 15px;
}
</style>
