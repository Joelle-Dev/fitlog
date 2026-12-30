<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast } from 'vant';
import BlockEditor from '../components/BlockEditor.vue';
import RestTimer from '../components/RestTimer.vue';
import CatMascot from '../components/CatMascot.vue';
import SparkIcon from '../components/SparkIcon.vue';
import { useSpeechToText } from '../composables/useSpeechToText.js';
import { appendSpeechText } from '../utils/speechText.js';
import { MUSCLES } from '../utils/exercises.js';
import {
  SESSION_KINDS,
  createSessionDraft,
  draftFromSession,
  emptyBlock,
  normalizeSet,
  validateSession
} from '../utils/sessions.js';
import { sessionFromPlan } from '../utils/plans.js';
import { parseNote } from '../lib/aiParse.js';
import { nameKey } from '../lib/merge.js';
import { useExercises } from '../composables/useExercises.js';
import { useEquipment } from '../composables/useEquipment.js';
import { uid } from '../utils/id.js';
import { dateToInputValue, timeToInputValue, combineDateTime, formatDateTime } from '../utils/format.js';
import { useSessions } from '../composables/useSessions.js';
import { usePlans } from '../composables/usePlans.js';

const route = useRoute();
const router = useRouter();
const { ensure: ensureSessions, upsert, byId, sessions } = useSessions();
const { ensure: ensurePlans, plans, byId: planById } = usePlans();
const {
  ensure: ensureExercises,
  exercises,
  create: createExercise,
  update: updateExercise,
  addCue
} = useExercises();
const { ensure: ensureEquipment, equipment, create: createEquipment } = useEquipment();

const draft = ref(createSessionDraft());
const dateValue = ref(dateToInputValue(draft.value.startedAt));
const timeValue = ref(timeToInputValue(draft.value.startedAt));
const copySheetShow = ref(false);
const planSheetShow = ref(false);
const saving = ref(false);
const restTimerRef = ref(null);
const aiShow = ref(false);
const aiText = ref('');
const aiBusy = ref(false);
const aiPreview = ref(null);
const speech = useSpeechToText();

watch(aiShow, (show) => {
  if (!show) {
    aiPreview.value = null;
    if (speech.listening.value) speech.stop();
  }
});

const previewKindLabel = computed(
  () => SESSION_KINDS.find((item) => item.value === aiPreview.value?.result.kind)?.label || '未填类型'
);

function summarizeSets(item) {
  if (!item.sets.length) return '未填组次';
  const first = item.sets[0];
  const varied = item.sets.some(
    (set) => set.reps !== first.reps || set.weightKg !== first.weightKg || set.unit !== first.unit
  );
  if (varied) {
    return `${item.sets.length}组 · ${item.sets
      .slice(0, 4)
      .map((set) => `${set.reps}${set.unit === 'sec' ? '秒' : '次'}${set.weightKg ? `×${set.weightKg}kg` : ''}`)
      .join(' / ')}${item.sets.length > 4 ? ' …' : ''}`;
  }
  return `${item.sets.length}组 × ${first.reps}${first.unit === 'sec' ? '秒' : '次'}${
    first.weightKg ? ` · ${first.weightKg}kg` : ''
  }`;
}

const speechHint = computed(() => {
  if (speech.listening.value) return '正在听，说完点「停止」';
  if (!speech.supported) return '当前浏览器不支持语音，可用键盘上的听写';
  return '不想打字？点一下直接说，自动转成文字';
});

function appendSpeech(text) {
  aiText.value = appendSpeechText(aiText.value, text);
}

function onToggleSpeech() {
  if (!speech.supported) {
    showToast('这个浏览器不支持语音输入，可用键盘上的听写');
    return;
  }
  speech.toggle(appendSpeech);
}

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

// 贴一段话 → 解析 → 预览确认 → 填进表单，并把动作存进动作库（教练原话存为要点）
async function onAiParse() {
  if (speech.listening.value) speech.stop();
  const pending = speech.interim.value.trim();
  if (pending) appendSpeech(pending);
  const text = aiText.value.trim();
  if (!text) {
    showToast('先贴一段训练笔记');
    return;
  }
  aiBusy.value = true;
  try {
    const { source, result, warning } = await parseNote(text);
    aiPreview.value = { source, result, warning };
  } catch (err) {
    showToast(err.message || '解析失败');
  } finally {
    aiBusy.value = false;
  }
}

function onAiBack() {
  aiPreview.value = null;
}

