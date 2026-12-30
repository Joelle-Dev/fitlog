// 把一段训练笔记解析成课程草稿片段。
// 两条路线共用输出结构（AI 版见 src/lib/aiParse.js）：
//   {
//     startedAt, kind, coach, muscles, rpe, durationMin, notes,
//     blocks: [{ name, muscle, equipment, cueTexts, tips, sets: [{ reps, weightKg, restSec, unit, note }] }]
//   }
// cueTexts = 教练原话；tips = 讲解文案（姿势：/ 发力：… ，存为「补充」要点）
// 本地规则版离线可用；识别不了的地方留空，等用户在表单里补。
import { MUSCLES } from './exercises.js';

const MUSCLE_HINTS = [
  ['胸', ['胸', '卧推', '飞鸟', '夹胸', '俯卧撑', '推举', '上斜', '下斜', '双杠']],
  ['背', ['背', '划船', '下拉', '引体', '高位', '直臂下压']],
  ['腿', ['腿', '深蹲', '腿举', '腿屈伸', '腿弯举', '箭步', '弓步', '提踵']],
  ['臀', ['臀', '髋外展', '硬拉', '臀桥', '后踢']],
  ['肩', ['肩', '平举', '侧平举', '前平举', '面拉', '耸肩']],
  ['臂', ['臂', '弯举', '臂屈伸', '锤式']],
  ['核心', ['核心', '腹', '卷腹', '平板', '举腿', '两头起', '俄罗斯转体']],
  ['有氧', ['有氧', '跑步', '单车', '划船机', '跳绳', '椭圆机', '爬楼']],
  ['全身', ['全身', '战绳', '波比', '壶铃', '农夫行走']]
];

export function guessMuscle(...texts) {
  const source = texts.filter(Boolean).join(' ');
  for (const [muscle, hints] of MUSCLE_HINTS) {
    if (hints.some((hint) => source.includes(hint))) return muscle;
  }
  return '全身';
}

const KIND_HINTS = [
  ['test', ['体测', '体能测试', '测试']],
  ['solo', ['自主', '自己练', '独自', '单练']],
  ['pt', ['私教', '教练课', 'pt', 'PT']]
];

export function guessKind(text) {
  for (const [kind, hints] of KIND_HINTS) {
    if (hints.some((hint) => text.includes(hint))) return kind;
  }
  return null;
}

const SEPARATORS = /[；;，,。.、：:|｜\n]/;
// 要点只在句号 / 分号处断开，顿号和逗号留在句子里
const CUE_SPLIT = /[；;。.．!！\n]/;
const NOTE_HINTS = /今天|昨天|感觉|状态|总结|小结|下次|整体/;
const DATE_RE = /(\d{4})[-年./](\d{1,2})[-月./](\d{1,2})日?|(\d{1,2})[-月./](\d{1,2})日?/;
const TIME_RE = /(\d{1,2})[:点时](\d{2})?/;
const WEIGHT_RE = /(\d+(?:\.\d+)?)\s*(?:kg|KG|公斤|斤)/;
const RPE_RE = /rpe\s*[:：]?\s*(\d{1,2})/i;
const DURATION_RE = /(?:练了|时长|共|总共|用时)\s*(\d{1,3})\s*(?:分钟|分|min)|(\d{1,3})\s*分钟/;
// 组次常见写法：12个4组 / 4组12个 / 20次×3组 / 3组20次 / 30秒×2组 / 十二个三组
const NUM_TOKEN = '\\d+(?:\\.\\d+)?|[一二两三四五六七八九十]+';
const SET_REPS_FIRST = new RegExp(`(${NUM_TOKEN})\\s*(?:个|次)\\s*[×xX*]?\\s*(${NUM_TOKEN})\\s*组`);
const SET_SETS_FIRST = new RegExp(`(${NUM_TOKEN})\\s*组\\s*[×xX*]?\\s*(${NUM_TOKEN})\\s*(?:个|次)`);
const SET_SEC_FIRST = new RegExp(`(${NUM_TOKEN})\\s*秒\\s*[×xX*]?\\s*(${NUM_TOKEN})\\s*组`);
const SET_SEC_SETS_FIRST = new RegExp(`(${NUM_TOKEN})\\s*组\\s*[×xX*]?\\s*(${NUM_TOKEN})\\s*秒`);
// 只写时长不写组数：平板支撑一分钟 / 平板支撑 60秒 / 靠墙静蹲1分钟3组 / 平板支撑 1:00
const SET_MIN_ONLY = new RegExp(`(${NUM_TOKEN})\\s*(?:分钟|min)(?:\\s*[×xX*]?\\s*(${NUM_TOKEN})\\s*组)?`, 'i');
const SET_SEC_ONLY = new RegExp(`(${NUM_TOKEN})\\s*秒(?:\\s*[×xX*]?\\s*(${NUM_TOKEN})\\s*组)?`);
const CLOCK_RE = /(\d{1,2})\s*[:：]\s*([0-5]\d)/;
const CN_DIGITS = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
const REST_NAME_RE = /^(?:休息|间歇|组间|组间休息|休息时间|间歇休息)$/;
const CUE_PREFIX = /^(?:教练说|教练讲|教练[:：]|要点[:：]?|注意[:：]?|口令[:：]?)\s*/;

