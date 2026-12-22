<script setup>
defineProps({
  emoji: { type: String, default: '📭' },
  text: { type: String, default: '这里还空着' }
});
</script>

<template>
  <div class="empty">
    <div class="empty-icon">{{ emoji }}</div>
    <div class="empty-text">{{ text }}</div>
    <div v-if="$slots.default" class="empty-action">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 36px 20px;
  text-align: center;
}

.empty-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--surface-2), rgba(136, 214, 50, 0.1));
  font-size: 30px;
}

.empty-text {
  margin-top: 14px;
  font-size: 14px;
  color: var(--sub);
}

.empty-action {
  margin-top: 18px;
}
</style>
