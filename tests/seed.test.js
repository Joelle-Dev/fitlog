import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import 'fake-indexeddb/auto';
import { parseBackup } from '../src/lib/backupFormat.js';
import { sessionSetCount, sessionVolume } from '../src/utils/volume.js';
import { seedIfEmpty, isUntouched, loadBaseline, resetToDefaults, SEED_KEY, SEED_VERSION } from '../src/lib/seed.js';
import { normalizeEquipment, originOf } from '../src/utils/exercises.js';
import { countOf, getAll, getById, put, putMany, remove, clearStore } from '../src/lib/db.js';

globalThis.localStorage = {
  store: {},
  getItem(key) {
    return Object.prototype.hasOwnProperty.call(this.store, key) ? this.store[key] : null;
  },
  setItem(key, value) {
    this.store[key] = String(value);
  },
  removeItem(key) {
    delete this.store[key];
  }
};

const text = readFileSync(
  new URL('../seeds/fitlog-notes-2026-12.fitlogbackup', import.meta.url),
  'utf8'
);
const notesText = readFileSync(new URL('../notes/训练记录整理.md', import.meta.url), 'utf8');
const publicText = readFileSync(
  new URL('../public/seeds/fitlog-notes-2026-12.fitlogbackup', import.meta.url),
  'utf8'
);
const baselineText = readFileSync(
  new URL('../scripts/seed-baseline-2026-12-6.fitlogbackup', import.meta.url),
  'utf8'
);

const parsed = parseBackup(text);
const oldParsed = parseBackup(baselineText);
const exerciseOf = (id) => parsed.exercises.find((item) => item.id === id);
const sessionOf = (id) => parsed.sessions.find((item) => item.id === id);
const CUE_KINDS = ['姿势', '发力', '呼吸', '感觉', '易错点', '原理'];
const emptyPreset = () => ({ sessions: [], exercises: [], equipment: [], plans: [] });

async function resetWorld({ sessions = [], exercises = [], equipment = [], plans = [], version = '' } = {}) {
  for (const store of ['sessions', 'exercises', 'equipment', 'plans']) await clearStore(store);
  if (sessions.length) await putMany('sessions', sessions);
  if (exercises.length) await putMany('exercises', exercises);
  if (equipment.length) await putMany('equipment', equipment);
  if (plans.length) await putMany('plans', plans);
  localStorage.store = {};
  if (version) localStorage.store['fitlog:settings'] = JSON.stringify({ [SEED_KEY]: version });
}

test('种子备份可被解析且数量正确', () => {
  assert.equal(parsed.sessions.length, 3);
  assert.equal(parsed.exercises.length, 178);
  assert.equal(parsed.equipment.length, 50);
  assert.equal(parsed.plans.length, 3);
  const equipmentIds = new Set(parsed.equipment.map((item) => item.id));
  for (const exercise of parsed.exercises) {
    for (const id of exercise.equipmentIds) assert.ok(equipmentIds.has(id), `缺少器材 ${id}`);
  }
});

test('public 里的预置备份与 seeds 一致', () => {
  assert.equal(publicText, text);
});

