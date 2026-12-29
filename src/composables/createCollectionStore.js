import { reactive, readonly } from 'vue';
import * as db from '../lib/db.js';
import { onDataChanged } from '../lib/dataEvents.js';

// 通用集合 store：加载 / 排序 / 增量更新 / 删除 / 批量刷新
export function createCollectionStore({ storeName, normalize, sort }) {
  const records = reactive([]);
  let loaded = false;

  const sortRecords = () => {
    if (sort) records.sort(sort);
  };

  async function load() {
    const rows = await db.getAll(storeName);
    records.splice(0, records.length, ...rows);
    sortRecords();
    loaded = true;
    return records;
  }

  async function ensure() {
    if (!loaded) await load();
    return records;
  }

  async function upsert(input) {
    const record = normalize({ ...input, updatedAt: new Date().toISOString() });
    await db.put(storeName, record);
    const index = records.findIndex((item) => item.id === record.id);
    if (index >= 0) records.splice(index, 1, record);
    else records.push(record);
    sortRecords();
    return record;
  }

  async function remove(id) {
    await db.remove(storeName, id);
    const index = records.findIndex((item) => item.id === id);
    if (index >= 0) records.splice(index, 1);
  }

  async function clear() {
    await db.clearStore(storeName);
    records.splice(0, records.length);
  }

  function byId(id) {
    return records.find((item) => item.id === id) || null;
  }

  function latest() {
    return records[0] || null;
  }

  onDataChanged(() => {
    if (!loaded) return;
    load().catch((err) => {
      console.warn(`[fitlog] ${storeName} 自动刷新失败`, err);
    });
  });

  return {
    records: readonly(records),
    ensure,
    upsert,
    remove,
    clear,
    byId,
    latest,
    reload: load
  };
}
