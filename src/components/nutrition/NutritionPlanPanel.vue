<script setup>
import { computed } from 'vue';
import { GOAL_LABELS, LEVEL_LABELS, cardioAdvice } from '../../lib/nutrition.js';
import CatMascot from '../CatMascot.vue';

const props = defineProps({
  profile: { type: Object, required: true },
  plan: { type: Object, default: null },
  inputIssue: { type: String, default: '' },
  todayKnown: { type: Boolean, default: false },
  todayTraining: { type: Boolean, default: false },
  metrics: { type: Array, default: () => [] }
});

const genderOptions = [
  { value: 'male', label: '男' },
  { value: 'female', label: '女' }
];
const goalOptions = [
  { value: 'fat', label: '减脂' },
  { value: 'muscle', label: '增肌' }
];
const levelOptions = Object.entries(LEVEL_LABELS).map(([value, label]) => ({ value, label }));

const trainIsToday = computed(() => props.todayKnown && props.todayTraining);
const restIsToday = computed(() => props.todayKnown && !props.todayTraining);

const todayHint = computed(() => {
  if (!props.todayKnown) return '碳水 / 蛋白质 / 脂肪';
  return props.todayTraining ? '今天有训练 · 按力训日吃' : '今天没训练 · 按休息日吃';
});

const cardioTip = computed(() => cardioAdvice({ goal: props.profile.goal, weightKg: props.profile.weightKg }));

const weightTip = computed(() => {
  const list = (props.metrics || [])
    .filter((item) => Number(item.weightKg) > 0)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (list.length < 2) return '';
  const loss = Math.round((list[0].weightKg - list[list.length - 1].weightKg) * 10) / 10;
  if (loss >= 10) {
    const bmrDrop = Math.round((loss / 10) * 150);
    const cardioKcal = Math.round((loss / 10) * 1000);
    return `体重较首次记录已下降 ${loss} kg：基础代谢约下降 ${bmrDrop} 大卡，可每天少吃约 ${bmrDrop} 大卡，或每周多做约 ${cardioKcal} 大卡有氧（不要同时加饮食）。`;
  }
  if (loss >= 5) return `体重较首次记录已下降 ${loss} kg，接近 10 kg 时记得按套表调整配额。`;
  return '';
});

const trainingBurnText = computed(() => {
  const female = props.profile.gender === 'female';
  const table = female
    ? { novice: 100, intermediate: 150, advanced: 200 }
    : { novice: 150, intermediate: 200, advanced: 250 };
  const burn = props.plan?.trainingBurn ?? table[props.profile.level] ?? (female ? 100 : 150);
  return `${GOAL_LABELS[props.profile.goal]} · ${female ? '女' : '男'} ${burn} 大卡`;
});
</script>

