<script setup>
import CatMascot from './CatMascot.vue';

defineProps({
  emoji: { type: String, default: '🐾' },
  text: { type: String, default: '这里还空着' },
  cat: { type: Boolean, default: false },
  mood: { type: String, default: 'happy' }
});
</script>

<template>
  <div class="empty">
    <div class="empty-visual">
      <CatMascot v-if="cat" :mood="mood" :size="84" animate />
      <div v-else class="empty-icon">{{ emoji }}</div>
    </div>
    <div class="empty-text">{{ text }}</div>
    <div v-if="$slots.default" class="empty-action">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty {
  background: var(--surface);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 26px 20px 30px;
  text-align: center;
}

.empty-visual {
  display: flex;
  justify-content: center;
  margin: 0 auto;
}

.empty-icon {
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 22px;
  background: linear-gradient(135deg, var(--surface-2), var(--cat-peach));
  font-size: 30px;
}

.empty-text {
  margin-top: 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-soft);
}

.empty-action {
  margin-top: 16px;
}
</style>
