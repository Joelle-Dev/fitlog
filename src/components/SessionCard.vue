<script setup>
import { computed } from 'vue';
import MuscleTag from './MuscleTag.vue';
import { formatWeekday, formatTime, formatDuration } from '../utils/format.js';
import { sessionKindLabel } from '../utils/sessions.js';
import { sessionVolume, sessionSetCount, formatVolume } from '../utils/volume.js';

const props = defineProps({
  session: { type: Object, required: true }
});

const date = computed(() => new Date(props.session.startedAt));
const day = computed(() => date.value.getDate());
const month = computed(() => date.value.getMonth() + 1);
const weekday = computed(() => formatWeekday(props.session.startedAt));
const time = computed(() => formatTime(props.session.startedAt));

const volumeValue = computed(() => sessionVolume(props.session));
const volume = computed(() => formatVolume(volumeValue.value));
const setCount = computed(() => sessionSetCount(props.session));

const kindClass = computed(() => `session-card--${props.session.kind || 'pt'}`);

const preview = computed(() => {
  const names = (props.session.blocks || []).map((block) => block.name || '未命名动作');
  if (!names.length) return '';
  const shown = names.slice(0, 3).join(' · ');
  return names.length > 3 ? `${shown} 等 ${names.length} 个动作` : shown;
});

const meta = computed(() => {
  const parts = [`${props.session.blocks?.length || 0} 个动作`];
  if (setCount.value) {
    parts.push(`${setCount.value} 组`);
    if (volumeValue.value > 0) parts.push(`容量 ${volume.value} kg`);
  } else {
    parts.push('仅记录要点');
  }
  if (props.session.durationMin) parts.push(formatDuration(props.session.durationMin));
  return parts;
});
</script>

<template>
  <div class="card session-card" :class="kindClass">
    <div class="sc-top">
      <div class="sc-date">
        <b class="sc-day">{{ day }}</b>
        <span class="sc-month">{{ month }}月</span>
      </div>

      <div class="sc-main">
        <div class="sc-title">
          <span class="sc-weekday">{{ weekday }}</span>
          <span class="sc-time">{{ time }}</span>
          <span
            class="kind-badge"
            :class="{
              'kind-badge--solo': session.kind === 'solo',
              'kind-badge--test': session.kind === 'test'
            }"
          >{{ sessionKindLabel(session.kind) }}</span>
          <span v-if="session.rpe" class="sc-rpe">RPE {{ session.rpe }}</span>
        </div>
        <div class="sc-tags">
          <MuscleTag v-for="m in (session.muscles || []).slice(0, 3)" :key="m" :muscle="m" />
          <MuscleTag v-if="!(session.muscles || []).length" :muscle="'未标记'" />
        </div>
      </div>

      <van-icon name="arrow" class="sc-arrow" />
    </div>

    <div v-if="preview" class="sc-preview">{{ preview }}</div>

    <div class="sc-meta">
      <span v-for="item in meta" :key="item">{{ item }}</span>
    </div>
  </div>
</template>

<style scoped>
.session-card {
  transition: transform 0.12s ease;
  position: relative;
  overflow: hidden;
  padding: 14px 14px 13px 17px;
  transition: transform 0.12s ease;
}

.session-card:active {
  transform: scale(0.99);
}

.session-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 14px;
  bottom: 14px;
  width: 4px;
  border-radius: 0 4px 4px 0;
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  opacity: 0.9;
}

.session-card--solo::before {
  background: var(--blue);
}

.session-card--test::before {
  background: var(--amber);
}

.sc-top {
  display: flex;
  align-items: flex-start;
  gap: 11px;
}

.sc-date {
  flex: none;
  width: 44px;
  padding: 6px 0 5px;
  border-radius: 14px;
  background: var(--surface-2);
  text-align: center;
  line-height: 1;
}

.sc-day {
  display: block;
  font-size: 20px;
  font-weight: 800;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.sc-month {
  display: block;
  margin-top: 3px;
  font-size: 10px;
  font-weight: 600;
  color: var(--sub);
}

.sc-main {
  flex: 1;
  min-width: 0;
  padding-top: 1px;
}

.sc-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 6px;
}

.sc-weekday {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.2;
}

.sc-time {
  font-size: 12px;
  font-weight: 500;
  color: var(--sub);
  font-variant-numeric: tabular-nums;
}

.sc-rpe {
  font-size: 11px;
  font-weight: 800;
  color: #b45309;
  background: rgba(245, 158, 11, 0.14);
  padding: 3px 7px;
  border-radius: 999px;
  white-space: nowrap;
  line-height: 1;
}

[data-theme='dark'] .sc-rpe {
  color: #fbbf24;
}

.sc-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 7px;
}

.sc-arrow {
  flex: none;
  align-self: center;
  font-size: 14px;
  color: var(--sub);
  opacity: 0.65;
}

.sc-preview {
  margin-top: 11px;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--surface-2);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--ink-soft);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sc-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 9px;
  font-size: 12px;
  color: var(--sub);
  line-height: 1.4;
}

.sc-meta span + span::before {
  content: '·';
  margin: 0 6px;
  opacity: 0.55;
}
</style>
