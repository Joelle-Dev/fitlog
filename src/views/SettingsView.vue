<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast, showConfirmDialog } from 'vant';
import { exportBackup, importBackup, exportCsv, saveBlob, dedupeData } from '../lib/dataClient.js';
import { parseBackup, backupSummary } from '../lib/backupFormat.js';
import { clearAll } from '../lib/db.js';
import { resetToDefaults } from '../lib/seed.js';
import { currentTheme, setTheme } from '../utils/theme.js';
import { getAiConfig, saveAiConfig, AI_ENDPOINT_DEFAULT, AI_MODEL_DEFAULT } from '../lib/aiParse.js';
import { getSetting, setSetting } from '../lib/storage.js';
import { NUTRITION_PROFILE_KEY, normalizeNutritionProfile } from '../utils/nutritionProfile.js';
import { logoSrc } from '../utils/assets.js';
import CatMascot from '../components/CatMascot.vue';
import { checkForUpdate, applyPendingUpdate } from '../lib/appUpdate.js';
import { useSessions } from '../composables/useSessions.js';
import { useExercises } from '../composables/useExercises.js';
import { useEquipment } from '../composables/useEquipment.js';
import { usePlans } from '../composables/usePlans.js';
import { useMetrics } from '../composables/useMetrics.js';

const router = useRouter();
const { reload: reloadSessions } = useSessions();
const { reload: reloadExercises } = useExercises();
const { reload: reloadEquipment } = useEquipment();
const { reload: reloadPlans } = usePlans();
const { reload: reloadMetrics } = useMetrics();

const logoUrl = logoSrc();
const dark = ref(currentTheme() === 'dark');
const ai = ref(getAiConfig());

