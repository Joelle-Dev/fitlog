import { createRouter, createWebHashHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'home',
    meta: { tab: 'home' },
    component: () => import('../views/HomeView.vue')
  },
  {
    path: '/sessions',
    name: 'sessions',
    meta: { tab: 'sessions' },
    component: () => import('../views/SessionsView.vue')
  },
  {
    path: '/calendar',
    name: 'calendar',
    meta: { tab: 'sessions' },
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
    meta: { tab: 'library' },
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
    meta: { tab: 'chart' },
    component: () => import('../views/ChartView.vue')
  },
  {
    path: '/plans',
    name: 'plans',
    component: () => import('../views/PlansView.vue')
  },
  {
    path: '/plans/:id',
    name: 'plan-edit',
    component: () => import('../views/PlanEditView.vue')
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

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  }
});

export default router;
