<script setup lang="ts">
import { computed, ref } from 'vue';
import { Download, Plus, Sparkles, Upload, X } from '@lucide/vue';
import type { ChartKind, StudioData, StudioDataset } from '../types/chart';
import { CHART_TYPE_MAP, POINT_TYPES, RADIAL_TYPES } from '../lib/constants';
import {
  COMBINATION_SERIES_MAP,
  combinationAxisMode,
  type CombinationSeriesId,
} from '../lib/combinations';
import { datasetPalette, sampleDataForKind, sliceColorsFor } from '../lib/factory';
import { deepClone } from '../lib/utils';
import { exportToExcel, importFromExcel, isSpreadsheetFile } from '../lib/excel';
import { notify } from '../lib/toast';
import DatasetCard from './DatasetCard.vue';
import CombinationGuide from './CombinationGuide.vue';
import InfoIcon from './InfoIcon.vue';

const props = defineProps<{
  data: StudioData;
  kind: ChartKind;
}>();

const emit = defineEmits<{
  (event: 'update:data', data: StudioData): void;
}>();

const excelFile = ref<HTMLInputElement | null>(null);

async function importExcel(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  if (!isSpreadsheetFile(file)) {
    notify('Please select an .xlsx, .xls or .csv file', 'error');
    input.value = '';
    return;
  }
  try {
    const imported = await importFromExcel(file);
    const data = cloneData();
    data.labels = imported.labels;
    data.datasets = imported.datasets;
    emit('update:data', data);
    notify('Spreadsheet imported');
  } catch {
    notify('Could not read that spreadsheet', 'error');
  } finally {
    input.value = '';
  }
}

function exportExcel() {
  try {
    const stamp = new Date().toISOString().slice(0, 10);
    exportToExcel(props.data, `chart-data-${stamp}.xlsx`);
    notify('Spreadsheet exported');
  } catch {
    notify('Excel export is not supported in this environment', 'error');
  }
}

const meta = computed(() => CHART_TYPE_MAP[props.kind]);
const chartType = computed(() => meta.value.chartType);
const chartPointMode = computed(() => POINT_TYPES.has(chartType.value));
const axisMode = computed(() =>
  props.kind === 'mixed'
    ? combinationAxisMode(props.data, chartType.value)
    : chartPointMode.value
      ? 'linear'
      : 'category',
);
const linearMode = computed(() => axisMode.value === 'linear');
// In a linear combination every dataset stores point objects, even bar/line
// series, so the editor switches to the X/Y grid for all of them.
const pointMode = computed(() => chartPointMode.value || linearMode.value);
const showLabels = computed(() => !pointMode.value);

const totalPoints = computed(
  () => props.data.datasets.reduce((total, dataset) => total + dataset.data.length, 0),
);

function cloneData(): StudioData {
  const data = deepClone(props.data);
  if (!Array.isArray(data.labels)) data.labels = [];
  if (!Array.isArray(data.datasets)) data.datasets = [];
  return data;
}

function updateLabel(index: number, event: Event) {
  const data = cloneData();
  data.labels[index] = (event.target as HTMLInputElement).value;
  emit('update:data', data);
}

/** Extend a per-slice colour array so every value keeps an explicit colour. */
function padColorArray(colors: string[], target: number, palette: string[]) {
  while (colors.length < target) {
    colors.push(palette[colors.length % palette.length] ?? palette[0]);
  }
}

function addLabel() {
  // Numeric combinations manage points directly in each dataset.
  if (pointMode.value) return;
  const data = cloneData();
  const nextLabel = data.labels.length + 1;
  data.labels.push(`Label ${nextLabel}`);
  const labelIndex = data.labels.length - 1;

  data.datasets.forEach((dataset, datasetIndex) => {
    if (chartPointMode.value) {
      dataset.data.push({ x: nextLabel, y: 0, r: 10 });
    } else {
      // Fill any imported gaps with `null` (not zero) so the new label lines
      // up with its own slot rather than borrowing the previous label's.
      while (dataset.data.length < labelIndex) dataset.data.push(null);
      if (dataset.data.length === labelIndex) dataset.data.push(0);
    }

    const target = dataset.data.length;
    const palette = sliceColorsFor(datasetIndex, Math.max(target, 1));
    if (Array.isArray(dataset.backgroundColor)) {
      padColorArray(dataset.backgroundColor, target, palette);
    }
    if (Array.isArray(dataset.borderColor)) {
      padColorArray(dataset.borderColor, target, palette);
    }
  });
  emit('update:data', data);
}

