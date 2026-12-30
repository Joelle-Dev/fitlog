import test from 'node:test';
import assert from 'node:assert/strict';
import { mapAiPayload, normalizeTip, parseNoteRules } from '../src/utils/noteParser.js';
import { parseAiContent } from '../src/lib/aiParse.js';

const NOW = new Date(2026, 11, 23, 10, 0);

test('规则解析：一段话拆出动作、组次、重量和教练原话', () => {
  const result = parseNoteRules(
    '12.24 练胸，哑铃卧推 12个4组60公斤，教练说肩胛骨收紧别耸肩；绳索夹胸 15个3组，顶峰停一下',
    { now: NOW }
  );
  assert.equal(new Date(result.startedAt).getDate(), 24);
  assert.deepEqual(result.muscles, ['胸']);
  assert.equal(result.blocks.length, 2);
  const press = result.blocks[0];
  assert.equal(press.name, '哑铃卧推');
  assert.equal(press.muscle, '胸');
  assert.equal(press.sets.length, 4);
  assert.equal(press.sets[0].reps, 12);
  assert.equal(press.sets[0].weightKg, 60);
  assert.deepEqual(press.cueTexts, ['肩胛骨收紧别耸肩']);
  const fly = result.blocks[1];
  assert.equal(fly.name, '绳索夹胸');
  assert.equal(fly.sets.length, 3);
  assert.deepEqual(fly.cueTexts, ['顶峰停一下']);
});

test('规则解析：3组20次、秒计时和类型识别', () => {
  const result = parseNoteRules(
    '2026-12-18 私教课 练背：哑铃肩外旋 3组20次；战绳 30秒2组，波浪送到绳尾',
    { now: NOW }
  );
  assert.equal(new Date(result.startedAt).getDate(), 18);
  assert.equal(result.kind, 'pt');
  assert.deepEqual(result.muscles, ['背']);
  const press = result.blocks[0];
  assert.equal(press.name, '哑铃肩外旋');
  assert.equal(press.sets.length, 3);
  assert.equal(press.sets[0].reps, 20);
  const rope = result.blocks[1];
  assert.equal(rope.name, '战绳');
  assert.equal(rope.sets.length, 2);
  assert.equal(rope.sets[0].unit, 'sec');
  assert.equal(rope.sets[0].reps, 30);
  assert.deepEqual(rope.cueTexts, ['波浪送到绳尾']);
});

test('规则解析：只写时长的动作（平板支撑一分钟）不漏，秒数换算正确', () => {
  const result = parseNoteRules('哑铃卧推 12个4组2.5公斤，\n平板支撑一分钟\n下拉练背15个3组', { now: NOW });
  assert.equal(result.blocks.length, 3);
  const press = result.blocks[0];
  assert.equal(press.name, '哑铃卧推');
  assert.equal(press.sets.length, 4);
  assert.equal(press.sets[0].reps, 12);
  assert.equal(press.sets[0].weightKg, 2.5);
  assert.deepEqual(press.cueTexts, []);
  const plank = result.blocks[1];
  assert.equal(plank.name, '平板支撑');
  assert.equal(plank.muscle, '核心');
  assert.equal(plank.sets.length, 1);
  assert.equal(plank.sets[0].unit, 'sec');
  assert.equal(plank.sets[0].reps, 60);
  const pull = result.blocks[2];
  assert.equal(pull.name, '下拉');
  assert.equal(pull.muscle, '背');
  assert.equal(pull.sets.length, 3);
  assert.equal(pull.sets[0].reps, 15);
  assert.equal(result.durationMin, null);
});

test('规则解析：中文数字组次、中文秒数与 1:00 计时写法', () => {
  const result = parseNoteRules(
    '哑铃卧推 十二个三组 2.5公斤\n平板支撑 1:00\n战绳 三十秒两组',
    { now: NOW }
  );
  assert.equal(result.blocks.length, 3);
  const press = result.blocks[0];
  assert.equal(press.sets.length, 3);
  assert.equal(press.sets[0].reps, 12);
  assert.equal(press.sets[0].weightKg, 2.5);
  const plank = result.blocks[1];
  assert.equal(plank.sets.length, 1);
  assert.equal(plank.sets[0].unit, 'sec');
  assert.equal(plank.sets[0].reps, 60);
  const rope = result.blocks[2];
  assert.equal(rope.sets.length, 2);
  assert.equal(rope.sets[0].unit, 'sec');
  assert.equal(rope.sets[0].reps, 30);
});