async function onAiConfirm() {
  const preview = aiPreview.value;
  if (!preview) return;
  const { source, result, warning } = preview;
  aiBusy.value = true;
  try {
    await ensureExercises();
    await ensureEquipment();
    if (result.startedAt) {
      draft.value.startedAt = result.startedAt;
      dateValue.value = dateToInputValue(result.startedAt);
      timeValue.value = timeToInputValue(result.startedAt);
    }
    if (result.kind) draft.value.kind = result.kind;
    if (result.coach) draft.value.coach = result.coach;
    if (result.muscles.length) draft.value.muscles = [...result.muscles];
    if (result.rpe != null) draft.value.rpe = result.rpe;
    if (result.durationMin) draft.value.durationMin = result.durationMin;
    if (result.notes) draft.value.notes = result.notes;

    const blocks = [];
    for (const item of result.blocks) {
      const key = nameKey(item.name);
      let exercise = exercises.find((row) => nameKey(row.name) === key) || null;
      const equipmentIds = exercise ? [...exercise.equipmentIds] : [];
      if (item.equipment) {
        const gearKey = nameKey(item.equipment);
        let gear = equipment.find((row) => nameKey(row.name) === gearKey) || null;
        if (!gear) gear = await createEquipment({ name: item.equipment, kind: '其他' });
        if (!equipmentIds.includes(gear.id)) equipmentIds.push(gear.id);
      }
      if (!exercise) {
        exercise = await createExercise({ name: item.name, muscle: item.muscle, equipmentIds, cues: [] });
      } else if (equipmentIds.join() !== exercise.equipmentIds.join()) {
        exercise = await updateExercise(exercise.id, { equipmentIds });
      }
      const cueEntries = [
        ...item.cueTexts.map((text) => ({ text, source: '教练原话' })),
        ...(item.tips || []).map((text) => ({ text, source: '补充' }))
      ];
      for (const cue of cueEntries) {
        if (exercise.cues.some((row) => row.text.trim() === cue.text)) continue;
        exercise = await addCue(exercise.id, cue.text, cue.source);
      }
      blocks.push({
        id: uid('block'),
        exerciseId: exercise.id,
        name: exercise.name,
        sets: item.sets.map((set) => normalizeSet(set))
      });
    }
    if (blocks.length) draft.value.blocks = blocks;
    aiShow.value = false;
    aiText.value = '';
    const hint = warning || (source === 'ai' ? 'AI 已填好' : '本地规则已填好（设置里配 AI 会更准）');
    showToast(blocks.length ? `${hint} · ${blocks.length} 个动作，检查后保存` : `${hint}，动作请手动补`);
  } catch (err) {
    showToast(err.message || '填表失败');
  } finally {
    aiBusy.value = false;
  }
}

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
      <div class="ai-sticky">
        <button type="button" class="ai-banner" @click="aiShow = true">
          <span class="ai-banner-icon"><SparkIcon :size="21" /></span>
          <span class="ai-banner-main">
            <b>AI 整理笔记</b>
            <i>贴一段话，自动填好动作和组次</i>
          </span>
          <van-icon name="arrow" class="ai-banner-arrow" />
        </button>
      </div>
      <div class="record-greeting">
        <CatMascot mood="happy" :size="46" />
        <div class="record-greeting-main">
          <b>{{ isEdit ? '果冻帮你把修改记下来' : '练完啦？果冻帮你收好这节课' }}</b>
          <span>{{ isEdit ? '改完点保存，动作和要点都不会丢' : '随手记几笔，下一次训练会更有底气' }}</span>
        </div>
      </div>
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
            <div class="metric-box">
              <div class="form-label">时长（分钟）</div>
              <van-stepper v-model="draft.durationMin" min="0" max="600" step="5" input-width="56px" button-size="30px" />
            </div>
          </div>
          <div class="field-col">
            <div class="metric-box">
              <div class="form-label">强度 RPE（1-10）</div>
              <van-stepper v-model="draft.rpe" min="1" max="10" input-width="56px" button-size="30px" allow-empty />
              <div class="rpe-hint">{{ rpeHint }}</div>
            </div>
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
        :index="index"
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
    <van-popup v-model:show="aiShow" position="bottom" round safe-area-inset-bottom>
      <div class="ai-sheet sheet-body" v-swipe-close="() => (aiShow = false)">
        <div class="sheet-handle"></div>
        <div class="ai-sheet-title">
          <SparkIcon :size="18" /> {{ aiPreview ? '解析结果确认' : 'AI 整理笔记' }}
        </div>
        <template v-if="!aiPreview">
          <div class="ai-sheet-sub">把教练说的、自己记的整段贴进来，格式随意；教练的口令会存成动作要点</div>
          <div class="voice-bar">
            <button
              type="button"
              class="voice-btn"
              :class="{ 'is-listening': speech.listening.value }"
              @click="onToggleSpeech"
            >
              <van-icon :name="speech.listening.value ? 'volume-o' : 'audio'" />
              {{ speech.listening.value ? '停止录音' : '语音输入' }}
            </button>
            <span class="voice-hint">{{ speechHint }}</span>
          </div>
          <div v-if="speech.listening.value" class="voice-live">
            <span class="voice-dot"></span>
            {{ speech.interim.value || '在听，直接说训练内容就行…' }}
          </div>
          <div v-else-if="speech.error.value" class="voice-error">{{ speech.error.value }}</div>
          <van-field
            v-model="aiText"
            type="textarea"
            rows="6"
            class="soft-field"
            placeholder="例如：12.24 练胸，哑铃卧推 12个4组60公斤，教练说肩胛骨收紧别耸肩；绳索夹胸 15个3组，顶峰停一下"
          />
          <div class="ai-sheet-tip muted">解析时只把这段文字发给设置里配置的 AI 服务；没配 Key 则用本地规则识别</div>
          <div class="ai-sheet-actions">
            <button type="button" class="chip chip--ghost" @click="aiShow = false">取消</button>
            <button type="button" class="chip is-active ai-run" :disabled="aiBusy" @click="onAiParse">
              {{ aiBusy ? '解析中…' : '解析并填表' }}
            </button>
          </div>
        </template>
        <template v-else>
          <div class="ai-sheet-sub">
            识别到 {{ aiPreview.result.blocks.length }} 个动作，先核对再填进表单
          </div>
          <div v-if="aiPreview.warning" class="ai-preview-warn">{{ aiPreview.warning }}</div>
          <div class="ai-preview-meta">
            <span v-if="aiPreview.result.startedAt" class="preview-chip">
              {{ formatDateTime(aiPreview.result.startedAt) }}
            </span>
            <span class="preview-chip">{{ previewKindLabel }}</span>
            <span v-if="aiPreview.result.coach" class="preview-chip">教练 {{ aiPreview.result.coach }}</span>
            <span v-if="aiPreview.result.muscles.length" class="preview-chip">
              {{ aiPreview.result.muscles.join(' / ') }}
            </span>
            <span v-if="aiPreview.result.durationMin" class="preview-chip">
              {{ aiPreview.result.durationMin }} 分钟
            </span>
            <span v-if="aiPreview.result.rpe" class="preview-chip">RPE {{ aiPreview.result.rpe }}</span>
          </div>
          <div v-if="aiPreview.result.notes" class="ai-preview-note">
            小结：{{ aiPreview.result.notes }}
          </div>
          <div v-if="aiPreview.result.blocks.length" class="ai-preview-list">
            <div v-for="(item, index) in aiPreview.result.blocks" :key="index" class="ai-preview-row">
              <span class="ai-preview-index">{{ index + 1 }}</span>
              <div class="ai-preview-main">
                <b>{{ item.name }}</b>
                <span>
                  {{ summarizeSets(item) }}
                  <template v-if="item.cueTexts.length || (item.tips && item.tips.length)">
                    · {{ item.cueTexts.length + ((item.tips && item.tips.length) || 0) }} 条要点
                  </template>
                </span>
              </div>
            </div>
          </div>
          <div v-else class="ai-preview-empty muted">没识别到动作，确认后手动补</div>
          <div class="ai-sheet-actions">
            <button type="button" class="chip chip--ghost" :disabled="aiBusy" @click="onAiBack">返回改字</button>
            <button type="button" class="chip is-active ai-run" :disabled="aiBusy" @click="onAiConfirm">
              {{ aiBusy ? '填入中…' : '确认填表' }}
            </button>
          </div>
        </template>
      </div>
    </van-popup>

    <RestTimer ref="restTimerRef" />

    <van-action-sheet v-model:show="copySheetShow" title="复制哪节课的动作？">
      <div class="sheet-list" v-swipe-close="() => (copySheetShow = false)">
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
      <div class="sheet-list" v-swipe-close="() => (planSheetShow = false)">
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
/* 吸顶条：AI 入口固定在导航栏下方，表单在下方滚动 */
.ai-sticky {
  position: sticky;
  top: calc(env(safe-area-inset-top) + 46px);
  z-index: 20;
  margin: -14px calc(var(--pad-x) * -1) 12px;
  padding: 10px var(--pad-x) 12px;
  background: var(--bg);
  box-shadow: 0 10px 20px rgba(120, 78, 52, 0.08);
}