test('课程精解与开源词典用 origin 区分', () => {
  const curated = parsed.exercises.filter((item) => originOf(item) === 'course');
  const dictionary = parsed.exercises.filter((item) => originOf(item) === 'dict');
  // 种子精解显式标 course（部分课上没记到教练原话，靠数据标记兜底）
  for (const item of curated) {
    assert.equal(item.origin, 'course');
  }
  // 有教练原话的那些，规则判定与数据标记一致
  for (const item of parsed.exercises.filter((ex) => ex.cues.some((cue) => cue.source === '教练原话'))) {
    assert.equal(originOf(item), 'course', item.name);
  }
  assert.equal(curated.length, 19);
  assert.equal(dictionary.length, 159);
  // 精解来自课程手写，词典为开源填充；两者名字不重复
  const keys = new Set(parsed.exercises.map((item) => item.name));
  assert.equal(keys.size, 178);
  for (const item of dictionary) {
    assert.ok(item.targetMuscles || item.note, `${item.name} 词典词条缺说明`);
  }
  // 来源自动判定：词典 > 教练原话=课程 > 自建
  assert.equal(originOf({ name: '我的动作', cues: [] }), 'user');
  assert.equal(originOf({ name: '我的动作', cues: [{ text: '自己写的要点', source: '' }] }), 'user');
  assert.equal(
    originOf({ name: '课上记的', cues: [{ text: '肩胛骨收紧', source: '教练原话' }] }),
    'course'
  );
  assert.equal(originOf({ dict: true }), 'dict');
  assert.equal(originOf({ origin: 'course' }), 'course');
  // 词典动作即使被加了教练口令也还是词典
  assert.equal(
    originOf({ dict: true, cues: [{ text: 'x', source: '教练原话' }] }),
    'dict'
  );

  // 器材同样分三类：课程 10 件 + 词典 40 件
  const gearCourse = parsed.equipment.filter((item) => originOf(item) === 'course');
  const gearDict = parsed.equipment.filter((item) => originOf(item) === 'dict');
  assert.equal(gearCourse.length, 10);
  assert.equal(gearDict.length, 40);
  assert.equal(originOf(normalizeEquipment({ name: '我的器材' })), 'user');
  assert.equal(originOf(normalizeEquipment({ name: 'x', origin: 'dict' })), 'dict');
});

test('每个动作都有说明和带类别的要点', () => {
  for (const exercise of parsed.exercises) {
    assert.ok(exercise.note, `${exercise.name} 缺少说明`);
    assert.ok(exercise.cues.length >= 3, `${exercise.name} 要点太少`);
    assert.ok(exercise.cues.length <= 14, `${exercise.name} 要点太多，读起来累`);
    for (const cue of exercise.cues) {
      if (cue.source === '教练原话') {
        assert.ok(cue.text.length <= 60, `${exercise.name} 的教练要点太长`);
        continue;
      }
      assert.equal(cue.source, '补充');
      const [kind, ...rest] = cue.text.split('：');
      assert.ok(CUE_KINDS.includes(kind), `${exercise.name} 的要点没有「类别：」前缀：${cue.text}`);
      assert.ok(rest.join('：').trim(), `${exercise.name} 的要点内容为空`);
      assert.ok(cue.text.length <= 60, `${exercise.name} 的要点太长：${cue.text}`);
    }
  }
});

test('要点按姿势 / 发力 / 呼吸 / 感觉 / 易错点分层', () => {
  const kindsOf = (exercise) => new Set(exercise.cues.map((cue) => cue.text.split('：')[0]));
  for (const exercise of [exerciseOf('ex-dumbbell'), exerciseOf('ex-stick')]) {
    for (const kind of ['姿势', '发力', '呼吸', '易错点']) {
      assert.ok(kindsOf(exercise).has(kind), `${exercise.name} 缺少「${kind}」要点`);
    }
  }
  const rdl = exerciseOf('ex-kickstand-rdl');
  assert.ok(kindsOf(rdl).has('感觉'));
  assert.ok(kindsOf(rdl).has('原理'));
  for (const block of sessionOf('s-20261218').blocks) {
    assert.ok(exerciseOf(block.exerciseId).cues.length > 0, `${block.name} 缺少要点`);
  }
});

test('12.21 以要点为主，不记组次', () => {
  const session = sessionOf('s-20261221');
  assert.equal(session.blocks.length, 6);
  assert.equal(sessionSetCount(session), 0);
  assert.equal(session.kind, 'pt');
  assert.deepEqual(session.muscles, ['臀', '腿', '核心']);
  assert.ok(session.notes.includes('徒手 / 功能动作激活臀部'));
  const rdl = exerciseOf('ex-kickstand-rdl');
  assert.equal(rdl.muscle, '臀');
  assert.equal(rdl.equipmentIds.length, 0);
  const coachCues = rdl.cues.filter((cue) => cue.source === '教练原话');
  assert.deepEqual(coachCues.map((cue) => cue.text), ['支撑腿屈髋、臀部后推', '另一脚脚尖点地辅助平衡，负荷在支撑腿']);
});

