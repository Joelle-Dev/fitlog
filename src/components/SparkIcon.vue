<script setup>
defineProps({
  size: { type: Number, default: 20 }
});
</script>

<template>
  <svg
    class="spark-icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M10 2.5 11.8 8l5.7 1.9-5.7 1.8L10 17.5 8.2 11.7 2.5 9.9 8.2 8z" />
    <path d="M18 12.5l1 3.1 3 1-3 1-1 3.2-1-3.2-3-1 3-1z" />
  </svg>
</template>

<style scoped>
.spark-icon {
  display: block;
  flex: none;
}
</style>
