import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dedupeAll,
  dedupeSessions,
  isSameClass,
  mergeCues,
  mergeImport,
  mergeSessionInto,
  nameKey
} from '../src/lib/merge.js';

const session = (over = {}) => ({
  id: 's-1',
  startedAt: '2026-12-21T11:00:00.000Z',
  durationMin: 60,
  kind: 'pt',
  coach: '',
  muscles: ['臀'],
  rpe: null,
  notes: '',
  createdAt: '2026-12-21T20:00:00.000Z',
  updatedAt: '2026-12-21T20:00:00.000Z',
  blocks: [
    { id: 'b1', exerciseId: 'ex-a', name: '点地单腿硬拉（Kickstand RDL）', sets: [] },
    { id: 'b2', exerciseId: 'ex-b', name: '扶墙站姿髋外展', sets: [] }
  ],
  ...over
});

test('nameKey 去掉括号注释、空格和标点', () => {
  assert.equal(nameKey('点地单腿硬拉（Kickstand RDL）'), nameKey('点地单腿硬拉'));
  assert.equal(nameKey('棍子（体操棍）'), '棍子');
  assert.equal(nameKey(' 俯卧撑 / 跪姿俯卧撑 '), '俯卧撑跪姿俯卧撑');
  assert.notEqual(nameKey('坐姿髋外展机'), nameKey('扶墙站姿髋外展'));
});

test('isSameClass：同一天 + 同样一组动作才算同一节课', () => {
  assert.equal(isSameClass(session(), session({ id: 's-2', notes: '另一条' })), true);
  assert.equal(
    isSameClass(
      session(),
      session({
        id: 's-2',
        blocks: [{ id: 'x', exerciseId: '', name: '扶墙站姿髋外展', sets: [] }]
      })
    ),
    false
  );
  assert.equal(isSameClass(session(), session({ id: 's-2', startedAt: '2026-12-22T11:00:00.000Z' })), false);
  assert.equal(isSameClass(session({ blocks: [] }), session({ blocks: [] })), false);
});

test('mergeSessionInto 只补缺的字段，不覆盖已有的', () => {
  const mine = session({ notes: '', rpe: null, durationMin: 0 });
  const theirs = session({ id: 's-2', notes: '课后小结', rpe: 7, muscles: ['臀', '腿'], blocks: [
    { id: 'b1', exerciseId: 'ex-a', name: '点地单腿硬拉', sets: [{ id: 's1', reps: 10, weightKg: 5, restSec: 60, unit: 'reps', note: '' }] },
    { id: 'b2', exerciseId: 'ex-b', name: '扶墙站姿髋外展', sets: [] }
  ] });
  const { session: merged, changed } = mergeSessionInto(mine, theirs);
  assert.equal(changed, true);
  assert.equal(merged.notes, '课后小结');
  assert.equal(merged.rpe, 7);
  assert.deepEqual(merged.muscles, ['臀', '腿']);
  assert.equal(merged.blocks[0].sets.length, 1);
  // 已有信息不被覆盖
  const again = mergeSessionInto({ ...merged, notes: '我的小结' }, theirs);
  assert.equal(again.changed, false);
  assert.equal(again.session.notes, '我的小结');
});

test('mergeCues 按文本去重合并', () => {
  const { cues, changed } = mergeCues(
    [{ id: 'c1', text: '膝盖微屈', source: '教练原话' }],
    [
      { id: 'c2', text: '膝盖微屈', source: '补充' },
      { id: 'c3', text: '发力：夹臀站直', source: '补充' }
    ]
  );
  assert.equal(changed, true);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].source, '教练原话');
});

test('dedupeSessions：同日同动作只留信息更全的一条', () => {
  const mine = session({ id: 's-mine', notes: '', blocks: session().blocks.map((b) => ({ ...b })) });
  const seeded = session({ id: 's-seed', notes: '整理过的小结', durationMin: 60 });
  const other = session({ id: 's-keep', startedAt: '2026-12-18T11:00:00.000Z' });
  const { sessions, removeIds, merged } = dedupeSessions([mine, seeded, other]);
  assert.equal(merged, 1);
  assert.deepEqual(removeIds, ['s-mine']);
  assert.equal(sessions.length, 2);
  const kept = sessions.find((item) => item.startedAt.startsWith('2026-12-21'));
  assert.equal(kept.id, 's-seed');
});