.ai-banner {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid rgba(243, 161, 102, 0.35);
  border-radius: var(--radius-sm);
  background: linear-gradient(120deg, var(--cat-peach), rgba(243, 161, 102, 0.12) 58%, var(--surface-2));
  text-align: left;
  transition: transform 0.12s ease;
}

.ai-banner:active {
  transform: scale(0.99);
}

.ai-banner-icon {
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  color: var(--cat-ink);
  font-size: 19px;
  box-shadow: 0 6px 14px var(--cat-shadow);
}

.ai-banner-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ai-banner-main b {
  font-size: 14.5px;
  color: var(--ink);
  letter-spacing: 0.01em;
}

.ai-banner-main i {
  font-style: normal;
  font-size: 12px;
  color: var(--sub);
}

.ai-banner-arrow {
  margin-left: auto;
  color: var(--sub);
  font-size: 16px;
}

.record-greeting {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 12px;
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  background: linear-gradient(135deg, var(--brand-cream), var(--surface));
  box-shadow: var(--shadow-sm);
}

.record-greeting-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.record-greeting-main b {
  font-size: 13.5px;
  color: var(--ink);
}

.record-greeting-main span {
  font-size: 11.5px;
  color: var(--ink-soft);
}

.ai-sheet {
  padding: 18px 16px calc(12px + env(safe-area-inset-bottom));
}


