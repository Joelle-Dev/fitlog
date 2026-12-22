<script setup>
import { computed } from 'vue';
import { buildMonthCalendar, WEEKDAY_LABELS } from '../utils/calendar.js';
import { muscleColor } from '../utils/exercises.js';

const props = defineProps({
  year: { type: Number, required: true },
  month: { type: Number, required: true },
  sessions: { type: Array, default: () => [] },
  selectedKey: { type: String, default: '' },
  exerciseMuscles: { type: Object, default: () => ({}) }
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
  <div class="cal" role="group" :aria-label="`${year}年${month + 1}月训练日历`">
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
  background: rgba(136, 214, 50, 0.1);
}


.cal-cell.has-training .cal-num {
  font-weight: 800;
}

.cal-cell.is-today {
  box-shadow: inset 0 0 0 1.5px rgba(116, 190, 42, 0.72);
}

.cal-cell.is-today .cal-num {
  color: var(--accent-strong);
  font-weight: 900;
}

.cal-cell.is-selected {
  background: linear-gradient(135deg, #a7e65c 0%, #89d73a 100%);
  box-shadow: 0 6px 14px rgba(95, 165, 20, 0.22);
}

.cal-cell.is-selected .cal-num,
.cal-cell.is-selected .cal-muscles {
  color: var(--accent-ink);
  font-weight: 900;
}

.cal-cell.is-selected .cal-count {
  color: var(--accent-ink);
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

[data-theme='dark'] .cal-cell.has-training {
  background: rgba(136, 214, 50, 0.12);
}

[data-theme='dark'] .cal-cell.is-selected {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
}
</style>
