export const NUTRITION_PROFILE_KEY = 'nutritionProfile';

export const DEFAULT_NUTRITION_PROFILE = {
  gender: 'male',
  heightCm: '',
  weightKg: '',
  age: 25,
  goal: 'fat',
  level: 'novice',
  cardioKcal: 0
};

export function normalizeNutritionProfile(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  const numberInRange = (value, min, max) => {
    if (value === '' || value === null || value === undefined) return '';
    const num = Number(value);
    if (!Number.isFinite(num)) return '';
    return Math.min(max, Math.max(min, num));
  };
  const age = numberInRange(input.age, 10, 100);
  return {
    gender: input.gender === 'female' ? 'female' : 'male',
    heightCm: numberInRange(input.heightCm, 80, 250),
    weightKg: numberInRange(input.weightKg, 25, 350),
    age: age === '' ? 25 : age,
    goal: input.goal === 'muscle' ? 'muscle' : 'fat',
    level: ['novice', 'intermediate', 'advanced'].includes(input.level) ? input.level : 'novice',
    cardioKcal: Math.max(0, Math.round(Number(input.cardioKcal) || 0))
  };
}
