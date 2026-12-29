import { emitDataChanged } from './dataEvents.js';

let worker = null;

function ensureWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('../workers/dataWorker.js', import.meta.url), {
    type: 'module'
  });
  worker.onmessage = (event) => {
    const message = event.data || {};
    const entry = pending.get(message.requestType);
    if (!entry) return;

    if (message.type === 'importProgress') {
      entry.onProgress?.(message);
      return;
    }

    pending.delete(message.requestType);
    if (message.type === 'backupImportDone' || message.type === 'dataDedupeDone') {
      emitDataChanged(message.type);
    }
    if (message.type === 'error') {
      entry.reject(new Error(message.error || 'fitlog 没处理好数据，再试试吧'));
      return;
    }
    entry.resolve(message);
  };
  worker.onerror = () => {
    for (const [, entry] of pending) {
      entry.reject(new Error('数据助手没启动，刷新再试试吧'));
    }
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

const pending = new Map();

function request(type, payload = {}, { onProgress } = {}) {
  return new Promise((resolve, reject) => {
    if (pending.has(type)) {
      reject(new Error('fitlog 还在忙上一件事，等一下下吧'));
      return;
    }
    pending.set(type, { resolve, reject, onProgress });
    ensureWorker().postMessage({ type, ...payload });
  });
}

export function exportBackup(profile = null) {
  return request('backupExport', { profile });
}

export function importBackup(text, mode = 'replace', options = {}) {
  return request('backupImport', { text, mode }, options);
}

export function dedupeData() {
  return request('dataDedupe');
}

export function exportCsv(kind = 'sessions') {
  return request('csvExport', { kind });
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // 给移动端浏览器留足时间完成下载，过早回收 blob URL 可能得到空文件。
  window.setTimeout(() => URL.revokeObjectURL(url), 60 * 1000);
}
