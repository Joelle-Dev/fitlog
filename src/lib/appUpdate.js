// Service Worker 更新控制：main.js 注册后交给「设置 → 检查更新」手动触发，
// 不再自动弹更新提示。
let applyUpdate = null;
let registration = null;
let needRefresh = false;

export function bindAppUpdate({ apply, reg }) {
  applyUpdate = apply;
  registration = reg || null;
}

export function markNeedRefresh() {
  needRefresh = true;
}

export function hasPendingUpdate() {
  return needRefresh;
}

export async function checkForUpdate() {
  if (!applyUpdate) return 'unavailable';
  if (needRefresh) return 'update';
  try {
    await registration?.update();
  } catch {
    // 网络失败时直接走下面的轮询判断
  }
  for (let i = 0; i < 10 && !needRefresh; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return needRefresh ? 'update' : 'latest';
}

export function applyPendingUpdate() {
  if (applyUpdate) applyUpdate(true);
}
