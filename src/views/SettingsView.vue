<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast, showConfirmDialog } from 'vant';
import { exportBackup, importBackup, exportCsv, saveBlob } from '../lib/dataClient.js';
import { parseBackup, backupSummary } from '../lib/backupFormat.js';
import { clearAll } from '../lib/db.js';
import { currentTheme, setTheme } from '../utils/theme.js';
import { logoSrc } from '../utils/assets.js';
import { checkForUpdate, applyPendingUpdate } from '../lib/appUpdate.js';
import { useSessions } from '../composables/useSessions.js';
import { useExercises } from '../composables/useExercises.js';
import { useEquipment } from '../composables/useEquipment.js';
import { usePlans } from '../composables/usePlans.js';

const router = useRouter();
const { reload: reloadSessions } = useSessions();
const { reload: reloadExercises } = useExercises();
const { reload: reloadEquipment } = useEquipment();
const { reload: reloadPlans } = usePlans();

const logoUrl = logoSrc();
const dark = ref(currentTheme() === 'dark');
const busy = ref(false);
const fileInput = ref(null);

const buildLabel = (() => {
  const date = new Date(__APP_BUILD_TIME__);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
})();

function onThemeChange(value) {
  setTheme(value ? 'dark' : 'light');
}

async function onExportBackup() {
  busy.value = true;
  try {
    const result = await exportBackup();
    saveBlob(result.blob, result.filename);
    showToast('备份已导出，收好这份文件');
  } catch (err) {
    showToast(err.message || '导出失败');
  } finally {
    busy.value = false;
  }
}

function onPickFile() {
  fileInput.value?.click();
}

async function onFileChange(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  if (file.size > 100 * 1024 * 1024) {
    showToast('备份文件太大了');
    return;
  }

  let text;
  let parsed;
  try {
    text = await file.text();
    parsed = parseBackup(text);
  } catch (err) {
    showToast(err.message || '备份文件读不出来');
    return;
  }

  showConfirmDialog({
    title: '导入备份？',
    message: `${backupSummary(parsed)}（导出于 ${parsed.manifest.exportedAt || '未知时间'}）。同 id 的记录会被覆盖。`,
    confirmButtonText: '导入'
  })
    .then(async () => {
      busy.value = true;
      try {
        const result = await importBackup(text, 'merge');
        await Promise.all([reloadSessions(), reloadExercises(), reloadEquipment(), reloadPlans()]);
        showToast(`导入完成：${result.counts.sessions} 条训练`);
      } catch (err) {
        showToast(err.message || '导入失败');
      } finally {
        busy.value = false;
      }
    })
    .catch(() => {});
}

async function onExportCsv(kind) {
  busy.value = true;
  try {
    const result = await exportCsv(kind);
    saveBlob(result.blob, result.filename);
    showToast('CSV 已导出');
  } catch (err) {
    showToast(err.message || '导出失败');
  } finally {
    busy.value = false;
  }
}

async function onCheckUpdate() {
  showToast('正在检查…');
  const result = await checkForUpdate();
  if (result === 'update') {
    showConfirmDialog({
      title: 'fitlog 上新了',
      message: '发现新版本，更新一下用最新版',
      confirmButtonText: '立即更新',
      showCancelButton: false,
      closeOnClickOverlay: false
    })
      .then(() => applyPendingUpdate())
      .catch(() => {});
  } else if (result === 'latest') {
    showToast('已经是最新版本');
  } else {
    showToast('检查失败，稍后再试');
  }
}

function onClear() {
  showConfirmDialog({
    title: '清空全部数据？',
    message: '训练、动作、器材、计划都会被删除，无法恢复。先导出备份！',
    confirmButtonText: '清空',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      await clearAll();
      await Promise.all([reloadSessions(), reloadExercises(), reloadEquipment(), reloadPlans()]);
      showToast('已清空');
      router.replace('/');
    })
    .catch(() => {});
}
</script>

<template>
  <div class="page page--detail">
    <van-nav-bar title="设置" left-text="返回" left-arrow fixed placeholder safe-area-inset-top @click-left="router.back()" />

    <div class="page-body">
      <div class="section-title">外观</div>
      <div class="card card--list">
        <van-cell title="深色模式" label="清爽运动风，夜训也舒服" center>
          <template #right-icon>
            <van-switch :model-value="dark" size="22" @update:model-value="(v) => { dark = v; onThemeChange(v); }" />
          </template>
        </van-cell>
      </div>

      <div class="section-title">备份与导出</div>
      <div class="card card--list">
        <van-cell title="导出备份" label="完整备份为 .fitlogbackup 文件" is-link @click="onExportBackup" />
        <van-cell title="导入备份" label="从备份文件恢复，同 id 覆盖" is-link @click="onPickFile" />
        <van-cell title="CSV · 课次汇总" label="每次训练一行" is-link @click="onExportCsv('sessions')" />
        <van-cell title="CSV · 组明细" label="每组训练一行，可做透视表" is-link @click="onExportCsv('sets')" />
      </div>
      <input
        ref="fileInput"
        type="file"
        accept=".fitlogbackup,.json,application/json,text/plain"
        class="hidden-input"
        @change="onFileChange"
      />

      <div class="section-title">危险区</div>
      <div class="card card--list card--danger">
        <van-cell title="清空全部数据" label="删除所有本地记录，无法恢复" is-link @click="onClear" />
      </div>

      <div class="section-title">关于</div>
      <div class="card card--list">
        <van-cell title="检查更新" :label="buildLabel ? `本地构建 ${buildLabel}` : '看看有没有新版本'" is-link @click="onCheckUpdate" />
      </div>
      <div class="card about-card">
        <div class="about-brand">
          <div class="about-mark">
            <img :src="logoUrl" alt="fitlog" />
          </div>
          <div class="about-main">
            <div class="about-name">fitlog · 训练日志</div>
            <div class="muted">本地构建 {{ buildLabel }}</div>
          </div>
        </div>
        <div class="about-note muted">
          所有训练数据只保存在本机浏览器（IndexedDB），不会上传。
          换设备或清理浏览器前记得先导出备份。
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hidden-input {
  display: none;
}

.about-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.about-mark {
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: var(--brand-cream);
  box-shadow: inset 0 0 0 1px rgba(16, 40, 63, 0.07);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
}

.about-mark img {
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
}

.about-name {
  font-size: 15px;
  font-weight: 800;
  color: var(--ink);
}

.about-note {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
  line-height: 1.7;
}
</style>