test('12.18 组次、计时动作与组备注', () => {
  const session = sessionOf('s-20261218');
  const dumbbell = session.blocks.find((block) => block.exerciseId === 'ex-dumbbell');
  assert.equal(session.blocks.length, 7);
  assert.equal(dumbbell.sets.length, 3);
  assert.ok(dumbbell.name.includes('站姿哑铃肩外旋'));
  assert.equal(dumbbell.sets[0].reps, 20);
  assert.equal(dumbbell.sets[0].note, '热身激活，轻重量，动作质量优先');
  assert.equal(dumbbell.sets[1].note, '');
  const lat = session.blocks.find((block) => block.exerciseId === 'ex-lat-pulldown');
  assert.equal(lat.sets.length, 2);
  assert.equal(lat.sets[0].restSec, 90);
  const rope = session.blocks.find((block) => block.exerciseId === 'ex-battle-rope');
  assert.equal(rope.name, '战绳波浪');
  assert.equal(rope.sets.length, 2);
  assert.equal(rope.sets[0].unit, 'sec');
  assert.equal(rope.sets[0].reps, 30);
  assert.equal(exerciseOf('ex-battle-rope').name, '战绳波浪');
  assert.equal(sessionVolume(session), 0);
  assert.equal(sessionSetCount(session), 3 + 2 + 2 + 2 + 2 + 2 + 2);
  assert.ok(session.notes.includes('共 15 组'));
});

test('哑铃肩外旋合并了原笔记第 1 项与第 8 项', () => {
  const dumbbell = exerciseOf('ex-dumbbell');
  assert.ok(dumbbell.note.includes('第 8 项'));
  const coachCues = dumbbell.cues.filter((cue) => cue.source === '教练原话').map((cue) => cue.text);
  assert.deepEqual(coachCues, ['掌心朝上，与大臂垂直', '然后向外推', '感受背部挤压发力']);
  assert.ok(!parsed.exercises.some((item) => item.id === 'ex-goalpost-retraction'));
  const stick = exerciseOf('ex-stick');
  assert.equal(stick.name, '双手举棍（体操棍）');
  for (const cue of ['膝盖微屈不锁死', '肋骨收拢不外翻', '宁慢勿快']) {
    assert.ok(stick.cues.some((item) => item.text.includes(cue)), `双手举棍缺少通用要点：${cue}`);
  }
});

test('12.15 为体能测试类型，测试项目带记录标准', () => {
  const session = sessionOf('s-20261215');
  assert.equal(session.kind, 'test');
  assert.equal(session.blocks.length, 6);
  assert.equal(sessionSetCount(session), 0);
  assert.ok(session.notes.includes('复测'));
  for (const block of session.blocks) {
    const exercise = exerciseOf(block.exerciseId);
    assert.ok(exercise.note.startsWith('体能测试'), `${exercise.name} 说明应标注体能测试`);
  }
});

test('三节课的日期顺序与时间', () => {
  const dates = parsed.sessions.map((session) => new Date(session.startedAt).getDate());
  assert.deepEqual(dates, [21, 18, 15]);
  for (const session of parsed.sessions) {
    assert.equal(new Date(session.startedAt).getFullYear(), 2026);
    assert.equal(session.durationMin, 60);
  }
});

test('三个训练模板都能照着课练', () => {
  assert.deepEqual(parsed.plans.map((plan) => plan.split), ['拉', '腿', '全身']);
  for (const plan of parsed.plans) {
    assert.ok(plan.name && plan.name.length <= 40);
    assert.ok(plan.blocks.length >= 6);
    for (const block of plan.blocks) {
      assert.ok(parsed.exercises.some((item) => item.id === block.exerciseId), `${plan.name} 有未知动作`);
      assert.ok(block.targetSets >= 1 && block.targetReps >= 1);
    }
  }
  const back = parsed.plans.find((plan) => plan.id === 'plan-back-core');
  assert.equal(back.sourceSessionId, 's-20261218');
  assert.equal(back.blocks.length, 7);
  assert.equal(back.blocks.find((block) => block.exerciseId === 'ex-battle-rope').targetReps, 30);
});

