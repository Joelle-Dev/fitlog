import { sessionVolume } from './volume.js';

export function est1RM(weightKg, reps) {
  const weight = Number(weightKg) || 0;
  const count = Number(reps) || 0;
  if (weight <= 0 || count <= 0) return 0;
  if (count === 1) return weight;
  return weight * (1 + count / 30);
}

export function sessionExerciseEntries(sessions, exerciseId) {
  const entries = [];
  for (const session of sessions || []) {
    let bestWeight = 0;
    let bestReps = 0;
    let bestEst = 0;
    let volume = 0;
    let sets = 0;
    for (const block of session.blocks || []) {
      if (block.exerciseId !== exerciseId) continue;
      for (const set of block.sets || []) {
        if (set.unit === 'sec') continue;
        const weight = Number(set.weightKg) || 0;
        const reps = Number(set.reps) || 0;
        volume += weight * reps;
        sets += 1;
        const est = est1RM(weight, reps);
        if (est > bestEst) {
          bestEst = est;
          bestWeight = weight;
          bestReps = reps;
        }
      }
    }
    if (!sets) continue;
    entries.push({
      sessionId: session.id,
      date: session.startedAt,
      bestWeight,
      bestReps,
      est1RM: bestEst,
      volume,
      sets
    });
  }
  entries.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return entries;
}

function blockBest(block) {
  let bestWeight = 0;
  let bestEst = 0;
  let hasSet = false;
  for (const set of block?.sets || []) {
    if (set.unit === 'sec') continue;
    const weight = Number(set.weightKg) || 0;
    const reps = Number(set.reps) || 0;
    if (weight <= 0 || reps <= 0) continue;
    hasSet = true;
    if (weight > bestWeight) bestWeight = weight;
    const est = est1RM(weight, reps);
    if (est > bestEst) bestEst = est;
  }
  return { bestWeight, bestEst, hasSet };
}

export function sessionPrExercises(sessions = [], sessionId = '') {
  const sorted = [...sessions].sort((a, b) => (a.startedAt < b.startedAt ? -1 : a.startedAt > b.startedAt ? 1 : 0));
  const targetIndex = sorted.findIndex((session) => session.id === sessionId);
  if (targetIndex <= 0) return new Set();
  const target = sorted[targetIndex];

  const priorBest = new Map();
  for (const session of sorted.slice(0, targetIndex)) {
    for (const block of session.blocks || []) {
      if (!block.exerciseId) continue;
      const best = blockBest(block);
      if (!best.hasSet) continue;
      const current = priorBest.get(block.exerciseId) || { weight: 0, est: 0 };
      priorBest.set(block.exerciseId, {
        weight: Math.max(current.weight, best.bestWeight),
        est: Math.max(current.est, best.bestEst)
      });
    }
  }

  const result = new Set();
  for (const block of target.blocks || []) {
    if (!block.exerciseId) continue;
    const best = blockBest(block);
    if (!best.hasSet) continue;
    const previous = priorBest.get(block.exerciseId);
    if (!previous) continue;
    if (best.bestWeight > previous.weight || best.bestEst > previous.est) {
      result.add(block.exerciseId);
    }
  }
  return result;
}

export function bestSetOf(sessions, exerciseId) {
  const entries = sessionExerciseEntries(sessions, exerciseId);
  if (!entries.length) return null;
  return entries.reduce((best, entry) => (entry.est1RM > best.est1RM ? entry : best), entries[0]);
}

export function planVolume(plan) {
  return (plan?.blocks || []).reduce((sum, block) => {
    const sets = Number(block.targetSets) || 0;
    const reps = Number(block.targetReps) || 0;
    const weight = Number(block.targetWeightKg) || 0;
    return sum + sets * reps * weight;
  }, 0);
}

export function sessionLoad(session) {
  return sessionVolume(session);
}