function onAiChange() {
  saveAiConfig({ ...ai.value });
}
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
    const result = await exportBackup(getSetting(NUTRITION_PROFILE_KEY, null));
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
    message: `${backupSummary(parsed)}（导出于 ${parsed.manifest.exportedAt || '未知时间'}）。同名记录只补不覆盖，会安全合并。`,
    confirmButtonText: '导入'
  })
    .then(async () => {
      busy.value = true;
      try {
        const result = await importBackup(text, 'merge');
        if (result.profile) {
          const incoming = normalizeNutritionProfile(result.profile);
          const current = getSetting(NUTRITION_PROFILE_KEY, null);
          const keep = current
            ? Object.fromEntries(
              Object.entries(normalizeNutritionProfile(current)).filter(
                ([, value]) => value !== '' && value !== null && value !== undefined
              )
            )
            : {};
          setSetting(NUTRITION_PROFILE_KEY, normalizeNutritionProfile({ ...incoming, ...keep }));
        }
        await Promise.all([reloadSessions(), reloadExercises(), reloadEquipment(), reloadPlans(), reloadMetrics()]);
        const merged = result.stats
          ? result.stats.sessions.merged + result.stats.exercises.merged + result.stats.equipment.merged + (result.stats.metrics?.merged || 0)
          : 0;
        showToast(
          merged
            ? `导入完成：新增 ${result.counts.sessions} 条训练，${merged} 处重复已合并`
            : `导入完成：${result.counts.sessions} 条训练`
        );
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

function onDedupe() {
  showConfirmDialog({
    title: '合并重复记录？',
    message: '把同名动作 / 器材、同一天同样动作的重复课程各合成一条，保留信息更全的那条。建议先导出备份。',
    confirmButtonText: '合并'
  })
    .then(async () => {
      busy.value = true;
      try {
        const result = await dedupeData();
        await Promise.all([reloadSessions(), reloadExercises(), reloadEquipment(), reloadPlans(), reloadMetrics()]);
        const total = result.removed.sessions + result.removed.exercises + result.removed.equipment + (result.removed.metrics || 0);
        showToast(total ? `已合并 ${total} 条重复记录` : '没有发现重复记录');
      } catch (err) {
        showToast(err.message || '合并失败');
      } finally {
        busy.value = false;
      }
    })
    .catch(() => {});
}

function onReset() {
  showConfirmDialog({
    title: '恢复默认数据？',
    message: '恢复成初始状态：3 节预置课程 + 默认动作库 / 器材库 / 训练模板。本机自己记的记录会删除，先导出备份！',
    confirmButtonText: '恢复默认',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      busy.value = true;
      try {
        await resetToDefaults();
        await Promise.all([reloadSessions(), reloadExercises(), reloadEquipment(), reloadPlans(), reloadMetrics()]);
        showToast('已恢复默认数据');
        router.replace('/');
      } catch (err) {
        showToast(err.message || '恢复失败');
      } finally {
        busy.value = false;
      }
    })
    .catch(() => {});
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
      await Promise.all([reloadSessions(), reloadExercises(), reloadEquipment(), reloadPlans(), reloadMetrics()]);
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

      <div class="section-title">AI 整理笔记</div>
      <div class="card card--list">
        <van-field
          v-model="ai.endpoint"
          class="soft-field"
          label="服务地址"
          :placeholder="AI_ENDPOINT_DEFAULT"
          @update:model-value="onAiChange"
        />
        <van-field
          v-model="ai.apiKey"
          class="soft-field"
          type="password"
          label="API Key"
          placeholder="不填则用本地规则解析"
          @update:model-value="onAiChange"
        />
        <van-field
          v-model="ai.model"
          class="soft-field"
          label="模型"
          :placeholder="AI_MODEL_DEFAULT"
          @update:model-value="onAiChange"
        />
      </div>
      <div class="ai-note muted">
        「记一节课 → AI 整理笔记」用这里的模型解析。推荐 SiliconFlow（siliconflow.cn，默认免费模型 Qwen2.5-7B，注册就有 Key）或 DeepSeek（很便宜）；智谱的接口浏览器直连会被挡住，用不了。
        解析时只把粘贴的那段文字发给所选服务，训练库和其他数据不上传；API Key 只保存在本机浏览器，不进代码、不随备份导出。不填 Key 则用本地规则识别。
      </div>

      <div class="section-title">备份与导出</div>
      <div class="card card--list">
        <van-cell title="导出备份" label="完整备份为 .fitlogbackup 文件" is-link @click="onExportBackup" />
        <van-cell title="导入备份" label="只补不覆盖：同 id 合并，同名动作与同日重复课不新增" is-link @click="onPickFile" />
        <van-cell title="合并重复记录" label="同名动作 / 器材、同日重复课程合成一条" is-link @click="onDedupe" />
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
        <van-cell title="恢复默认数据" label="重置为初始状态：3 节课 + 默认动作库，清掉其他一切" is-link @click="onReset" />
        <van-cell title="清空全部数据" label="删除所有本地记录（含预置），无法恢复" is-link @click="onClear" />
      </div>

      <div class="section-title">关于</div>
      <div class="card card--list">
        <van-cell title="检查更新" :label="buildLabel ? `本地构建 ${buildLabel}` : '看看有没有新版本'" is-link @click="onCheckUpdate" />
      </div>
      <div class="card about-card">
        <div class="about-brand">
          <div class="about-mark about-mark--cat">
            <CatMascot mood="sleep" :size="48" />
          </div>
          <div class="about-main">
            <div class="about-name">fitlog · 果冻训练日志</div>
            <div class="muted">本地构建 {{ buildLabel }}</div>
          </div>
        </div>
        <div class="about-note muted">
          果冻陪你把每次训练记下来，慢慢攒成自己的小档案。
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

.ai-note {
  margin: 8px 4px 0;
  font-size: 11px;
  line-height: 1.6;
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
  box-shadow: inset 0 0 0 1px var(--ring);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
}

.about-mark--cat {
  background: var(--brand-cream);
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