export function emptyParseResult() {
  return {
    startedAt: null,
    kind: null,
    coach: '',
    muscles: [],
    rpe: null,
    durationMin: null,
    notes: '',
    blocks: []
  };
}

const SET_RES = [
  { re: SET_SEC_FIRST, timed: true, repsFirst: true },
  { re: SET_SEC_SETS_FIRST, timed: true, repsFirst: false },
  { re: SET_REPS_FIRST, timed: false, repsFirst: true },
  { re: SET_SETS_FIRST, timed: false, repsFirst: false }
];

function parseCnNumber(token) {
  if (/^\d+(?:\.\d+)?$/.test(token)) return Number(token);
  if (token.length === 1) return CN_DIGITS[token] ?? NaN;
  const tenIndex = token.indexOf('十');
  if (tenIndex >= 0) {
    const tens = tenIndex === 0 ? 1 : CN_DIGITS[token[0]];
    const ones = tenIndex === token.length - 1 ? 0 : CN_DIGITS[token[tenIndex + 1]];
    if (tens != null && ones != null) return tens * 10 + ones;
  }
  return NaN;
}

// 所有组次写法里选最靠前的一个（同位置按时 / 次优先）
function findSetAnchor(text) {
  let best = null;
  const consider = (start, end, reps, setCount, unit) => {
    if (!Number.isFinite(reps) || !Number.isFinite(setCount)) return;
    if (best && start >= best.start) return;
    best = { start, end, reps, setCount, unit };
  };
  for (const candidate of SET_RES) {
    const match = candidate.re.exec(text);
    if (!match) continue;
    const first = parseCnNumber(match[1]);
    const second = parseCnNumber(match[2]);
    consider(
      match.index,
      match.index + match[0].length,
      candidate.repsFirst ? first : second,
      candidate.repsFirst ? second : first,
      candidate.timed ? 'sec' : 'reps'
    );
  }
  const minMatch = SET_MIN_ONLY.exec(text);
  if (minMatch) {
    const minutes = parseCnNumber(minMatch[1]);
    const setCount = minMatch[2] ? parseCnNumber(minMatch[2]) : 1;
    consider(
      minMatch.index,
      minMatch.index + minMatch[0].length,
      Math.round(minutes * 60),
      setCount,
      'sec'
    );
  }
  const secMatch = SET_SEC_ONLY.exec(text);
  if (secMatch) {
    const setCount = secMatch[2] ? parseCnNumber(secMatch[2]) : 1;
    consider(
      secMatch.index,
      secMatch.index + secMatch[0].length,
      parseCnNumber(secMatch[1]),
      setCount,
      'sec'
    );
  }
  const clockMatch = CLOCK_RE.exec(text);
  if (clockMatch) {
    const seconds = Number(clockMatch[1]) * 60 + Number(clockMatch[2]);
    consider(
      clockMatch.index,
      clockMatch.index + clockMatch[0].length,
      seconds,
      1,
      'sec'
    );
  }
  return best;
}

