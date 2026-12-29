<script setup>
import { computed, ref } from 'vue';
import { calcOneRm } from '../../lib/nutrition.js';

const rmWeight = ref(50);
const rmReps = ref(10);
const rmResult = computed(() => calcOneRm({ weightKg: rmWeight.value, reps: rmReps.value }));
</script>

<template>
  <div class="section-title">1RM 预测 <span class="hint">卧推 / 深蹲</span></div>
  <div class="card">
    <div class="calc-fields">
      <van-field v-model="rmWeight" class="soft-field" type="number" label="配重" suffix="kg" input-align="right" />
      <van-field v-model="rmReps" class="soft-field" type="number" label="力竭次数" input-align="right" />
    </div>
    <div class="calc-tip">输入能标准完成的配重和力竭次数（只输数字），按套表 9 个公式自动预测。</div>

    <template v-if="rmResult">
      <div class="result-panel">
        <div class="result-main">
          <b>{{ rmResult.average }} kg</b><span>平均预测 1RM</span>
          <b>{{ rmResult.median }} kg</b><span>中位数</span>
        </div>
      </div>
      <div class="rm-list">
        <div v-for="row in rmResult.rows" :key="row.name" class="rm-row">
          <div class="rm-main">
            <b>{{ row.name }}<span v-if="row.note"> · {{ row.note }}</span></b>
            <small>{{ row.text }}</small>
          </div>
          <span class="rm-val">{{ row.value }} kg</span>
        </div>
      </div>
    </template>
    <div v-else class="food-note">填配重和力竭次数</div>
  </div>
</template>
