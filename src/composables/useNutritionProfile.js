import { reactive, watch } from 'vue';
import { getSetting, setSetting } from '../lib/storage.js';
import { NUTRITION_PROFILE_KEY, normalizeNutritionProfile } from '../utils/nutritionProfile.js';

export function useNutritionProfile() {
  const saved = getSetting(NUTRITION_PROFILE_KEY, {}) || {};
  const profile = reactive(normalizeNutritionProfile(saved));

  watch(
    profile,
    (value) => {
      setSetting(NUTRITION_PROFILE_KEY, { ...value });
    },
    { deep: true }
  );

  return { profile };
}
