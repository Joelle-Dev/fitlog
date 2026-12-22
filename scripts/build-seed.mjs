// 把手机里的训练笔记整理成 fitlog 可导入的备份文件。
// 改完下面的数据后重新执行：node scripts/build-seed.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { normalizeExercise, normalizeEquipment } from '../src/utils/exercises.js';
import { makeSets, normalizeSession, normalizeSet } from '../src/utils/sessions.js';
import { buildBackupPayload, serializeBackup } from '../src/lib/backupFormat.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const equipment = [
  { id: 'eq-dumbbell', name: '哑铃', kind: '自由重量' },
  { id: 'eq-stick', name: '棍子（体操棍）', kind: '其他', note: '肩部活动度 / 热身' },
  { id: 'eq-lat-pulldown', name: '坐姿下拉器', kind: '固定器械' },
  { id: 'eq-assisted-pullup', name: '助力引体架', kind: '固定器械' },
  { id: 'eq-cable', name: '绳索', kind: '绳索' },
  { id: 'eq-battle-rope', name: '战绳', kind: '其他' },
  { id: 'eq-hip-abduction', name: '坐姿髋外展机', kind: '固定器械' },
  { id: 'eq-leg-extension', name: '坐姿腿屈伸机', kind: '固定器械' },
  { id: 'eq-decline-bench', name: '下斜腹肌板', kind: '固定器械' },
  { id: 'eq-bench-handle', name: '仰卧训练凳（带把手）', kind: '固定器械' }
].map(normalizeEquipment);

// 两条动作通用的站姿与呼吸要点（肩胛后缩 / 双手举棍）
const supplement = (text) => ({ text, source: '补充' });
const BASE_CUES = [
  supplement('双脚与肩同宽，脚掌踩实地面，站姿稳定'),
  supplement('膝盖微屈不绷直，避免膝超伸，保持弹性'),
  supplement('核心收紧：腹部微收，肋骨不外翻，腰椎中立'),
  supplement('胸部打开：肩胛先有意识下沉后缩，不耸肩、不含胸')
];
const BREATH_CUES = [
  supplement('发力时呼气，还原时吸气（夹紧 / 上举时呼气，放松还原时吸气）'),
  supplement('宁慢勿快：出现耸肩、挺腰、憋气就降低幅度或次数')
];