test('规则解析：带组数的分钟时长与练了 N 分钟区分', () => {
  const result = parseNoteRules('今天练了45分钟\n靠墙静蹲1分钟3组\n平板支撑 30秒', { now: NOW });
  assert.equal(result.durationMin, 45);
  assert.equal(result.blocks.length, 2);
  assert.equal(result.blocks[0].sets.length, 3);
  assert.equal(result.blocks[0].sets[0].reps, 60);
  assert.equal(result.blocks[1].sets.length, 1);
  assert.equal(result.blocks[1].sets[0].reps, 30);
  assert.equal(result.notes, '');
});

test('规则解析：续行要点补给上一个动作，没组次的留作小结', () => {
  const result = parseNoteRules('12.21 自主训练\n点地单腿硬拉 3组10次\n支撑腿屈髋、臀部后推\n今天臀的感觉不错', { now: NOW });
  assert.equal(result.kind, 'solo');
  assert.equal(result.blocks.length, 1);
  assert.deepEqual(result.blocks[0].cueTexts, ['支撑腿屈髋、臀部后推']);
  assert.equal(result.notes, '今天臀的感觉不错');
});

test('mapAiPayload：校验字段并按组展开', () => {
  const result = mapAiPayload(
    {
      date: '2026-12-24',
      time: '19:30',
      kind: 'pt',
      coach: '王教练',
      muscles: ['胸', '不存在的部位'],
      rpe: 12,
      durationMin: 60,
      notes: '状态不错',
      blocks: [
        {
          name: '哑铃卧推',
          muscle: '胸',
          equipment: '哑铃',
          cueTexts: ['肩胛骨收紧别耸肩', ''],
          tips: ['姿势：大臂贴身体两侧不动'],
          sets: [
            { reps: 12, weightKg: 60, unit: 'reps' },
            { reps: 12, weightKg: 60, unit: 'reps' }
          ]
        },
        { name: '', sets: [] },
        { name: '战绳', sets: [{ reps: 30, unit: 'sec' }] }
      ]
    },
    { now: NOW }
  );
  const date = new Date(result.startedAt);
  assert.equal(date.getDate(), 24);
  assert.equal(date.getHours(), 19);
  assert.equal(date.getMinutes(), 30);
  assert.equal(result.kind, 'pt');
  assert.equal(result.coach, '王教练');
  assert.deepEqual(result.muscles, ['胸']);
  assert.equal(result.rpe, null);
  assert.equal(result.notes, '状态不错');
  assert.equal(result.blocks.length, 2);
  assert.deepEqual(result.blocks[0].cueTexts, ['肩胛骨收紧别耸肩']);
  assert.equal(result.blocks[0].sets.length, 2);
  assert.equal(result.blocks[1].sets[0].unit, 'sec');
  assert.equal(result.blocks[1].sets[0].weightKg, 0);
  assert.deepEqual(result.blocks[0].tips, ['姿势：大臂贴身体两侧不动']);
});

test('mapAiPayload：年份差得离谱时纠正回今年，讲解文案保留', () => {
  const result = mapAiPayload(
    {
      date: '2022-12-24',
      blocks: [
        {
          name: '哑铃卧推',
          cueTexts: ['肩胛骨收紧别耸肩'],
          tips: ['发力：肩胛骨收紧后推起', '易错点：耸肩'],
          sets: [{ reps: 12, weightKg: 60 }]
        }
      ]
    },
    { now: NOW }
  );
  assert.equal(new Date(result.startedAt).getFullYear(), 2026);
  assert.deepEqual(result.blocks[0].tips, ['发力：肩胛骨收紧后推起', '易错点：耸肩']);
});

test('parseAiContent：容错代码块包裹和空内容', () => {
  const fenced = parseAiContent('```json\n{"kind":"test","blocks":[]}\n```', { now: NOW });
  assert.equal(fenced.kind, 'test');
  assert.throws(() => parseAiContent('这不是 JSON'), /不是 JSON/);
});

test('normalizeTip：讲解自动补类别前缀', () => {
  assert.equal(normalizeTip('别耸肩'), '易错点：别耸肩');
  assert.equal(normalizeTip('发力时呼气'), '呼吸：发力时呼气');
  assert.equal(normalizeTip('臀部有酸胀感'), '感觉：臀部有酸胀感');
  assert.equal(normalizeTip('大臂贴紧身体'), '发力：大臂贴紧身体');
  assert.equal(normalizeTip('坐稳挺胸'), '姿势：坐稳挺胸');
  assert.equal(normalizeTip('易错点：甩腰'), '易错点：甩腰');
  assert.equal(normalizeTip(''), '');
});