test('mergeImport：体重记录同日期只补空缺，不同日期新增', () => {
  const existing = {
    sessions: [],
    exercises: [],
    equipment: [],
    plans: [],
    metrics: [{ id: 'm-mine', date: '2026-12-20', weightKg: 70, note: '', updatedAt: '2026-12-20T08:00:00.000Z' }]
  };
  const incoming = {
    sessions: [],
    exercises: [],
    equipment: [],
    plans: [],
    metrics: [
      { id: 'm-other', date: '2026-12-20', weightKg: 69, note: '空腹', updatedAt: '2026-12-20T09:00:00.000Z' },
      { id: 'm-new', date: '2026-12-21', weightKg: 69.5, note: '', updatedAt: '2026-12-21T08:00:00.000Z' }
    ]
  };
  const { writes, stats } = mergeImport(existing, incoming);
  assert.equal(stats.metrics.merged, 1);
  assert.equal(stats.metrics.added, 1);
  assert.equal(writes.metrics.length, 2);
  const patched = writes.metrics.find((item) => item.id === 'm-mine');
  assert.equal(patched.weightKg, 70);
  assert.equal(patched.note, '空腹');
  assert.ok(writes.metrics.some((item) => item.id === 'm-new'));
});

test('dedupeAll：同日体重只留最新更新的一条', () => {
  const result = dedupeAll({
    sessions: [],
    exercises: [],
    equipment: [],
    plans: [],
    metrics: [
      { id: 'm-old', date: '2026-12-20', weightKg: 70, updatedAt: '2026-12-20T08:00:00.000Z' },
      { id: 'm-new', date: '2026-12-20', weightKg: 69.5, updatedAt: '2026-12-20T09:00:00.000Z' }
    ]
  });
  assert.equal(result.data.metrics.length, 1);
  assert.equal(result.data.metrics[0].id, 'm-new');
  assert.deepEqual(result.remove.metrics, ['m-old']);
});

test('dedupeAll：同名动作/器材合并，课程引用改到保留的 id', () => {
  const data = {
    sessions: [
      session({
        id: 's-mine',
        blocks: [
          {
            id: 'b1',
            exerciseId: 'ex-mine',
            name: '坐姿髋外展机',
            sets: [{ id: 's1', reps: 12, weightKg: 40, restSec: 60, unit: 'reps', note: '' }]
          }
        ]
      }),
      session({ id: 's-seed', blocks: [{ id: 'b2', exerciseId: 'ex-seed', name: '坐姿髋外展机（器械）', sets: [] }] })
    ],
    exercises: [
      { id: 'ex-mine', name: '坐姿髋外展机', muscle: '臀', equipmentIds: ['eq-mine'], cues: [{ id: 'c1', text: '控制回位', source: '教练原话' }], note: '' },
      { id: 'ex-seed', name: '坐姿髋外展机', muscle: '臀', equipmentIds: ['eq-seed'], cues: [{ id: 'c2', text: '发力：顶端停 1 秒', source: '补充' }], note: '孤立动作' }
    ],
    equipment: [
      { id: 'eq-mine', name: '坐姿髋外展机', kind: '固定器械', note: '' },
      { id: 'eq-seed', name: '坐姿髋外展机', kind: '固定器械', note: '固定轨迹' }
    ],
    plans: [{ id: 'p1', name: '模板', blocks: [{ id: 'pb', exerciseId: 'ex-seed', name: '坐姿髋外展机', targetSets: 3, targetReps: 12 }] }]
  };
  const result = dedupeAll(data);
  assert.deepEqual(result.remove.exercises, ['ex-seed']);
  assert.deepEqual(result.remove.equipment, ['eq-seed']);
  assert.deepEqual(result.remove.sessions, ['s-seed']);
  assert.equal(result.data.exercises.length, 1);
  const merged = result.data.exercises[0];
  assert.equal(merged.id, 'ex-mine');
  assert.equal(merged.cues.length, 2);
  assert.deepEqual(merged.equipmentIds, ['eq-mine']);
  assert.equal(merged.note, '孤立动作');
  // 引用都指向保留的动作 / 器材
  for (const item of result.data.sessions) {
    for (const block of item.blocks) assert.ok(['ex-mine', ''].includes(block.exerciseId));
  }
  assert.equal(result.data.plans[0].blocks[0].exerciseId, 'ex-mine');
  assert.equal(result.data.sessions.length, 1);
});

