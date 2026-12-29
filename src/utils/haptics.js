// 轻触觉反馈：Android / 支持的浏览器会震动一下，iOS 自动忽略
export function haptic(pattern = 8) {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* 忽略不支持或受权限限制的震动调用 */
  }
}
