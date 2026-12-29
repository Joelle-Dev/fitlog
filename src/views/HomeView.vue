<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import HomeCalendar from '../components/HomeCalendar.vue';
import { useSessions } from '../composables/useSessions.js';
import { useExercises } from '../composables/useExercises.js';
import { logoSrc, logoBodySrc, logoArmSrc } from '../utils/assets.js';

const router = useRouter();
const { sessions, ensure } = useSessions();
const { exercises, ensure: ensureExercises } = useExercises();
const ready = ref(false);
const logoPreview = ref(false);
const logoUrl = logoSrc();
const logoBodyUrl = logoBodySrc();
const logoArmUrl = logoArmSrc();
const logoSpin = ref(false);
const logoEgg = ref(false);
const logoTilt = ref({ x: 0, y: 0 });
const logoShift = ref({ x: 0, y: 0 });
let spinTimer = null;
let previewTimer = null;
let eggTimer = null;
let clickCount = 0;
let lastClickAt = 0;

const logoTiltStyle = computed(() => ({
  transform: `perspective(260px) rotateX(${logoTilt.value.x}deg) rotateY(${logoTilt.value.y}deg) translate(${logoShift.value.x}px, ${logoShift.value.y}px)`
}));

function onLogoMove(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  const px = (event.clientX - rect.left) / rect.width - 0.5;
  const py = (event.clientY - rect.top) / rect.height - 0.5;
  logoTilt.value = { x: Number((-py * 16).toFixed(2)), y: Number((px * 22).toFixed(2)) };
  logoShift.value = { x: Number((px * 4).toFixed(2)), y: Number((py * 3).toFixed(2)) };
}

function resetLogoTilt() {
  logoTilt.value = { x: 0, y: 0 };
  logoShift.value = { x: 0, y: 0 };
}

function triggerLogoEgg() {
  logoEgg.value = true;
  clearTimeout(eggTimer);
  eggTimer = setTimeout(() => {
    logoEgg.value = false;
  }, 1700);
}

function onLogoClick() {
  const now = Date.now();
  clickCount = now - lastClickAt < 900 ? clickCount + 1 : 1;
  lastClickAt = now;

  clearTimeout(previewTimer);
  clearTimeout(spinTimer);
  logoSpin.value = false;
  requestAnimationFrame(() => {
    logoSpin.value = true;
  });
  spinTimer = setTimeout(() => {
    logoSpin.value = false;
  }, 620);

  if (clickCount >= 5) {
    clickCount = 0;
    triggerLogoEgg();
    return;
  }
  previewTimer = setTimeout(() => {
    logoPreview.value = true;
  }, 460);
}

onBeforeUnmount(() => {
  clearTimeout(spinTimer);
  clearTimeout(previewTimer);
  clearTimeout(eggTimer);
});

const QUICK = [
  { to: '/plans', label: '训练计划', icon: 'bookmark-o', color: '#e8935a' },
  { to: '/library', label: '动作库', icon: 'apps-o', color: '#7ba7c7' },
  { to: '/chart', label: '训练分析', icon: 'chart-trending-o', color: '#e3a857' },
  { to: '/nutrition', label: '饮食计算', icon: 'balance-o', color: '#dd8574' }
];

onMounted(async () => {
  await Promise.all([ensure(), ensureExercises()]);
  ready.value = true;
});

const exerciseMuscles = computed(() =>
  Object.fromEntries(exercises.map((exercise) => [exercise.id, exercise.muscle]))
);
</script>