.ai-sheet-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 16px;
  font-weight: 700;
}

.ai-sheet-sub {
  margin: 4px 0 12px;
  font-size: 12px;
  color: var(--sub);
  line-height: 1.5;
}

.ai-sheet-tip {
  margin-top: 8px;
  font-size: 11px;
  line-height: 1.5;
}

.ai-preview-warn {
  margin: 0 0 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 12px;
  line-height: 1.5;
}

.ai-preview-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.preview-chip {
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
}

.ai-preview-note {
  margin-bottom: 10px;
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12.5px;
  line-height: 1.5;
  white-space: pre-wrap;
}

.ai-preview-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 42vh;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.ai-preview-list::-webkit-scrollbar {
  display: none;
}

.ai-preview-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--hairline);
  border-radius: 12px;
  background: var(--surface);
}

.ai-preview-index {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 12px;
  font-weight: 800;
}

.ai-preview-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ai-preview-main b {
  font-size: 14px;
  color: var(--ink);
}

.ai-preview-main span {
  font-size: 12px;
  color: var(--sub);
  line-height: 1.45;
}

.ai-preview-empty {
  padding: 18px 8px;
  text-align: center;
}

.voice-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.voice-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 34px;
  padding: 0 14px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--cat-orange) 0%, var(--cat-orange-2) 100%);
  color: var(--cat-ink);
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 5px 12px var(--cat-shadow);
}

.voice-btn .van-icon {
  font-size: 16px;
}

.voice-btn.is-listening {
  background: var(--danger);
  color: #fff;
  animation: voice-pulse 1.2s ease-in-out infinite;
}

@keyframes voice-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(223, 109, 98, 0.35);
  }
  50% {
    box-shadow: 0 0 0 7px rgba(223, 109, 98, 0);
  }
}

.voice-hint {
  min-width: 0;
  flex: 1;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--sub);
}

.voice-live {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: -2px 0 8px;
  font-size: 12px;
  color: var(--accent-strong);
}

.voice-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--danger);
  animation: voice-blink 1s ease-in-out infinite;
}

@keyframes voice-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}

.voice-error {
  margin: -2px 0 8px;
  font-size: 12px;
  color: var(--danger);
}

.ai-sheet-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
}

.ai-sheet-actions .chip {
  min-width: 96px;
  text-align: center;
  padding: 10px 18px;
}

.ai-run:disabled {
  opacity: 0.6;
}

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
  align-items: stretch;
}

.metric-box {
  height: 100%;
  background: var(--surface-2);
  border-radius: 12px;
  padding: 10px 12px 12px;
  box-sizing: border-box;
}

.metric-box .form-label {
  margin: 0 0 10px;
}

.metric-box .rpe-hint {
  margin-top: 8px;
  padding-left: 0;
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

.block-actions .chip {
  flex: 1;
  justify-content: center;
}

.block-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.field-row {
  margin-top: 2px;
}

.field-row .form-label {
  margin-top: 14px;
}
</style>
