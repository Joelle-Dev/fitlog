const STORAGE_KEY = 'fitlog:settings';

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    return {};
  }
}

export function getSetting(key, fallback = null) {
  const all = readAll();
  return Object.prototype.hasOwnProperty.call(all, key) ? all[key] : fallback;
}

export function setSetting(key, value) {
  const all = readAll();
  all[key] = value;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch (err) {
    // 存储失败不影响主流程。
  }
  return value;
}

export function removeSetting(key) {
  const all = readAll();
  delete all[key];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch (err) {
    // 忽略。
  }
}
