<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { haptic } from '../utils/haptics';
import PawIcon from './PawIcon.vue';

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
  haptic(6);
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
        <PawIcon v-if="item.center" :size="24" />
        <van-icon v-else :name="item.icon" />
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
  padding: 7px 10px calc(7px + env(safe-area-inset-bottom));
  background: var(--bar-bg);
  border-top: 1px solid var(--hairline-soft);
  border-radius: 24px 24px 0 0;
  box-shadow: 0 -8px 30px rgba(120, 78, 52, 0.09);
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
  width: 42px;
  height: 26px;
  border-radius: 999px;
  font-size: 20px;
  line-height: 1;
  transition: background 0.18s ease, color 0.18s ease, transform 0.15s ease;
}

.tab.is-active {
  color: var(--accent-strong);
  font-weight: 700;
}

.tab.is-active .tab-icon {
  background: var(--accent-soft);
  transform: translateY(-1px);
}

.tab:active .tab-icon {
  transform: scale(0.88);
}

.tab--center .tab-icon {
  width: 46px;
  height: 46px;
  margin-top: -24px;
  margin-bottom: 1px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  color: var(--cat-ink);
  font-size: 23px;
  box-shadow: 0 8px 18px var(--cat-shadow), 0 0 0 4px var(--surface);
  transition: transform 0.15s ease;
}

.tab--center .tab-icon .paw-icon {
  transform: rotate(-8deg);
}

.tab--center:active .tab-icon {
  transform: scale(0.94);
}

.tab--center .tab-label {
  color: var(--ink-soft);
  font-weight: 600;
}
</style>
