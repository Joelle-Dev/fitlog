import { createCollectionStore } from './createCollectionStore.js';
import { normalizeSession } from '../utils/sessions.js';

const store = createCollectionStore({
  storeName: 'sessions',
  normalize: normalizeSession,
  sort: (a, b) => String(b.startedAt).localeCompare(String(a.startedAt))
});

export function useSessions() {
  return {
    sessions: store.records,
    ensure: store.ensure,
    upsert: store.upsert,
    remove: store.remove,
    clear: store.clear,
    byId: store.byId,
    latest: store.latest,
    reload: store.reload
  };
}