function findAllSetAnchors(text) {
  const anchors = [];
  let cursor = 0;
  while (cursor < text.length) {
    const anchor = findSetAnchor(text.slice(cursor));
    if (!anchor) break;
    const shifted = { ...anchor, start: anchor.start + cursor, end: anchor.end + cursor };
    anchors.push(shifted);
    cursor = shifted.end;
  }
  return anchors;
}

function cleanName(chunk) {
  let text = String(chunk || '')
    .replace(DATE_RE, ' ')
    .replace(TIME_RE, ' ')
    .replace(/(?:今天|昨天|前天|上午|中午|下午|晚上|凌晨)\s*/g, ' ')
    .replace(/(?:私教课|教练课|自主训练|体能测试|体测|训练)\s*/g, ' ')
    .replace(/^\s*练[\u4e00-\u9fa5]{1,2}\s*/, ' ')
    .split(SEPARATORS)
    .map((part) => part.trim())
    .filter(Boolean)
    .pop() || '';
  text = text.trim();
  if (text.length > 6 && !text.includes('/') && text.includes(' ')) {
    text = text.split(/\s+/).pop();
  }
  // 「下拉练背」「卧推练胸」：去掉尾部说明部位的「练X」
  text = text.replace(/练(?:胸|背|腿|臀|肩|臂|核心)$/, '').trim();
  return text;
}

function cleanCue(chunk) {
  return String(chunk || '')
    .replace(/^[，,、；;：:\s]+/, '')
    .replace(CUE_PREFIX, '')
    .replace(/[。.．!！，,、]+$/, '')
    .trim();
}

// 只含日期 / 时间 / 类型 / 「练X」的行，是背景信息，不是小结
function isContextLine(line) {
  return !cleanCue(
    String(line || '')
      .replace(DATE_RE, ' ')
      .replace(TIME_RE, ' ')
      .replace(/(?:今天|昨天|前天|上午|中午|下午|晚上|凌晨)/g, ' ')
      .replace(/(?:私教课|教练课|自主训练|体能测试|体测|训练|课)/g, ' ')
      .replace(/练[\u4e00-\u9fa5]{1,2}/g, ' ')
  );
}

function splitCues(chunk) {
  return String(chunk || '')
    .split(CUE_SPLIT)
    .map(cleanCue)
    .map((text) => text.trim())
    .filter((text) => text.length >= 2 && !findSetAnchor(text));
}

function makeSets(setCount, reps, unit, weightKg) {
  const count = Math.min(20, Math.max(1, Math.round(setCount) || 1));
  return Array.from({ length: count }, () => ({
    reps: Math.max(1, Math.round(reps) || 1),
    weightKg: unit === 'sec' ? 0 : Math.max(0, Number(weightKg) || 0),
    restSec: unit === 'sec' ? 30 : 60,
    unit,
    note: ''
  }));
}

