<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { showConfirmDialog, showToast } from 'vant';
import TrendChart from '../TrendChart.vue';
import CatMascot from '../CatMascot.vue';
import { useMetrics } from '../../composables/useMetrics.js';
import { validateMetric } from '../../utils/metrics.js';
import { dateKey } from '../../utils/calendar.js';

const props = defineProps({
  profile: { type: Object, required: true }
});

const { metrics, ensure, saveByDate, remove, byDate } = useMetrics();
const today = dateKey(new Date());
const dateValue = ref(today);
const weightValue = ref('');
const noteValue = ref('');

onMounted(async () => {
  await ensure();
  const existing = byDate(dateValue.value);
  weightValue.value = existing?.weightKg || props.profile.weightKg || '';
  noteValue.value = existing?.note || '';
});

watch(dateValue, (date) => {
  const existing = byDate(date);
  if (existing) {
    weightValue.value = existing.weightKg || '';
    noteValue.value = existing.note || '';
  }
});

const chronological = computed(() =>
  [...metrics]
    .filter((item) => Number(item.weightKg) > 0)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
);

const rows = computed(() => {
  const deltaByDate = new Map();
  for (let i = 1; i < chronological.value.length; i += 1) {
    const prev = chronological.value[i - 1];
    const current = chronological.value[i];
    deltaByDate.set(
      current.date,
      Math.round((current.weightKg - prev.weightKg) * 10) / 10
    );
  }
  return [...metrics].map((item) => ({
    ...item,
    delta: deltaByDate.has(item.date) ? deltaByDate.get(item.date) : null
  }));
});

const values = computed(() => chronological.value.map((item) => item.weightKg));
const labels = computed(() => chronological.value.map((item) => item.date.slice(5).replace('-', '/')));
const latest = computed(() => chronological.value[chronological.value.length - 1] || null);
const first = computed(() => chronological.value[0] || null);
const totalDelta = computed(() => {
  if (!latest.value || !first.value || latest.value.date === first.value.date) return null;
  return Math.round((latest.value.weightKg - first.value.weightKg) * 10) / 10;
});
const editingExisting = computed(() => Boolean(byDate(dateValue.value)));

function formatDelta(delta) {
  if (delta === null || delta === undefined) return '';
  if (delta === 0) return '持平';
  return `${delta > 0 ? '+' : ''}${delta} kg`;
}

async function onSave() {
  const error = validateMetric({ date: dateValue.value, weightKg: weightValue.value });
  if (error) {
    showToast(error);
    return;
  }
  try {
    const saved = await saveByDate({
      date: dateValue.value,
      weightKg: weightValue.value,
      note: noteValue.value
    });
    const newest = chronological.value[chronological.value.length - 1];
    if (!newest || saved.date >= newest.date) {
      props.profile.weightKg = saved.weightKg;
    }
    weightValue.value = saved.weightKg;
    showToast('体重已记录');
  } catch (err) {
    showToast(err.message || '保存失败');
  }
}

function onEdit(item) {
  dateValue.value = item.date;
  weightValue.value = item.weightKg;
  noteValue.value = item.note || '';
}

function onDelete(item) {
  showConfirmDialog({
    title: `删除 ${item.date} 的体重记录？`,
    confirmButtonText: '删除',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      await remove(item.id);
      showToast('已删除');
    })
    .catch(() => {});
}
</script>

<template>
  <div class="section-title">体重记录 <span class="hint">自动同步到每日配额</span></div>

  <div v-if="latest" class="card weight-card">
    <div class="weight-head">
      <div>
        <div class="weight-now"><b>{{ latest.weightKg }}</b> kg</div>
        <div class="muted weight-date">最新 {{ latest.date }}</div>
      </div>
      <div v-if="totalDelta !== null" class="weight-delta" :class="{ 'is-down': totalDelta < 0 }">
        <span>较首次</span>
        <b>{{ formatDelta(totalDelta) }}</b>
      </div>
    </div>
    <TrendChart :values="values" :labels="labels" unit=" kg" :height="130" color="#2c8cf0" />
  </div>

  <div class="card">
    <div class="calc-fields">
      <van-field v-model="dateValue" class="soft-field" type="date" label="日期" input-align="right" />
      <van-field
        v-model="weightValue"
        class="soft-field"
        type="number"
        label="体重"
        suffix="kg"
        input-align="right"
      />
    </div>
    <van-field
      v-model="noteValue"
      class="soft-field"
      label="备注"
      placeholder="可选，如空腹 / 训练后"
      maxlength="100"
    />
    <div v-if="editingExisting" class="calc-tip">这个日期已有记录，保存会更新当天体重。</div>
    <van-button class="weight-save" size="small" round type="primary" block @click="onSave">
      <van-icon name="success" /> 保存体重
    </van-button>
  </div>

  <template v-if="rows.length">
    <div class="section-title">历史记录 <span class="hint">共 {{ rows.length }} 条</span></div>
    <div class="card card--list">
      <div v-for="item in rows" :key="item.id" class="weight-row">
        <button class="weight-row-main" type="button" @click="onEdit(item)">
          <span class="weight-row-date">{{ item.date }}</span>
          <span v-if="item.note" class="weight-row-note">{{ item.note }}</span>
        </button>
        <div class="weight-row-side">
          <b>{{ item.weightKg }} kg</b>
          <small v-if="item.delta !== null" :class="{ 'is-down': item.delta < 0 }">{{ formatDelta(item.delta) }}</small>
          <button class="icon-mini" type="button" aria-label="删除体重记录" @click="onDelete(item)">
            <van-icon name="delete-o" />
          </button>
        </div>
      </div>
    </div>
  </template>
  <div v-else class="card empty-plan">
    <CatMascot mood="happy" :size="66" animate />
    <div>记录体重后会自动生成趋势，果冻会在减重达到 10kg 时提醒你调整配额</div>
  </div>
</template>

<style scoped>
.weight-card {
  padding-bottom: 8px;
}

.weight-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}

.weight-now {
  font-size: 13px;
  color: var(--sub);
}

.weight-now b {
  font-size: 28px;
  font-weight: 800;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  margin-right: 2px;
}

.weight-date {
  font-size: 11.5px;
}

.weight-delta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  font-size: 11px;
  color: var(--sub);
}

.weight-delta b {
  font-size: 14px;
  color: var(--danger);
  font-variant-numeric: tabular-nums;
}

.weight-delta.is-down b,
.weight-row-side small.is-down {
  color: var(--accent-strong);
}

.weight-save {
  margin-top: 12px;
}

.weight-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--hairline-soft);
}

.weight-row:last-child {
  border-bottom: none;
}

.weight-row-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  border: none;
  background: none;
  padding: 0;
  text-align: left;
  color: var(--ink);
}

.weight-row-date {
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.weight-row-note {
  font-size: 11.5px;
  color: var(--sub);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.weight-row-side {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
}

.weight-row-side b {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.weight-row-side small {
  font-size: 11px;
  color: var(--danger);
  font-variant-numeric: tabular-nums;
}

.empty-plan {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 24px 18px;
  color: var(--sub);
  text-align: center;
  font-size: 13px;
}
</style>
