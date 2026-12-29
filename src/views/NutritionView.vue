<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast } from 'vant';
import NutritionPlanPanel from '../components/nutrition/NutritionPlanPanel.vue';
import FoodConverter from '../components/nutrition/FoodConverter.vue';
import CardioCalculator from '../components/nutrition/CardioCalculator.vue';
import OneRmCalculator from '../components/nutrition/OneRmCalculator.vue';
import WeightLog from '../components/nutrition/WeightLog.vue';
import { useNutritionProfile } from '../composables/useNutritionProfile.js';
import { useSessions } from '../composables/useSessions.js';
import { useMetrics } from '../composables/useMetrics.js';
import { calcDailyPlan } from '../lib/nutrition.js';
import { dateKey } from '../utils/calendar.js';

const router = useRouter();
const tab = ref('plan');
const { profile } = useNutritionProfile();
const { sessions, ensure } = useSessions();
const { metrics, ensure: ensureMetrics } = useMetrics();
const sessionsReady = ref(false);

onMounted(async () => {
  try {
    await Promise.all([ensure(), ensureMetrics()]);
  } finally {
    sessionsReady.value = true;
  }
});

const plan = computed(() =>
  calcDailyPlan({
    gender: profile.gender,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    age: profile.age,
    goal: profile.goal,
    level: profile.level,
    cardioKcal: profile.cardioKcal
  })
);

const inputIssue = computed(() => {
  const empty = (value) => value === '' || value === null || value === undefined;
  if (empty(profile.heightCm) || empty(profile.weightKg)) return '';
  const h = Number(profile.heightCm);
  const w = Number(profile.weightKg);
  if (!(h >= 80 && h <= 250)) return '身高请填 80-250 cm';
  if (!(w >= 25 && w <= 350)) return '体重请填 25-350 kg';
  return '';
});

const todayTraining = computed(() => {
  if (!sessionsReady.value) return false;
  const today = dateKey(new Date());
  return sessions.some((session) => dateKey(session.startedAt) === today && session.kind !== 'test');
});

function onApplyDaily(kcal) {
  profile.cardioKcal = kcal;
  showToast(`已把日均 ${kcal} 大卡填入每日配额`);
}
</script>

<template>
  <div class="page page--detail">
    <van-nav-bar
      title="饮食计算"
      left-text="返回"
      left-arrow
      fixed
      placeholder
      safe-area-inset-top
      @click-left="router.back()"
    />

    <div class="page-body">
      <van-tabs v-model:active="tab" :swipeable="false">
        <van-tab name="plan" title="每日配额">
          <NutritionPlanPanel
            :profile="profile"
            :plan="plan"
            :input-issue="inputIssue"
            :today-known="sessionsReady"
            :today-training="todayTraining"
            :metrics="metrics"
          />
        </van-tab>
        <van-tab name="food" title="食物换算">
          <FoodConverter />
        </van-tab>
        <van-tab name="cardio" title="有氧消耗">
          <CardioCalculator :profile="profile" @apply-daily="onApplyDaily" />
        </van-tab>
        <van-tab name="1rm" title="最大力量">
          <OneRmCalculator />
        </van-tab>
        <van-tab name="weight" title="体重">
          <WeightLog :profile="profile" />
        </van-tab>
      </van-tabs>
    </div>
  </div>
</template>