function removeLabel(index: number) {
  const data = cloneData();
  data.labels.splice(index, 1);
  data.datasets.forEach((dataset) => {
    if (index < dataset.data.length) dataset.data.splice(index, 1);
    for (const key of ['backgroundColor', 'borderColor'] as const) {
      const colors = dataset[key];
      if (Array.isArray(colors) && index < colors.length) colors.splice(index, 1);
    }
  });
  emit('update:data', data);
}

function updateDataset(index: number, dataset: StudioDataset) {
  const data = cloneData();
  data.datasets[index] = dataset;
  emit('update:data', data);
}

function duplicateDataset(index: number) {
  const data = cloneData();
  const copy = deepClone(data.datasets[index]);
  copy.label = `${copy.label ?? `Dataset ${index + 1}`} copy`;
  data.datasets.splice(index + 1, 0, copy);
  emit('update:data', data);
}

function removeDataset(index: number) {
  const data = cloneData();
  data.datasets.splice(index, 1);
  emit('update:data', data);
}

function addDataset() {
  const data = cloneData();
  const index = data.datasets.length;
  const palette = datasetPalette(index);
  const radialChart = RADIAL_TYPES.has(chartType.value);
  const count = Math.max(data.labels.length, 4);
  const isMixed = props.kind === 'mixed';

  const categorySeries: CombinationSeriesId[] = ['bar', 'line', 'area', 'stepped'];
  const pointSeries: CombinationSeriesId[] = ['bar', 'line', 'scatter', 'bubble', 'area', 'stepped'];
  const cycle = linearMode.value ? pointSeries : categorySeries;
  const seriesId = isMixed ? cycle[index % cycle.length] : undefined;
  const seriesMeta = seriesId ? COMBINATION_SERIES_MAP[seriesId] : undefined;
  const controller = seriesMeta?.chartType ?? chartType.value;
  const point = pointMode.value;
  const bubble = controller === 'bubble';

  let datasetData: StudioDataset['data'];
  if (point && isMixed) {
    // Keep bar, line and point series aligned on the same shared numeric X
    // range when a new series joins the combination.
    const points = Math.max(data.labels.length, ...data.datasets.map((item) => item.data.length), 4);
    datasetData = Array.from({ length: points }, (_, pointIndex) =>
      bubble
        ? { x: pointIndex + 1, y: 0, r: 12 }
        : { x: pointIndex + 1, y: 0 },
    );
  } else if (point) {
    datasetData = bubble ? [{ x: 10, y: 20, r: 12 }] : [{ x: 10, y: 20 }];
  } else {
    datasetData = data.labels.map(() => 0);
  }

  const dataset: StudioDataset = {
    label: `Dataset ${index + 1}`,
    data: datasetData,
    backgroundColor: radialChart
      ? sliceColorsFor(index, count)
      : controller === 'line' || controller === 'radar'
        ? palette.soft
        : palette.value,
    borderColor: palette.value,
    type: seriesMeta?.chartType,
    yAxisID: isMixed ? (index % 2 === 0 ? 'y' : 'y1') : undefined,
  };

  if (controller === 'line') {
    dataset.fill = Boolean(seriesMeta?.fill);
    dataset.stepped = Boolean(seriesMeta?.stepped);
    dataset.tension = 0.38;
    dataset.pointRadius = 3;
  }

  if (controller === 'radar') dataset.fill = true;

  data.datasets.push(dataset);
  emit('update:data', data);
}

function loadSample() {
  emit('update:data', sampleDataForKind(props.kind));
}
</script>

