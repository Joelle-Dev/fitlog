import { formatNumber } from './format.js';

export function setVolume(set) {
  if (set?.unit === 'sec') return 0;
  const reps = Number(set?.reps) || 0;
  const weight = Number(set?.weightKg) || 0;
  return reps * weight;
}

export function blockVolume(block) {
  return (block?.sets || []).reduce((sum, set) => sum + setVolume(set), 0);
}

export function sessionVolume(session) {
  return (session?.blocks || []).reduce((sum, block) => sum + blockVolume(block), 0);
}

export function sessionSetCount(session) {
  return (session?.blocks || []).reduce((sum, block) => sum + (block?.sets?.length || 0), 0);
}

export function formatVolume(value) {
  return formatNumber(Math.round(Number(value) || 0));
}
