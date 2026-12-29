import { createCollectionStore } from './createCollectionStore.js';
import { normalizeEquipment, validateEquipmentName } from '../utils/exercises.js';

const store = createCollectionStore({
  storeName: 'equipment',
  normalize: normalizeEquipment,
  sort: (a, b) => a.name.localeCompare(b.name, 'zh-CN')
});

export function useEquipment() {
  async function create(input) {
    const error = validateEquipmentName(input.name, store.records);
    if (error) throw new Error(error);
    return store.upsert(input);
  }

  async function update(id, patch) {
    const current = store.byId(id);
    if (!current) throw new Error('器材不存在了');
    const merged = normalizeEquipment({ ...current, ...patch, id });
    const error = validateEquipmentName(merged.name, store.records, id);
    if (error) throw new Error(error);
    return store.upsert(merged);
  }

  function namesOf(ids) {
    return (ids || []).map((id) => store.byId(id)?.name).filter(Boolean);
  }

  return {
    equipment: store.records,
    ensure: store.ensure,
    upsert: store.upsert,
    create,
    update,
    remove: store.remove,
    byId: store.byId,
    namesOf,
    reload: store.reload
  };
}
