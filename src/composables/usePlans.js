import { reactive, readonly } from 'vue';
import * as db from '../lib/db.js';
import { normalizePlan, validatePlan, planFromSession, sessionFromPlan } from '../utils/plans.js';

const plans = reactive([]);
let loaded = false;

async function load() {
  const rows = await db.getAll('plans');
  plans.splice(
    0,
    plans.length,
    ...rows.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
  );
  loaded = true;
  return plans;
}

function byId(id) {
  return plans.find((item) => item.id === id) || null;
}

export function usePlans() {
  async function ensure() {
    if (!loaded) await load();
    return plans;
  }

  async function upsert(input) {
    const plan = normalizePlan({ ...input, updatedAt: new Date().toISOString() });
    await db.put('plans', plan);
    const index = plans.findIndex((item) => item.id === plan.id);
    if (index >= 0) plans.splice(index, 1, plan);
    else plans.push(plan);
    plans.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    return plan;
  }

  async function save(draft) {
    const error = validatePlan(draft);
    if (error) throw new Error(error);
    return upsert(draft);
  }

  async function createFromSession(session, name = '') {
    const plan = planFromSession(session, name);
    return upsert(plan);
  }

  async function remove(id) {
    await db.remove('plans', id);
    const index = plans.findIndex((item) => item.id === id);
    if (index >= 0) plans.splice(index, 1);
  }

  return {
    plans: readonly(plans),
    ensure,
    upsert,
    save,
    createFromSession,
    remove,
    byId,
    draftFromPlan: sessionFromPlan,
    reload: load
  };
}
