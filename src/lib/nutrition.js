import { FOODS, CARDIO_ACTIVITIES, KCAL_100_EQUIVALENTS } from './nutritionData.js';

export const GOAL_LABELS = { fat: '减脂', muscle: '增肌' };
export const LEVEL_LABELS = { novice: '新手', intermediate: '有基础', advanced: '老手' };

// 表1-15：力训热量消耗建议值（大卡/次）
export const TRAINING_BURN = {
  male: { novice: 150, intermediate: 200, advanced: 250 },
  female: { novice: 100, intermediate: 150, advanced: 200 }
};

const toNumber = (value) => {
  if (value === '' || value === null || value === undefined) return NaN;
  const num = Number(value);
  return Number.isFinite(num) ? num : NaN;
};

const round1 = (value) => Math.round(value * 10) / 10;
const roundTo10 = (value) => Math.round(value / 10) * 10;

// 成人计算范围：防止把 1cm / 1kg 这类误输入算成离谱结果
export function isValidBody(weightKg, heightCm) {
  const w = toNumber(weightKg);
  const h = toNumber(heightCm);
  return h >= 80 && h <= 250 && w >= 25 && w <= 350;
}

export function calcBMI(weightKg, heightCm) {
  const w = toNumber(weightKg);
  const h = toNumber(heightCm);
  if (!(w > 0) || !(h > 0)) return null;
  const m = h / 100;
  return round1(w / (m * m));
}

export function bmiStatus(bmi) {
  const value = toNumber(bmi);
  if (!(value > 0)) return '';
  if (value < 18.5) return '偏瘦';
  if (value < 24) return '正常';
  if (value < 28) return '超重';
  return '肥胖';
}

// 表1/表9：BMI 达到多少时停止减脂 / 转减脂
export function targetWeightRange({ gender, heightCm, goal = 'fat', relaxed = false } = {}) {
  const h = toNumber(heightCm);
  if (!(h > 0)) return null;
  const female = gender === 'female';
  let bmiMin;
  let bmiMax;
  if (goal === 'muscle') {
    if (female) {
      bmiMin = 21;
      bmiMax = relaxed ? 23 : 22;
    } else {
      bmiMin = 23;
      bmiMax = relaxed ? 25 : 24;
    }
  } else if (female) {
    bmiMin = 20;
    bmiMax = 21;
  } else {
    bmiMin = 22;
    bmiMax = 23;
  }
  const m2 = (h / 100) ** 2;
  return {
    bmiMin,
    bmiMax,
    minKg: Math.round(bmiMin * m2),
    maxKg: Math.round(bmiMax * m2),
    note: goal === 'muscle' ? '增肌到这个体重区间可考虑转减脂' : '减到这个体重区间可考虑转增肌'
  };
}