<template>
  <div class="section-title">基础信息 <span class="hint">改身高体重即可重算</span></div>
  <div class="card form-card">
    <div class="seg-row">
      <span class="calc-label">性别</span>
      <div class="seg">
        <button
          v-for="item in genderOptions"
          :key="item.value"
          type="button"
          class="seg-btn"
          :class="{ 'is-active': profile.gender === item.value }"
          @click="profile.gender = item.value"
        >{{ item.label }}</button>
      </div>
    </div>
    <div class="calc-fields">
      <van-field
        v-model="profile.heightCm"
        class="soft-field"
        type="number"
        label="身高"
        placeholder="cm"
        input-align="right"
      />
      <van-field
        v-model="profile.weightKg"
        class="soft-field"
        type="number"
        label="体重"
        placeholder="kg"
        input-align="right"
      />
    </div>
    <div class="calc-fields">
      <van-field
        v-model="profile.age"
        class="soft-field"
        type="number"
        label="年龄"
        placeholder="25"
        input-align="right"
      />
      <van-field
        v-model="profile.cardioKcal"
        class="soft-field"
        type="number"
        label="有氧消耗"
        placeholder="大卡/天"
        input-align="right"
      />
    </div>
    <div class="seg-row">
      <span class="calc-label">目标</span>
      <div class="seg">
        <button
          v-for="item in goalOptions"
          :key="item.value"
          type="button"
          class="seg-btn"
          :class="{ 'is-active': profile.goal === item.value }"
          @click="profile.goal = item.value"
        >{{ item.label }}</button>
      </div>
    </div>
    <div class="seg-row">
      <span class="calc-label">训练水平</span>
      <div class="seg">
        <button
          v-for="item in levelOptions"
          :key="item.value"
          type="button"
          class="seg-btn"
          :class="{ 'is-active': profile.level === item.value }"
          @click="profile.level = item.value"
        >{{ item.label }}</button>
      </div>
    </div>
    <div class="calc-tip">
      有氧填「每周有氧消耗 ÷ 7」；力训消耗按性别与水平自动取套表建议值（{{ trainingBurnText }}）。
    </div>
  </div>

  <template v-if="plan">
    <div class="section-title">每日目标 <span class="hint">{{ todayHint }}</span></div>
    <div class="target-grid">
      <div class="target-card" :class="{ 'is-primary': !todayKnown || trainIsToday, 'is-today': trainIsToday }">
        <span v-if="trainIsToday" class="today-tag">今天</span>
        <div class="target-head">
          <span>力训日</span>
          <b>{{ plan.train.kcal }}</b>
          <em>大卡</em>
        </div>
        <div class="macro-line"><span>碳水</span><b>{{ plan.train.carbs }} g</b></div>
        <div class="macro-line"><span>蛋白质</span><b>{{ plan.train.protein }} g</b></div>
        <div class="macro-line"><span>脂肪</span><b>{{ plan.train.fat }} g</b></div>
      </div>
      <div class="target-card" :class="{ 'is-primary': restIsToday, 'is-today': restIsToday }">
        <span v-if="restIsToday" class="today-tag">今天</span>
        <div class="target-head">
          <span>休息日</span>
          <b>{{ plan.rest.kcal }}</b>
          <em>大卡</em>
        </div>
        <div class="macro-line"><span>碳水</span><b>{{ plan.rest.carbs }} g</b></div>
        <div class="macro-line"><span>蛋白质</span><b>{{ plan.rest.protein }} g</b></div>
        <div class="macro-line"><span>脂肪</span><b>{{ plan.rest.fat }} g</b></div>
      </div>
    </div>

    <div class="section-title">身体数据</div>
    <div class="card stats-card">
      <div class="stat-row">
        <span>BMI</span>
        <b>{{ plan.bmi }} <small>{{ plan.bmiText }}</small></b>
      </div>
      <div class="stat-row">
        <span>基础代谢 Mifflin-St Jeor</span>
        <b>{{ plan.bmr }} 大卡</b>
      </div>
      <div class="stat-row">
        <span>无运动总消耗（基础代谢 ÷ 0.7）</span>
        <b>{{ plan.baseBurn }} 大卡</b>
      </div>
      <div class="stat-row">
        <span>力训消耗</span>
        <b>{{ plan.trainingBurn }} 大卡</b>
      </div>
      <div class="stat-row">
        <span>平衡热量 · 力训日 / 休息日</span>
        <b>{{ plan.balanceTrain }} / {{ plan.balanceRest }}</b>
      </div>
      <div class="stat-row">
        <span>应吃热量 {{ profile.goal === 'fat' ? '（平衡 × 0.64）' : '（平衡 × 0.84）' }}</span>
        <b>{{ plan.intakeTrain }} / {{ plan.intakeRest }} 大卡</b>
      </div>
      <div class="stat-row">
        <span>建议目标体重</span>
        <b>{{ plan.targetWeight.minKg }}-{{ plan.targetWeight.maxKg }} kg（BMI {{ plan.targetWeight.bmiMin }}-{{ plan.targetWeight.bmiMax }}）</b>
      </div>
    </div>

    <div class="card note-card">
      <div class="note-title">方案说明</div>
      <p class="muted">
        {{ profile.goal === 'fat'
          ? '减脂：应吃热量 = 平衡热量 × 0.64，脂肪固定（男 60g / 女 50g，120kg 以上 70g），剩余热量 64% 给碳水、36% 给蛋白质；休息日蛋白和脂肪不变，剩余全给碳水。'
          : '增肌：应吃热量 = 平衡热量 × 0.84，脂肪固定（男 80g / 女 70g），剩余热量 70% 给碳水、30% 给蛋白质；休息日蛋白和脂肪不变，剩余全给碳水。' }}
      </p>
      <p class="muted">
        有氧建议：{{ cardioTip }}。{{ profile.goal === 'fat' ? '每减重 10kg，基础代谢约降 150 大卡，可再减 150 大卡或每周多做约 1000 大卡有氧。' : '每月增重一般男性不超过 1kg、女性不超过 0.5kg；一个月完全不长再考虑加量。' }}
      </p>
      <p v-if="weightTip" class="muted weight-tip">{{ weightTip }}</p>
      <p class="muted">
        脂肪不用逐个食物计算：保证鸡蛋牛奶 + 瘦肉菜带油，同时排除高脂肉、糖油混合物和吸油菜即可。水果要按碳水量置换主食（约 10g 碳水 = 30g 熟米饭）。
      </p>
    </div>
  </template>
  <div v-else class="card empty-plan" :class="{ 'is-error': inputIssue }">
    <CatMascot v-if="!inputIssue" mood="curious" :size="66" animate />
    <van-icon v-else name="warning-o" />
    <div>{{ inputIssue || '输入身高和体重，果冻帮你算好每日热量与碳蛋脂配额' }}</div>
  </div>
