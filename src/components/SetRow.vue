<script setup>
defineProps({
  set: { type: Object, required: true },
  index: { type: Number, required: true },
  removable: { type: Boolean, default: true }
});

defineEmits(['remove']);

function toggleUnit(set) {
  set.unit = set.unit === 'sec' ? 'reps' : 'sec';
  if (set.unit === 'sec') set.weightKg = 0;
}
</script>

<template>
  <div class="set-row">
    <div class="set-main">
      <span class="set-no">{{ index + 1 }}</span>
      <input
        v-model.number="set.reps"
        class="set-input"
        type="number"
        inputmode="decimal"
        :placeholder="set.unit === 'sec' ? '秒' : '次'"
        aria-label="次数或秒数"
      />
      <button
        class="unit-btn"
        :class="{ 'is-sec': set.unit === 'sec' }"
        type="button"
        :aria-label="`切换单位，当前${set.unit === 'sec' ? '秒' : '次'}`"
        @click="toggleUnit(set)"
      >{{ set.unit === 'sec' ? '秒' : '次' }}</button>
      <input
        v-if="set.unit !== 'sec'"
        v-model.number="set.weightKg"
        class="set-input"
        type="number"
        inputmode="decimal"
        placeholder="kg"
        aria-label="重量（kg）"
      />
      <input
        v-model.number="set.restSec"
        class="set-input set-input--rest"
        type="number"
        inputmode="numeric"
        placeholder="休s"
        aria-label="休息秒数"
      />
      <button
        v-if="removable"
        class="set-del"
        type="button"
        aria-label="删除这一组"
        @click="$emit('remove')"
      >
        <van-icon name="cross" />
      </button>
    </div>
    <div class="set-note-row">
      <input v-model="set.note" class="set-note" type="text" placeholder="备注（可选）" aria-label="组备注" />
    </div>
  </div>
</template>

<style scoped>
.set-row {
  background: var(--surface-2);
  border-radius: 12px;
  padding: 8px;
  margin-bottom: 8px;
}

.set-row:last-of-type {
  margin-bottom: 10px;
}

.set-main {
  display: flex;
  align-items: center;
  gap: 6px;
}

.set-no {
  flex: none;
  width: 18px;
  text-align: center;
  font-size: 12px;
  font-weight: 800;
  color: var(--sub);
  font-variant-numeric: tabular-nums;
}

.set-input {
  flex: 1;
  min-width: 0;
  height: 36px;
  border: none;
  border-radius: 9px;
  background: var(--surface);
  color: var(--ink);
  font-size: 16px;
  font-weight: 700;
  text-align: center;
  padding: 0 4px;
  outline: none;
  -moz-appearance: textfield;
  appearance: textfield;
}

.set-input::-webkit-outer-spin-button,
.set-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.set-input::placeholder {
  color: var(--sub);
  font-weight: 500;
  opacity: 0.8;
}

.set-input--rest {
  flex: 0.85;
}

.unit-btn {
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--sub);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
}

.unit-btn.is-sec {
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  border-color: var(--accent);
  color: var(--cat-ink);
  font-weight: 800;
}

.set-del {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--sub);
  font-size: 12px;
}

.set-del:active {
  background: var(--danger-soft);
  color: var(--danger);
}

.set-note-row {
  margin-top: 5px;
  padding-left: 24px;
}

.set-note {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--ink-soft);
  font-size: 16px;
  padding: 3px 0;
  outline: none;
}

.set-note::placeholder {
  color: var(--sub);
  opacity: 0.7;
}
</style>
