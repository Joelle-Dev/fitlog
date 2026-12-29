import { createRouter, createWebHashHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'home',
    meta: { tab: 'home', keepScroll: true },
    component: () => import('../views/HomeView.vue')
  },
  {
    path: '/sessions',
    name: 'sessions',
    meta: { tab: 'sessions', keepScroll: true },
    component: () => import('../views/SessionsView.vue')
  },
  {
    path: '/calendar',
    name: 'calendar',
    meta: { tab: 'sessions', keepScroll: true },
    component: () => import('../views/CalendarView.vue')
  },
  {
    path: '/record',
    name: 'record',
    component: () => import('../views/SessionRecordView.vue')
  },
  {
    path: '/sessions/:id',
    name: 'session-detail',
    component: () => import('../views/SessionDetailView.vue')
  },
  {
    path: '/library',
    name: 'library',
    meta: { tab: 'library', keepScroll: true },
    component: () => import('../views/LibraryView.vue')
  },
  {
    path: '/exercises/:id',
    name: 'exercise-detail',
    component: () => import('../views/ExerciseDetailView.vue')
  },
  {
    path: '/chart',
    name: 'chart',
    meta: { tab: 'chart', keepScroll: true },
    component: () => import('../views/ChartView.vue')
  },
  {
    path: '/plans',
    name: 'plans',
    meta: { keepScroll: true },
    component: () => import('../views/PlansView.vue')
  },
  {
    path: '/plans/:id',
    name: 'plan-edit',
    component: () => import('../views/PlanEditView.vue')
  },
  {
    path: '/nutrition',
    name: 'nutrition',
    component: () => import('../views/NutritionView.vue')
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('../views/SettingsView.vue')
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

// 列表页（meta.keepScroll）离开时记住滚动位置，返回 / 切换 tab 时还原；
// 浏览器级的后退用 savedPosition 优先，新开的页面回顶部
const scrollMemory = new Map();

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.meta.keepScroll && scrollMemory.has(to.fullPath)) {
      return { top: scrollMemory.get(to.fullPath) };
    }
    return { top: 0 };
  }
});

router.beforeEach((to, from) => {
  if (from.meta.keepScroll) scrollMemory.set(from.fullPath, window.scrollY);
  return true;
});

export default router;