test('mergeImport：同名/同日合并，其他正常新增', () => {
  const existing = {
    sessions: [session({ id: 's-mine', notes: '' })],
    exercises: [
      { id: 'ex-mine', name: '扶墙站姿髋外展', muscle: '臀', equipmentIds: [], cues: [{ id: 'c1', text: '手扶墙稳定', source: '教练原话' }], note: '' }
    ],
    equipment: [{ id: 'eq-mine', name: '哑铃', kind: '自由重量', note: '' }],
    plans: []
  };
  const incoming = {
    sessions: [
      session({ id: 's-seed', notes: '导入的小结' }),
      session({ id: 's-new', startedAt: '2026-12-15T11:00:00.000Z', notes: '另一节课', blocks: [{ id: 'b9', exerciseId: 'ex-new', name: '深蹲', sets: [] }] })
    ],
    exercises: [
      { id: 'ex-seed', name: '扶墙站姿髋外展', muscle: '臀', equipmentIds: ['eq-import'], cues: [{ id: 'c2', text: '发力：慢放', source: '补充' }], note: '激活动作' },
      { id: 'ex-new', name: '深蹲', muscle: '腿', equipmentIds: [], cues: [{ id: 'c3', text: '膝盖朝脚尖', source: '补充' }], note: '' }
    ],
    equipment: [
      { id: 'eq-import', name: '哑铃', kind: '自由重量', note: '轻重量' },
      { id: 'eq-new', name: '战绳', kind: '其他', note: '' }
    ],
    plans: []
  };
  const { writes, stats } = mergeImport(existing, incoming);
  assert.deepEqual(stats.sessions, { added: 1, merged: 1 });
  assert.deepEqual(stats.exercises, { added: 1, merged: 1 });
  assert.deepEqual(stats.equipment, { added: 1, merged: 1 });
  // 同日课程合并进已有那条，没有第二条 12.21
  assert.equal(writes.sessions.length, 2);
  assert.equal(writes.sessions[0].id, 's-mine');
  assert.equal(writes.sessions[0].notes, '导入的小结');
  // 同名动作合并要点，新动作引用被映射到保留的 id
  const abduct = writes.exercises.find((item) => item.id === 'ex-mine');
  assert.equal(abduct.cues.length, 2);
  assert.deepEqual(abduct.equipmentIds, ['eq-mine']);
  assert.equal(writes.sessions[1].blocks[0].exerciseId, 'ex-new');
  // 同名器材合并，不新增
  assert.equal(writes.equipment.filter((item) => nameKey(item.name) === '哑铃').length, 1);
});

test('mergeImport：同 id 只补不覆盖，本机修改与要点全保留', () => {
  const existing = {
    sessions: [
      session({ id: 's-1', notes: '我的小结', rpe: 8, durationMin: 45 })
    ],
    exercises: [
      {
        id: 'ex-1',
        name: '哑铃卧推',
        muscle: '胸',
        equipmentIds: [],
        cues: [{ id: 'c-mine', text: '我自己补的要点', source: '' }],
        note: ''
      }
    ],
    equipment: [{ id: 'eq-1', name: '卧推凳', kind: '其他', note: '' }],
    plans: [{ id: 'p-1', name: '我的模板', blocks: [] }]
  };
  const incoming = {
    sessions: [
      session({
        id: 's-1',
        notes: '备份里的小结',
        rpe: null,
        durationMin: 0,
        muscles: ['胸', '三头'],
        blocks: [{ id: 'b9', exerciseId: 'ex-1', name: '哑铃卧推', sets: [{ id: 'x', reps: 8, weightKg: 20, restSec: 60, unit: 'reps', note: '' }] }]
      })
    ],
    exercises: [
      {
        id: 'ex-1',
        name: '哑铃卧推（备份改名）',
        muscle: '全身',
        equipmentIds: ['eq-1'],
        cues: [
          { id: 'c-b1', text: '备份要点一', source: '补充' },
          { id: 'c-mine', text: '我自己补的要点', source: '' }
        ],
        note: '备份说明'
      }
    ],
    equipment: [{ id: 'eq-1', name: '卧推凳', kind: '固定器械', note: '备份备注' }],
    plans: [{ id: 'p-1', name: '备份模板', blocks: [] }]
  };
  const { writes, stats } = mergeImport(existing, incoming);
  // 动作：名称/部位以本机为准，只补空缺备注与器材，要点保留本机顺序后补备份的
  const ex = writes.exercises.find((item) => item.id === 'ex-1');
  assert.equal(ex.name, '哑铃卧推');
  assert.equal(ex.muscle, '胸');
  assert.equal(ex.note, '备份说明');
  assert.deepEqual(ex.equipmentIds, ['eq-1']);
  assert.deepEqual(ex.cues.map((c) => c.text), ['我自己补的要点', '备份要点一']);
  // 课程：小结/强度/时长不动，只补部位和空缺组次
  const s1 = writes.sessions.find((item) => item.id === 's-1');
  assert.equal(s1.notes, '我的小结');
  assert.equal(s1.rpe, 8);
  assert.equal(s1.durationMin, 45);
  assert.deepEqual(s1.muscles, ['臀', '胸', '三头']);
  // 本机缺的「哑铃卧推」整块补进来，原有动作不动
  const filled = s1.blocks.find((b) => b.name === '哑铃卧推');
  assert.equal(filled.sets.length, 1);
  assert.equal(s1.blocks.length, 3);
  // 器材：类型/备注只补空缺；计划同 id 保留本机版
  const eq = writes.equipment.find((item) => item.id === 'eq-1');
  assert.equal(eq.kind, '其他');
  assert.equal(eq.note, '备份备注');
  assert.equal(writes.plans.length, 0);
  assert.deepEqual(stats.plans, { added: 0, merged: 1 });
});
