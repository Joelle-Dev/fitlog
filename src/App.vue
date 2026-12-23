<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AppTabbar from './components/AppTabbar.vue';

const route = useRoute();
const showTabbar = computed(() => Boolean(route.meta.tab));
</script>

<template>
  <router-view v-slot="{ Component }">
    <transition name="page" mode="out-in">
      <!-- 列表页保活：返回时保留搜索 / 筛选 / 展开状态（详情与记课页每次新鲜加载） -->
      <keep-alive
        :include="['HomeView', 'SessionsView', 'CalendarView', 'LibraryView', 'ChartView', 'PlansView', 'SettingsView']"
      >
        <component :is="Component" />
      </keep-alive>
    </transition>
  </router-view>
  <AppTabbar v-if="showTabbar" />
</template>
