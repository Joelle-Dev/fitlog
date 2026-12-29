<script setup>
import { computed, ref } from 'vue';
import {
  CARDIO_ACTIVITIES,
  calcCardioByActivity,
  calcCardioByHeartRate,
  kcalEquivalents,
  weeklyCardioDailyKcal
} from '../../lib/nutrition.js';

const props = defineProps({
  profile: { type: Object, required: true }
});
const emit = defineEmits(['apply-daily']);

const cardioMethod = ref('heart'); // heart 心率法 | activity 项目法
const cardioRestHr = ref(65);
const cardioActiveHr = ref(120);
const cardioMinutes = ref(30);
const cardioWeekly = ref(3);
const cardioActivityName = ref('跑步 8 km/h');
const activityPickerShow = ref(false);

const selectedActivity = computed(
  () => CARDIO_ACTIVITIES.find((item) => item.name === cardioActivityName.value) || CARDIO_ACTIVITIES[0]
);

const activityGroups = computed(() => {
  const map = new Map();
  for (const item of CARDIO_ACTIVITIES) {
    if (!map.has(item.group)) map.set(item.group, []);
    map.get(item.group).push(item);
  }
  return [...map.entries()].map(([name, items]) => ({ name, items }));
});

const heartResult = computed(() =>
  calcCardioByHeartRate({
    weightKg: props.profile.weightKg,
    restHr: cardioRestHr.value,
    activeHr: cardioActiveHr.value,
    minutes: cardioMinutes.value
  })
);

const activityResult = computed(() =>
  calcCardioByActivity({
    weightKg: props.profile.weightKg,
    perKg: selectedActivity.value?.perKg,
    minutes: cardioMinutes.value
  })
);

const cardioResult = computed(() => (cardioMethod.value === 'heart' ? heartResult.value : activityResult.value));
const cardioWeeklyDaily = computed(() => {
  const result = cardioResult.value;
  if (!result) return 0;
  const weeklyHours =
    (Math.max(0, Number(cardioMinutes.value) || 0) / 60) *
    Math.max(0, Number(cardioWeekly.value) || 0);
  return weeklyCardioDailyKcal(result.hourly, weeklyHours);
});
const cardioEquivalents = computed(() => kcalEquivalents(cardioResult.value?.kcal || 0));

function applyDaily() {
  if (!cardioWeeklyDaily.value) return;
  emit('apply-daily', cardioWeeklyDaily.value);
}
</script>

<template>
  <div class="section-title">有氧热量 <span class="hint">表16 方法一 / 二</span></div>
  <div class="card">
    <van-field
      v-model="profile.weightKg"
      class="soft-field"
      type="number"
      label="体重"
      suffix="kg"
      input-align="right"
    />
    <div class="seg-row">
      <span class="calc-label">计算方式</span>
      <div class="seg">
        <button class="seg-btn" :class="{ 'is-active': cardioMethod === 'heart' }" type="button" @click="cardioMethod = 'heart'">按心率</button>
        <button class="seg-btn" :class="{ 'is-active': cardioMethod === 'activity' }" type="button" @click="cardioMethod = 'activity'">按项目</button>
      </div>
    </div>

    <template v-if="cardioMethod === 'heart'">
      <div class="calc-fields">
        <van-field v-model="cardioRestHr" class="soft-field" type="number" label="静息心率" input-align="right" />
        <van-field v-model="cardioActiveHr" class="soft-field" type="number" label="运动心率" input-align="right" />
      </div>
      <div class="calc-tip">每 kg 每小时消耗 = 活动心率 ÷ 静息心率 × 6.4 - 6.2</div>
    </template>
    <template v-else>
      <button class="picker-field" type="button" @click="activityPickerShow = true">
        <span class="picker-field-label">项目</span>
        <span class="picker-field-value">{{ selectedActivity.name }} <van-icon name="arrow" /></span>
      </button>
      <div class="calc-tip">每 kg 每小时消耗 {{ selectedActivity.perKg }} 大卡</div>
    </template>

    <div class="calc-fields">
      <van-field v-model="cardioMinutes" class="soft-field" type="number" label="时长" suffix="分钟" input-align="right" />
      <van-field v-model="cardioWeekly" class="soft-field" type="number" label="每周" suffix="次" input-align="right" />
    </div>

    <div v-if="cardioResult" class="result-panel">
      <div class="result-main">
        <b>{{ cardioResult.kcal }}</b><span>大卡 / 次</span>
        <b>{{ cardioResult.hourly }}</b><span>大卡 / 小时</span>
      </div>
      <div class="result-sub">
        每周 {{ cardioWeekly }} 次，平均每天可多吃 <b>{{ cardioWeeklyDaily }}</b> 大卡
      </div>
    </div>
    <div v-else class="food-note">先在上方填体重</div>

    <van-button
      v-if="cardioWeeklyDaily > 0"
      class="apply-btn"
      size="small"
      round
      type="primary"
      block
      @click="applyDaily"
    >
      <van-icon name="success" /> 把日均 {{ cardioWeeklyDaily }} 大卡填入每日配额
    </van-button>

    <div v-if="cardioResult && cardioResult.kcal > 0" class="equiv-box">
      <div class="note-title">这次消耗 ≈ 可以多吃</div>
      <div class="equiv-list">
        <span v-for="item in cardioEquivalents" :key="item.name" class="equiv-item">
          {{ item.name }} {{ item.amount }}{{ item.unit }}
        </span>
      </div>
    </div>
    <div class="calc-tip">
      减脂有氧建议心率约 120；高强度有氧脂肪供能占比反而更低。每周有氧消耗除以 7 才是每天能多吃的量。
    </div>
  </div>

  <van-popup
    v-model:show="activityPickerShow"
    position="bottom"
    round
    :style="{ maxHeight: '72vh', display: 'flex', flexDirection: 'column' }"
  >
    <div class="picker-head" v-swipe-close="() => (activityPickerShow = false)">
      <div class="sheet-handle"></div>
      <div class="picker-title">选择有氧项目</div>
    </div>
    <div class="picker-list">
      <template v-for="group in activityGroups" :key="group.name">
        <div class="pick-group">{{ group.name }}</div>
        <button
          v-for="item in group.items"
          :key="item.name"
          type="button"
          class="picker-item"
          :class="{ 'is-active': item.name === cardioActivityName }"
          @click="cardioActivityName = item.name; activityPickerShow = false"
        >
          <span class="picker-name">{{ item.name }}</span>
          <span class="picker-meta">{{ item.perKg }} 大卡/kg/时</span>
        </button>
      </template>
    </div>
  </van-popup>
</template>

<style scoped>
.apply-btn {
  margin-top: 10px;
}
</style>
