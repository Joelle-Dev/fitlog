import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SESSION_KINDS,
  sessionKindLabel,
  normalizeSet,
  normalizeBlock,
  normalizeSession,
  createSessionDraft,
  draftFromSession,
  emptyBlock,
  emptySet,
  makeSets,
  validateSession,
  sessionMuscleSummary
} from '../src/utils/sessions.js';

test('normalizeSet 清洗数字字段与单位', () => {
  const set = normalizeSet({ reps: '8', weightKg: '52.5', restSec: -3, note: 'ok' });
  assert.equal(set.reps, 8);
  assert.equal(set.weightKg, 52.5);
  assert.equal(set.restSec, 0);
  assert.equal(set.note, 'ok');
  assert.equal(set.unit, 'reps');

  const timed = normalizeSet({ reps: 30, weightKg: 10, unit: 'sec' });
  assert.equal(timed.unit, 'sec');
  assert.equal(timed.weightKg, 0);
});

test('normalizeBlock 过滤全空的组', () => {
  const block = normalizeBlock({
    exerciseId: 'ex1',
    name: '深蹲',
    sets: [{ reps: 0, weightKg: 0, note: '' }, { reps: 5, weightKg: 60 }]
  });
  assert.equal(block.sets.length, 1);
});

test('normalizeSession 默认值与 RPE 夹取', () => {
  const session = normalizeSession({
    startedAt: '2026-01-01T10:00:00.000Z',
    kind: 'bad',
    rpe: 99,
    muscles: ['腿', '腿'],
    blocks: [{ exerciseId: 'ex1', name: '深蹲', sets: [{ reps: 5, weightKg: 60 }] }]
  });
  assert.equal(session.kind, 'pt');
  assert.equal(session.rpe, 10);
  assert.deepEqual(session.muscles, ['腿']);
  assert.ok(session.id);
  assert.equal(session.blocks.length, 1);
});

test('validateSession 允许只记动作要点（不填组次）', () => {
  assert.ok(validateSession(createSessionDraft()));
  const draft = createSessionDraft({ blocks: [emptyBlock()] });
  assert.ok(validateSession(draft));
  draft.blocks[0].name = '扶墙站姿髋外展';
  assert.equal(validateSession(draft), '');
  assert.equal(draft.blocks[0].sets.length, 0);
});

test('makeSets 按组次快速铺组', () => {
  const sets = makeSets(3, 20, 0, 90);
  assert.equal(sets.length, 3);
  assert.equal(sets[0].reps, 20);
  assert.equal(sets[0].restSec, 90);
  assert.equal(sets[0].unit, 'reps');
  assert.equal(new Set(sets.map((set) => set.id)).size, 3);
  assert.equal(makeSets(99, 15).length, 20);
});

test('normalize 容忍空值与非法时间', () => {
  const session = normalizeSession({
    startedAt: 'not-a-date',
    blocks: [null, { name: '深蹲', sets: [null, { reps: 5, weightKg: 60 }] }]
  });
  assert.ok(!Number.isNaN(new Date(session.startedAt).getTime()));
  assert.equal(session.blocks.length, 1);
  assert.equal(session.blocks[0].sets.length, 1);
  assert.equal(normalizeSession(null).blocks.length, 0);
  assert.equal(normalizeBlock(null).sets.length, 0);
  assert.equal(normalizeSet(null).reps, 0);
});

test('kind 支持体测', () => {
  assert.equal(normalizeSession({ kind: 'test' }).kind, 'test');
  assert.equal(sessionKindLabel('test'), '体能测试');
});

test('draftFromSession 编辑保留 id 并重新编号组', () => {
  const session = normalizeSession({
    id: 's1',
    startedAt: '2026-01-01T10:00:00.000Z',
    blocks: [{ id: 'b1', exerciseId: 'ex1', name: '深蹲', sets: [{ id: 't1', reps: 5, weightKg: 60 }] }]
  });
  const draft = draftFromSession(session);
  assert.equal(draft.id, 's1');
  assert.equal(draft.blocks.length, 1);
  assert.notEqual(draft.blocks[0].id, 'b1');
  assert.notEqual(draft.blocks[0].sets[0].id, 't1');
  assert.equal(draft.blocks[0].sets[0].weightKg, 60);

  const copied = draftFromSession(session, { keepId: false });
  assert.equal(copied.id, '');
});

test('标签与摘要', () => {
  assert.equal(sessionKindLabel('solo'), '自主训练');
  assert.equal(sessionKindLabel('pt'), '私教课');
  assert.equal(SESSION_KINDS.length, 3);
  assert.equal(sessionMuscleSummary({ muscles: ['胸', '臂'] }), '胸 · 臂');
  assert.equal(sessionMuscleSummary({}), '未标记部位');
});
