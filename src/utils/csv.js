import { formatDateTime, formatDate } from './format.js';
import { sessionKindLabel } from './sessions.js';
import { sessionVolume, sessionSetCount, formatVolume } from './volume.js';

export const CSV_BOM = '\uFEFF';

export function csvEscape(value) {
  const text = value == null ? '' : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function toCsv(rows) {
  return rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
}

export function sessionSummaryRow(session) {
  return [
    session.id,
    formatDateTime(session.startedAt),
    sessionKindLabel(session.kind),
    session.coach || '',
    (session.muscles || []).join('/'),
    session.durationMin,
    session.rpe ?? '',
    sessionSetCount(session),
    Math.round(sessionVolume(session)),
    (session.blocks || []).length,
    (session.notes || '').replace(/\r?\n/g, ' ')
  ];
}

export const SESSION_CSV_HEADER = [
  '记录ID',
  '训练时间',
  '类型',
  '教练',
  '部位',
  '时长(分钟)',
  'RPE',
  '总组数',
  '总容量(kg)',
  '动作数',
  '备注'
];

export function setRows(session) {
  const rows = [];
  for (const block of session.blocks || []) {
    (block.sets || []).forEach((set, index) => {
      rows.push([
        session.id,
        formatDate(session.startedAt),
        sessionKindLabel(session.kind),
        block.name || block.exerciseId,
        index + 1,
        set.unit === 'sec' ? '秒' : '次',
        set.reps,
        set.weightKg,
        set.restSec,
        (set.note || '').replace(/\r?\n/g, ' ')
      ]);
    });
  }
  return rows;
}

export const SET_CSV_HEADER = [
  '记录ID',
  '日期',
  '类型',
  '动作',
  '组号',
  '单位',
  '次数',
  '重量(kg)',
  '休息(秒)',
  '组备注'
];

export function buildSessionsCsv(sessions) {
  const rows = [SESSION_CSV_HEADER, ...(sessions || []).map(sessionSummaryRow)];
  return CSV_BOM + toCsv(rows);
}

export function buildSetsCsv(sessions) {
  const rows = [SET_CSV_HEADER];
  for (const session of sessions || []) rows.push(...setRows(session));
  return CSV_BOM + toCsv(rows);
}
