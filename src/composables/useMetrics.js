import { createCollectionStore } from './createCollectionStore.js';
import { normalizeMetric } from '../utils/metrics.js';

const store = createCollectionStore({
  storeName: 'metrics',
  normalize: normalizeMetric,
  sort: (a, b) => String(b.date).localeCompare(String(a.date))
});

export function useMetrics() {
  function byDate(date) {
    return store.records.find((item) => item.date === date) || null;
  }

  async function saveByDate(input) {
    const normalized = normalizeMetric(input);
    const existing = byDate(normalized.date);
    return store.upsert({
      ...normalized,
      id: existing?.id || normalized.id,
      createdAt: existing?.createdAt || normalized.createdAt
    });
  }

  return {
    metrics: store.records,
    ensure: store.ensure,
    saveByDate,
    remove: store.remove,
    byDate,
    reload: store.reload
  };
}
