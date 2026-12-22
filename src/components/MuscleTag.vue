<script setup>
import { computed } from 'vue';
import { muscleColor } from '../utils/exercises.js';

const props = defineProps({
  muscle: { type: String, default: '' }
});

const isMuted = computed(() => !props.muscle || props.muscle === '未标记');

const style = computed(() => {
  if (isMuted.value) return undefined;
  const color = muscleColor(props.muscle);
  return { color, background: `${color}22` };
});
</script>

<template>
  <span class="muscle-tag" :class="{ 'muscle-tag--muted': isMuted }" :style="style">
    {{ props.muscle || '未标记' }}
  </span>
</template>
