import { reactive, readonly } from 'vue';
import * as db from '../lib/db.js';
import { normalizeExercise, normalizeCue, validateExerciseName } from '../utils/exercises.js';
import { uid } from '../utils/id.js';

const exercises = reactive([]);
let loaded = false;

async function load() {
  const rows = await db.getAll('exercises');
  exercises.splice(0, exercises.length, ...rows.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')));
  loaded = true;
  return exercises;
}

function byId(id) {
  return exercises.find((item) => item.id === id) || null;
}

export function useExercises() {
  async function ensure() {
    if (!loaded) await load();
    return exercises;
  }

  async function upsert(input) {
    const exercise = normalizeExercise({ ...input, updatedAt: new Date().toISOString() });
    await db.put('exercises', exercise);
    const index = exercises.findIndex((item) => item.id === exercise.id);
    if (index >= 0) exercises.splice(index, 1, exercise);
    else exercises.push(exercise);
    exercises.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    return exercise;
  }

  async function create(input) {
    const error = validateExerciseName(input.name, exercises);
    if (error) throw new Error(error);
    return upsert(input);
  }

  async function update(id, patch) {
    const current = byId(id);
    if (!current) throw new Error('动作不存在了');
    const merged = normalizeExercise({ ...current, ...patch, id });
    const error = validateExerciseName(merged.name, exercises, id);
    if (error) throw new Error(error);
    return upsert(merged);
  }

  async function remove(id) {
    await db.remove('exercises', id);
    const index = exercises.findIndex((item) => item.id === id);
    if (index >= 0) exercises.splice(index, 1);
  }

  async function addCue(id, text, source = '') {
    const current = byId(id);
    if (!current) throw new Error('动作不存在了');
    const cue = normalizeCue({ id: uid('cue'), text, source });
    if (!cue) return current;
    return upsert({ ...current, cues: [...current.cues, cue] });
  }

  async function removeCue(id, cueId) {
    const current = byId(id);
    if (!current) return null;
    return upsert({ ...current, cues: current.cues.filter((cue) => cue.id !== cueId) });
  }

  return {
    exercises: readonly(exercises),
    ensure,
    upsert,
    create,
    update,
    remove,
    addCue,
    removeCue,
    byId,
    reload: load
  };
}
