import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {
  openDB,
  getAll,
  getById,
  put,
  putMany,
  remove,
  clearStore,
  countOf
} from '../src/lib/db.js';

test('数据库建表与索引', async () => {
  const db = await openDB();
  for (const store of ['sessions', 'exercises', 'equipment', 'plans', 'metrics']) {
    assert.ok(db.objectStoreNames.contains(store));
  }
  const tx = db.transaction('sessions', 'readonly');
  const indexNames = [...tx.objectStore('sessions').indexNames];
  assert.ok(indexNames.includes('startedAt'));
  assert.ok(indexNames.includes('kind'));
});

test('put / getById / remove 往返', async () => {
  const record = { id: 's1', startedAt: '2026-01-01T10:00:00.000Z', blocks: [] };
  await put('sessions', record);
  const loaded = await getById('sessions', 's1');
  assert.equal(loaded.startedAt, record.startedAt);
  await remove('sessions', 's1');
  assert.equal(await getById('sessions', 's1'), null);
});

test('putMany 批量写入与 getAll', async () => {
  await clearStore('exercises');
  await putMany('exercises', [
    { id: 'e1', name: '深蹲' },
    { id: 'e2', name: '卧推' }
  ]);
  assert.equal(await countOf('exercises'), 2);
  const rows = await getAll('exercises');
  assert.equal(rows.length, 2);
});

test('写入 Vue 代理对象也不报错', async () => {
  const { reactive } = await import('vue');
  const proxy = reactive({ id: 's-proxy', startedAt: '2026-01-02T10:00:00.000Z', blocks: [] });
  await put('sessions', proxy);
  const loaded = await getById('sessions', 's-proxy');
  assert.equal(loaded.id, 's-proxy');
});
