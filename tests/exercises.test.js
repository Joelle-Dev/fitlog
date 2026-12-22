import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSCLES,
  EQUIPMENT_KINDS,
  normalizeCue,
  normalizeExercise,
  validateExerciseName,
  normalizeEquipment,
  validateEquipmentName
} from '../src/utils/exercises.js';

test('normalizeCue 丢弃空白并限制长度', () => {
  assert.equal(normalizeCue(null), null);
  assert.equal(normalizeCue({ text: '  ' }), null);
  const cue = normalizeCue({ text: '膝盖对准脚尖', source: '王教练' });
  assert.equal(cue.text, '膝盖对准脚尖');
  assert.equal(cue.source, '王教练');
  assert.ok(cue.id);
});

test('normalizeExercise 默认值与清洗', () => {
  const exercise = normalizeExercise({
    name: '  杠铃深蹲  ',
    muscle: '不存在',
    equipmentIds: ['a', 'a', 'b'],
    cues: [{ text: '要点' }, { text: '' }],
    note: 'x'.repeat(600)
  });
  assert.equal(exercise.name, '杠铃深蹲');
  assert.equal(exercise.muscle, '全身');
  assert.deepEqual(exercise.equipmentIds, ['a', 'b']);
  assert.equal(exercise.cues.length, 1);
  assert.equal(exercise.note.length, 500);
});

test('validateExerciseName 查空与查重', () => {
  const list = [{ id: 'x1', name: '深蹲' }];
  assert.equal(validateExerciseName('', list), '动作名称不能为空');
  assert.equal(validateExerciseName('深蹲', list), '已经有同名动作了');
  assert.equal(validateExerciseName('深蹲', list, 'x1'), '');
  assert.equal(validateExerciseName('硬拉', list), '');
  assert.ok(MUSCLES.includes('胸'));
  assert.ok(MUSCLES.includes('臀'));
});

test('normalizeEquipment 与校验', () => {
  const item = normalizeEquipment({ name: '  史密斯机 ', kind: '假类型' });
  assert.equal(item.name, '史密斯机');
  assert.equal(item.kind, '其他');
  const list = [{ id: 'e1', name: '杠铃' }];
  assert.equal(validateEquipmentName('杠铃', list), '已经有同名器材了');
  assert.equal(validateEquipmentName('杠铃', list, 'e1'), '');
  assert.ok(EQUIPMENT_KINDS.includes('自由重量'));
});
