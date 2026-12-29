<script setup>
import MonthCalendar from './MonthCalendar.vue';

defineProps({
  year: { type: Number, required: true },
  month: { type: Number, required: true },
  sessions: { type: Array, default: () => [] },
  selectedKey: { type: String, default: '' },
  exerciseMuscles: { type: Object, default: () => ({}) },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  isCurrentMonth: { type: Boolean, default: false },
  selectedIsToday: { type: Boolean, default: false },
  compact: { type: Boolean, default: false }
});

defineEmits(['prev', 'next', 'today', 'select']);
</script>

<template>
  <div class="card cal-card" :class="{ 'is-compact': compact }">
    <div class="cal-toolbar">
      <div class="month-label">
        <div class="month-title">
          {{ title }}
          <span v-if="isCurrentMonth" class="month-now">本月</span>
        </div>
        <div class="month-sub">{{ subtitle }}</div>
      </div>
      <div class="cal-actions">
        <button class="month-btn" type="button" aria-label="上个月" @click="$emit('prev')">
          <van-icon name="arrow-left" />
        </button>
        <button
          class="today-btn"
          type="button"
          :class="{ 'is-muted': isCurrentMonth && selectedIsToday }"
          @click="$emit('today')"
        >今天</button>
        <button class="month-btn" type="button" aria-label="下个月" @click="$emit('next')">
          <van-icon name="arrow" />
        </button>
      </div>
    </div>

    <MonthCalendar
      :year="year"
      :month="month"
      :sessions="sessions"
      :selected-key="selectedKey"
      :exercise-muscles="exerciseMuscles"
      :compact="compact"
      @select="$emit('select', $event)"
    />

    <div class="cal-legend">
      <span class="legend-item"><i class="legend-mark">臀</i>显示当天部位</span>
      <span class="legend-item"><i class="legend-ring"></i>描边 = 今天</span>
    </div>

    <slot />
  </div>
</template>

<style scoped>
.cal-card {
  padding: 14px 12px 12px;
}

.cal-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 2px 12px;
}

.cal-actions {
  flex: none;
  display: inline-flex;
  align-items: center;
  height: 32px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  overflow: hidden;
}

.month-btn {
  flex: none;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--ink-soft);
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.month-btn:active {
  background: var(--surface-2);
}

.month-label {
  flex: 1;
  min-width: 0;
  padding-left: 2px;
}

.month-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
}

.month-now {
  font-size: 10px;
  font-weight: 700;
  color: var(--accent-strong);
  background: var(--accent-soft);
  padding: 3px 6px;
  border-radius: 999px;
}

.month-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--sub);
}

.today-btn {
  height: 32px;
  padding: 0 10px;
  border: none;
  border-left: 1px solid var(--hairline-soft);
  border-right: 1px solid var(--hairline-soft);
  background: transparent;
  color: var(--accent-strong);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}

.today-btn:active {
  background: var(--surface-2);
}

.today-btn.is-muted {
  color: var(--sub);
}

.cal-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 2px 0;
  font-size: 10.5px;
  color: var(--sub);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.legend-mark {
  font-style: normal;
  font-size: 9px;
  font-weight: 800;
  color: var(--accent-strong);
  background: var(--accent-soft);
  border-radius: 5px;
  padding: 2px 4px;
}

.legend-ring {
  width: 11px;
  height: 11px;
  border-radius: 4px;
  box-shadow: inset 0 0 0 1.5px var(--accent-strong);
}

.cal-card.is-compact {
  padding: 10px 10px 9px;
}

.is-compact .cal-toolbar {
  gap: 6px;
  padding: 0 2px 8px;
}

.is-compact .cal-actions {
  height: 28px;
}

.is-compact .month-btn {
  width: 28px;
  height: 28px;
  font-size: 12px;
}

.is-compact .month-title {
  font-size: 15px;
}

.is-compact .month-now {
  font-size: 9px;
  padding: 2px 5px;
}

.is-compact .month-sub {
  margin-top: 1px;
}

.is-compact .today-btn {
  height: 28px;
  padding: 0 8px;
  font-size: 10.5px;
}

.is-compact .cal-legend {
  padding: 7px 2px 0;
}

.is-compact .legend-mark {
  font-size: 8px;
  border-radius: 4px;
  padding: 1px 3px;
}

.is-compact .legend-ring {
  width: 9px;
  height: 9px;
  border-radius: 3px;
}
</style>