const exercises = [
  // 12.21 徒手 / 功能动作
  {
    id: 'ex-kickstand-rdl',
    name: '点地单腿硬拉（Kickstand RDL）',
    muscle: '臀',
    note: '徒手 / 功能动作',
    cues: ['支撑腿屈髋、臀部后推', '另一脚脚尖点地辅助平衡，负荷在支撑腿']
  },
  {
    id: 'ex-wall-hip-abduction',
    name: '扶墙站姿髋外展',
    muscle: '臀',
    note: '徒手 / 功能动作',
    cues: ['手扶墙稳定', '工作腿向侧方打开', '练臀中肌 / 臀小肌']
  },
  // 12.21 器械动作
  {
    id: 'ex-hip-abduction-machine',
    name: '坐姿髋外展机',
    muscle: '臀',
    equipmentIds: ['eq-hip-abduction'],
    cues: ['大腿外侧贴挡板', '双腿向外打开，控制回位，别用惯性']
  },
  {
    id: 'ex-leg-extension',
    name: '坐姿腿屈伸机',
    muscle: '腿',
    equipmentIds: ['eq-leg-extension'],
    cues: ['脚踝勾滚垫', '腿向上踢直，顶端停 1 秒，慢放']
  },
  {
    id: 'ex-decline-crunch',
    name: '下斜腹肌板卷腹',
    muscle: '核心',
    equipmentIds: ['eq-decline-bench'],
    cues: ['肩胛骨贴靠垫', '腹部发力抬上身，别甩脖子']
  },
  {
    id: 'ex-lying-leg-raise',
    name: '仰卧直腿举腿',
    muscle: '核心',
    equipmentIds: ['eq-bench-handle'],
    cues: ['躺平手扶后方把手', '双腿伸直并拢', '腹部发力向上抬，顶端稍停', '控制下放，腰贴紧凳面']
  },
  // 12.18 循环训练（原记录没有要点，以下为补充的通用要点，source 标为「补充」）
  {
    id: 'ex-dumbbell',
    name: '哑铃',
    muscle: '全身',
    equipmentIds: ['eq-dumbbell'],
    note: '原记录未写具体动作，之后补充',
    cues: [
      { text: '握稳哑铃，手腕保持中立', source: '补充' },
      { text: '全程控制速度，不靠惯性甩动', source: '补充' }
    ]
  },
  {
    id: 'ex-stick',
    name: '双手举棍（体操棍）',
    muscle: '肩',
    equipmentIds: ['eq-stick'],
    note: '原记录写「棍子」，按通用要点整理为双手举棍',
    cues: [
      ...BASE_CUES,
      supplement('握距略宽于肩，手肘伸直，全程手臂尽量伸直'),
      supplement('缓慢上举、缓慢放下，不要甩动借力；举到最高点可短暂停留'),
      supplement('上举时肩胛骨保持下沉，肋骨不外翻，不挺腰（避免腰椎代偿）'),
      ...BREATH_CUES
    ]
  },
  {
    id: 'ex-lat-pulldown',
    name: '坐姿下拉',
    muscle: '背',
    equipmentIds: ['eq-lat-pulldown'],
    cues: [
      { text: '握距略宽于肩，胸口挺起', source: '补充' },
      { text: '肩胛骨先下沉，再慢慢下拉到锁骨位置', source: '补充' },
      { text: '控制回位，别让重量把手臂猛拉回去', source: '补充' }
    ]
  },
  {
    id: 'ex-assisted-pullup',
    name: '助力引体向上',
    muscle: '背',
    equipmentIds: ['eq-assisted-pullup'],
    cues: [
      { text: '双手略宽于肩握杠，先沉肩', source: '补充' },
      { text: '发力把胸口拉向杠，别只用手臂', source: '补充' },
      { text: '控制下放，不要自由落体', source: '补充' }
    ]
  },
  {
    id: 'ex-bent-cable',
    name: '俯身绳索',
    muscle: '背',
    equipmentIds: ['eq-cable'],
    note: '待补充具体动作（俯身划船 / 直臂下压等）',
    cues: [
      { text: '屈髋俯身、背部挺直、核心收紧', source: '补充' },
      { text: '肩胛骨后缩带动肘部后拉', source: '补充' },
      { text: '顶端停一下，缓慢还原', source: '补充' }
    ]
  },
  {
    id: 'ex-plank-knee-tuck',
    name: '俯撑提膝',
    muscle: '核心',
    cues: [
      { text: '双手在肩正下方，身体成一条直线', source: '补充' },
      { text: '腹部发力把膝盖收向胸口', source: '补充' },
      { text: '不塌腰、不撅臀，控制速度', source: '补充' }
    ]
  },
  {
    id: 'ex-battle-rope',
    name: '战绳波浪',
    muscle: '全身',
    equipmentIds: ['eq-battle-rope'],
    note: '原记录写「绳子」',
    cues: [
      { text: '双脚与肩同宽、屈膝稳住重心', source: '补充' },
      { text: '双手交替上下抖动，把波浪送到绳尾', source: '补充' },
      { text: '核心收紧，30 秒一组保持节奏', source: '补充' }
    ]
  },
  {
    id: 'ex-goalpost-retraction',
    name: '90° 站姿肩胛骨后缩（Goal Post Squeeze）',
    muscle: '背',
    note: '开胸 / 改善圆肩的激活动作，徒手做',
    cues: [
      ...BASE_CUES,
      supplement('手臂 90° 向外打开：上臂与身体约呈 90°，肘部位置稳定'),
      supplement('主动用背部发力把肩胛骨向中间挤，感觉背部被挤压，而不是用手臂硬拉'),
      supplement('在夹紧位置附近小幅回收再打开，保持张力，做 20 次'),
      ...BREATH_CUES
    ]
  },
  // 12.15 体能测试
  { id: 'ex-step-touch', name: '交替踏步', muscle: '有氧' },
  { id: 'ex-pushup', name: '俯卧撑 / 跪姿俯卧撑', muscle: '胸' },
  { id: 'ex-situp', name: '仰卧起坐', muscle: '核心' },
  { id: 'ex-leg-raise-circle', name: '仰卧举腿画圈', muscle: '核心' },
  { id: 'ex-squat', name: '深蹲', muscle: '腿' },
  { id: 'ex-closed-eye-step', name: '闭眼踏步试验', muscle: '全身', note: '平衡 / 本体感觉测试' }
].map(normalizeExercise);