// 表1-15：Mifflin-St Jeor 基础代谢 + 平衡热量 + 应吃热量 + 碳蛋脂配额
export function calcDailyPlan({
  gender = 'male',
  heightCm,
  weightKg,
  age = 25,
  goal = 'fat',
  level = 'novice',
  cardioKcal = 0
} = {}) {
  const h = toNumber(heightCm);
  const w = toNumber(weightKg);
  if (!isValidBody(w, h)) return null;
  const y = Math.min(100, Math.max(10, toNumber(age) || 25));
  const female = gender === 'female';
  const isMuscle = goal === 'muscle';
  const lvl = TRAINING_BURN[female ? 'female' : 'male'][level] ? level : 'novice';
  const cardioDaily = Math.max(0, toNumber(cardioKcal) || 0);

  const rawBmr = 9.99 * w + 6.25 * h - 4.92 * y + (female ? -161 : 5);
  const bmr = round1(rawBmr);
  const baseBurn = round1(rawBmr / 0.7);
  const trainingBurn = TRAINING_BURN[female ? 'female' : 'male'][lvl];
  const balanceTrain = round1(baseBurn + trainingBurn + cardioDaily);
  const balanceRest = round1(baseBurn + cardioDaily);

  const factor = isMuscle ? 0.84 : 0.64;
  const intakeTrain = Math.round(balanceTrain * factor);
  const intakeRest = Math.round(balanceRest * factor);

  const fat = isMuscle
    ? (female ? 70 : 80)
    : (w >= 120 ? 70 : (female ? 50 : 60));
  const proteinRatio = isMuscle ? 0.3 : 0.36;
  const carbRatio = isMuscle ? 0.7 : 0.64;
  const remainTrain = Math.max(0, intakeTrain - fat * 9);
  const protein = Math.round((remainTrain * proteinRatio) / 4);
  const carbsTrain = Math.round((remainTrain * carbRatio) / 4);
  const remainRest = Math.max(0, intakeRest - fat * 9 - protein * 4);
  const carbsRest = Math.round(remainRest / 4);

  return {
    gender: female ? 'female' : 'male',
    goal: isMuscle ? 'muscle' : 'fat',
    level: lvl,
    age: y,
    bmi: calcBMI(w, h),
    bmiText: bmiStatus(calcBMI(w, h)),
    bmr,
    baseBurn,
    trainingBurn,
    cardioDaily: Math.round(cardioDaily),
    balanceTrain,
    balanceRest,
    intakeTrain,
    intakeRest,
    train: { kcal: intakeTrain, carbs: carbsTrain, protein, fat },
    rest: { kcal: intakeRest, carbs: carbsRest, protein, fat },
    targetWeight: targetWeightRange({ gender: female ? 'female' : 'male', heightCm: h, goal: isMuscle ? 'muscle' : 'fat' })
  };
}

export function cardioAdvice({ goal = 'fat', weightKg } = {}) {
  const w = toNumber(weightKg);
  if (goal === 'muscle') return '增肌一般不做有氧';
  if (w >= 80) return '减脂且体重 ≥80kg：一般不做有氧';
  if (w >= 70) return '减脂且体重 70-80kg：先不做有氧，饿了再加';
  if (w > 0) return '减脂且体重 <70kg：建议每周约 2 小时有氧';
  return '填体重后给出有氧建议';
}

// 表16：体重超过 85kg 后，每增加 5kg 热量消耗功率递减 2%
export function weightEfficiency(weightKg) {
  const w = toNumber(weightKg);
  if (!(w > 85)) return 1;
  const factor = 1 - 0.02 * ((w - 85) / 5);
  return Math.max(0.8, round1(factor * 100) / 100);
}

// 表16 方法一：每 kg 体重每小时消耗 = 活动心率 ÷ 静息心率 × 6.4 - 6.2
export function calcCardioByHeartRate({ weightKg, restHr = 65, activeHr = 120, minutes = 30 } = {}) {
  const w = toNumber(weightKg);
  const rest = toNumber(restHr);
  const active = toNumber(activeHr);
  const mins = Math.max(0, toNumber(minutes) || 0);
  if (!(w > 0) || !(rest > 0) || !(active > 0)) return null;
  const perKg = Math.max(0, active / rest * 6.4 - 6.2);
  const hourly = roundTo10(perKg * w * weightEfficiency(w));
  const kcal = Math.round(hourly * (mins / 60));
  return { perKg: round1(perKg), hourly, kcal, minutes: mins };
}

// 表16 方法二：按运动项目查询
export function calcCardioByActivity({ weightKg, perKg, minutes = 30 } = {}) {
  const w = toNumber(weightKg);
  const rate = toNumber(perKg);
  const mins = Math.max(0, toNumber(minutes) || 0);
  if (!(w > 0) || !(rate > 0)) return null;
  const hourly = roundTo10(rate * w * weightEfficiency(w));
  const kcal = Math.round(hourly * (mins / 60));
  return { perKg: rate, hourly, kcal, minutes: mins };
}

// 表16：每周做 N 次，平均到每天能多吃多少
export function weeklyCardioDailyKcal(hourlyKcal, weeklyHours) {
  const hourly = toNumber(hourlyKcal);
  const hours = toNumber(weeklyHours);
  if (!(hourly > 0) || !(hours > 0)) return 0;
  return Math.round(hourly * hours / 7);
}

