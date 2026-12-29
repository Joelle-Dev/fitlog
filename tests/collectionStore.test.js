import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import { clearStore, put } from '../src/lib/db.js';
import { emitDataChanged } from '../src/lib/dataEvents.js';
import { createCollectionStore } from '../src/composables/createCollectionStore.js';

test('createCollectionStore：增量更新、排序、删除与外部变更自动刷新', async () => {
  await clearStore('plans');
  const store = createCollectionStore({
    storeName: 'plans',
    normalize: (value) => ({
      id: value.id || 'p',
      name: value.name || '',
      updatedAt: value.updatedAt || new Date().toISOString()
    }),
    sort: (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))
  });

  await store.ensure();
  await store.upsert({ id: 'a', name: 'A' });
  await new Promise((resolve) => setTimeout(resolve, 2));
  await store.upsert({ id: 'b', name: 'B' });
  assert.deepEqual(store.records.map((item) => item.id), ['b', 'a']);

  await store.upsert({ id: 'a', name: 'A2' });
  assert.equal(store.records.length, 2);
  assert.equal(store.byId('a').name, 'A2');

  await put('plans', { id: 'c', name: 'C', updatedAt: new Date().toISOString() });
  emitDataChanged('test');
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.ok(store.records.some((item) => item.id === 'c'));

  await store.remove('c');
  assert.equal(store.byId('c'), null);
  await clearStore('plans');
});
