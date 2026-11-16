<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    type: string;
    accent: string;
    stacked?: boolean;
  }>(),
  { stacked: false },
);

const bars = [42, 66, 54, 88, 72, 96];

const kind = computed(() => {
  if (props.type === 'bar' && props.stacked) return 'stacked';
  return props.type;
});

const donut = computed(
  () =>
    `conic-gradient(${props.accent} 0 38%, color-mix(in srgb, ${props.accent} 62%, white) 38% 64%, color-mix(in srgb, ${props.accent} 34%, white) 64% 83%, color-mix(in srgb, ${props.accent} 16%, white) 83% 100%)`,
);
</script>

<template>
  <div class="thumb" :class="`thumb--${kind}`" :style="{ '--accent': accent }">
    <template v-if="kind === 'bar'">
      <div class="thumb__bars">
        <span
          v-for="(height, index) in bars"
          :key="index"
          :style="{ height: `${height}%`, opacity: 0.35 + index * 0.1 }"
        />
      </div>
    </template>

    <template v-else-if="kind === 'stacked'">
      <div class="thumb__bars">
        <span v-for="(height, index) in bars" :key="index" class="thumb__stack" :style="{ height: `${height}%` }">
          <i :style="{ flex: 1 + (index % 3), opacity: 0.9 }" />
          <i :style="{ flex: 1.4, opacity: 0.55 }" />
          <i :style="{ flex: 0.8, opacity: 0.26 }" />
        </span>
      </div>
    </template>

    <template v-else-if="kind === 'line'">
      <svg viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="thumb-line-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="accent" stop-opacity="0.32" />
            <stop offset="100%" :stop-color="accent" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d="M4 50 22 38 40 43 58 26 76 31 94 16 116 8 V60 H4 Z" fill="url(#thumb-line-fill)" />
        <path d="M4 50 22 38 40 43 58 26 76 31 94 16 116 8" fill="none" :stroke="accent" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="58" cy="26" r="2.6" :fill="accent" />
        <circle cx="94" cy="16" r="2.6" :fill="accent" />
      </svg>
    </template>

    <template v-else-if="kind === 'doughnut'">
      <div class="thumb__donut" :style="{ background: donut }" />
    </template>

    <template v-else-if="kind === 'pie'">
      <div class="thumb__pie" :style="{ background: donut }" />
    </template>

    <template v-else-if="kind === 'polarArea'">
      <div class="thumb__polar">
        <span v-for="index in 6" :key="index" :style="{ transform: `rotate(${index * 60}deg)` }" />
        <div class="thumb__polar-hole" />
      </div>
    </template>

    <template v-else-if="kind === 'radar'">
      <svg viewBox="0 0 120 64" preserveAspectRatio="none" aria-hidden="true">
        <path d="M60 8 101 38 85 58H35L19 38Z" fill="none" :stroke="accent" stroke-opacity="0.22" stroke-width="1" />
        <path d="M60 20 82 38 74 51H46L38 38Z" fill="none" :stroke="accent" stroke-opacity="0.35" stroke-width="1" />
        <path d="M60 13 94 37 79 54H42L28 37Z" fill="none" :stroke="accent" stroke-width="1.8" />
        <circle cx="60" cy="13" r="2.2" :fill="accent" />
        <circle cx="94" cy="37" r="2.2" :fill="accent" />
        <circle cx="79" cy="54" r="2.2" :fill="accent" />
        <circle cx="42" cy="54" r="2.2" :fill="accent" />
        <circle cx="28" cy="37" r="2.2" :fill="accent" />
      </svg>
    </template>

    <template v-else-if="kind === 'bubble'">
      <div class="thumb__bubbles">
        <span v-for="(size, index) in [26, 40, 18, 32, 22]" :key="index" :style="{ width: `${size}px`, height: `${size}px`, opacity: 0.24 + index * 0.13 }" />
      </div>
    </template>

    <template v-else>
      <div class="thumb__scatter">
        <span
          v-for="(point, index) in [
            { left: '18%', top: '62%' },
            { left: '34%', top: '36%' },
            { left: '48%', top: '55%' },
            { left: '64%', top: '22%' },
            { left: '78%', top: '44%' },
            { left: '88%', top: '18%' },
          ]"
          :key="index"
          :style="{ left: point.left, top: point.top, opacity: 0.4 + index * 0.1 }"
        />
      </div>
    </template>

    <span class="thumb__grid" aria-hidden="true" />
  </div>
</template>

<style scoped>
.thumb {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 88px;
  padding: 12px 16px;
  overflow: hidden;
  border-radius: 11px;
  background: var(--cs-surface-2);
}

.thumb__grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, var(--cs-border) 1px, transparent 1px),
    linear-gradient(to bottom, var(--cs-border) 1px, transparent 1px);
  background-size: 24px 24px;
  opacity: 0.35;
  pointer-events: none;
}

.thumb__bars {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 100%;
}

.thumb__bars > span {
  width: 10px;
  min-height: 8px;
  border-radius: 3px 3px 1px 1px;
  background: var(--accent);
}

.thumb__stack {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.thumb__stack i {
  display: block;
  width: 100%;
  border-radius: 2px;
  background: var(--accent);
}

.thumb--line svg,
.thumb--radar svg {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.thumb__donut,
.thumb__pie {
  position: relative;
  z-index: 1;
  width: 60px;
  height: 60px;
  margin: auto;
  border-radius: 50%;
}

.thumb__donut::after {
  content: '';
  position: absolute;
  inset: 15px;
  border-radius: 50%;
  background: var(--cs-surface-2);
}

.thumb__polar {
  position: relative;
  z-index: 1;
  width: 62px;
  height: 62px;
  margin: auto;
  overflow: hidden;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent);
}

.thumb__polar span {
  position: absolute;
  inset: 31px 50% 50% 0;
  transform-origin: 100% 0;
  background: color-mix(in srgb, var(--accent) 26%, transparent);
  border-right: 1px solid var(--cs-surface-2);
}

.thumb__polar-hole {
  position: absolute;
  inset: 22px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--accent) 18%, var(--cs-surface-2));
}

.thumb__bubbles,
.thumb__scatter {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 100%;
  height: 100%;
}

.thumb__bubbles span {
  border-radius: 50%;
  background: var(--accent);
}

.thumb__scatter span {
  position: absolute;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--accent);
  transform: translate(-50%, -50%);
}
</style>
