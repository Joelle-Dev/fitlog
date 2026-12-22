<script setup>
import { computed } from 'vue';

const props = defineProps({
  values: { type: Array, default: () => [] },
  labels: { type: Array, default: () => [] },
  type: { type: String, default: 'line' },
  color: { type: String, default: '#88d632' },
  unit: { type: String, default: '' },
  height: { type: Number, default: 160 }
});

const W = 320;
const H = 120;
const PAD_X = 8;
const PAD_TOP = 14;
const PAD_BOTTOM = 18;
const BASE_Y = H - PAD_BOTTOM;

const gradId = `trend-grad-${Math.random().toString(36).slice(2, 8)}`;

const peak = computed(() => Math.max(0, ...props.values.map((value) => Number(value) || 0)));

const max = computed(() => Math.max(1, peak.value));

const gridLines = computed(() =>
  [0.25, 0.5, 0.75].map((ratio) => ({
    y: PAD_TOP + ratio * (BASE_Y - PAD_TOP)
  }))
);

const points = computed(() => {
  const count = Math.max(1, props.values.length);
  const step = count > 1 ? (W - PAD_X * 2) / (count - 1) : 0;
  return props.values.map((value, index) => {
    const ratio = (Number(value) || 0) / max.value;
    return {
      x: count > 1 ? PAD_X + step * index : W / 2,
      y: PAD_TOP + (1 - ratio) * (BASE_Y - PAD_TOP),
      value: Number(value) || 0,
      label: props.labels[index] || ''
    };
  });
});

const polyline = computed(() => points.value.map((point) => `${point.x},${point.y}`).join(' '));

const areaPath = computed(() => {
  if (points.value.length < 2) return '';
  const first = points.value[0];
  const last = points.value[points.value.length - 1];
  return `M${first.x},${BASE_Y} L${polyline.value.split(' ').join(' L')} L${last.x},${BASE_Y} Z`;
});

const bars = computed(() => {
  const count = Math.max(1, props.values.length);
  const slot = (W - PAD_X * 2) / count;
  const width = Math.min(22, Math.max(5, slot * 0.56));
  return points.value.map((point, index) => ({
    x: PAD_X + slot * index + (slot - width) / 2,
    y: point.y,
    width,
    height: Math.max(1.5, BASE_Y - point.y),
    value: point.value,
    label: point.label
  }));
});

const labelStep = computed(() => Math.max(1, Math.ceil(props.labels.length / 4)));

const latest = computed(() => {
  if (!props.values.length) return 0;
  return Number(props.values[props.values.length - 1]) || 0;
});

const chartLabel = computed(() => {
  if (!props.values.length) return '暂无数据';
  return `共 ${props.values.length} 个数据点，峰值 ${peak.value}${props.unit}，最新 ${latest.value}${props.unit}`;
});
</script>

<template>
  <div class="trend-chart">
    <svg
      :viewBox="`0 0 ${W} ${H}`"
      :style="{ height: `${props.height}px` }"
      preserveAspectRatio="none"
      role="img"
      :aria-label="chartLabel"
    >
      <defs>
        <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="props.color" stop-opacity="0.3" />
          <stop offset="100%" :stop-color="props.color" stop-opacity="0" />
        </linearGradient>
      </defs>

      <g>
        <line
          v-for="(line, index) in gridLines"
          :key="index"
          :x1="PAD_X"
          :x2="W - PAD_X"
          :y1="line.y"
          :y2="line.y"
          stroke="var(--line)"
          stroke-width="1"
          stroke-dasharray="2 4"
          vector-effect="non-scaling-stroke"
        />
        <line
          :x1="PAD_X"
          :x2="W - PAD_X"
          :y1="BASE_Y"
          :y2="BASE_Y"
          stroke="var(--line-strong)"
          stroke-width="1"
          vector-effect="non-scaling-stroke"
        />
      </g>

      <template v-if="props.type === 'bar'">
        <rect
          v-for="(bar, index) in bars"
          :key="index"
          :x="bar.x"
          :y="bar.y"
          :width="bar.width"
          :height="bar.height"
          rx="3"
          :fill="props.color"
          :opacity="bar.value > 0 ? 0.9 : 0.25"
        />
      </template>
      <template v-else>
        <path v-if="areaPath" :d="areaPath" :fill="`url(#${gradId})`" />
        <polyline
          v-if="points.length > 1"
          :points="polyline"
          fill="none"
          :stroke="props.color"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
        />
        <circle
          v-for="(point, index) in points"
          :key="index"
          :cx="point.x"
          :cy="point.y"
          :r="index === points.length - 1 ? 3.4 : 2.6"
          :fill="props.color"
          stroke="var(--surface)"
          stroke-width="1.5"
        />
      </template>
    </svg>
    <div class="trend-labels">
      <span
        v-for="(label, index) in props.labels"
        :key="index"
        :style="{ visibility: index % labelStep === 0 ? 'visible' : 'hidden' }"
      >{{ label }}</span>
    </div>
    <div class="trend-foot">
      <span>峰值 {{ peak.toLocaleString('zh-CN') }}{{ props.unit }}</span>
      <span v-if="props.values.length" class="trend-latest">最新 {{ latest.toLocaleString('zh-CN') }}{{ props.unit }}</span>
    </div>
  </div>
</template>

<style scoped>
.trend-chart svg {
  width: 100%;
  display: block;
}

.trend-labels {
  display: flex;
  justify-content: space-between;
  padding: 0 1%;
  font-size: 10px;
  color: var(--sub);
  margin-top: 5px;
  font-variant-numeric: tabular-nums;
}

.trend-labels span {
  flex: 1;
  text-align: center;
  white-space: nowrap;
}

.trend-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 7px;
  padding-top: 8px;
  border-top: 1px dashed var(--line);
  font-size: 11px;
  font-weight: 600;
  color: var(--sub);
  font-variant-numeric: tabular-nums;
}

.trend-latest {
  color: var(--ink-soft);
}
</style>
