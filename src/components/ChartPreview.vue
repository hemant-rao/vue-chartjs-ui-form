<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Chart } from '../lib/chartjs';
import {
  Bar,
  Bubble,
  Doughnut,
  Line,
  Pie,
  PolarArea,
  Radar,
  Scatter,
} from 'vue-chartjs';
import {
  Download,
  Keyboard,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
} from '@lucide/vue';
import type { ChartConfig, ChartKind } from '../types/chart';
import {
  CHART_TYPE_MAP,
  DEFAULT_CHART_HEIGHT,
  POINT_TYPES,
} from '../lib/constants';
import { combinationAxisMode } from '../lib/combinations';
import {
  downloadCanvasPng,
  sanitizeFilename,
} from '../lib/utils';
import { notify } from '../lib/toast';

const props = withDefaults(
  defineProps<{
    config: ChartConfig;
    kind: ChartKind;
    height?: number;
  }>(),
  { height: DEFAULT_CHART_HEIGHT },
);

const emit = defineEmits<{ (event: 'ready', chart: Chart): void }>();

const chartRef = ref<any>(null);
const wrapRef = ref<HTMLDivElement | null>(null);
const fullscreenRef = ref<HTMLDivElement | null>(null);
const isFullscreen = ref(false);
let previousBodyOverflow = '';
let bodyOverflowLocked = false;

const componentMap: Record<string, any> = {
  bar: Bar,
  line: Line,
  doughnut: Doughnut,
  pie: Pie,
  polarArea: PolarArea,
  radar: Radar,
  bubble: Bubble,
  scatter: Scatter,
};

const chartComponent = computed(() => componentMap[props.config.type] ?? Bar);
const meta = computed(() => CHART_TYPE_MAP[props.kind]);
const pointMode = computed(
  () =>
    POINT_TYPES.has(props.config.type) ||
    (props.kind === 'mixed' &&
      combinationAxisMode(props.config.data, String(props.config.type)) === 'linear'),
);

const chartData = computed(() => props.config.data as any);
const chartOptions = computed(() => props.config.options as any);

const hasData = computed(() => {
  const { datasets, labels } = props.config.data;
  if (!datasets.length || !datasets.some((dataset) => dataset.data.length)) return false;
  if (pointMode.value) return true;
  return labels.length > 0;
});

const description = computed(() => {
  const title = props.config.options?.plugins?.title?.text;
  const datasetCount = props.config.data.datasets.length;
  return `${meta.value.label} chart${title ? ` showing ${title}` : ''} with ${datasetCount} dataset${datasetCount === 1 ? '' : 's'}.`;
});

const emptyTitle = computed(() =>
  pointMode.value ? 'No data points yet' : 'Nothing to plot yet',
);

const emptyHint = computed(() =>
  pointMode.value
    ? 'Add a point to your dataset to see the chart come to life.'
    : 'Add labels and a dataset from the Data tab to see the chart come to life.',
);

function getChartInstance(): Chart | null {
  const exposed = chartRef.value;
  if (exposed?.chart instanceof Chart) return exposed.chart;
  if (exposed?.chartInstance instanceof Chart) return exposed.chartInstance;
  const canvas = wrapRef.value?.querySelector('canvas');
  if (canvas) return Chart.getChart(canvas) ?? null;
  return null;
}

function emitReady() {
  const chart = getChartInstance();
  if (chart) emit('ready', chart);
}

function replay() {
  const chart = getChartInstance();
  if (!chart) return;
  chart.reset();
  chart.update();
}

async function download() {
  const chart = getChartInstance();
  if (!chart?.canvas) {
    notify('The chart is not ready to export yet', 'error');
    return;
  }
  const title = String(props.config.options?.plugins?.title?.text ?? props.kind);
  const filename = `${sanitizeFilename(title)}.png`;
  try {
    await downloadCanvasPng(chart.canvas, filename, '#ffffff');
    notify(`Exported ${filename}`);
  } catch {
    notify('Could not export the chart image', 'error');
  }
}

function toggleFullscreen() {
  isFullscreen.value = !isFullscreen.value;
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isFullscreen.value) {
    isFullscreen.value = false;
  }
}

watch(isFullscreen, (value) => {
  if (typeof document === 'undefined') return;
  if (value) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    bodyOverflowLocked = true;
    nextTick(() => fullscreenRef.value?.focus());
    getChartInstance()?.resize();
  } else {
    if (bodyOverflowLocked) {
      document.body.style.overflow = previousBodyOverflow;
      bodyOverflowLocked = false;
    }
    getChartInstance()?.resize();
  }
});

watch(
  () => [props.config.type, props.config.data, props.config.options],
  () => nextTick(emitReady),
  { deep: true },
);

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
  window.requestAnimationFrame(() => emitReady());
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  // Only undo the lock this component created; unmounting a preview that was
  // never fullscreen must not unlock a modal or another overlay.
  if (bodyOverflowLocked && typeof document !== 'undefined') {
    document.body.style.overflow = previousBodyOverflow;
    bodyOverflowLocked = false;
  }
});

