// 由 build-seed.mjs 的数据生成可读的课程文档 notes/训练记录整理.md。
// 数据只有一份（build-seed-data.mjs / build-seed-sessions.mjs），改完重跑 node scripts/build-seed.mjs。
import { CUE_KINDS, GROUPS } from './build-seed-data.mjs';
import { SESSIONS, TEMPLATES } from './build-seed-sessions.mjs';
import { sessionSetCount, sessionVolume } from '../src/utils/volume.js';
import { formatDate, formatDuration } from '../src/utils/format.js';
import { sessionKindLabel } from '../src/utils/sessions.js';

const dash = (value) => (value ? value : '—');
const pad2 = (value) => String(value).padStart(2, '0');

export function splitCue(text) {
  const index = text.indexOf('：');
  if (index < 0) return { kind: '', body: text };
  const kind = text.slice(0, index);
  if (!CUE_KINDS.includes(kind)) return { kind: '', body: text };
  return { kind, body: text.slice(index + 1) };
}

const groupBy = (list, keyFn) => {
  const map = new Map();
  for (const item of list) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return [...map.entries()];
};

export function buildNotes({ equipment, exercises, sessions, plans, COACH }) {
  const exerciseById = new Map(exercises.map((item) => [item.id, item]));
  const equipmentById = new Map(equipment.map((item) => [item.id, item]));
  const planBySource = new Map(plans.map((plan) => [plan.sourceSessionId, plan]));
  const setCount = sessions.reduce((sum, session) => sum + sessionSetCount(session), 0);
  const cueCount = exercises.reduce((sum, item) => sum + item.cues.length, 0);
  const coachCueCount = exercises.reduce((sum, item) => sum + (item.coachCues || []).length, 0);
  const supplementCount = cueCount - coachCueCount;
  const curated = exercises.filter((item) => item.origin !== 'dict');
  const dictionary = exercises.filter((item) => item.origin === 'dict');
  const line = [];
  const rawById = new Map(SESSIONS.map((item) => [item.id, item]));
  const weekdayOf = (value) => ['日', '一', '二', '三', '四', '五', '六'][new Date(value).getDay()];

  // ── 标题与使用说明 ───────────────────────────────────────────────
  line.push('# 训练记录整理 · 精解版', '');
  line.push(
    '> 由 `node scripts/build-seed.mjs` 从课程数据生成，**不要手改本文件**；改内容请改 `scripts/build-seed-data.mjs`（动作与要点）或 `scripts/build-seed-sessions.mjs`（课程与模板）。',
    '>',
    '> 导入 App：**设置 → 导入备份** → 选 `seeds/fitlog-notes-2026-12.fitlogbackup`（新设备首次打开会自动载入）。',
    '> 日期按笔记的 12.15 / 12.18 / 12.21 定为 2026 年，如不是，导入后在课程详情页编辑。',
    ''
  );
  line.push('## 怎么看这份文档', '');
  line.push('每个动作分四层，从教练原话到自主训练都能直接用：', '');
  line.push('| 层级 | 标记 | 含义 |');
  line.push('|------|------|------|');
  line.push(`| 教练原话 | 标签「${COACH}」 | 笔记里教练说过的要领，原样保留 |`);
  line.push('| 姿势 / 发力 / 呼吸 / 感觉 | 标签「补充」 | 整理时补的通用讲解，只加教练原话之外的细节，App 里同样带类别前缀 |');
  line.push('| 易错点 · 原理 | 标签「补充」 | 容易做错的地方，以及这个动作为什么这样练 |');
  line.push('| 退阶 · 进阶 | — | 做不动怎么降、练熟了怎么加 |');
  line.push('| 建议组次 · 自检 | — | 自主训练时按什么量练，怎样算做对 |');
  line.push('');
  line.push(`## 总览：${sessions.length} 节课 · ${exercises.length} 个动作 · ${equipment.length} 件器材 · ${plans.length} 个模板`, '');
  line.push('| 日期 | 类型 | 重点部位 | 动作 | 组数 | 时长 | 这节课的关键词 |');
  line.push('|------|------|----------|------|------|------|----------------|');
  sessions.forEach((session) => {
    const data = rawById.get(session.id);
    line.push(
      `| [${shortDate(session.startedAt)} 课程](#${slug(sessionHeading(session))}) | ${sessionKindLabel(session.kind)} | ${session.muscles.join(' / ')} ` +
        `| ${session.blocks.length} | ${sessionSetCount(session) || '未记'} | ${formatDuration(session.durationMin)} | ${data.focus} |`
    );
  });
  line.push('');
  line.push(
    `- 要点共 ${cueCount} 条：教练原话 ${coachCueCount} 条，整理补充 ${supplementCount} 条`,
    `- 三节课合计 ${sessions.reduce((sum, session) => sum + session.durationMin, 0)} 分钟，记录在案的组数 ${setCount} 组`,
    '- 文档里的「组数 / 容量」按记录统计；没记组次的课（12.15 / 12.21）显示「未记」',
    `- 跳转：${sessions.map((session) => `[${shortDate(session.startedAt)} ${rawById.get(session.id).focus}](#${slug(sessionHeading(session))})`).join(' · ')} · [动作库精解](#${slug('动作库精解')}) · [训练模板](#${slug('训练模板')})`,
    ''
  );

  // ── 每一节课 ────────────────────────────────────────────────────
  sessions.forEach((session) => {
    const data = rawById.get(session.id);
    line.push('---', '');
    line.push(`## ${sessionHeading(session, weekdayOf)}`, '');
    line.push(
      `| 项目 | 内容 |`,
      `|------|------|`,
      `| 记录 ID | \`${session.id}\` |`,
      `| 时间 | ${formatDate(session.startedAt)} ${new Date(session.startedAt).toTimeString().slice(0, 5)} · ${formatDuration(session.durationMin)} |`,
      `| 类型 | ${sessionKindLabel(session.kind)} |`,
      `| 重点部位 | ${session.muscles.join(' · ')} |`,
      `| 构成 | ${session.blocks.length} 个动作 · ${sessionSetCount(session) ? `${sessionSetCount(session)} 组` : '未记组次'} · 容量 ${sessionVolume(session)} kg |`,
      `| 来源 | ${data.source} |`,
      ''
    );
    line.push('### 这节课的结构', '');
    let no = 0;
    for (const group of data.groups) {
      if (group.name) line.push(`**${group.name}**`, '');
      else if (data.groups.length > 1) line.push('**测试项目**', '');
      line.push('| # | 动作 | 目标部位 | 组次 | 主要练什么 |');
      line.push('|---|------|----------|------|------------|');
      for (const item of group.items) {
        no += 1;
        const [exerciseId, setCountValue = 0, reps = 0, , unit = 'reps'] = item;
        const exercise = exerciseById.get(exerciseId);
        const dosage = setCountValue
          ? unit === 'sec'
            ? `${reps} 秒 × ${setCountValue} 组`
            : `${reps} 次 × ${setCountValue} 组`
          : '未记组次';
        const gear = exercise.equipmentIds.length
          ? ` · 器材：${exercise.equipmentIds.map((id) => equipmentById.get(id)?.name || id).join(' / ')}`
          : '';
        line.push(
          `| ${no} | [${exercise.name}](#${slug(exercise.name)}) | ${exercise.muscle}${gear} | ${dosage} | ${shortPurpose(exercise)} |`
        );
      }
      line.push('');
    }
    line.push('### 教练要点与精解', '');
    line.push('各动作的完整要点（教练原话 + 姿势 / 发力 / 呼吸 / 感觉 / 易错点）见[动作库精解](#动作库精解)，这里只列本节课的要点摘要。', '');
    no = 0;
    for (const group of data.groups) {
      if (group.name) line.push(`**${group.name}**`, '');
      for (const item of group.items) {
        no += 1;
        const [exerciseId, setCountValue = 0, reps = 0, setNote = '', unit = 'reps'] = item;
        const exercise = exerciseById.get(exerciseId);
        line.push(`#### ${no}. ${exercise.name}`, '');
        line.push(`- **练哪里**：${exercise.targetMuscles}`);
        const dosage = setCountValue
          ? unit === 'sec'
            ? `${reps} 秒 × ${setCountValue} 组`
            : `${reps} 次 × ${setCountValue} 组`
          : '未记组次';
        line.push(`- **本节课**：${dosage}${setNote ? `（${setNote}）` : ''}`);
        for (const cue of exercise.coachCues) line.push(`- **教练说**：${cue.text}`);
        if (!exercise.coachCues.length) line.push('- **教练说**：（原笔记未记，以下为整理补充）');
        // 有教练原话时不再列 姿势/发力 补充，避免和教练说的重复；完整补充见动作库精解
        if (!exercise.coachCues.length) {
          const focus = exercise.cues.filter((cue) => cue.text.startsWith('发力：') || cue.text.startsWith('姿势：')).slice(0, 2);
          for (const cue of focus) {
            const { kind, body } = splitCue(cue.text);
            line.push(`- **${kind}（补充）**：${body}`);
          }
        }
        const key = exercise.cues.find((cue) => cue.text.startsWith('易错点：'));
        if (key) line.push(`- **易错点（补充）**：${splitCue(key.text).body}`);
        if (exercise.testCriteria) line.push(`- **测试记录什么**：${exercise.testCriteria}`);
        line.push(`- **自检**：${exercise.selfCheck}`);
        line.push('');
      }
    }
    line.push('### 这节课的小结', '');
    line.push(`- **原笔记**：${data.plainNotes}`);
    line.push(`- **整理**：${data.observation}`);
    line.push(`- **下次**：${data.next}`);
    const plan = planBySource.get(session.id);
    if (plan) line.push(`- **可复用模板**：训练计划里已有「${plan.name}」，点「开始训练」照着练`);
    line.push('');
  });

  // ── 动作库精解 ─────────────────────────────────────────────────
  line.push('---', '');
  line.push('## 动作库精解', '');
  line.push(
    `${exercises.length} 个动作按用途分组。每个动作的完整要点已经写进 App 的动作库（要点带「${COACH}」或「补充」来源），记课时会自动带出，也可以继续往里补。`,
    ''
  );
  const usedIn = new Map();
  for (const session of sessions) {
    for (const block of session.blocks) {
      if (!usedIn.has(block.exerciseId)) usedIn.set(block.exerciseId, []);
      usedIn.get(block.exerciseId).push(shortDate(session.startedAt));
    }
  }
  line.push('| 分组 | 动作 |');
  line.push('|------|------|');
  const order = Object.values(GROUPS);
  const sorted = [...curated].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  line.push(`> 以下 ${curated.length} 个是**课程手写的精解动作**（教练原话 + 全套讲解）；词典填充的 ${dictionary.length} 个常用动作见[动作词典](#${slug(`动作词典（${dictionary.length} 个）`)})。`, '');
  for (const [groupName, items] of groupBy(sorted, (item) => item.group)) {
    line.push(
      `| ${groupName} | ${items.map((item) => `[${item.name}](#${slug(item.name)})`).join(' · ')} |`
    );
  }
  line.push('');
  for (const [groupName, items] of groupBy(sorted, (item) => item.group)) {
    line.push(`### ${groupName}（${items.length} 个）`, '');
    line.push('| 动作 | 部位 | 器材 | 目标肌群 | 练过 | 建议组次 |');
    line.push('|------|------|------|----------|------|----------|');
    for (const exercise of items) {
      const gear = exercise.equipmentIds.length
        ? exercise.equipmentIds.map((id) => equipmentById.get(id)?.name || id).join(' / ')
        : '自重';
      line.push(
        `| [${exercise.name}](#${slug(exercise.name)}) | ${exercise.muscle} | ${gear} | ${exercise.targetMuscles} | ${(usedIn.get(exercise.id) || []).join(' / ')} | ${dash(exercise.dosage || (exercise.testCriteria ? '按测试方案' : ''))} |`
      );
    }
    line.push('');
    for (const exercise of items) line.push(...exerciseDetail(exercise, equipmentById, COACH));
  }

  // ── 动作词典 ────────────────────────────────────────────────────
  line.push('---', '');
  line.push(`## 动作词典（${dictionary.length} 个）`, '');
  line.push('开源动作库本地化的常用动作速查：说明 + 姿势 / 发力 / 易错点都在 App 的动作详情里，按部位排。', '');
  const muscleOrder = ['胸', '背', '腿', '臀', '肩', '臂', '核心', '有氧', '全身'];
  const dictSorted = [...dictionary].sort(
    (a, b) => muscleOrder.indexOf(a.muscle) - muscleOrder.indexOf(b.muscle) || a.name.localeCompare(b.name, 'zh-CN')
  );
  line.push('| 部位 | 动作 | 器材 | 目标肌群 | 建议组次 |');
  line.push('|------|------|------|----------|----------|');
  for (const item of dictSorted) {
    const gear = item.equipmentIds.length
      ? item.equipmentIds.map((id) => equipmentById.get(id)?.name || id).join(' / ')
      : '自重';
    line.push(`| ${item.muscle} | ${item.name} | ${gear} | ${item.targetMuscles || '—'} | ${item.dosage || '—'} |`);
  }
  line.push('');

  // ── 器材 ────────────────────────────────────────────────────────
  line.push('---', '');
  line.push('## 器材库', '');
  line.push('| 器材 | 类型 | 被哪些动作用 | 说明 |');
  line.push('|------|------|--------------|------|');
  for (const item of equipment) {
    const users = exercises.filter((exercise) => exercise.equipmentIds.includes(item.id)).map((exercise) => exercise.name);
    line.push(`| ${item.name} | ${item.kind} | ${users.join('、') || '—'} | ${dash(item.note)} |`);
  }
  line.push('');

  // ── 模板 ────────────────────────────────────────────────────────
  line.push('---', '');
  line.push('## 训练模板', '');
  line.push('已放进 App 的「训练计划」，点「开始训练」就能照着练；目标重量都是 0，第一次练完再填实际重量。', '');
  plans.forEach((plan) => {
    const data = TEMPLATES.find((item) => item.id === plan.id);
    line.push(`### ${plan.name}（${plan.split}）`, '');
    line.push(`> ${data.note}`, '');
    line.push('| # | 动作 | 目标组 × 次 | 备注 |');
    line.push('|---|------|-------------|------|');
    plan.blocks.forEach((block, index) => {
      line.push(`| ${index + 1} | ${block.name} | ${block.targetSets} × ${block.targetReps} | ${dash(block.note)} |`);
    });
    line.push('');
  });

  // ── 导入后 ─────────────────────────────────────────────────────
  line.push('---', '');
  line.push('## 导入到 App 之后', '');
  line.push(`- ${exercises.length} 个动作进入动作库，${cueCount} 条要点已绑定（教练原话 ${coachCueCount} 条标「${COACH}」，补充讲解 ${supplementCount} 条标「补充」）`);
  line.push(`- ${equipment.length} 件器材入库，动作已关联器材`);
  line.push(`- ${sessions.length} 节课进入课程记录，课后小结写了结构与重点`);
  line.push(`- ${plans.length} 个训练模板进入「训练计划」：${plans.map((plan) => `「${plan.name}」`).join('、')}`);
  line.push('- 之后记课：动作库选动作会带出要点；新学的口令在「教练要点 · 存进动作库」里直接加');
  line.push('- 数据只在本机，换设备前先在「设置 → 导出备份」保存一份');
  line.push('');
  return line.join('\n');
}

function exerciseDetail(exercise, equipmentById, COACH) {
  const out = [];
  out.push(`#### ${exercise.name}`, '');
  const gear = exercise.equipmentIds.length
    ? exercise.equipmentIds.map((id) => equipmentById.get(id)?.name || id).join(' / ')
    : '自重 / 徒手';
  out.push(`| 部位 | 器材 | 目标肌群 |`);
  out.push(`|------|------|----------|`);
  out.push(`| ${exercise.muscle} | ${gear} | ${exercise.targetMuscles} |`);
  out.push('');
  out.push(`> ${exercise.note}`, '');
  if (exercise.originalName && exercise.originalName !== exercise.name) {
    out.push(`**原笔记写法**：${exercise.originalName}`, '');
  }
  if (exercise.coachCues.length) {
    out.push(`**${COACH}**`, '');
    for (const cue of exercise.coachCues) out.push(`- ${cue.text}`);
    out.push('');
  } else {
    out.push(`**${COACH}**：原笔记没记，以下全部是整理时补的通用讲解`, '');
  }
  out.push('**要点**', '');
  const cues = exercise.cues
    .filter((cue) => cue.source !== COACH)
    .map((cue) => ({ ...splitCue(cue.text), source: cue.source }));
  const plain = cues.filter((cue) => !cue.kind);
  for (const cue of plain) out.push(`- ${cue.body}（${cue.source}）`);
  for (const kind of CUE_KINDS) {
    const items = cues.filter((cue) => cue.kind === kind);
    if (!items.length) continue;
    out.push(`- **${kind}**`);
    for (const cue of items) out.push(`  - ${cue.body}`);
  }
  out.push('');
  const extra = [];
  if (exercise.regression) extra.push(`| **退阶（做不动）** | ${exercise.regression} |`);
  if (exercise.progression) extra.push(`| **进阶（练熟了）** | ${exercise.progression} |`);
  if (exercise.dosage) extra.push(`| **建议组次** | ${exercise.dosage} |`);
  if (exercise.testCriteria) extra.push(`| **测试记录什么** | ${exercise.testCriteria} |`);
  if (exercise.selfCheck) extra.push(`| **自检** | ${exercise.selfCheck} |`);
  if (extra.length) {
    out.push('| | |');
    out.push('|---|---|');
    out.push(...extra);
    out.push('');
  }
  return out;
}

function shortPurpose(exercise) {
  const first = exercise.targetMuscles.split('，')[0];
  return first;
}

function isoDate(value) {
  const date = new Date(value);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function sessionHeading(session, weekdayOf = (value) => ['日', '一', '二', '三', '四', '五', '六'][new Date(value).getDay()]) {
  const data = SESSIONS.find((item) => item.id === session.id);
  return `${isoDate(session.startedAt)} 周${weekdayOf(session.startedAt)} · ${data.title}`;
}

function shortDate(value) {
  const date = new Date(value);
  return `${date.getMonth() + 1}.${date.getDate()}`;
}

// GitHub 风格的标题锚点：小写、去标点、空格换成连字符
export function slug(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^0-9a-z\u4e00-\u9fff _-]/g, '')
    .replace(/\s/g, '-');
}
