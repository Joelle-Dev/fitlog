import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePlan,
  createPlanDraft,
  emptyPlanBlock,
  validatePlan,
  planFromSession,
  sessionFromPlan
} from '../src/utils/plans.js';

const session = {
  id: 's1',
  startedAt: '2026-01-01T10:00:00.000Z',
  kind: 'pt',
  blocks: [
    {
      exerciseId: 'ex1',
      name: '深蹲',
      sets: [
        { reps: 5, weightKg: 60 },
        { reps: 5, weightKg: 80 },
        { reps: 8, weightKg: 40 }
      ]
    }
  ]
};

test('normalizePlan 清洗目标字段', () => {
  const plan = normalizePlan({
    name: '  腿日 ',
    blocks: [
      { exerciseId: 'ex1', name: '深蹲', targetSets: '4', targetReps: 0, targetWeightKg: -5 },
      { name: '' }
    ]
  });
  assert.equal(plan.name, '腿日');
  assert.equal(plan.blocks.length, 1);
  assert.equal(plan.blocks[0].targetSets, 4);
  assert.equal(plan.blocks[0].targetReps, 1); // 0 被夹到下限
  assert.equal(plan.blocks[0].targetWeightKg, 0);
});

test('validatePlan 检查名字与动作', () => {
  assert.ok(validatePlan(createPlanDraft()));
  assert.ok(validatePlan(createPlanDraft({ name: '腿日', blocks: [] })));
  const draft = createPlanDraft({ name: '腿日', blocks: [emptyPlanBlock()] });
  draft.blocks[0].name = '深蹲';
  assert.equal(validatePlan(draft), '');
});

test('planFromSession 按历史生成目标', () => {
  const plan = planFromSession(session, '我的腿日');
  assert.equal(plan.name, '我的腿日');
  assert.equal(plan.sourceSessionId, 's1');
  assert.equal(plan.blocks[0].targetSets, 3);
  assert.equal(plan.blocks[0].targetReps, 6); // (5+5+8)/3 四舍五入
  assert.equal(plan.blocks[0].targetWeightKg, 80);
});

test('sessionFromPlan 预铺目标组', () => {
  const plan = normalizePlan({
    name: '腿日',
    blocks: [{ exerciseId: 'ex1', name: '深蹲', targetSets: 3, targetReps: 5, targetWeightKg: 80 }]
  });
  const draft = sessionFromPlan(plan);
  assert.equal(draft.blocks.length, 1);
  assert.equal(draft.blocks[0].sets.length, 3);
  assert.equal(draft.blocks[0].sets[0].reps, 5);
  assert.equal(draft.blocks[0].sets[0].weightKg, 80);
  assert.equal(draft.blocks[0].sets[0].unit, 'reps');
});

test('createPlanDraft 编辑已有计划时保留 id 与来源', () => {
  const draft = createPlanDraft({
    id: 'plan-1',
    name: '腿日',
    split: '腿',
    sourceSessionId: 's1',
    createdAt: '2026-01-01T00:00:00.000Z',
    blocks: [emptyPlanBlock()]
  });
  assert.equal(draft.id, 'plan-1');
  assert.equal(draft.sourceSessionId, 's1');
  assert.equal(draft.createdAt, '2026-01-01T00:00:00.000Z');
  assert.equal(draft.blocks.length, 1);
});

test('planFromSession 默认模板名使用本地日期', () => {
  const plan = planFromSession({
    id: 's2',
    startedAt: new Date(2026, 11, 22, 0, 30).toISOString(),
    blocks: [{ exerciseId: 'ex1', name: '深蹲', sets: [{ reps: 5, weightKg: 60 }] }]
  });
  assert.equal(plan.name, '训练模板 2026-12-22');
});