defineExpose({ download, replay, getChartInstance, toggleFullscreen });
</script>

<template>
  <div
    ref="fullscreenRef"
    class="preview"
    :class="{ 'is-fullscreen': isFullscreen }"
    tabindex="-1"
    data-testid="chart-preview"
  >
    <header class="preview__head">
      <div class="preview__identity">
        <span class="preview__live"><span class="cs-live-dot" /> Live preview</span>
        <span class="preview__type">{{ meta.label }}</span>
      </div>
      <div class="preview__actions">
        <button
          type="button"
          class="cs-icon-btn"
          title="Replay animation"
          aria-label="Replay animation"
          data-testid="preview-replay"
          @click="replay"
        >
          <RotateCcw />
        </button>
        <button
          type="button"
          class="cs-icon-btn"
          title="Download PNG"
          aria-label="Download chart as PNG"
          data-testid="preview-download"
          @click="download"
        >
          <Download />
        </button>
        <button
          type="button"
          class="cs-icon-btn"
          :title="isFullscreen ? 'Exit fullscreen' : 'Fullscreen'"
          :aria-label="isFullscreen ? 'Exit fullscreen' : 'Fullscreen preview'"
          data-testid="preview-fullscreen"
          @click="toggleFullscreen"
        >
          <Minimize2 v-if="isFullscreen" />
          <Maximize2 v-else />
        </button>
      </div>
    </header>

    <div
      ref="wrapRef"
      class="preview__canvas"
      :style="{ height: isFullscreen ? 'calc(100vh - 138px)' : `${height}px` }"
      data-testid="chart-wrap"
      role="img"
      :aria-label="description"
    >
      <component
        :is="chartComponent"
        v-if="hasData"
        ref="chartRef"
        :data="chartData"
        :options="chartOptions"
      />
      <div v-else class="preview__empty" data-testid="chart-empty">
        <span class="preview__empty-icon"><Sparkles :size="24" /></span>
        <h3>{{ emptyTitle }}</h3>
        <p>{{ emptyHint }}</p>
      </div>
    </div>

    <footer class="preview__foot">
      <span>{{ config.data.labels.length }} labels</span>
      <span class="preview__dot" />
      <span>{{ config.data.datasets.length }} datasets</span>
      <span class="preview__dot" />
      <span class="preview__hint">
        <Keyboard :size="12" />
        <span class="cs-kbd">Ctrl</span><span class="cs-kbd">Z</span> to undo
      </span>
    </footer>
  </div>
</template>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--cs-border);
  border-radius: var(--cs-radius-lg);
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-md);
  outline: none;
}

.preview.is-fullscreen {
  position: fixed;
  z-index: 90;
  inset: 18px;
  border-radius: var(--cs-radius-lg);
  box-shadow: var(--cs-shadow-lg);
  animation: cs-fade-in 0.18s ease;
}

.preview__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--cs-border);
  background: var(--cs-surface-2);
}

.preview__identity {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.preview__live {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--cs-success);
  font-size: 11.5px;
  font-weight: 650;
  white-space: nowrap;
}

.preview__type {
  padding-left: 9px;
  border-left: 1px solid var(--cs-border);
  overflow: hidden;
  color: var(--cs-faint);
  font-size: 10.5px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview__actions {
  display: flex;
  gap: 1px;
}

.preview__actions .cs-icon-btn {
  width: 32px;
  height: 32px;
}

.preview__actions .cs-icon-btn:hover {
  background: var(--cs-surface-3);
}

.preview__canvas {
  position: relative;
  padding: 14px;
  overflow: hidden;
  background-color: var(--cs-paper);
  background-image: radial-gradient(rgba(15, 23, 42, 0.055) 0.7px, transparent 0.7px);
  background-size: 16px 16px;
  transition: height 0.2s ease;
}

.preview__canvas :deep(canvas) {
  width: 100% !important;
  height: 100% !important;
}

.preview.is-fullscreen .preview__canvas {
  flex: 1;
}

.preview__empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
}

.preview__empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border: 1px solid rgba(99, 102, 241, 0.2);
  border-radius: 16px;
  background: rgba(99, 102, 241, 0.08);
  color: #6366f1;
}

.preview__empty h3 {
  margin: 13px 0 4px;
  color: #0f172a;
  font-size: 14px;
  font-weight: 650;
}

.preview__empty p {
  max-width: 280px;
  margin: 0;
  color: #64748b;
  font-size: 11.5px;
  line-height: 1.5;
}

.preview__foot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 13px;
  border-top: 1px solid var(--cs-border);
  background: var(--cs-surface-2);
  color: var(--cs-faint);
  font-size: 10px;
  font-weight: 500;
}

.preview__dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--cs-border-strong);
}

.preview__hint {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
}

.preview__hint .cs-kbd {
  height: 17px;
  min-width: 18px;
  font-size: 9px;
}

@media (max-width: 900px) {
  .preview.is-fullscreen {
    inset: 10px;
  }

  .preview__canvas {
    padding: 10px;
  }

  .preview__hint {
    display: none;
  }
}
</style>