// 本地规则解析：识别日期 / 类型 / 部位 / 「动作 + 组次 + 重量」/ 教练原话
export function parseNoteRules(text, { now = new Date() } = {}) {
  const source = String(text || '').trim();
  const result = emptyParseResult();
  if (!source) return result;

  const dateMatch = source.match(DATE_RE);
  if (dateMatch) {
    const year = dateMatch[1] ? Number(dateMatch[1]) : now.getFullYear();
    const month = dateMatch[2] ? Number(dateMatch[2]) : Number(dateMatch[4]);
    const day = dateMatch[3] ? Number(dateMatch[3]) : Number(dateMatch[5]);
    const timeMatch = source.match(TIME_RE);
    const hour = timeMatch ? Number(timeMatch[1]) : 19;
    const minute = timeMatch && timeMatch[2] != null ? Number(timeMatch[2]) : 0;
    const date = new Date(year, (month || 1) - 1, day || 1, hour, minute);
    if (!Number.isNaN(date.getTime())) result.startedAt = date.toISOString();
  }
  result.kind = guessKind(source);
  const coachMatch = source.match(/教练\s*[:：]?\s*([\u4e00-\u9fa5A-Za-z]{1,8})(?:\s|，|,|$)/);
  if (coachMatch && !/说|讲/.test(coachMatch[1])) result.coach = coachMatch[1];
  const rpeMatch = source.match(RPE_RE);
  if (rpeMatch) result.rpe = Math.min(10, Math.max(1, Number(rpeMatch[1])));
  const muscles = MUSCLES.filter((muscle) => new RegExp(`练${muscle}|${muscle}[部课训练\\s]`).test(source));
  if (muscles.length) result.muscles = muscles;
  else if (/全身|循环|体能/.test(source)) result.muscles = ['全身'];

  const lines = source.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  for (let line of lines) {
    const anchors = findAllSetAnchors(line);
    // 先顺序算出每个动作的名字区间和「组次 + 重量」区间
    let prevClauseEnd = 0;
    for (const anchor of anchors) {
      const before = line.slice(prevClauseEnd, anchor.start);
      const cut = Math.max(before.lastIndexOf('，'), before.lastIndexOf(','), before.lastIndexOf('；'), before.lastIndexOf(';')) + 1;
      anchor.nameStart = prevClauseEnd + cut;
      anchor.name = cleanName(line.slice(anchor.nameStart, anchor.start));
      const weightMatch = line.slice(anchor.end, anchor.end + 16).match(WEIGHT_RE);
      anchor.weightKg = weightMatch ? Number(weightMatch[1]) : 0;
      anchor.clauseEnd = anchor.end + (weightMatch ? weightMatch.index + weightMatch[0].length : 0);
      prevClauseEnd = anchor.clauseEnd;
    }
    const validAnchors = anchors.filter((anchor) => anchor.name && !REST_NAME_RE.test(anchor.name));
    if (!validAnchors.length) {
      if (/^(?:组间)?(?:休息|间歇)/.test(line)) continue;
      const durationMatch = line.match(DURATION_RE);
      if (durationMatch) {
        if (!result.durationMin) result.durationMin = Number(durationMatch[1] || durationMatch[2]);
        line = line.replace(durationMatch[0], ' ').trim();
        if (!line) continue;
      }
      if (isContextLine(line)) continue;
      const cues = splitCues(line);
      const isNote = NOTE_HINTS.test(line) || !result.blocks.length;
      if (cues.length && !isNote) {
        result.blocks[result.blocks.length - 1].cueTexts.push(...cues);
      } else if (!result.notes) {
        result.notes = cleanCue(line);
      }
      continue;
    }
    // 名字取组次前紧挨着的一段；组次后面的碎片是这个动作的要点
    validAnchors.forEach((anchor, index) => {
      const name = anchor.name;
      const tailEnd = index + 1 < validAnchors.length ? validAnchors[index + 1].nameStart : line.length;
      result.blocks.push({
        name,
        muscle: guessMuscle(name, line.slice(Math.max(0, anchor.nameStart - 8), anchor.start)),
        equipment: '',
        cueTexts: splitCues(line.slice(anchor.clauseEnd, tailEnd).replace(WEIGHT_RE, ' ')),
        sets: makeSets(anchor.setCount, anchor.reps, anchor.unit, anchor.weightKg)
      });
    });
  }
  return result;
}