<template>
  <section class="data-editor">
    <div class="data-editor__top">
      <p class="data-editor__intro">
        Edit labels and values. Every change renders in the preview instantly.
      </p>
      <span class="cs-badge">
        {{ pointMode ? `${totalPoints} points` : `${data.labels.length} labels` }} ·
        {{ data.datasets.length }} datasets
      </span>
      <InfoIcon
        v-if="kind === 'mixed'"
        title="Combination guide"
        label="Combination guide"
        size="lg"
        test-id="combination-guide-info"
      >
        <CombinationGuide
          :axis-mode="axisMode"
          :dataset-count="data.datasets.length"
        />
      </InfoIcon>
      <div class="data-editor__actions">
        <button
          type="button"
          class="cs-btn cs-btn--sm cs-btn--subtle"
          data-testid="import-excel"
          title="Import data from Excel / CSV"
          @click="excelFile?.click()"
        >
          <Upload :size="14" /> Import Excel
        </button>
        <button
          type="button"
          class="cs-btn cs-btn--sm cs-btn--primary"
          data-testid="export-excel"
          title="Export data to Excel"
          @click="exportExcel"
        >
          <Download :size="14" /> Export Excel
        </button>
        <input
          ref="excelFile"
          type="file"
          accept=".xlsx,.xls,.csv,text/csv"
          class="cs-file"
          data-testid="import-excel-file"
          @change="importExcel"
        />
      </div>
    </div>

    <div v-if="showLabels" class="block">
      <div class="block__head">
        <div>
          <h3 class="block__title">Labels</h3>
          <p class="block__hint">Categories shown along the category axis.</p>
        </div>
        <button
          type="button"
          class="cs-btn cs-btn--sm cs-btn--subtle"
          data-testid="add-label"
          @click="addLabel"
        >
          <Plus /> Add label
        </button>
      </div>

      <div v-if="data.labels.length" class="label-list">
        <div v-for="(label, index) in data.labels" :key="index" class="label-chip">
          <span class="label-chip__index">{{ index + 1 }}</span>
          <input
            class="label-chip__input"
            type="text"
            :value="label"
            :aria-label="`Label ${index + 1}`"
            :data-testid="`label-input-${index}`"
            @input="updateLabel(index, $event)"
          />
          <button
            type="button"
            class="label-chip__remove"
            :aria-label="`Remove label ${index + 1}`"
            :data-testid="`remove-label-${index}`"
            @click="removeLabel(index)"
          >
            <X :size="12" />
          </button>
        </div>
      </div>
      <p v-else class="block__empty">
        No labels yet. Add one to start plotting categorical values.
      </p>
    </div>

    <div v-else class="point-note">
      <span class="point-note__dot" />
      <p>
        <template v-if="kind === 'mixed' && linearMode">
          This combination uses a numeric <strong>X</strong> axis because it includes a scatter
          or bubble series. Edit X/Y points below; your labels stay saved for when you switch back.
        </template>
        <template v-else>
          This chart plots raw <strong>X / Y</strong> coordinates, so labels are not required.
          Add points inside each dataset.
        </template>
      </p>
    </div>

    <div class="block block--datasets">
      <div class="block__head">
        <div>
          <h3 class="block__title">Datasets</h3>
          <p class="block__hint">
            Give each series a name, colour and values.
            <template v-if="kind === 'mixed'">
              Every dataset has its own Type and Y-axis selector — add as many series as
              the story needs.
            </template>
          </p>
        </div>
        <button
          type="button"
          class="cs-btn cs-btn--sm cs-btn--subtle"
          data-testid="add-dataset"
          @click="addDataset"
        >
          <Plus /> Add dataset
        </button>
      </div>

      <div v-if="data.datasets.length" class="dataset-list">
        <DatasetCard
          v-for="(dataset, index) in data.datasets"
          :key="index"
          :dataset="dataset"
          :index="index"
          :labels="data.labels"
          :kind="kind"
          :coordinate-mode="linearMode"
          @update="updateDataset(index, $event)"
          @duplicate="duplicateDataset(index)"
          @remove="removeDataset(index)"
        />
      </div>

      <div v-else class="empty-state">
        <span class="empty-state__icon"><Sparkles :size="20" /></span>
        <h4>Start with a clean canvas</h4>
        <p>Load a polished sample for this chart type, or build a dataset from scratch.</p>
        <div class="empty-state__actions">
          <button
            type="button"
            class="cs-btn cs-btn--sm cs-btn--primary"
            data-testid="load-sample"
            @click="loadSample"
          >
            <Sparkles /> Load sample
          </button>
          <button
            type="button"
            class="cs-btn cs-btn--sm"
            data-testid="empty-add-dataset"
            @click="addDataset"
          >
            <Plus /> Blank dataset
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.data-editor {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.data-editor__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--cs-border);
}

