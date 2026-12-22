import { reactive, readonly } from 'vue';
import * as db from '../lib/db.js';
import { normalizeEquipment, validateEquipmentName } from '../utils/exercises.js';

const equipment = reactive([]);
let loaded = false;

async function load() {
  const rows = await db.getAll('equipment');
  equipment.splice(0, equipment.length, ...rows.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')));
  loaded = true;
  return equipment;
}

function byId(id) {
  return equipment.find((item) => item.id === id) || null;
}

export function useEquipment() {
  async function ensure() {
    if (!loaded) await load();
    return equipment;
  }

  async function upsert(input) {
    const item = normalizeEquipment({ ...input, updatedAt: new Date().toISOString() });
    await db.put('equipment', item);
    const index = equipment.findIndex((row) => row.id === item.id);
    if (index >= 0) equipment.splice(index, 1, item);
    else equipment.push(item);
    equipment.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    return item;
  }

  async function create(input) {
    const error = validateEquipmentName(input.name, equipment);
    if (error) throw new Error(error);
    return upsert(input);
  }

  async function update(id, patch) {
    const current = byId(id);
    if (!current) throw new Error('器材不存在了');
    const merged = normalizeEquipment({ ...current, ...patch, id });
    const error = validateEquipmentName(merged.name, equipment, id);
    if (error) throw new Error(error);
    return upsert(merged);
  }

  async function remove(id) {
    await db.remove('equipment', id);
    const index = equipment.findIndex((item) => item.id === id);
    if (index >= 0) equipment.splice(index, 1);
  }

  function namesOf(ids) {
    return (ids || []).map((id) => byId(id)?.name).filter(Boolean);
  }

  return {
    equipment: readonly(equipment),
    ensure,
    upsert,
    create,
    update,
    remove,
    byId,
    namesOf,
    reload: load
  };
}