export function kcalEquivalents(kcal) {
  const value = Math.max(0, toNumber(kcal) || 0);
  const scale = value / 100;
  return KCAL_100_EQUIVALENTS.map((item) => ({
    ...item,
    amount: round1(item.grams * scale)
  }));
}

export function findFood(name) {
  return FOODS.find((item) => item.name === name) || null;
}

export function foodList({ group = '', keyword = '' } = {}) {
  const kw = String(keyword || '').trim().toLowerCase();
  return FOODS.filter((item) => {
    if (group && item.group !== group) return false;
    if (!kw) return true;
    return item.name.toLowerCase().includes(kw) || (item.note || '').toLowerCase().includes(kw);
  });
}

export function calcFoodByWeight(food, grams) {
  const item = typeof food === 'string' ? findFood(food) : food;
  const g = toNumber(grams);
  if (!item || !(g > 0)) return null;
  const carbs = round1((item.carb * g) / 100);
  const protein = round1((item.protein * g) / 100);
  const fat = round1((item.fat * g) / 100);
  return { carbs, protein, fat, kcal: Math.round(carbs * 4 + protein * 4 + fat * 9) };
}

// 已知要吃多少碳水/蛋白质，反推食物克重
export function calcFoodGrams(food, nutrient, targetGrams) {
  const item = typeof food === 'string' ? findFood(food) : food;
  const target = toNumber(targetGrams);
  const key = nutrient === 'protein' ? 'protein' : 'carb';
  if (!item || !(target > 0)) return null;
  const rate = item[key];
  if (!(rate > 0)) return { grams: null, rate: 0, unsupported: true };
  return { grams: Math.round((target / rate) * 100), rate, unsupported: false };
}

// 表25：最大力量预测公式（卧推/深蹲）
export const ONE_RM_FORMULAS = [
  { name: 'Adams', text: '配重 ÷ (1 - 0.02 × 次数)', calc: (w, r) => w / (1 - 0.02 * r) },
  { name: 'Brown', text: '(次数 × 0.0328 + 0.9849) × 配重', calc: (w, r) => (r * 0.0328 + 0.9849) * w, note: '对女性较准确' },
  { name: 'Brzycki', text: '配重 ÷ (1.0278 - 0.0278 × 次数)', calc: (w, r) => w / (1.0278 - 0.0278 * r), note: '对女性较准确' },
  { name: 'Lander', text: '配重 ÷ (1.013 - 0.0267123 × 次数)', calc: (w, r) => w / (1.013 - 0.0267123 * r), note: '对女性较准确' },
  { name: 'Lombardi', text: '次数^0.1 × 配重', calc: (w, r) => r ** 0.1 * w, note: '对男性较准确' },
  { name: 'Mayhew', text: '配重 ÷ (0.522 + 0.419 × e^(-0.055 × 次数))', calc: (w, r) => w / (0.522 + 0.419 * Math.exp(-0.055 * r)) },
  { name: "O'Connor", text: '0.025 × 配重 × 次数 + 配重', calc: (w, r) => 0.025 * w * r + w },
  { name: 'Wathen', text: '配重 ÷ (0.488 + 0.538 × e^(-0.075 × 次数))', calc: (w, r) => w / (0.488 + 0.538 * Math.exp(-0.075 * r)) },
  { name: 'Welday', text: '次数 × 0.0333 × 配重 + 配重', calc: (w, r) => r * 0.0333 * w + w }
];

export function calcOneRm({ weightKg, reps } = {}) {
  const w = toNumber(weightKg);
  const r = toNumber(reps);
  if (!(w > 0) || !(r > 0)) return null;
  const clamped = Math.min(30, Math.max(1, r));
  const rows = [];
  for (const formula of ONE_RM_FORMULAS) {
    const raw = formula.calc(w, clamped);
    if (!Number.isFinite(raw) || raw <= 0) continue;
    rows.push({ name: formula.name, text: formula.text, note: formula.note || '', value: round1(raw) });
  }
  if (!rows.length) return null;
  const sorted = rows.map((row) => row.value).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const average = round1(sorted.reduce((sum, value) => sum + value, 0) / sorted.length);
  return { weightKg: w, reps: clamped, rows, average, median: round1(median) };
}

export { CARDIO_ACTIVITIES };