<template>
  <div class="page">
    <header class="home-head">
      <div class="home-brand">
        <div class="home-logo-wrap">
          <button
            class="home-logo-badge"
            :class="{ 'is-egg': logoEgg }"
            type="button"
            aria-label="放大查看 FITLOG"
            :style="logoTiltStyle"
            @pointermove="onLogoMove"
            @pointerleave="resetLogoTilt"
            @pointercancel="resetLogoTilt"
            @pointerup="resetLogoTilt"
            @click="onLogoClick"
          >
            <span class="home-logo-jelly" :class="{ 'is-spinning': logoSpin }">
              <img class="home-logo" :src="logoUrl" alt="fitlog" />
            </span>
            <span class="logo-shine" aria-hidden="true"></span>
          </button>
          <transition name="egg-pop">
            <span v-if="logoEgg" class="logo-egg-tip" role="status">果冻转晕啦～</span>
          </transition>
          <span v-if="logoEgg" class="logo-burst" aria-hidden="true">
            <i v-for="n in 8" :key="n" :style="{ '--i': n }"></i>
          </span>
        </div>
        <div class="home-brand-text">
          <span class="home-logo-text">FITLOG</span>
          <span class="home-logo-sub">果冻陪你记录</span>
        </div>
      </div>
      <button class="home-icon-btn" type="button" aria-label="设置" @click="router.push('/settings')">
        <van-icon name="setting-o" />
      </button>
    </header>

    <div class="page-body">
      <HomeCalendar v-if="ready" :sessions="sessions" :exercise-muscles="exerciseMuscles" />

      <div class="section-title">快捷入口</div>
      <div class="quick-grid">
        <button
          v-for="item in QUICK"
          :key="item.to"
          class="quick-item"
          type="button"
          @click="router.push(item.to)"
        >
          <span class="quick-icon" :style="{ color: item.color, background: `${item.color}1f` }">
            <van-icon :name="item.icon" />
          </span>
          <span class="quick-label">{{ item.label }}</span>
        </button>
      </div>
    </div>

    <transition name="logo-pop">
      <div
        v-if="logoPreview"
        class="logo-preview"
        role="dialog"
        aria-modal="true"
        aria-label="FITLOG 大图"
        @click="logoPreview = false"
      >
        <div class="logo-preview-card" @click.stop>
          <div class="logo-preview-stage">
            <img class="logo-preview-input" :src="logoBodyUrl" alt="fitlog" />
            <img class="logo-preview-arm" :src="logoArmUrl" alt="" aria-hidden="true" />
          </div>
          <button class="logo-preview-close" type="button" aria-label="关闭" @click="logoPreview = false">
            <van-icon name="cross" />
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.home-head {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(10px + env(safe-area-inset-top)) var(--pad-x) 10px;
  background: var(--nav-bg);
  border-bottom: 1px solid var(--hairline-soft);
}

.home-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.home-logo-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.home-logo-badge {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 6px;
  border: none;
  border-radius: 13px;
  background: var(--brand-cream);
  box-shadow: inset 0 0 0 1px var(--ring), 0 3px 10px rgba(120, 78, 52, 0.06);
  cursor: pointer;
  touch-action: manipulation;
  transform-style: preserve-3d;
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
  will-change: transform;
}

.logo-shine {
  position: absolute;
  inset: 0;
  border-radius: 13px;
  overflow: hidden;
  pointer-events: none;
}

.logo-shine::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -70%;
  width: 42%;
  height: 200%;
  background: linear-gradient(
    100deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.78) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  transform: skewX(-18deg) translateX(-260%);
  animation: logo-shine 4.6s ease-in-out infinite;
}

.home-logo-badge:active {
  box-shadow: inset 0 0 0 1px var(--ring), 0 1px 4px rgba(120, 78, 52, 0.08);
}

.home-logo-jelly {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  animation: logo-jelly 4.6s ease-in-out infinite;
  will-change: transform;
}

.home-logo-jelly.is-spinning {
  animation: logo-spin 0.62s cubic-bezier(0.34, 1.36, 0.64, 1);
}

.home-logo-badge:active .home-logo-jelly {
  animation: none;
  transform: scale(0.86, 1.08);
  transition: transform 0.1s ease;
}

.home-logo-badge.is-egg .home-logo-jelly {
  animation: logo-egg-wobble 0.55s ease-in-out 3;
}

.home-logo {
  display: block;
  height: 29px;
  width: auto;
  pointer-events: none;
  user-select: none;
}

.logo-egg-tip {
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  z-index: 5;
  transform: translateX(-50%);
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--surface);
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
  pointer-events: none;
}

.egg-pop-enter-active,
.egg-pop-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.egg-pop-enter-from,
.egg-pop-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-4px) scale(0.9);
}

.logo-burst {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
}

.logo-burst i {
  position: absolute;
  top: -3px;
  left: -3px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cat-orange, #e8935a);
  animation: logo-burst 0.9s ease-out forwards;
  animation-delay: calc(var(--i) * 12ms);
}

.logo-burst i:nth-child(2n) {
  background: #7fb6a0;
}

.logo-burst i:nth-child(3n) {
  background: #7ba7c7;
}

