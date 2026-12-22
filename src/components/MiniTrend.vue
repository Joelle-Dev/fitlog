<script setup>
import { computed } from 'vue';

const props = defineProps({
  values: { type: Array, default: () => [] },
  color: { type: String, default: '#88d632' }
});

const W = 120;
const H = 36;

const points = computed(() => {
  const values = props.values.map((value) => Number(value) || 0);
  if (!values.length) return '';
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? W / (values.length - 1) : 0;
  return values
    .map((value, index) => {
      const x = values.length > 1 ? step * index : W / 2;
      const y = 4 + (1 - value / max) * (H - 8);
      return `${x},${y}`;
    })
    .join(' ');
});
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${H}`" class="mini-trend" role="img" aria-label="趋势">
    <polyline
      v-if="points"
      :points="points"
      fill="none"
      :stroke="props.color"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>

<style scoped>
.mini-trend {
  width: 120px;
  height: 36px;
  display: block;
}
</style>
