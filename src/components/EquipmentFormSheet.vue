<script setup>
import { ref, watch } from 'vue';
import { showToast } from 'vant';
import { EQUIPMENT_KINDS, validateEquipmentName } from '../utils/exercises.js';
import { useEquipment } from '../composables/useEquipment.js';

const props = defineProps({
  show: { type: Boolean, default: false },
  equipment: { type: Object, default: null }
});

const emit = defineEmits(['update:show', 'saved']);

const { equipment: equipmentList, create, update } = useEquipment();
const form = ref({ name: '', kind: '其他', note: '' });

watch(
  () => props.show,
  (visible) => {
    if (!visible) return;
    form.value = {
      name: props.equipment?.name || '',
      kind: props.equipment?.kind || '其他',
      note: props.equipment?.note || ''
    };
  }
);

async function onSave() {
  const selfId = props.equipment?.id || null;
  const error = validateEquipmentName(form.value.name, equipmentList, selfId);
  if (error) {
    showToast(error);
    return;
  }
  try {
    const saved = props.equipment ? await update(props.equipment.id, form.value) : await create(form.value);
    emit('saved', saved);
    emit('update:show', false);
    showToast(props.equipment ? '器材已更新' : '器材已添加');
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
      <div class="form-title">{{ props.equipment ? '编辑器材' : '新建器材' }}</div>

      <div class="form-label">器材名称</div>
      <van-field v-model="form.name" class="soft-field" placeholder="如：史密斯机" maxlength="40" />

      <div class="form-label">器材类型</div>
      <div class="chip-row">
        <button
          v-for="item in EQUIPMENT_KINDS"
          :key="item"
          class="chip"
          :class="{ 'is-active': form.kind === item }"
          type="button"
          @click="form.kind = item"
        >{{ item }}</button>
      </div>

      <div class="form-label">备注</div>
      <van-field v-model="form.note" type="textarea" rows="2" class="soft-field" placeholder="在健身房的位置、调节方式…" maxlength="500" />

      <van-button type="primary" block round class="save-btn" @click="onSave">
        {{ props.equipment ? '保存修改' : '添加器材' }}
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
