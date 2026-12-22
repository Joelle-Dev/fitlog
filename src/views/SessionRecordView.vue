<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast } from 'vant';
import BlockEditor from '../components/BlockEditor.vue';
import RestTimer from '../components/RestTimer.vue';
import { MUSCLES } from '../utils/exercises.js';
import {
  SESSION_KINDS,
  createSessionDraft,
  draftFromSession,
  emptyBlock,
  validateSession
} from '../utils/sessions.js';
import { sessionFromPlan } from '../utils/plans.js';
import { dateToInputValue, timeToInputValue, combineDateTime, formatDateTime } from '../utils/format.js';
import { useSessions } from '../composables/useSessions.js';
import { usePlans } from '../composables/usePlans.js';

const route = useRoute();
const router = useRouter();
const { ensure: ensureSessions, upsert, byId, sessions } = useSessions();
const { ensure: ensurePlans, plans, byId: planById } = usePlans();

const draft = ref(createSessionDraft());
const dateValue = ref(dateToInputValue(draft.value.startedAt));
const timeValue = ref(timeToInputValue(draft.value.startedAt));
const copySheetShow = ref(false);
const planSheetShow = ref(false);
const saving = ref(false);
const restTimerRef = ref(null);

const isEdit = computed(() => Boolean(route.query.id));
const copyOptions = computed(() => sessions.slice(0, 8));

onMounted(async () => {
  await Promise.all([ensureSessions(), ensurePlans()]);
  if (route.query.id) {
    const session = byId(route.query.id);
    if (session) {
      draft.value = draftFromSession(session);
      dateValue.value = dateToInputValue(session.startedAt);
      timeValue.value = timeToInputValue(session.startedAt);
      return;
    }
    showToast('这节课找不到了');
    router.replace('/sessions');
    return;
  }
  if (typeof route.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.date)) {
    const startedAt = combineDateTime(route.query.date, timeValue.value);
    draft.value.startedAt = startedAt;
    dateValue.value = dateToInputValue(startedAt);
  }
  if (route.query.copyId) {
    const source = byId(route.query.copyId);
    if (source) {
      const cloned = draftFromSession(source, { keepId: false });
      draft.value = createSessionDraft({
        blocks: cloned.blocks,
        kind: source.kind || 'pt',
        coach: source.coach || '',
        muscles: [...(source.muscles || [])],
        startedAt: new Date().toISOString()
      });
      dateValue.value = dateToInputValue(draft.value.startedAt);
      timeValue.value = timeToInputValue(draft.value.startedAt);
      showToast('已带出上节课的动作');
      return;
    }
  }
  if (route.query.planId) {
    const plan = planById(route.query.planId);
    if (plan) {
      const built = sessionFromPlan(plan);
      draft.value = createSessionDraft({ ...built, kind: 'solo' });
      showToast(`已按「${plan.name}」铺好动作`);
    }
  }
});

function toggleMuscle(muscle) {
  const index = draft.value.muscles.indexOf(muscle);
  if (index >= 0) draft.value.muscles.splice(index, 1);
  else draft.value.muscles.push(muscle);
}

function copyFrom(session) {
  const cloned = draftFromSession(session);
  draft.value.blocks = cloned.blocks;
  copySheetShow.value = false;
  showToast('已复制这节课的动作');
}

function applyPlan(plan) {
  const built = sessionFromPlan(plan);
  draft.value.blocks = createSessionDraft(built).blocks;
  planSheetShow.value = false;
  showToast(`已按「${plan.name}」铺好动作`);
}

