import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bmiStatus,
  calcBMI,
  calcCardioByActivity,
  calcCardioByHeartRate,
  calcDailyPlan,
  calcFoodByWeight,
  calcFoodGrams,
  calcOneRm,
  cardioAdvice,
  isValidBody,
  kcalEquivalents,
  targetWeightRange,
  weightEfficiency,
  weeklyCardioDailyKcal
} from '../src/lib/nutrition.js';

test('BMI 与分级按套表口径', () => {
  assert.equal(calcBMI(70, 175), 22.9);
  assert.equal(bmiStatus(18), '偏瘦');
  assert.equal(bmiStatus(22.9), '正常');
  assert.equal(bmiStatus(26), '超重');
  assert.equal(bmiStatus(29), '肥胖');
});

test('减脂方案：Mifflin 基础代谢 + 0.64 应吃热量 + 64/36 碳蛋分配', () => {
  const plan = calcDailyPlan({
    gender: 'male',
    heightCm: 175,
    weightKg: 70,
    age: 25,
    goal: 'fat',
    level: 'novice',
    cardioKcal: 0
  });
  assert.ok(plan);
  assert.equal(plan.bmr, 1675.1);
  assert.equal(plan.baseBurn, 2392.9);
  assert.equal(plan.trainingBurn, 150);
  assert.equal(plan.balanceTrain, 2542.9);
  assert.equal(plan.balanceRest, 2392.9);
  assert.equal(plan.intakeTrain, 1627);
  assert.equal(plan.intakeRest, 1531);
  assert.equal(plan.train.fat, 60);
  assert.equal(plan.train.protein, 98);
  assert.equal(plan.train.carbs, 174);
  assert.equal(plan.rest.protein, 98);
  assert.equal(plan.rest.carbs, 150);
  assert.equal(plan.rest.fat, 60);
});

test('增肌方案：0.84 应吃热量 + 70/30 碳蛋分配，女性基础代谢减 161', () => {
  const plan = calcDailyPlan({
    gender: 'female',
    heightCm: 165,
    weightKg: 55,
    age: 25,
    goal: 'muscle',
    level: 'novice',
    cardioKcal: 100
  });
  assert.ok(plan);
  assert.equal(plan.bmr, 1296.7);
  assert.equal(plan.trainingBurn, 100);
  assert.equal(plan.train.fat, 70);
  assert.equal(plan.rest.fat, 70);
  assert.equal(plan.train.protein, plan.rest.protein);
  assert.ok(plan.train.carbs > plan.rest.carbs);
});

test('减脂大体重脂肪按 70g，且目标体重区间按性别/目标变化', () => {
  const plan = calcDailyPlan({ gender: 'male', heightCm: 180, weightKg: 125, goal: 'fat' });
  assert.equal(plan.train.fat, 70);
  const femaleFat = targetWeightRange({ gender: 'female', heightCm: 160, goal: 'fat' });
  assert.equal(femaleFat.bmiMin, 20);
  assert.equal(femaleFat.bmiMax, 21);
  const maleMuscle = targetWeightRange({ gender: 'male', heightCm: 175, goal: 'muscle' });
  assert.equal(maleMuscle.bmiMin, 23);
  assert.equal(maleMuscle.bmiMax, 24);
});

test('有氧：心率法与项目法的公式和体重递减修正', () => {
  const heart = calcCardioByHeartRate({ weightKg: 70, restHr: 60, activeHr: 120, minutes: 60 });
  assert.equal(heart.perKg, 6.6);
  assert.equal(heart.hourly, 460);
  assert.equal(heart.kcal, 460);

  const run = calcCardioByActivity({ weightKg: 70, perKg: 10.1, minutes: 30 });
  assert.equal(run.hourly, 710);
  assert.equal(run.kcal, 355);

  assert.equal(weightEfficiency(80), 1);
  assert.equal(weightEfficiency(90), 0.98);
  assert.equal(weightEfficiency(100), 0.94);
  assert.equal(weeklyCardioDailyKcal(460, 3.5), 230);
  assert.equal(cardioAdvice({ goal: 'muscle', weightKg: 60 }), '增肌一般不做有氧');
  assert.equal(cardioAdvice({ goal: 'fat', weightKg: 85 }), '减脂且体重 ≥80kg：一般不做有氧');
});

test('食物换算：按克重算碳水/蛋白，按配额反推克重', () => {
  const rice = calcFoodByWeight('米饭（一般）', 200);
  assert.equal(rice.carbs, 60);
  assert.equal(rice.kcal, 240);

  const chicken = calcFoodByWeight('瘦肉（其他生瘦肉）', 150);
  assert.equal(chicken.protein, 30);

  const grams = calcFoodGrams('米饭（一般）', 'carb', 60);
  assert.equal(grams.grams, 200);

  const egg = calcFoodByWeight('鸡蛋（按可食部）', 100);
  assert.equal(egg.protein, 12);
  assert.equal(egg.fat, 10);
  assert.equal(egg.kcal, 138);

  assert.equal(calcFoodGrams('瘦肉（其他生瘦肉）', 'carb', 30).unsupported, true);
});

test('最大力量预测：套表 9 个公式与平均/中位数', () => {
  const result = calcOneRm({ weightKg: 50, reps: 10 });
  assert.ok(result);
  assert.equal(result.rows.length, 9);
  const adams = result.rows.find((row) => row.name === 'Adams');
  assert.equal(adams.value, 62.5);
  const oconnor = result.rows.find((row) => row.name === "O'Connor");
  assert.equal(oconnor.value, 62.5);
  assert.ok(result.average > 60 && result.average < 70);
});

test('身高体重超出成人合理范围时不出结果', () => {
  assert.equal(isValidBody(70, 175), true);
  assert.equal(isValidBody(10, 175), false);
  assert.equal(isValidBody(70, 20), false);
  assert.equal(calcDailyPlan({ gender: 'male', heightCm: 20, weightKg: 70 }), null);
  assert.equal(calcDailyPlan({ gender: 'male', heightCm: 175, weightKg: 10 }), null);
});

test('100 大卡食物等价换算', () => {
  const items = kcalEquivalents(200);
  const rice = items.find((item) => item.name === '熟米饭');
  assert.equal(rice.amount, 160);
  const eggs = items.find((item) => item.name === '鸡蛋');
  assert.equal(eggs.amount, 3);
});
