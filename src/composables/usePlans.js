import { createCollectionStore } from './createCollectionStore.js';
import { normalizePlan, validatePlan, planFromSession, sessionFromPlan } from '../utils/plans.js';

const store = createCollectionStore({
  storeName: 'plans',
  normalize: normalizePlan,
  sort: (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))
});

export function usePlans() {
  async function save(draft) {
    const error = validatePlan(draft);
    if (error) throw new Error(error);
    return store.upsert(draft);
  }

  async function createFromSession(session, name = '') {
    const plan = planFromSession(session, name);
    return store.upsert(plan);
  }

  return {
    plans: store.records,
    ensure: store.ensure,
    upsert: store.upsert,
    save,
    createFromSession,
    remove: store.remove,
    byId: store.byId,
    draftFromPlan: sessionFromPlan,
    reload: store.reload
  };
}
