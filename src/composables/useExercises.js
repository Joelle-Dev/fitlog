import { createCollectionStore } from './createCollectionStore.js';
import { normalizeExercise, normalizeCue, validateExerciseName } from '../utils/exercises.js';
import { uid } from '../utils/id.js';

const store = createCollectionStore({
  storeName: 'exercises',
  normalize: normalizeExercise,
  sort: (a, b) => a.name.localeCompare(b.name, 'zh-CN')
});

export function useExercises() {
  async function create(input) {
    const error = validateExerciseName(input.name, store.records);
    if (error) throw new Error(error);
    return store.upsert(input);
  }

  async function update(id, patch) {
    const current = store.byId(id);
    if (!current) throw new Error('动作不存在了');
    const merged = normalizeExercise({ ...current, ...patch, id });
    const error = validateExerciseName(merged.name, store.records, id);
    if (error) throw new Error(error);
    return store.upsert(merged);
  }

  async function addCue(id, text, source = '') {
    const current = store.byId(id);
    if (!current) throw new Error('动作不存在了');
    const cue = normalizeCue({ id: uid('cue'), text, source });
    if (!cue) return current;
    return store.upsert({ ...current, cues: [...current.cues, cue] });
  }

  async function removeCue(id, cueId) {
    const current = store.byId(id);
    if (!current) return null;
    return store.upsert({ ...current, cues: current.cues.filter((cue) => cue.id !== cueId) });
  }

  return {
    exercises: store.records,
    ensure: store.ensure,
    upsert: store.upsert,
    create,
    update,
    remove: store.remove,
    addCue,
    removeCue,
    byId: store.byId,
    reload: store.reload
  };
}
