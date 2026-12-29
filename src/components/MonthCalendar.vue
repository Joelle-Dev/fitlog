<script setup>
import { computed } from 'vue';
import { buildMonthCalendar, WEEKDAY_LABELS } from '../utils/calendar.js';
import { muscleColor } from '../utils/exercises.js';

const props = defineProps({
  year: { type: Number, required: true },
  month: { type: Number, required: true },
  sessions: { type: Array, default: () => [] },
  selectedKey: { type: String, default: '' },
  exerciseMuscles: { type: Object, default: () => ({}) },
  compact: { type: Boolean, default: false }
});

defineEmits(['select']);

const KIND_SHORT = {
  pt: '私教',
  solo: '自主',
  test: '体测'
};

const days = computed(() =>
  buildMonthCalendar(props.year, props.month, props.sessions, new Date())
);

function musclesOf(day) {
  if (day.muscles?.length) return day.muscles;
  const list = [];
  for (const session of day.sessions) {
    for (const block of session.blocks || []) {
      const muscle = props.exerciseMuscles[block.exerciseId];
      if (muscle && !list.includes(muscle)) list.push(muscle);
    }
  }
  return list;
}

function dayLabels(day) {
  const muscles = musclesOf(day);
  if (muscles.length) {
    const picked = [];
    let chars = 0;
    for (const muscle of muscles) {
      const label = muscle.slice(0, 2);
      if (picked.length && chars + label.length > 3) break;
      picked.push(label);
      chars += label.length;
      if (picked.length >= 2) break;
    }
    return {
      items: picked.map((label) => ({ label, isMuscle: true })),
      extra: muscles.length > picked.length
    };
  }
  const kind = day.kinds?.[0];
  return {
    items: kind ? [{ label: KIND_SHORT[kind] || '训练', isMuscle: false }] : [],
    extra: false
  };
}

function cellLabel(day) {
  const base = `${day.month + 1}月${day.day}日`;
  if (!day.count) return `${base}，没有训练`;
  const muscles = musclesOf(day);
  return `${base}，${muscles.length ? `${muscles.join('、')}，` : ''}${day.count} 次训练`;
}
</script>

<template>
  <div class="cal" :class="{ 'is-compact': compact }" role="group" :aria-label="`${year}年${month + 1}月训练日历`">
    <div class="cal-head" aria-hidden="true">
      <span v-for="label in WEEKDAY_LABELS" :key="label">{{ label }}</span>
    </div>
    <div class="cal-grid">
      <button
        v-for="day in days"
        :key="day.key"
        type="button"
        class="cal-cell"
        :class="{
          'is-out': !day.inMonth,
          'is-today': day.isToday,
          'is-selected': day.key === selectedKey,
          'has-training': day.count > 0
        }"
        :aria-label="cellLabel(day)"
        :aria-pressed="day.key === selectedKey"
        @click="$emit('select', day)"
      >
        <span class="cal-num">
          {{ day.day }}<sup v-if="day.count > 1" class="cal-count">{{ day.count }}</sup>
        </span>
        <span v-if="day.count" class="cal-muscles">
          <span
            v-for="item in dayLabels(day).items"
            :key="item.label"
            class="cal-muscle"
            :style="item.isMuscle && day.key !== selectedKey ? { color: muscleColor(item.label) } : undefined"
          >{{ item.label }}</span>
          <span v-if="dayLabels(day).extra" class="cal-plus">+</span>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.cal-head {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  padding: 0 2px 8px;
}

.cal-head span {
  text-align: center;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--sub);
}

.cal-head span:nth-child(6),
.cal-head span:nth-child(7) {
  color: var(--sub);
  opacity: 0.72;
}

.cal-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px 2px;
}

.cal-cell {
  position: relative;
  min-width: 0;
  height: 50px;
  padding: 0;
  border: none;
  border-radius: 14px;
  background: transparent;
  color: var(--ink);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  overflow: hidden;
  touch-action: manipulation;
  transition: background 0.15s ease, color 0.15s ease, transform 0.1s ease;
}

.cal-cell:active {
  transform: scale(0.94);
}

.cal-num {
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.cal-muscles {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  max-width: 100%;
  padding: 0 2px;
  overflow: hidden;
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
  color: var(--ink-soft);
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.cal-muscle {
  display: inline-block;
}

.cal-plus {
  opacity: 0.6;
}

.cal-count {
  margin-left: 1px;
  font-size: 8px;
  font-weight: 800;
  color: var(--accent-strong);
  vertical-align: super;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.cal-cell.has-training {
  background: var(--accent-soft);
}


.cal-cell.has-training .cal-num {
  font-weight: 800;
}

.cal-cell.is-today {
  box-shadow: inset 0 0 0 1.5px rgba(217, 120, 63, 0.72);
}

.cal-cell.is-today .cal-num {
  color: var(--accent-strong);
  font-weight: 900;
}

.cal-cell.is-selected {
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  box-shadow: 0 6px 14px var(--cat-shadow);
}

.cal-cell.is-selected .cal-num,
.cal-cell.is-selected .cal-muscles {
  color: var(--cat-ink);
  font-weight: 900;
}

.cal-cell.is-selected .cal-count {
  color: var(--cat-ink);
}

.cal-cell.is-out {
  opacity: 0.3;
}

.cal-cell.is-out.has-training {
  background: transparent;
}

.cal-cell.is-out.is-selected {
  opacity: 1;
}

.cal.is-compact .cal-head {
  padding: 0 2px 6px;
}

.cal.is-compact .cal-head span {
  font-size: 11px;
  letter-spacing: 0.02em;
}

.cal.is-compact .cal-grid {
  gap: 3px 1px;
}

.cal.is-compact .cal-cell {
  height: 41px;
  border-radius: 11px;
  gap: 2px;
}

.cal.is-compact .cal-num {
  font-size: 12px;
  font-weight: 700;
}

.cal.is-compact .cal-muscles {
  gap: 1.5px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
}

.cal.is-compact .cal-count {
  font-size: 8px;
}

.cal.is-compact .cal-cell.is-selected {
  box-shadow: 0 3px 9px var(--cat-shadow);
}

[data-theme='dark'] .cal-cell.has-training {
  background: var(--accent-soft);
}

[data-theme='dark'] .cal-cell.is-selected {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
}
</style>