test('生成的文档与备份内容一致', () => {
  assert.ok(notesText.includes('训练记录整理 · 精解版'));
  for (const session of parsed.sessions) assert.ok(notesText.includes(session.id));
  for (const exercise of parsed.exercises.filter((item) => originOf(item) === 'course')) {
    assert.ok(notesText.includes(`#### ${exercise.name}`), `文档缺少精解 ${exercise.name}`);
  }
  for (const exercise of parsed.exercises.filter((item) => originOf(item) === 'dict')) {
    assert.ok(notesText.includes(exercise.name), `文档缺少词典 ${exercise.name}`);
  }
  assert.ok(notesText.includes('## 动作词典（159 个）'));
  for (const item of parsed.equipment) assert.ok(notesText.includes(`| ${item.name} |`));
  for (const plan of parsed.plans) assert.ok(notesText.includes(plan.name));
  assert.ok(notesText.includes('原样保留'));
  assert.ok(notesText.includes('| **退阶（做不动）** |'));
  assert.ok(notesText.includes('| **自检** |'));
  assert.ok(/教练原话 \d+ 条/.test(notesText));
  assert.ok(notesText.includes('| 教练原话 | 标签「教练原话」 |'));
  assert.ok(!notesText.includes('undefined'));
  // 所有内部链接都能找到对应标题
  const slug = (value) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^0-9a-z\u4e00-\u9fff _-]/g, '')
      .replace(/\s/g, '-');
  const headings = new Set(
    notesText
      .split('\n')
      .filter((line) => /^#{1,6} /.test(line))
      .map((line) => slug(line.replace(/^#+ /, '')))
  );
  for (const [, anchor] of notesText.matchAll(/\]\(#([^)]+)\)/g)) {
    assert.ok(headings.has(anchor), `文档里的锚点 #${anchor} 找不到标题`);
  }
});

const fetchImpl = async () => ({ ok: true, status: 200, text: async () => text });
const baseUri = 'http://localhost/fitlog/';
const failFetch = async () => {
  throw new Error('不该再请求');
};

test('首次启动自动载入预置记录', async () => {
  await resetWorld();
  const first = await seedIfEmpty({ fetchImpl, baseUri });
  assert.equal(first.seeded, true);
  assert.deepEqual(first.counts, { sessions: 3, exercises: 178, equipment: 50, plans: 3 });
  assert.equal(await countOf('sessions'), 3);
  assert.equal(await countOf('exercises'), 178);
  assert.equal(await countOf('equipment'), 50);
  assert.equal(await countOf('plans'), 3);
  const stored = JSON.parse(localStorage.store['fitlog:settings']);
  assert.equal(stored[SEED_KEY].version, SEED_VERSION);
  assert.ok(stored[SEED_KEY].backup.length > 0);
});

test('再次启动不重复写', async () => {
  const again = await seedIfEmpty({ fetchImpl: failFetch, baseUri });
  assert.equal(again.seeded, false);
  assert.equal(again.reason, 'done');
  assert.equal(await countOf('sessions'), 3);
});

test('已有自己导入的数据时不覆盖', async () => {
  await resetWorld({ sessions: [sessionOf('s-20261221')] });
  const result = await seedIfEmpty({ fetchImpl: failFetch, baseUri });
  assert.equal(result.seeded, false);
  assert.equal(result.reason, 'has-data');
  assert.equal(await countOf('sessions'), 1);
});

test('老版本用户升级：用随 App 的原始预置判断哪些没被改过', async () => {
  // 这台设备上是「老版本 App」载入的旧预置，用户改过 12.21 的课和哑铃的动作要点，还自己加了一节课
  await resetWorld({
    sessions: [
      { ...sessionOf('s-20261221'), notes: '我自己改过的小结', updatedAt: '2026-12-22T08:00:00.000Z' },
      { ...sessionOf('s-20261215'), id: 's-own-20261223', startedAt: '2026-12-23T11:00:00.000Z', notes: '自己加的课' }
    ],
    exercises: oldParsed.exercises,
    equipment: oldParsed.equipment,
    version: '2026-12-6' // 老版本只存了版本号字符串
  });
  const oldDumbbell = oldParsed.exercises.find((item) => item.id === 'ex-dumbbell');
  await put('exercises', {
    ...oldDumbbell,
    cues: [{ id: 'mine', text: '我自己记的要点', source: '' }],
    updatedAt: '2026-12-22T08:30:00.000Z'
  });

  const result = await seedIfEmpty({ fetchImpl, baseUri, baseline: oldParsed });
  assert.equal(result.reason, 'updated');
  assert.equal(await getById('exercises', 'ex-goalpost-retraction'), null);
  assert.equal((await getById('exercises', 'ex-dumbbell')).cues[0].text, '我自己记的要点');
  assert.ok((await getById('exercises', 'ex-kickstand-rdl')).cues.length >= 3);
  assert.equal(await countOf('exercises'), 178);
  assert.equal((await getById('sessions', 's-20261221')).notes, '我自己改过的小结');
  assert.ok((await getById('sessions', 's-20261215')).notes.includes('复测'));
  assert.ok(await getById('sessions', 's-own-20261223'));
  assert.equal(await countOf('sessions'), 4);
  assert.ok(await getById('plans', 'plan-back-core'));
  assert.equal((await getById('equipment', 'eq-stick')).name, '体操棍');
});

test('种子升级：自己记过的同日课程合并成一条，不再来第二条', async () => {
  await resetWorld({
    sessions: [
      {
        id: 's-mine-20261221',
        startedAt: '2026-12-21T08:00:00.000Z',
        durationMin: 0,
        kind: 'pt',
        coach: '',
        muscles: ['臀'],
        rpe: null,
        notes: '',
        createdAt: '2026-12-21T20:00:00.000Z',
        updatedAt: '2026-12-21T20:00:00.000Z',
        blocks: sessionOf('s-20261221').blocks.map((block) => ({ ...block, sets: [] }))
      }
    ],
    version: '2026-12-6'
  });
  const result = await seedIfEmpty({ fetchImpl, baseUri, baseline: emptyPreset() });
  assert.equal(result.reason, 'updated');
  assert.equal(result.synced.sessions, 2);
  assert.equal(await countOf('sessions'), 3);
  assert.equal(await getById('sessions', 's-20261221'), null);
  const mine = await getById('sessions', 's-mine-20261221');
  assert.ok(mine.notes.includes('徒手 / 功能动作激活臀部'));
  assert.equal(mine.blocks.length, 6);
  assert.equal(await getById('sessions', 's-20261218') !== null, true);
});

test('早期版本预置写入的记录（不在任何基线里）也能更新到新版', async () => {
  await resetWorld({ version: '2026-12-7' });
  // 模拟老版本预置写入的 12.18：内容和所有基线都不一样，但 createdAt === updatedAt（机器写的，用户没编辑过）
  await put('sessions', {
    ...sessionOf('s-20261218'),
    notes: '早期版本写入的小结',
    createdAt: '2026-12-22T03:00:00.000Z',
    updatedAt: '2026-12-22T03:00:00.000Z'
  });
  await put('exercises', {
    ...exerciseOf('ex-dumbbell'),
    createdAt: '2026-12-22T03:00:00.000Z',
    updatedAt: '2026-12-22T03:00:00.000Z'
  });
  const result = await seedIfEmpty({ fetchImpl, baseUri, baseline: emptyPreset() });
  assert.equal(result.reason, 'updated');
  const updated = await getById('sessions', 's-20261218');
  assert.ok(updated.notes.includes('共 15 组'));
  assert.equal(updated.updatedAt, updated.createdAt);
  const dumbbell = await getById('exercises', 'ex-dumbbell');
  assert.deepEqual(
    dumbbell.cues.filter((cue) => cue.source === '教练原话').map((cue) => cue.text),
    ['掌心朝上，与大臂垂直', '然后向外推', '感受背部挤压发力']
  );
});

test('isUntouched：忽略要点 id 和 updatedAt，其他改动都算改过', () => {
  const preset = parsed.exercises[0];
  const reshaped = {
    ...preset,
    updatedAt: '2030-01-01T00:00:00.000Z',
    cues: preset.cues.map((cue) => ({ ...cue, id: 'another-id' }))
  };
  assert.equal(isUntouched(reshaped, preset), true);
  assert.equal(isUntouched({ ...preset, name: '改过的名字' }, preset), false);
  assert.equal(isUntouched({ ...preset, cues: preset.cues.slice(1) }, preset), false);
  assert.equal(isUntouched({ ...preset, createdAt: '2020-01-01T00:00:00.000Z' }, preset), false);
  assert.equal(isUntouched(preset, undefined), false);
  // 分类标记不影响「没改过」判断（老记录没有该字段）
  assert.equal(isUntouched({ ...preset, dict: true }, preset), true);
  assert.equal(isUntouched({ ...preset, origin: 'dict' }, preset), true);
});

test('再次升级时用上一次保存的预置备份判断', async () => {
  await resetWorld();
  const first = await seedIfEmpty({ fetchImpl, baseUri });
  assert.equal(first.seeded, true);
  const stored = JSON.parse(localStorage.store['fitlog:settings'])[SEED_KEY];
  const squat = await getById('exercises', 'ex-squat');
  await put('exercises', { ...squat, name: '深蹲（我改的名字）', updatedAt: '2026-12-23T09:00:00.000Z' });

  localStorage.store['fitlog:settings'] = JSON.stringify({ [SEED_KEY]: { version: '2026-12-6', backup: stored.backup } });
  const result = await seedIfEmpty({ fetchImpl, baseUri, baseline: emptyPreset() });
  assert.equal(result.reason, 'updated');
  assert.equal((await getById('exercises', 'ex-squat')).name, '深蹲（我改的名字）');
  assert.equal(result.synced.kept, 1);
});

test('没有旧预置记录时不删退役动作（避免误删用户记录）', async () => {
  await resetWorld({
    exercises: [
      {
        id: 'ex-goalpost-retraction',
        name: '我自己建的',
        muscle: '背',
        equipmentIds: [],
        cues: [],
        note: '',
        createdAt: '2026-12-23T02:00:00.000Z',
        updatedAt: '2026-12-23T02:00:00.000Z'
      }
    ],
    version: '2026-12'
  });
  const result = await seedIfEmpty({ fetchImpl, baseUri, baseline: emptyPreset() });
  assert.equal(result.synced.removed, 0);
  assert.ok(await getById('exercises', 'ex-goalpost-retraction'));
});

test('恢复默认数据：清掉一切演示残留，回到初始状态', async () => {
  await resetWorld({ version: SEED_VERSION });
  await seedIfEmpty({ fetchImpl, baseUri });
  // 塞演示残留：示例文本解析出来的假动作 + 假课 + 自建记录
  await put('exercises', {
    id: 'ex-demo-press',
    name: '哑铃卧推',
    muscle: '胸',
    dict: false,
    equipmentIds: [],
    cues: [{ id: 'c1', text: '肩胛骨收紧别耸肩', source: '教练原话' }],
    note: '',
    createdAt: '2026-12-23T01:00:00.000Z',
    updatedAt: '2026-12-23T01:00:00.000Z'
  });
  await put('sessions', {
    ...sessionOf('s-20261215'),
    id: 's-demo-20261224',
    startedAt: '2026-12-24T11:00:00.000Z',
    notes: '示例课'
  });

  const result = await resetToDefaults({ fetchImpl, baseUri });
  assert.deepEqual(result.counts, { sessions: 3, exercises: 178, equipment: 50, plans: 3 });
  assert.equal(await countOf('sessions'), 3);
  assert.equal(await countOf('exercises'), 178);
  assert.equal(await getById('exercises', 'ex-demo-press'), null);
  assert.equal(await getById('sessions', 's-demo-20261224'), null);
  // 只有三节默认课程
  const sessions = await getAll('sessions');
  assert.deepEqual(sessions.map((item) => item.id).sort(), ['s-20261215', 's-20261218', 's-20261221']);
});

test('loadBaseline 在 node 里读不到 ?raw 时返回空，不影响升级', async () => {
  const baseline = await loadBaseline();
  assert.deepEqual(Object.keys(baseline).sort(), ['equipment', 'exercises', 'plans', 'sessions']);
  assert.equal(baseline.exercises.length, 0);
});
