<script setup>
import { computed, ref } from 'vue';
import { calcFoodByWeight, calcFoodGrams, findFood, foodList } from '../../lib/nutrition.js';
import { FOOD_GROUPS } from '../../lib/nutritionData.js';

const foodMode = ref('weight'); // weight 已知克重 | target 反推克重
const selectedFoodName = ref('米饭（一般）');
const foodGrams = ref(200);
const foodNutrient = ref('carb');
const foodTarget = ref(60);
const foodPickerShow = ref(false);
const pickerKeyword = ref('');
const pickerGroup = ref('');

const selectedFood = computed(() => findFood(selectedFoodName.value) || foodList()[0]);
const pickerFoods = computed(() =>
  foodList({ group: pickerGroup.value, keyword: pickerKeyword.value })
);
const foodByWeight = computed(() => calcFoodByWeight(selectedFood.value, foodGrams.value));
const foodByTarget = computed(() =>
  calcFoodGrams(selectedFood.value, foodNutrient.value, foodTarget.value)
);

function selectFood(food) {
  selectedFoodName.value = food.name;
  foodPickerShow.value = false;
  if (foodMode.value === 'target') {
    if (foodNutrient.value === 'carb' && !(food.carb > 0) && food.protein > 0) {
      foodNutrient.value = 'protein';
    } else if (foodNutrient.value === 'protein' && !(food.protein > 0) && food.carb > 0) {
      foodNutrient.value = 'carb';
    }
  }
}

function foodRateText(food) {
  const parts = [`碳水 ${food.carb}%`, `蛋白 ${food.protein}%`];
  if (food.fat) parts.push(`脂肪 ${food.fat}%`);
  if (food.gi) parts.push(`GI ${food.gi}`);
  return parts.join(' · ');
}
</script>

<template>
  <div class="section-title">选食物 <span class="hint">营养率来自日常食物表</span></div>
  <div class="card">
    <button class="picker-field" type="button" @click="foodPickerShow = true">
      <span class="picker-field-label">食物</span>
      <span class="picker-field-value">{{ selectedFood.name }} <van-icon name="arrow" /></span>
    </button>
    <div class="food-rate">{{ foodRateText(selectedFood) }}</div>
    <div v-if="selectedFood.note" class="food-note">{{ selectedFood.note }}</div>

    <div class="seg-row food-mode-row">
      <span class="calc-label">换算方式</span>
      <div class="seg">
        <button class="seg-btn" :class="{ 'is-active': foodMode === 'weight' }" type="button" @click="foodMode = 'weight'">按克重算</button>
        <button class="seg-btn" :class="{ 'is-active': foodMode === 'target' }" type="button" @click="foodMode = 'target'">按配额反推</button>
      </div>
    </div>

    <template v-if="foodMode === 'weight'">
      <van-field
        v-model="foodGrams"
        class="soft-field"
        type="number"
        label="食物重量"
        suffix="g"
        input-align="right"
      />
      <div v-if="foodByWeight" class="result-panel">
        <div class="result-main">
          <b>{{ foodByWeight.carbs }} g</b><span>碳水</span>
          <b>{{ foodByWeight.protein }} g</b><span>蛋白质</span>
          <b>{{ foodByWeight.fat }} g</b><span>脂肪</span>
        </div>
        <div class="result-sub">约 {{ foodByWeight.kcal }} 大卡</div>
      </div>
    </template>

    <template v-else>
      <div class="seg-row">
        <span class="calc-label">目标营养</span>
        <div class="seg">
          <button class="seg-btn" :class="{ 'is-active': foodNutrient === 'carb' }" type="button" @click="foodNutrient = 'carb'">碳水</button>
          <button class="seg-btn" :class="{ 'is-active': foodNutrient === 'protein' }" type="button" @click="foodNutrient = 'protein'">蛋白质</button>
        </div>
      </div>
      <van-field
        v-model="foodTarget"
        class="soft-field"
        type="number"
        label="需要多少"
        suffix="g"
        input-align="right"
      />
      <div v-if="foodByTarget && !foodByTarget.unsupported" class="result-panel">
        <div class="result-main">
          <b>{{ foodByTarget.grams }} g</b><span>需要吃 {{ selectedFood.name }}</span>
        </div>
        <div class="result-sub">该食物 {{ foodNutrient === 'carb' ? '碳水' : '蛋白质' }}率 {{ foodByTarget.rate }}%</div>
      </div>
      <div v-else class="food-note">这种食物不含{{ foodNutrient === 'carb' ? '碳水' : '蛋白质' }}，换一种试试</div>
    </template>

    <div class="calc-tip">
      套表提醒：初期用食物秤定量；米饭/面条按熟重，生肉按生重。水果算碳水要置换主食（10g 碳水 ≈ 30g 熟米饭）。
    </div>
  </div>

  <van-popup
    v-model:show="foodPickerShow"
    position="bottom"
    round
    :style="{ maxHeight: '78vh', display: 'flex', flexDirection: 'column' }"
  >
    <div class="picker-head" v-swipe-close="() => (foodPickerShow = false)">
      <div class="sheet-handle"></div>
      <div class="picker-title">选择食物</div>
      <van-search v-model="pickerKeyword" placeholder="搜索食物" />
      <div class="chip-scroll">
        <button class="chip" :class="{ 'is-active': !pickerGroup }" type="button" @click="pickerGroup = ''">全部</button>
        <button
          v-for="group in FOOD_GROUPS"
          :key="group"
          class="chip"
          :class="{ 'is-active': pickerGroup === group }"
          type="button"
          @click="pickerGroup = group"
        >{{ group }}</button>
      </div>
    </div>
    <div class="picker-list">
      <button
        v-for="item in pickerFoods"
        :key="item.name"
        type="button"
        class="picker-item"
        :class="{ 'is-active': item.name === selectedFoodName }"
        @click="selectFood(item)"
      >
        <span class="picker-name">{{ item.name }}</span>
        <span class="picker-meta">碳水 {{ item.carb }}% · 蛋白 {{ item.protein }}%</span>
      </button>
      <div v-if="!pickerFoods.length" class="empty-wrap">没找到这个食物</div>
    </div>
  </van-popup>
</template>

<style scoped>
.food-mode-row {
  margin-top: 6px;
}
</style>
