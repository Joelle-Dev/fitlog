<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const ITEMS = [
  { name: 'home', label: '首页', icon: 'home-o', to: '/' },
  { name: 'sessions', label: '课程', icon: 'notes-o', to: '/sessions' },
  { name: 'record', label: '记课', icon: 'plus', to: '/record', center: true },
  { name: 'library', label: '库', icon: 'apps-o', to: '/library' },
  { name: 'chart', label: '分析', icon: 'chart-trending-o', to: '/chart' }
];

const active = computed(() => route.meta.tab || '');

function go(item) {
  if (active.value === item.name) return;
  router.push(item.to);
}
</script>

<template>
  <nav class="tabbar" aria-label="主导航">
    <button
      v-for="item in ITEMS"
      :key="item.name"
      type="button"
      class="tab"
      :class="{ 'is-active': active === item.name, 'tab--center': item.center }"
      :aria-current="active === item.name ? 'page' : undefined"
      @click="go(item)"
    >
      <span class="tab-icon">
        <van-icon :name="item.icon" />
      </span>
      <span class="tab-label">{{ item.label }}</span>
    </button>
  </nav>
</template>

<style scoped>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  display: flex;
  align-items: stretch;
  padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
  background: var(--bar-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-top: 1px solid var(--line);
  box-shadow: 0 -8px 24px rgba(16, 40, 63, 0.06);
}

.tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  border: none;
  background: none;
  padding: 4px 0;
  color: var(--sub);
  font-size: 11px;
  font-weight: 500;
  transition: color 0.15s ease;
}

.tab-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  font-size: 21px;
  line-height: 1;
  transition: transform 0.15s ease;
}

.tab.is-active {
  color: var(--accent-strong);
  font-weight: 700;
}

.tab.is-active .tab-icon {
  transform: translateY(-1px);
}

.tab--center .tab-icon {
  width: 46px;
  height: 46px;
  margin-top: -24px;
  margin-bottom: 1px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--accent-ink);
  font-size: 23px;
  box-shadow: 0 8px 18px rgba(95, 165, 20, 0.36), 0 0 0 4px var(--surface);
  transition: transform 0.15s ease;
}

.tab--center:active .tab-icon {
  transform: scale(0.94);
}

.tab--center .tab-label {
  color: var(--ink-soft);
  font-weight: 600;
}
</style>
