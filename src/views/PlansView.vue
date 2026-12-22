<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast, showConfirmDialog } from 'vant';
import EmptyState from '../components/EmptyState.vue';
import { usePlans } from '../composables/usePlans.js';
import { useSessions } from '../composables/useSessions.js';
import { planVolume } from '../utils/progression.js';
import { formatVolume } from '../utils/volume.js';
import { formatDateTime } from '../utils/format.js';

const router = useRouter();
const { plans, ensure, remove, createFromSession } = usePlans();
const { sessions, ensure: ensureSessions } = useSessions();

const ready = ref(false);
const fromSessionShow = ref(false);

onMounted(async () => {
  await Promise.all([ensure(), ensureSessions()]);
  ready.value = true;
});

const recentSessions = computed(() => sessions.slice(0, 8));

function blockPreview(plan) {
  const names = (plan.blocks || []).slice(0, 3).map((block) => block.name || '未命名');
  const more = (plan.blocks || []).length > 3 ? ' …' : '';
  return names.join(' · ') + more;
}

function startWorkout(plan) {
  router.push({ path: '/record', query: { planId: plan.id } });
}

function onEdit(plan) {
  router.push(`/plans/${plan.id}`);
}

function onDelete(plan) {
  showConfirmDialog({
    title: `删除「${plan.name}」？`,
    confirmButtonText: '删除',
    confirmButtonColor: '#e5484d'
  })
    .then(async () => {
      await remove(plan.id);
      showToast('计划已删除');
    })
    .catch(() => {});
}

async function onFromSession(session) {
  try {
    const plan = await createFromSession(session);
    fromSessionShow.value = false;
    showToast(`已生成模板「${plan.name}」`);
    router.push(`/plans/${plan.id}`);
  } catch (err) {
    showToast(err.message || '生成失败');
  }
}
</script>

<template>
  <div class="page page--detail">
    <van-nav-bar title="训练计划" left-text="返回" left-arrow fixed placeholder safe-area-inset-top @click-left="router.back()">
      <template #right>
        <button class="nav-add" type="button" aria-label="新建计划" @click="router.push('/plans/new')">
          <van-icon name="plus" />
          <span>新建计划</span>
        </button>
      </template>
    </van-nav-bar>

    <div class="page-body">
      <template v-if="ready && plans.length">
        <div v-for="plan in plans" :key="plan.id" class="card plan-card">
          <div class="plan-top" @click="onEdit(plan)">
            <div class="plan-main">
              <div class="plan-name">{{ plan.name }}</div>
              <div class="plan-blocks">{{ blockPreview(plan) }}</div>
            </div>
            <span v-if="plan.split" class="kind-badge plan-split">{{ plan.split }}</span>
          </div>
          <div class="plan-meta">
            <span><b>{{ plan.blocks.length }}</b> 个动作</span>
            <span>目标容量 <b>{{ formatVolume(planVolume(plan)) }}</b> kg</span>
          </div>
          <div class="plan-actions">
            <van-button size="small" round type="primary" class="go-btn" @click="startWorkout(plan)">
              <van-icon name="play-circle-o" /> 开始训练
            </van-button>
            <van-button size="small" round plain class="act-btn" @click="onEdit(plan)">编辑</van-button>
            <van-button size="small" round plain type="danger" class="act-btn" @click="onDelete(plan)">删除</van-button>
          </div>
        </div>

        <div class="section-title">更多</div>
        <button class="dashed-btn" type="button" @click="fromSessionShow = true">
          <van-icon name="description-o" /> 从历史课程生成模板
        </button>
      </template>

      <EmptyState v-else-if="ready" emoji="🗺" text="还没有训练计划，从练过的课一键生成">
        <van-button size="small" round type="primary" @click="fromSessionShow = true">从课程生成</van-button>
      </EmptyState>
    </div>

    <van-action-sheet v-model:show="fromSessionShow" title="选一节课生成模板">
      <div class="sheet-list">
        <button
          v-for="session in recentSessions"
          :key="session.id"
          class="sheet-item"
          type="button"
          @click="onFromSession(session)"
        >
          <span class="sheet-item-main">{{ formatDateTime(session.startedAt) }}</span>
          <span class="sheet-item-meta">{{ session.blocks.length }} 个动作</span>
        </button>
        <div v-if="!recentSessions.length" class="empty-wrap">还没有课程记录</div>
      </div>
    </van-action-sheet>
  </div>
</template>

<style scoped>
.nav-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 32px;
  padding: 0 11px 0 8px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #a9e85f 0%, #89d73a 100%);
  color: var(--accent-ink);
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 6px 14px rgba(95, 165, 20, 0.2);
}

.nav-add .van-icon {
  font-size: 14px;
  font-weight: 800;
}

.plan-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
}

.plan-main {
  min-width: 0;
}

.plan-name {
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.35;
}

.plan-blocks {
  margin-top: 5px;
  font-size: 12.5px;
  color: var(--sub);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.plan-split {
  flex: none;
}

.plan-meta {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 10px;
  font-size: 12px;
  color: var(--sub);
}

.plan-meta b {
  color: var(--ink);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.plan-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
}

.plan-actions .van-button {
  height: 36px;
}

.plan-actions .go-btn {
  flex: 1;
}

.plan-actions .act-btn {
  flex: 0 0 64px;
  padding: 0 10px;
}

.dashed-btn {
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

.dashed-btn:active {
  background: var(--surface);
}

.dashed-btn .van-icon {
  color: var(--accent-strong);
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
</style>
