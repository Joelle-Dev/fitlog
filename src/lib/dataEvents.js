// 跨模块数据变更通知：Worker / 批量操作写完库后通知各 store 刷新内存副本
const listeners = new Set();

export function onDataChanged(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitDataChanged(reason = '') {
  for (const listener of listeners) {
    try {
      listener(reason);
    } catch (err) {
      console.warn('[fitlog] 数据刷新回调出错', err);
    }
  }
}
