import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_APP,
  BACKUP_EXTENSION,
  backupFileName,
  buildBackupPayload,
  serializeBackup,
  parseBackup,
  isBackupFile,
  backupSummary
} from '../src/lib/backupFormat.js';

const data = {
  sessions: [
    {
      id: 's1',
      startedAt: '2026-01-01T10:00:00.000Z',
      durationMin: 60,
      kind: 'pt',
      coach: '王教练',
      muscles: ['腿'],
      rpe: 8,
      notes: '',
      blocks: [{ exerciseId: 'ex1', name: '深蹲', sets: [{ reps: 5, weightKg: 60 }] }]
    }
  ],
  exercises: [{ id: 'ex1', name: '深蹲', muscle: '腿', cues: [{ text: '核心收紧' }] }],
  equipment: [{ id: 'eq1', name: '杠铃', kind: '自由重量' }],
  plans: [{ id: 'p1', name: '腿日', blocks: [{ exerciseId: 'ex1', name: '深蹲', targetSets: 3, targetReps: 5 }] }]
};

test('备份序列化与解析往返一致', () => {
  const payload = buildBackupPayload(data);
  assert.equal(payload.app, BACKUP_APP);
  const parsed = parseBackup(serializeBackup(payload));
  assert.equal(parsed.sessions.length, 1);
  assert.equal(parsed.sessions[0].blocks[0].sets[0].weightKg, 60);
  assert.equal(parsed.exercises[0].cues[0].text, '核心收紧');
  assert.equal(parsed.equipment[0].kind, '自由重量');
  assert.equal(parsed.plans[0].blocks[0].targetSets, 3);
  assert.equal(backupSummary(parsed), '1 条训练 · 1 个动作 · 1 个计划');
});

test('备份包含体重记录与饮食档案', () => {
  const payload = buildBackupPayload({
    ...data,
    metrics: [{ id: 'm1', date: '2026-01-02', weightKg: 70.5, note: '空腹' }],
    profile: {
      gender: 'female',
      heightCm: 165,
      weightKg: 70.5,
      age: 30,
      goal: 'muscle',
      level: 'intermediate',
      cardioKcal: 200
    }
  });
  const parsed = parseBackup(serializeBackup(payload));
  assert.equal(parsed.metrics.length, 1);
  assert.equal(parsed.metrics[0].weightKg, 70.5);
  assert.equal(parsed.metrics[0].note, '空腹');
  assert.equal(parsed.profile.gender, 'female');
  assert.equal(parsed.profile.goal, 'muscle');
  assert.equal(parsed.profile.cardioKcal, 200);
  assert.match(backupSummary(parsed), /1 条体重/);
});

test('解析拒绝非法备份', () => {
  assert.throws(() => parseBackup('not json'), /读不出来/);
  assert.throws(() => parseBackup('{"app":"other"}'), /不是 fitlog/);
  assert.throws(() => parseBackup('{"app":"fitlog","kind":"x"}'), /暂不支持/);
  assert.throws(
    () => parseBackup('{"app":"fitlog","kind":"full","schemaVersion":99}'),
    /更新版本/
  );
});

test('解析容忍缺字段与非数组数据', () => {
  const parsed = parseBackup(
    JSON.stringify({ app: 'fitlog', kind: 'full', schemaVersion: 1, data: { sessions: {} } })
  );
  assert.deepEqual(parsed.sessions, []);
  assert.deepEqual(parsed.exercises, []);
  assert.deepEqual(parsed.equipment, []);
  assert.deepEqual(parsed.plans, []);
  assert.deepEqual(parsed.metrics, []);
  assert.equal(parsed.profile, null);
});

test('解析兼容 BOM、前后空白与二次编码文本', () => {
  const payload = buildBackupPayload(data);
  const text = serializeBackup(payload);
  assert.equal(parseBackup('\uFEFF  ' + text + '\n').sessions.length, 1);
  assert.equal(parseBackup(JSON.stringify(text)).sessions.length, 1);
  assert.throws(() => parseBackup('null'), /内容不对/);
  assert.throws(() => parseBackup('[]'), /内容不对/);
});

test('备份文件名与扩展名', () => {
  const name = backupFileName(new Date(2026, 0, 2, 9, 5));
  assert.ok(name.startsWith('fitlog-20260102-0905'));
  assert.ok(name.endsWith(BACKUP_EXTENSION));
  assert.equal(isBackupFile('a.FITLOGBackup'), true);
  assert.equal(isBackupFile('a.json'), false);
});
