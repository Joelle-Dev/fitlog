<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { showToast } from 'vant';
import { haptic } from '../utils/haptics.js';

const active = ref(false);
const paused = ref(false);
const totalSec = ref(60);
const remainingMs = ref(0);
let endAt = 0;
let timer = null;
let audioCtx = null;

// iOS 不支持 navigator.vibrate，用提示音兜底（在点击开始时解锁音频权限）
function unlockAudio() {
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor && !audioCtx) audioCtx = new Ctor();
    if (audioCtx?.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch {
    audioCtx = null;
  }
}

function playFinishSound() {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    [0, 0.22, 0.44].forEach((offset) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.25, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.16);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
  } catch {
    /* 忽略音频播放失败 */
  }
}

const display = computed(() => {
  const total = Math.max(0, Math.ceil(remainingMs.value / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
});

const progress = computed(() =>
  totalSec.value ? Math.min(1, Math.max(0, remainingMs.value / (totalSec.value * 1000))) : 0
);

function clearTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function finish() {
  clearTimer();
  active.value = false;
  paused.value = false;
  playFinishSound();
  haptic([180, 80, 180]);
  showToast('休息结束，开始下一组');
}

function tick() {
  remainingMs.value = Math.max(0, endAt - Date.now());
  if (remainingMs.value <= 0) finish();
}

function start(seconds = 60) {
  unlockAudio();
  const sec = Math.max(10, Math.round(Number(seconds) || 60));
  totalSec.value = sec;
  remainingMs.value = sec * 1000;
  endAt = Date.now() + sec * 1000;
  paused.value = false;
  active.value = true;
  clearTimer();
  timer = setInterval(tick, 250);
}

function togglePause() {
  if (!active.value) return;
  if (paused.value) {
    endAt = Date.now() + remainingMs.value;
    paused.value = false;
    clearTimer();
    timer = setInterval(tick, 250);
  } else {
    remainingMs.value = Math.max(0, endAt - Date.now());
    paused.value = true;
    clearTimer();
  }
}

function add(seconds) {
  if (!active.value) return;
  totalSec.value += seconds;
  if (paused.value) {
    remainingMs.value += seconds * 1000;
    return;
  }
  endAt += seconds * 1000;
  remainingMs.value = Math.max(0, endAt - Date.now());
}

function stop() {
  clearTimer();
  active.value = false;
  paused.value = false;
}

function onVisibilityChange() {
  if (!document.hidden && active.value && !paused.value) tick();
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange);
});

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange);
  clearTimer();
  try {
    audioCtx?.close?.().catch?.(() => {});
  } catch {
    /* 忽略 */
  }
  audioCtx = null;
});

defineExpose({ start, stop });
</script>

<template>
  <transition name="rest">
    <div v-if="active" class="rest-timer" role="timer" aria-label="组间休息计时">
      <div class="rest-progress" :style="{ transform: `scaleX(${progress})` }"></div>
      <div class="rest-main">
        <span class="rest-label"><van-icon name="clock-o" /> 组间休息</span>
        <b class="rest-time">{{ display }}</b>
      </div>
      <div class="rest-actions">
        <button type="button" class="rest-chip" @click="add(30)">+30s</button>
        <button type="button" class="rest-chip" @click="togglePause">{{ paused ? '继续' : '暂停' }}</button>
        <button type="button" class="rest-chip rest-chip--stop" aria-label="结束休息" @click="stop">
          <van-icon name="cross" />
        </button>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.rest-timer {
  position: fixed;
  left: 12px;
  right: 12px;
  bottom: calc(84px + env(safe-area-inset-bottom));
  z-index: 35;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 12px 11px 14px;
  border-radius: 20px;
  background: linear-gradient(135deg, #7a4a31 0%, #a8674a 100%);
  color: #fff1e6;
  box-shadow: 0 14px 30px rgba(120, 78, 52, 0.28);
  overflow: hidden;
}

[data-theme='dark'] .rest-timer {
  background: var(--surface-2);
}

.rest-progress {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  background: rgba(255, 225, 190, 0.22);
  pointer-events: none;
  transition: transform 0.25s linear;
}

.rest-main,
.rest-actions {
  position: relative;
  z-index: 1;
}

.rest-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rest-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  font-weight: 600;
  opacity: 0.75;
  white-space: nowrap;
}

.rest-time {
  font-size: 22px;
  font-weight: 800;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}

.rest-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.rest-chip {
  border: none;
  border-radius: 999px;
  padding: 6px 9px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff1e6;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}

.rest-chip:active {
  background: rgba(255, 255, 255, 0.22);
}

.rest-chip--stop {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
}

[data-theme='dark'] .rest-chip {
  background: var(--surface);
  color: var(--ink);
}

.rest-enter-active,
.rest-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.rest-enter-from,
.rest-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