async function onSave() {
  draft.value.startedAt = combineDateTime(dateValue.value, timeValue.value);
  const error = validateSession(draft.value);
  if (error) {
    showToast(error);
    return;
  }
  saving.value = true;
  try {
    const saved = await upsert(draft.value);
    showToast(isEdit.value ? '已更新这节课' : '记好了，这节课收档');
    router.replace(`/sessions/${saved.id}`);
  } catch (err) {
    showToast(err.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

const defaultRestSec = computed(() => {
  const sets = draft.value.blocks.flatMap((block) => block.sets || []);
  for (let i = sets.length - 1; i >= 0; i -= 1) {
    const rest = Number(sets[i].restSec);
    if (rest > 0) return rest;
  }
  return 60;
});

function startRest() {
  restTimerRef.value?.start(defaultRestSec.value);
}

const rpeHint = computed(() => {
  const value = Number(draft.value.rpe);
  if (!draft.value.rpe || !Number.isFinite(value)) return '还没记录强度';
  if (value <= 3) return '很轻松，还有余力';
  if (value <= 6) return '适中，微微出汗';
  if (value <= 8) return '有点吃力，接近极限';
  return '接近力竭，注意恢复';
});

function setQuickDate(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  dateValue.value = dateToInputValue(date);
}

function goBack() {
  if (window.history.state?.back) router.back();
  else router.push('/sessions');
}
</script>

<template>
  <div class="page page--full">
    <van-nav-bar
      :title="isEdit ? '编辑课程' : '记一节课'"
      left-text="返回"
      left-arrow
      fixed
      placeholder
      safe-area-inset-top
      @click-left="goBack"
    />

    <div class="page-body">
      <div class="card info-card">
        <div class="form-label-row">
          <span class="form-label">训练时间</span>
          <span class="date-quick">
            <button type="button" class="mini-chip" @click="setQuickDate(0)">今天</button>
            <button type="button" class="mini-chip" @click="setQuickDate(-1)">昨天</button>
          </span>
        </div>
        <div class="field-row">
          <div class="field-col">
            <van-field v-model="dateValue" type="date" class="soft-field" aria-label="日期" />
          </div>
          <div class="field-col">
            <van-field v-model="timeValue" type="time" class="soft-field" aria-label="时间" />
          </div>
        </div>

        <div class="form-label">训练类型</div>
        <div class="chip-row">
          <button
            v-for="item in SESSION_KINDS"
            :key="item.value"
            class="chip"
            :class="{ 'is-active': draft.kind === item.value }"
            type="button"
            @click="draft.kind = item.value"
          >{{ item.label }}</button>
        </div>

        <template v-if="draft.kind === 'pt'">
          <div class="form-label">教练</div>
          <van-field v-model="draft.coach" class="soft-field" placeholder="教练称呼" maxlength="20" />
        </template>

        <div class="form-label">重点部位</div>
        <div class="chip-row">
          <button
            v-for="item in MUSCLES"
            :key="item"
            class="chip"
            :class="{ 'is-active': draft.muscles.includes(item) }"
            type="button"
            @click="toggleMuscle(item)"
          >{{ item }}</button>
        </div>

        <div class="field-row metric-row">
          <div class="field-col">
            <div class="form-label">时长（分钟）</div>
            <van-stepper v-model="draft.durationMin" min="0" max="600" step="5" input-width="56px" button-size="30px" />
          </div>
          <div class="field-col">
            <div class="form-label">强度 RPE（1-10）</div>
            <van-stepper v-model="draft.rpe" min="1" max="10" input-width="56px" button-size="30px" allow-empty />
            <div class="rpe-hint">{{ rpeHint }}</div>
          </div>
        </div>

        <div class="form-label">课后小结</div>
        <van-field
          v-model="draft.notes"
          type="textarea"
          rows="3"
          class="soft-field"
          placeholder="这节课的感受、下次要改的点…"
          maxlength="1000"
        />
      </div>

      <div class="section-title">
        <span>动作明细 <span class="count-pill">{{ draft.blocks.length }} 个动作</span></span>
      </div>

      <BlockEditor
        v-for="(block, index) in draft.blocks"
        :key="block.id"
        :block="block"
        :exclude-session-id="draft.id"
        @remove="draft.blocks.splice(index, 1)"
      />

      <button class="add-block-btn" type="button" @click="draft.blocks.push(emptyBlock())">
        <van-icon name="plus" /> 添加动作
      </button>

      <div class="block-actions">
        <button class="chip chip--ghost" type="button" @click="copySheetShow = true">
          <van-icon name="description-o" /> 复制某节课
        </button>
        <button class="chip chip--ghost" type="button" @click="planSheetShow = true">
          <van-icon name="bookmark-o" /> 从计划铺动作
        </button>
      </div>
    </div>

    <div class="sticky-bar">
      <button class="rest-trigger" type="button" aria-label="组间休息计时" @click="startRest">
        <van-icon name="clock-o" />
      </button>
      <van-button type="primary" block round :loading="saving" @click="onSave">
        {{ isEdit ? '保存修改' : '收档这节课' }}
      </van-button>
    </div>
    <RestTimer ref="restTimerRef" />

    <van-action-sheet v-model:show="copySheetShow" title="复制哪节课的动作？">
      <div class="sheet-list">
        <button
          v-for="session in copyOptions"
          :key="session.id"
          class="sheet-item"
          type="button"
          @click="copyFrom(session)"
        >
          <span class="sheet-item-main">{{ formatDateTime(session.startedAt) }}</span>
          <span class="sheet-item-meta">{{ session.blocks.length }} 个动作</span>
        </button>
        <div v-if="!copyOptions.length" class="empty-wrap">还没有可复制的课</div>
      </div>
    </van-action-sheet>

    <van-action-sheet v-model:show="planSheetShow" title="按哪个计划铺动作？">
      <div class="sheet-list">
        <button
          v-for="plan in plans"
          :key="plan.id"
          class="sheet-item"
          type="button"
          @click="applyPlan(plan)"
        >
          <span class="sheet-item-main">{{ plan.name }}</span>
          <span class="sheet-item-meta">{{ plan.blocks.length }} 个动作</span>
        </button>
        <div v-if="!plans.length" class="empty-wrap">还没有训练计划</div>
      </div>
    </van-action-sheet>
  </div>
</template>

<style scoped>
.sticky-bar .rest-trigger {
  flex: 0 0 48px;
  height: 46px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--surface);
  color: var(--ink-soft);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 21px;
  box-shadow: var(--shadow-sm);
}

.sticky-bar .rest-trigger:active {
  background: var(--accent-soft);
  color: var(--accent-strong);
  transform: scale(0.96);
}

.info-card {
  padding: 16px 16px 18px;
}

.form-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.form-label-row .form-label {
  margin: 2px 2px 8px;
}

.date-quick {
  display: inline-flex;
  gap: 6px;
}

.mini-chip {
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-soft);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.3;
}

.mini-chip:active {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent-strong);
}

.metric-row {
  align-items: flex-start;
}

.rpe-hint {
  margin-top: 6px;
  font-size: 11px;
  color: var(--sub);
  padding-left: 2px;
  line-height: 1.4;
}

.add-block-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 13px 12px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  background: transparent;
  color: var(--ink-soft);
  font-size: 14px;
  font-weight: 700;
}

.add-block-btn:active {
  background: var(--surface);
}

.add-block-btn .van-icon {
  color: var(--accent-strong);
  font-weight: 800;
}

.block-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.sheet-list {
  padding: 8px 16px calc(24px + env(safe-area-inset-bottom));
  max-height: 54vh;
  overflow-y: auto;
}

.sheet-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 12px;
  margin-bottom: 6px;
  border: none;
  border-radius: 12px;
  background: var(--surface-2);
  color: var(--ink);
  font-size: 14px;
  font-weight: 600;
  text-align: left;
}

.sheet-item:active {
  background: var(--line);
}

.sheet-item-main {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sheet-item-meta {
  flex: none;
  font-size: 12px;
  font-weight: 500;
  color: var(--sub);
}

.field-row {
  margin-top: 2px;
}

.field-row .form-label {
  margin-top: 14px;
}
</style>
