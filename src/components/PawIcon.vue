<script setup>
defineProps({
  size: { type: Number, default: 20 }
});
</script>

<template>
  <svg
    class="paw-icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <ellipse cx="12" cy="15.6" rx="5.2" ry="4.3" />
    <ellipse cx="5.8" cy="10.6" rx="2.3" ry="3" transform="rotate(-18 5.8 10.6)" />
    <ellipse cx="10.3" cy="7.3" rx="2.2" ry="2.9" transform="rotate(-6 10.3 7.3)" />
    <ellipse cx="15.1" cy="7.4" rx="2.2" ry="2.9" transform="rotate(10 15.1 7.4)" />
    <ellipse cx="19" cy="11.1" rx="2.1" ry="2.8" transform="rotate(22 19 11.1)" />
  </svg>
</template>

<style scoped>
.paw-icon {
  display: block;
  flex: none;
}
</style>