</template>

<style scoped>
.form-card {
  padding-bottom: 12px;
}

.target-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
}

.target-card {
  position: relative;
  border-radius: var(--radius);
  padding: 14px 13px;
  background: var(--surface);
  border: 1px solid var(--hairline);
  box-shadow: var(--shadow-sm);
}

.target-card.is-primary {
  background: linear-gradient(150deg, var(--hero-a), var(--hero-b));
  border-color: transparent;
  color: var(--hero-text);
}

.target-card.is-today {
  box-shadow: 0 0 0 2px var(--accent), var(--shadow-sm);
}

.today-tag {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-ink);
  font-size: 10px;
  font-weight: 800;
  line-height: 1.3;
}

.target-head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}

.target-head span {
  width: 100%;
  font-size: 12px;
  font-weight: 700;
  opacity: 0.78;
}

.target-head b {
  font-size: 27px;
  line-height: 1.1;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
}

.target-head em {
  font-style: normal;
  font-size: 11px;
  opacity: 0.7;
}

.macro-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 6px;
  margin-top: 6px;
  border-top: 1px solid var(--hairline-soft);
  font-size: 12px;
}

.target-card.is-primary .macro-line {
  border-top-color: var(--hero-line);
}

.macro-line span {
  opacity: 0.75;
}

.macro-line b {
  font-variant-numeric: tabular-nums;
}

.stats-card {
  padding: 6px 16px;
}

.stat-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--hairline-soft);
  font-size: 13px;
}

.stat-row:last-child {
  border-bottom: none;
}

.stat-row span {
  color: var(--sub);
  font-size: 12px;
}

.stat-row b {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.stat-row small {
  font-size: 11px;
  color: var(--accent-strong);
  font-weight: 700;
  margin-left: 3px;
}

.note-card {
  padding: 14px 16px;
}

.note-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
  margin-bottom: 6px;
}

.note-card p {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 1.65;
}

.weight-tip {
  color: var(--accent-strong);
  font-weight: 600;
}

.empty-plan {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 28px 18px;
  color: var(--sub);
  text-align: center;
  font-size: 13px;
}

.empty-plan .van-icon {
  font-size: 30px;
  color: var(--accent-strong);
}

.empty-plan.is-error .van-icon {
  color: var(--danger);
}

.empty-plan.is-error,
.empty-plan.is-error .van-icon {
  color: var(--danger);
}
</style>
