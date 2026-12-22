export function pad2(value) {
  return String(value).padStart(2, '0');
}

export function toValidDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
  const date = toValidDate(value);
  if (!date) return '';
  return `${date.getFullYear()}年${pad2(date.getMonth() + 1)}月${pad2(date.getDate())}日`;
}

export function formatDateShort(value) {
  const date = toValidDate(value);
  if (!date) return '';
  return `${pad2(date.getMonth() + 1)}/${pad2(date.getDate())}`;
}

export function formatTime(value) {
  const date = toValidDate(value);
  if (!date) return '';
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDateTime(value) {
  const date = toValidDate(value);
  if (!date) return '';
  return `${formatDate(date)} ${formatTime(date)}`;
}

export function formatWeekday(value) {
  const date = toValidDate(value);
  if (!date) return '';
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()];
}

export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (total < 60) return `${total}分钟`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${hours}小时${rest}分` : `${hours}小时`;
}

export function formatNumber(value, digits = 0) {
  const num = Number(value) || 0;
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}

export function formatCompact(value) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  if (abs >= 100000000) return `${(num / 100000000).toFixed(1).replace(/\.0$/, '')}亿`;
  if (abs >= 10000) return `${(num / 10000).toFixed(1).replace(/\.0$/, '')}万`;
  return formatNumber(Math.round(num));
}

export function dateToInputValue(value) {
  const date = toValidDate(value) || new Date();
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function timeToInputValue(value) {
  const date = toValidDate(value) || new Date();
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function combineDateTime(dateStr, timeStr) {
  const [year, month, day] = String(dateStr || '').split('-').map(Number);
  const [hour, minute] = String(timeStr || '').split(':').map(Number);
  const date = new Date(
    year || new Date().getFullYear(),
    (month || 1) - 1,
    day || 1,
    hour || 0,
    minute || 0
  );
  return date.toISOString();
}