.data-editor__intro {
  flex: 1 1 180px;
}

.data-editor__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.cs-file {
  display: none;
}

.data-editor__intro {
  margin: 0;
  color: var(--cs-muted);
  font-size: 11px;
  line-height: 1.45;
}

.block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.block__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 9px;
}

.block__title {
  margin: 0;
  color: var(--cs-text);
  font-size: 12px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.block__hint {
  margin: 2px 0 0;
  color: var(--cs-faint);
  font-size: 10px;
  line-height: 1.35;
}

.block__empty {
  margin: 0;
  padding: 12px;
  border: 1px dashed var(--cs-border-strong);
  border-radius: 10px;
  color: var(--cs-faint);
  font-size: 11px;
  text-align: center;
}

.label-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.label-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 30px;
  padding: 0 3px 0 6px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-sm);
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.label-chip:focus-within {
  border-color: var(--cs-accent);
  box-shadow: 0 0 0 3px var(--cs-accent-soft);
}

.label-chip__index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 5px;
  background: var(--cs-surface-3);
  color: var(--cs-faint);
  font-family: var(--cs-mono);
  font-size: 9px;
}

.label-chip__input {
  width: 68px;
  padding: 0 2px;
  border: 0;
  background: transparent;
  color: var(--cs-text);
  font-size: 11px;
}

.label-chip__input:focus {
  outline: none;
}

.label-chip__remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--cs-faint);
}

.label-chip__remove:hover {
  background: var(--cs-danger-soft);
  color: var(--cs-danger);
}

.point-note {
  display: flex;
  gap: 9px;
  padding: 9px 11px;
  border: 1px solid var(--cs-border);
  border-radius: 10px;
  background: var(--cs-accent-soft);
  color: var(--cs-text-secondary);
}

.point-note__dot {
  width: 6px;
  height: 6px;
  margin-top: 5px;
  flex: 0 0 6px;
  border-radius: 50%;
  background: var(--cs-accent);
}

.point-note p {
  margin: 0;
  font-size: 10.5px;
  line-height: 1.4;
}

.block--datasets {
  gap: 9px;
}

.dataset-list {
  display: flex;
  flex-direction: column;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px;
  border: 1px dashed var(--cs-border-strong);
  border-radius: var(--cs-radius-md);
  background: var(--cs-surface-2);
  text-align: center;
}

.empty-state__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border: 1px solid var(--cs-border);
  border-radius: 13px;
  background: var(--cs-surface);
  color: var(--cs-accent);
  box-shadow: var(--cs-shadow-sm);
}

.empty-state h4 {
  margin: 12px 0 4px;
  font-size: 13px;
  font-weight: 650;
}

.empty-state p {
  max-width: 320px;
  margin: 0;
  color: var(--cs-muted);
  font-size: 11.5px;
  line-height: 1.45;
}

.empty-state__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 7px;
  margin-top: 14px;
}

@media (max-width: 560px) {
  .data-editor__top {
    align-items: flex-start;
    flex-direction: column;
  }

  .block__head {
    align-items: flex-start;
    flex-direction: column;
  }

  .label-chip__input {
    width: 60px;
  }
}
</style>
