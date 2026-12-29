<script setup>
import { computed, useId } from 'vue';

const props = defineProps({
  mood: { type: String, default: 'happy' }, // happy | cheer | sleep | curious
  variant: { type: String, default: 'full' }, // full | face
  size: { type: Number, default: 72 },
  animate: { type: Boolean, default: false }
});

const uid = useId();
const bodyFill = `url(#${uid}-fur)`;
const svgClass = computed(() => [
  'cat-mascot',
  `cat-mascot--${props.mood}`,
  { 'cat-mascot--animate': props.animate }
]);
</script>

<template>
  <svg
    :class="svgClass"
    :width="size"
    :height="size"
    viewBox="0 0 120 120"
    role="img"
    :aria-label="`果冻（${mood === 'sleep' ? '睡觉的' : mood === 'cheer' ? '加油的' : '开心的'}小猫）`"
  >
    <defs>
      <linearGradient :id="`${uid}-fur`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f9c58f" />
        <stop offset="1" stop-color="#ef9a5c" />
      </linearGradient>
    </defs>

    <!-- 尾巴与身体 -->
    <g v-if="variant !== 'face'">
      <path
        d="M84 98c16 4 28-6 26-20-1-8-9-12-14-8-5 4-2 11 4 10"
        fill="none"
        stroke="#ef9a5c"
        stroke-width="10"
        stroke-linecap="round"
      />
      <ellipse cx="60" cy="94" rx="25" ry="20" fill="#ef9a5c" />
      <ellipse cx="60" cy="97" rx="14" ry="12" fill="#fff3e2" />
    </g>

    <!-- 耳朵 -->
    <path d="M30 46 23 15q-1-4 3-2l22 14" :fill="bodyFill" stroke="#e88b4e" stroke-width="2" stroke-linejoin="round" />
    <path d="M90 46l7-31q1-4-3-2L72 27" :fill="bodyFill" stroke="#e88b4e" stroke-width="2" stroke-linejoin="round" />
    <path d="M31 38l-4-17 15 10z" fill="#f7b3a0" />
    <path d="M89 38l4-17-15 10z" fill="#f7b3a0" />

    <!-- 头 -->
    <rect x="21" y="27" width="78" height="66" rx="30" :fill="bodyFill" stroke="#e88b4e" stroke-width="2" />
    <path d="M50 32q3 5 2 10M63 32q-2 6 0 10M72 33q-1 5 1 9" fill="none" stroke="#e88b4e" stroke-width="3" stroke-linecap="round" opacity=".45" />

    <!-- 脸颊 -->
    <ellipse cx="38" cy="69" rx="7" ry="4.5" fill="#f6a08e" opacity=".75" />
    <ellipse cx="82" cy="69" rx="7" ry="4.5" fill="#f6a08e" opacity=".75" />
    <ellipse cx="60" cy="73" rx="20" ry="13" fill="#fff3e2" opacity=".95" />

    <!-- 眼睛 -->
    <g v-if="mood === 'sleep'" stroke="#5c3a2a" stroke-width="3.2" stroke-linecap="round" fill="none">
      <path d="M41 58q6 5 12 0" />
      <path d="M67 58q6 5 12 0" />
      <path d="M97 20h7l-7 7h7" stroke="#d9783f" stroke-width="2.4" stroke-linejoin="round" />
      <path d="M106 31h5l-5 5h5" stroke="#d9783f" stroke-width="2" stroke-linejoin="round" />
    </g>
    <g v-else-if="mood === 'curious'" stroke="#5c3a2a" stroke-width="3.2" stroke-linecap="round" fill="none">
      <circle cx="47" cy="57" r="4.2" fill="#5c3a2a" stroke="none" />
      <path d="M67 57q6 5 12 0" />
    </g>
    <g v-else stroke="#5c3a2a" stroke-width="3.2" stroke-linecap="round" fill="none">
      <path d="M41 56q6 7 12 0" />
      <path d="M67 56q6 7 12 0" />
    </g>

    <!-- 鼻子与嘴 -->
    <path d="M56 65q4-3 8 0l-4 4z" fill="#d97b6a" />
    <path v-if="mood === 'cheer'" d="M53 72q7 9 14 0z" fill="#5c3a2a" />
    <path v-if="mood === 'cheer'" d="M57 76q3 3 6 0" fill="none" stroke="#f6a08e" stroke-width="2.2" stroke-linecap="round" />
    <path d="M60 69v4m0 0q-4 4-8 1m8-1q4 4 8 1" fill="none" stroke="#5c3a2a" stroke-width="2.4" stroke-linecap="round" />

    <!-- 胡须 -->
    <g stroke="#e88b4e" stroke-width="2" stroke-linecap="round" opacity=".9">
      <path d="M30 63l11 2M29 71l11-1" />
      <path d="M90 63l-11 2M91 71l-11-1" />
    </g>

    <!-- 加油小爪 -->
    <g v-if="mood === 'cheer'">
      <circle cx="97" cy="39" r="10" fill="#fff3e2" stroke="#e88b4e" stroke-width="2" />
      <circle cx="93.5" cy="35" r="2.2" fill="#f6a08e" />
      <circle cx="100.5" cy="35" r="2.2" fill="#f6a08e" />
      <circle cx="97" cy="42" r="3" fill="#f6a08e" />
    </g>
  </svg>
</template>

<style scoped>
.cat-mascot {
  display: block;
  flex: none;
  overflow: visible;
}

.cat-mascot--curious {
  transform: rotate(-5deg);
}

.cat-mascot--animate {
  animation: cat-bob 3.4s ease-in-out infinite;
}

@keyframes cat-bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-3px);
  }
}

.cat-mascot--curious.cat-mascot--animate {
  animation: cat-bob-tilt 3.4s ease-in-out infinite;
}

@keyframes cat-bob-tilt {
  0%,
  100% {
    transform: rotate(-5deg) translateY(0);
  }
  50% {
    transform: rotate(-5deg) translateY(-3px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cat-mascot--animate {
    animation: none;
  }
}
</style>