function block(exerciseId, name, sets = []) {
  return { exerciseId, name, sets };
}

const timedSets = (seconds, count) =>
  Array.from({ length: count }, () => normalizeSet({ reps: seconds, unit: 'sec' }));

const sessions = [
  {
    id: 's-20261221',
    startedAt: new Date(2026, 11, 21, 19, 0).toISOString(),
    durationMin: 60,
    kind: 'pt',
    muscles: ['臀', '腿', '核心'],
    notes: '徒手/功能动作 + 器械动作，以动作要领为主，未记组次。',
    blocks: [
      block('ex-kickstand-rdl', '点地单腿硬拉（Kickstand RDL）'),
      block('ex-wall-hip-abduction', '扶墙站姿髋外展'),
      block('ex-hip-abduction-machine', '坐姿髋外展机'),
      block('ex-leg-extension', '坐姿腿屈伸机'),
      block('ex-decline-crunch', '下斜腹肌板卷腹'),
      block('ex-lying-leg-raise', '仰卧直腿举腿')
    ]
  },
  {
    id: 's-20261218',
    startedAt: new Date(2026, 11, 18, 19, 0).toISOString(),
    durationMin: 60,
    kind: 'pt',
    muscles: ['背', '核心'],
    notes: '循环训练：20 次 × 3 组起，其余多为 15 次 × 2 组。',
    blocks: [
      block('ex-dumbbell', '哑铃', makeSets(3, 20)),
      block('ex-stick', '双手举棍（体操棍）', makeSets(2, 20)),
      block('ex-lat-pulldown', '坐姿下拉', makeSets(2, 15)),
      block('ex-assisted-pullup', '助力引体向上', makeSets(2, 15)),
      block('ex-bent-cable', '俯身绳索', makeSets(2, 15)),
      block('ex-plank-knee-tuck', '俯撑提膝', makeSets(2, 15)),
      block('ex-battle-rope', '战绳波浪', timedSets(30, 2)),
      block('ex-goalpost-retraction', '90° 站姿肩胛骨后缩（Goal Post Squeeze）', makeSets(2, 20))
    ]
  },
  {
    id: 's-20261215',
    startedAt: new Date(2026, 11, 15, 19, 0).toISOString(),
    durationMin: 60,
    kind: 'test',
    muscles: ['全身'],
    notes: '体能测试项目，未记组次。',
    blocks: [
      block('ex-step-touch', '交替踏步'),
      block('ex-pushup', '俯卧撑 / 跪姿俯卧撑'),
      block('ex-situp', '仰卧起坐'),
      block('ex-leg-raise-circle', '仰卧举腿画圈'),
      block('ex-squat', '深蹲'),
      block('ex-closed-eye-step', '闭眼踏步试验')
    ]
  }
].map(normalizeSession);

const payload = buildBackupPayload({ sessions, exercises, equipment, plans: [] });
const fileName = 'fitlog-notes-2026-12.fitlogbackup';
const outDir = join(root, 'seeds');
mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, fileName);
writeFileSync(outFile, serializeBackup(payload));

// 同步一份到 public/seeds，App 首次启动会自动读取（见 src/lib/seed.js）
const publicDir = join(root, 'public', 'seeds');
mkdirSync(publicDir, { recursive: true });
writeFileSync(join(publicDir, fileName), serializeBackup(payload));

console.log(`已生成 ${outFile}（并同步到 public/seeds/）`);
console.log(payload.counts);