// 讲解统一「类别：内容」；模型没带前缀时按语义归类，保证与种子词条格式一致
const TIP_KIND_HINTS = [
  ['易错点', /错|别|避免|忌|常见|不要/],
  ['呼吸', /呼吸|吸气|呼气|憋气/],
  ['感觉', /感觉|酸|胀|感受|发力感/],
  ['原理', /原理|为什么|目的/],
  ['姿势', /姿势|站姿|坐姿|坐稳|坐直|躺平|起始|准备|身体位置|位置|握距|脚位/]
];

export function normalizeTip(tip) {
  const text = String(tip || '').trim().slice(0, 190);
  if (!text) return '';
  if (/^(姿势|发力|呼吸|感觉|易错点|原理|退阶|进阶|注意)：/.test(text)) return text;
  for (const [kind, pattern] of TIP_KIND_HINTS) {
    if (pattern.test(text)) return `${kind}：${text}`;
  }
  return `发力：${text}`;
}

// AI 返回的 JSON → 同一结构（字段逐个校验，缺的留空）
export function mapAiPayload(payload = {}, { now = new Date() } = {}) {
  const result = emptyParseResult();
  const raw = payload && typeof payload === 'object' ? payload : {};

  const dateText = [raw.date, raw.time].filter(Boolean).join(' ');
  if (dateText) {
    const parsed = parseNoteRules(dateText, { now });
    if (parsed.startedAt) {
      // 模型偶尔把年份写错（差 2 年以上就纠正回今年）
      const date = new Date(parsed.startedAt);
      if (Math.abs(date.getFullYear() - now.getFullYear()) > 1) date.setFullYear(now.getFullYear());
      result.startedAt = date.toISOString();
    }
  }
  if (['pt', 'solo', 'test'].includes(raw.kind)) result.kind = raw.kind;
  if (raw.coach != null) result.coach = String(raw.coach).trim().slice(0, 20);
  if (Array.isArray(raw.muscles)) {
    result.muscles = [...new Set(raw.muscles.map(String).filter((item) => MUSCLES.includes(item)))];
  }
  const rpe = Math.round(Number(raw.rpe));
  if (Number.isFinite(rpe) && rpe >= 1 && rpe <= 10) result.rpe = rpe;
  const duration = Math.round(Number(raw.durationMin));
  if (Number.isFinite(duration) && duration > 0) result.durationMin = Math.min(600, duration);
  if (raw.notes != null) result.notes = String(raw.notes).trim().slice(0, 1000);

  for (const item of Array.isArray(raw.blocks) ? raw.blocks : []) {
    const name = String(item?.name || '').trim().slice(0, 40);
    if (!name) continue;
    const unit = item?.unit === 'sec' ? 'sec' : (Array.isArray(item?.sets) && item.sets.some((set) => set?.unit === 'sec') ? 'sec' : 'reps');
    const sets = (Array.isArray(item?.sets) ? item.sets : [])
      .map((set) => ({
        reps: Math.max(1, Math.round(Number(set?.reps) || 0)),
        weightKg: unit === 'sec' ? 0 : Math.max(0, Number(set?.weightKg) || 0),
        restSec: Math.max(0, Math.round(Number(set?.restSec) || (unit === 'sec' ? 30 : 60))),
        unit,
        note: String(set?.note || '').trim().slice(0, 100)
      }))
      .filter((set) => set.reps > 0)
      .slice(0, 20);
    result.blocks.push({
      name,
      muscle: MUSCLES.includes(item?.muscle) ? item.muscle : guessMuscle(name),
      equipment: String(item?.equipment || '').trim().slice(0, 40),
      cueTexts: (Array.isArray(item?.cueTexts) ? item.cueTexts : [])
        .map((cue) => String(cue || '').trim().slice(0, 200))
        .filter(Boolean),
      tips: (Array.isArray(item?.tips) ? item.tips : [])
        .map(normalizeTip)
        .filter(Boolean),
      sets
    });
  }
  return result;
}
