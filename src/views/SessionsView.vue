<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import SessionCard from '../components/SessionCard.vue';
import SessionDetailView from './SessionDetailView.vue';
import EmptyState from '../components/EmptyState.vue';
import { useSessions } from '../composables/useSessions.js';
import { groupByMonth } from '../utils/months.js';
import { dateKey } from '../utils/calendar.js';
import { formatCompact } from '../utils/format.js';
import { sessionVolume, formatVolume } from '../utils/volume.js';

const router = useRouter();
const { sessions, ensure } = useSessions();
const ready = ref(false);
const detailShow = ref(false);
const detailId = ref('');

function openDetail(session) {
  detailId.value = session.id;
  detailShow.value = true;
}

function repeatSession(session) {
  router.push({ path: '/record', query: { copyId: session.id } });
}

onMounted(async () => {
  await ensure();
  ready.value = true;
});

const groups = computed(() => groupByMonth([...sessions], (session) => session.startedAt));
const totalVolume = computed(() =>
  formatCompact(sessions.reduce((sum, session) => sum + sessionVolume(session), 0))
);
const trainingDays = computed(() => new Set(sessions.map((session) => dateKey(session.startedAt))).size);

function groupVolume(items) {
  return formatVolume(items.reduce((sum, session) => sum + sessionVolume(session), 0));
}
</script>

<template>
  <div class="page">
    <van-nav-bar title="课程记录" fixed placeholder safe-area-inset-top>
      <template #right>
        <button class="nav-add" type="button" aria-label="记一节课" @click="router.push('/record')">
          <van-icon name="plus" />
          <span>记一节课</span>
        </button>
      </template>
    </van-nav-bar>

    <div class="page-body">
      <template v-if="ready">
        <div v-if="groups.length" class="card card--quiet overview">
          <div class="ov-item">
            <b>{{ sessions.length }}</b>
            <span>次训练</span>
          </div>
          <div class="ov-item">
            <b>{{ trainingDays }}</b>
            <span>训练天数</span>
          </div>
          <div class="ov-item">
            <b>{{ totalVolume }}</b>
            <span>容量 kg</span>
          </div>
        </div>

        <template v-if="groups.length">
          <section v-for="group in groups" :key="group.key">
            <div class="section-title">
              <span class="group-label">
                {{ group.label }}
                <span class="count-pill">{{ group.items.length }} 次</span>
              </span>
              <span class="hint">容量 {{ groupVolume(group.items) }} kg</span>
            </div>
            <div v-for="session in group.items" :key="session.id" class="session-item">
              <div class="session-wrap" @click="openDetail(session)">
                <SessionCard :session="session" />
              </div>
              <button class="repeat-link" type="button" @click="repeatSession(session)">
                <van-icon name="replay" />
                按照这节课再练一次
              </button>
            </div>
          </section>
        </template>

        <EmptyState v-else cat text="还没有课程记录，果冻等你开张">
          <van-button size="small" round type="primary" @click="router.push('/record')">记一节课</van-button>
        </EmptyState>
      </template>
    </div>

    <!-- 课程详情：下滑弹层查看，列表保持原样 -->
    <van-popup
      v-model:show="detailShow"
      position="bottom"
      round
      safe-area-inset-bottom
    >
      <div class="session-sheet sheet-body" v-swipe-close="() => (detailShow = false)">
        <div class="sheet-handle"></div>
        <SessionDetailView
          v-if="detailShow && detailId"
          :key="detailId"
          :session-id="detailId"
          embedded
          @close="detailShow = false"
        />
      </div>
    </van-popup>
  </div>
</template>

<style scoped>

.overview {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 14px 4px;
  margin-bottom: 6px;
}

.ov-item {
  position: relative;
  text-align: center;
  min-width: 0;
}

.ov-item + .ov-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 5px;
  bottom: 5px;
  width: 1px;
  background: var(--line);
}

.ov-item b {
  display: block;
  font-size: 17px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ov-item:first-child b {
  color: var(--accent-strong);
}

.ov-item span {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  color: var(--sub);
}

.group-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.session-item {
  margin-bottom: 2px;
}

.session-wrap {
  cursor: pointer;
  transition: transform 0.12s ease;
}

.session-wrap:active {
  transform: scale(0.985);
}

.repeat-link {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  margin: 5px 2px 8px auto;
  padding: 4px 6px;
  border: none;
  background: none;
  color: var(--accent-strong);
  font-size: 11.5px;
  font-weight: 700;
}

.repeat-link .van-icon {
  font-size: 13px;
}

.repeat-link:active {
  opacity: 0.6;
}
</style>