@keyframes logo-jelly {
  0%,
  58%,
  100% {
    transform: scale(1, 1) rotate(0deg);
  }
  64% {
    transform: scale(1.07, 0.93) rotate(-3deg);
  }
  70% {
    transform: scale(0.95, 1.06) rotate(2.5deg);
  }
  76% {
    transform: scale(1.03, 0.98) rotate(-1deg);
  }
  82% {
    transform: scale(0.99, 1.01) rotate(0deg);
  }
}

@keyframes logo-spin {
  0% {
    transform: scale(1) rotate(0deg);
  }
  35% {
    transform: scale(1.12, 0.9) rotate(160deg);
  }
  70% {
    transform: scale(0.94, 1.08) rotate(330deg);
  }
  100% {
    transform: scale(1) rotate(360deg);
  }
}

@keyframes logo-shine {
  0%,
  72% {
    transform: skewX(-18deg) translateX(-260%);
  }
  100% {
    transform: skewX(-18deg) translateX(620%);
  }
}

@keyframes logo-egg-wobble {
  0%,
  100% {
    transform: rotate(0deg) scale(1);
  }
  25% {
    transform: rotate(-14deg) scale(1.06);
  }
  75% {
    transform: rotate(14deg) scale(1.06);
  }
}

@keyframes logo-burst {
  0% {
    opacity: 1;
    transform: rotate(calc(var(--i) * 45deg)) translateY(0) scale(0.6);
  }
  100% {
    opacity: 0;
    transform: rotate(calc(var(--i) * 45deg)) translateY(-30px) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .logo-shine::before,
  .home-logo-jelly,
  .home-logo-badge.is-egg .home-logo-jelly,
  .logo-burst i,
  .logo-preview-arm {
    animation: none;
  }
}

.home-brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.home-logo-text {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: var(--ink);
  line-height: 1;
  padding-top: 1px;
}

.home-logo-sub {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--sub);
}

.home-icon-btn {
  width: 38px;
  height: 38px;
  border-radius: 13px;
  border: 1px solid var(--hairline);
  background: var(--surface);
  box-shadow: 0 3px 10px rgba(120, 78, 52, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-soft);
  font-size: 18px;
  transition: transform 0.12s ease, background 0.15s ease;
}

.home-icon-btn:active {
  transform: scale(0.95);
  background: var(--surface-2);
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 12px 2px 11px;
  border: 1px solid var(--hairline-soft);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  color: var(--ink);
  min-width: 0;
  transition: transform 0.12s ease, border-color 0.15s ease;
}

.quick-item:active {
  transform: scale(0.96);
}

.quick-icon {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.quick-label {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--ink-soft);
  white-space: nowrap;
}

.logo-preview {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  background: rgba(61, 39, 28, 0.5);
}

.logo-preview-card {
  position: relative;
  width: min(320px, 82vw);
  aspect-ratio: 1 / 1;
  border-radius: 30px;
  background: var(--brand-cream);
  box-shadow: 0 24px 60px rgba(61, 39, 28, 0.32), inset 0 0 0 1px var(--ring);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 30px;
}

.logo-preview-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 512 / 443;
}

.logo-preview-input,
.logo-preview-arm {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
}

.logo-preview-arm {
  transform-origin: 45.9% 53%;
  animation: logo-arm-curl 1.5s cubic-bezier(0.45, 0, 0.55, 1) infinite;
  will-change: transform;
}

@keyframes logo-arm-curl {
  0%,
  100% {
    transform: rotate(0deg);
  }
  40% {
    transform: rotate(-15deg);
  }
  55% {
    transform: rotate(-14deg);
  }
  70% {
    transform: rotate(2deg);
  }
  85% {
    transform: rotate(-2deg);
  }
}

.logo-preview-close {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 34px;
  height: 34px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--wash);
  color: var(--ink-soft);
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.logo-preview-close:active {
  transform: scale(0.94);
  background: var(--wash-strong);
}

.logo-pop-enter-active,
.logo-pop-leave-active {
  transition: opacity 0.2s ease;
}

.logo-pop-enter-active .logo-preview-card,
.logo-pop-leave-active .logo-preview-card {
  transition: transform 0.2s ease;
}

.logo-pop-enter-from,
.logo-pop-leave-to {
  opacity: 0;
}

.logo-pop-enter-from .logo-preview-card,
.logo-pop-leave-to .logo-preview-card {
  transform: scale(0.92);
}
</style>
