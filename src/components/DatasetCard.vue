<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChevronDown, Copy, Plus, Trash2, X } from '@lucide/vue';
import type { ChartKind, StudioDataset } from '../types/chart';
import { CHART_TYPE_MAP, PALETTE, RADIAL_TYPES } from '../lib/constants';
import {
  COMBINATION_SERIES,
  COMBINATION_SERIES_MAP,
  INCOMPATIBLE_COMBINATION_TYPES,
  combinationSeriesFor,
  datasetControllerType,
} from '../lib/combinations';
import { deepClone, toHexColor, toNumber, withAlpha } from '../lib/utils';
import { sliceColorsFor } from '../lib/factory';

const props = defineProps<{
  dataset: StudioDataset;
  index: number;
  labels: Array<string | number>;
  kind: ChartKind;
  /** True when the combination uses numeric X/Y points for every series. */
  coordinateMode?: boolean;
}>();

const emit = defineEmits<{
  (event: 'update', dataset: StudioDataset): void;
  (event: 'duplicate'): void;
  (event: 'remove'): void;
}>();

const open = ref(true);
const meta = computed(() => CHART_TYPE_MAP[props.kind]);
const chartType = computed(() => meta.value.chartType);
const series = computed(() => combinationSeriesFor(props.dataset, chartType.value));
const controller = computed(() => series.value?.chartType ?? datasetControllerType(props.dataset, chartType.value));
const radial = computed(() => RADIAL_TYPES.has(controller.value));
// Numeric point mode applies to every series in a linear combination, not
// only to scatter/bubble datasets.
const pointMode = computed(() => Boolean(props.coordinateMode) || Boolean(series.value?.point));
const bubble = computed(() => controller.value === 'bubble');
const isLine = computed(() => controller.value === 'line');
const lineLike = computed(() => isLine.value || controller.value === 'radar');
const allowTypeChange = computed(() => props.kind === 'mixed');
const datasetType = computed(() => series.value?.id ?? (props.dataset.type || ''));

const palette = computed(() => PALETTE[props.index % PALETTE.length]);

const sliceColors = computed(() => {
  const length = Math.max(props.labels.length, props.dataset.data.length, 3);
  const background = props.dataset.backgroundColor;
  if (Array.isArray(background)) {
    return Array.from({ length }, (_, index) =>
      String(background[index] ?? sliceColorsFor(props.index, length)[index]),
    );
  }
  // A single imported colour applies to every slice in Chart.js, so show it
  // consistently instead of replacing it with a generated palette.
  if (typeof background === 'string' && background) {
    return Array.from({ length }, () => background);
  }
  return sliceColorsFor(props.index, length);
});

const accent = computed(() => {
  if (radial.value) return sliceColors.value[0] ?? palette.value.value;
  const background = props.dataset.backgroundColor;
  if (typeof background === 'string' && background) return background;
  if (Array.isArray(background) && typeof background[0] === 'string') {
    return background[0];
  }
  if (typeof props.dataset.borderColor === 'string') return props.dataset.borderColor;
  if (Array.isArray(props.dataset.borderColor) && typeof props.dataset.borderColor[0] === 'string') {
    return props.dataset.borderColor[0];
  }
  return palette.value.value;
});

const valueCount = computed(() =>
  Math.max(props.labels.length, props.dataset.data.length),
);

const values = computed(() =>
  Array.from({ length: valueCount.value }, (_, index) => {
    const entry = props.dataset.data[index];
    if (entry && typeof entry === 'object') return entry.y;
    return entry ?? '';
  }),
);

const points = computed(() =>
  props.dataset.data.map((entry, index) => {
    if (entry && typeof entry === 'object') {
      return { x: toNumber(entry.x, index + 1), y: toNumber(entry.y, 0), r: toNumber(entry.r, 10) };
    }
    return { x: index + 1, y: toNumber(entry, 0), r: 10 };
  }),
);

function labelForValue(index: number): string {
  const label = props.labels[index];
  return label === undefined || label === '' ? `Value ${index + 1}` : String(label);
}

function patch(next: Partial<StudioDataset>) {
  emit('update', { ...deepClone(props.dataset), ...next });
}

function setLabel(event: Event) {
  patch({ label: (event.target as HTMLInputElement).value });
}

function setColor(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  if (lineLike.value) {
    patch({ borderColor: value, backgroundColor: withAlpha(value, 0.16) });
  } else if (bubble.value) {
    patch({ borderColor: value, backgroundColor: withAlpha(value, 0.5) });
  } else {
    patch({ borderColor: value, backgroundColor: value });
  }
}

function setSliceColor(sliceIndex: number, event: Event) {
  const value = (event.target as HTMLInputElement).value;
  const next = Array.from({ length: Math.max(sliceColors.value.length, sliceIndex + 1) }, (_, index) =>
    index === sliceIndex ? value : sliceColors.value[index],
  );
  patch({ backgroundColor: next });
}

function setValue(index: number, event: Event) {
  const raw = (event.target as HTMLInputElement).value;
  const nextData = [...props.dataset.data];
  // Blank slots are gaps, not zeroes — preserve the difference when the
  // user edits a value that sits beyond the imported data length.
  while (nextData.length < valueCount.value) nextData.push(null);
  const existing = props.dataset.data[index];
  // A bar or line series inside a numeric combination still stores `{ x, y }`
  // points. Editing its Y value must keep the existing X coordinate.
  if (existing && typeof existing === 'object' && !Array.isArray(existing)) {
    nextData[index] = {
      ...existing,
      y: raw === '' ? null : toNumber(raw, 0),
    } as any;
  } else {
    nextData[index] = raw === '' ? null : toNumber(raw, 0);
  }
  patch({ data: nextData });
}

function setPoint(index: number, axis: 'x' | 'y' | 'r', event: Event) {
  const raw = (event.target as HTMLInputElement).value;
  const nextData = [...props.dataset.data];
  const current = points.value[index];
  const existing = props.dataset.data[index];
  // Spread the existing point first so imported extras (e.g. per-point
  // backgroundColor or custom keys) survive an X/Y/radius edit.
  const next: Record<string, unknown> =
    existing && typeof existing === 'object' ? { ...existing } : {};
  next.x = axis === 'x' ? toNumber(raw, 0) : current.x;
  next.y = axis === 'y' ? toNumber(raw, 0) : current.y;
  if (bubble.value) next.r = axis === 'r' ? Math.max(1, toNumber(raw, 10)) : current.r;
  nextData[index] = next as any;
  patch({ data: nextData });
}

function addPoint() {
  const maxX = points.value.reduce((max, point) => Math.max(max, point.x), 0);
  const nextData = [...props.dataset.data];
  nextData.push(bubble.value ? { x: maxX + 8, y: 0, r: 10 } : { x: maxX + 8, y: 0 });
  patch({ data: nextData });
}

function removePoint(index: number) {
  const nextData = props.dataset.data.filter((_, itemIndex) => itemIndex !== index);
  patch({ data: nextData });
}

function setTension(event: Event) {
  patch({ tension: Number((event.target as HTMLInputElement).value) });
}

function setPointRadius(event: Event) {
  patch({ pointRadius: Number((event.target as HTMLInputElement).value) });
}

function toggleFill() {
  patch({ fill: !props.dataset.fill });
}

function setType(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  if (!value) {
    patch({ type: undefined });
    return;
  }
  const next = deepClone(props.dataset);
  const selected = COMBINATION_SERIES_MAP[value as keyof typeof COMBINATION_SERIES_MAP];
  if (!selected) return;
  next.type = selected.chartType;
  if (selected.chartType === 'line') {
    next.fill = Boolean(selected.fill);
    next.stepped = Boolean(selected.stepped);
  } else {
    delete next.fill;
    delete next.stepped;
  }
  emit('update', next);
}

function setYAxisID(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  patch({ yAxisID: value || undefined });
}
</script>

<template>
  <article class="dataset" :class="{ 'is-collapsed': !open }">
    <header class="dataset__head">
      <button
        type="button"
        class="dataset__collapse"
        :class="{ 'is-open': open }"
        :aria-expanded="open"
        aria-label="Toggle dataset details"
        @click="open = !open"
      >
        <ChevronDown :size="15" />
      </button>

      <label
        v-if="!radial"
        class="dataset__swatch"
        :style="{ background: accent }"
        :title="`Change colour for ${dataset.label || `dataset ${index + 1}`}`"
      >
        <input
          type="color"
          :value="toHexColor(accent)"
          :aria-label="`Dataset ${index + 1} colour`"
          :data-testid="`dataset-color-${index}`"
          @input="setColor"
        />
      </label>
      <span v-else class="dataset__palette" aria-hidden="true">
        <span
          v-for="(color, colorIndex) in sliceColors.slice(0, 5)"
          :key="colorIndex"
          :style="{ background: color }"
        />
      </span>

      <input
        class="cs-input cs-input--sm dataset__name"
        :value="dataset.label"
        :placeholder="`Dataset ${index + 1}`"
        :aria-label="`Dataset ${index + 1} name`"
        :data-testid="`dataset-label-${index}`"
        @input="setLabel"
      />

      <div v-if="allowTypeChange" class="dataset__control-row">
        <span class="dataset__type-label cs-badge">Type</span>
        <select
          v-if="allowTypeChange"
          class="cs-select cs-select--sm dataset__type"
          :value="datasetType"
          :aria-label="`Dataset ${index + 1} type`"
          :data-testid="`dataset-type-${index}`"
          title="Pick any cartesian series that can share this combination canvas"
          @change="setType"
        >
          <option value="">Auto (base type)</option>
          <optgroup label="Compatible in one chart">
            <option v-for="option in COMBINATION_SERIES" :key="option.id" :value="option.id">
              {{ option.label }}
            </option>
          </optgroup>
          <optgroup label="Not available in one canvas">
            <option
              v-for="option in INCOMPATIBLE_COMBINATION_TYPES"
              :key="option.id"
              :value="option.id"
              disabled
            >
              {{ option.label }} — incompatible
            </option>
          </optgroup>
        </select>

        <span class="dataset__axis-label cs-badge">Axis</span>
        <select
          v-if="allowTypeChange"
          class="cs-select cs-select--sm dataset__axis"
          :value="dataset.yAxisID === 'y1' ? 'y1' : 'y'"
          :aria-label="`Dataset ${index + 1} Y axis`"
          :data-testid="`dataset-axis-${index}`"
          @change="setYAxisID"
        >
          <option value="y">Left (y)</option>
          <option value="y1">Right (y1)</option>
        </select>
      </div>

      <span class="cs-badge dataset__count">
        {{ pointMode ? `${dataset.data.length} pts` : `${valueCount} values` }}
      </span>

      <div class="dataset__actions">
        <button
          type="button"
          class="cs-icon-btn"
          title="Duplicate dataset"
          aria-label="Duplicate dataset"
          :data-testid="`duplicate-dataset-${index}`"
          @click="emit('duplicate')"
        >
          <Copy />
        </button>
        <button
          type="button"
          class="cs-icon-btn dataset__delete"
          title="Delete dataset"
          aria-label="Delete dataset"
          :data-testid="`remove-dataset-${index}`"
          @click="emit('remove')"
        >
          <Trash2 />
        </button>
      </div>
    </header>

    <div v-if="open" class="dataset__body">
      <div v-if="lineLike" class="dataset__tuning">
        <label v-if="isLine" class="tune">
          <span class="tune__label">Tension</span>
          <input
            class="cs-input"
            type="range"
            min="0"
            max="1"
            step="0.05"
            :value="dataset.tension ?? 0.38"
            :aria-label="`Line tension for dataset ${index + 1}`"
            @input="setTension"
          />
          <span class="tune__value">{{ Number(dataset.tension ?? 0.38).toFixed(2) }}</span>
        </label>
        <label class="tune">
          <span class="tune__label">Point size</span>
          <input
            class="cs-input"
            type="range"
            min="0"
            max="8"
            step="1"
            :value="dataset.pointRadius ?? 3"
            :aria-label="`Point size for dataset ${index + 1}`"
            @input="setPointRadius"
          />
          <span class="tune__value">{{ dataset.pointRadius ?? 3 }}</span>
        </label>
        <div class="tune tune--switch">
          <span class="tune__label">Fill area</span>
          <button
            type="button"
            class="mini-switch"
            :class="{ 'is-on': Boolean(dataset.fill) }"
            role="switch"
            :aria-checked="Boolean(dataset.fill)"
            :aria-label="`Fill area for dataset ${index + 1}`"
            @click="toggleFill"
          >
            <span />
          </button>
        </div>
      </div>

      <div v-if="!pointMode" class="value-grid">
        <label v-for="(_, valueIndex) in values" :key="valueIndex" class="value">
          <span class="value__label">{{ labelForValue(valueIndex) }}</span>
          <input
            class="cs-input cs-input--sm"
            type="number"
            :value="values[valueIndex] ?? ''"
            :aria-label="`${labelForValue(valueIndex)} value for ${dataset.label || `dataset ${index + 1}`}`"
            :data-testid="`value-${index}-${valueIndex}`"
            @input="setValue(valueIndex, $event)"
          />
        </label>
      </div>

      <div v-else class="points" :class="{ 'points--bubble': bubble }">
        <div class="points__head">
          <span>X</span>
          <span>Y</span>
          <span v-if="bubble">Size</span>
          <span />
        </div>
        <div v-for="(point, pointIndex) in points" :key="pointIndex" class="points__row">
          <input
            class="cs-input cs-input--sm"
            type="number"
            :value="point.x"
            aria-label="Point X"
            :data-testid="`point-${index}-${pointIndex}-x`"
            @input="setPoint(pointIndex, 'x', $event)"
          />
          <input
            class="cs-input cs-input--sm"
            type="number"
            :value="point.y"
            aria-label="Point Y"
            :data-testid="`point-${index}-${pointIndex}-y`"
            @input="setPoint(pointIndex, 'y', $event)"
          />
          <input
            v-if="bubble"
            class="cs-input cs-input--sm"
            type="number"
            min="1"
            :value="point.r"
            aria-label="Point size"
            :data-testid="`point-${index}-${pointIndex}-r`"
            @input="setPoint(pointIndex, 'r', $event)"
          />
          <button
            type="button"
            class="cs-icon-btn points__remove"
            aria-label="Remove point"
            :data-testid="`remove-point-${index}-${pointIndex}`"
            @click="removePoint(pointIndex)"
          >
            <X />
          </button>
        </div>
        <button
          type="button"
          class="cs-btn cs-btn--sm cs-btn--subtle points__add"
          :data-testid="`add-point-${index}`"
          @click="addPoint"
        >
          <Plus /> Add point
        </button>
      </div>

      <p v-if="allowTypeChange && pointMode && !series?.point" class="dataset__note">
        This {{ series?.label.toLowerCase() ?? 'series' }} uses numeric X/Y points because
        the combination currently has a linear X axis.
      </p>

      <div v-if="radial && !pointMode" class="slice-colors">
        <span class="slice-colors__label">Slice colours</span>
        <div class="slice-colors__list">
          <label
            v-for="(color, colorIndex) in sliceColors"
            :key="colorIndex"
            class="slice-color"
            :style="{ background: color }"
            :title="labelForValue(colorIndex)"
          >
            <input
              type="color"
              :value="toHexColor(color)"
              :aria-label="`Colour for ${labelForValue(colorIndex)}`"
              :data-testid="`slice-color-${index}-${colorIndex}`"
              @input="setSliceColor(colorIndex, $event)"
            />
          </label>
        </div>
      </div>

      <p v-if="radial" class="dataset__note">
        Radial charts use one colour per slice. Open the colour swatches to fine-tune the palette.
      </p>
    </div>
  </article>
</template>

<style scoped>
.dataset {
  overflow: hidden;
  border: 1px solid var(--cs-border);
  border-radius: var(--cs-radius-md);
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-sm);
}

.dataset + .dataset {
  margin-top: 6px;
}

.dataset__head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 7px 9px;
  background: var(--cs-surface-2);
  border-bottom: 1px solid transparent;
}

.dataset:not(.is-collapsed) .dataset__head {
  border-bottom-color: var(--cs-border);
}

.dataset__control-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 5px 8px;
  order: 2;
  flex: 1 1 100%;
}

.dataset__control-row .cs-select {
  width: 100%;
  min-width: 0;
  font-size: 10.5px;
  height: 26px;
  padding: 0 24px 0 6px;
}

.dataset__control-row .cs-badge {
  font-size: 9.5px;
  padding: 0 5px;
  height: 26px;
  display: inline-flex;
  align-items: center;
}

.dataset__collapse {
  width: 22px;
  height: 22px;
  color: var(--cs-faint);
  transition:
    transform 0.18s ease,
    background 0.16s ease,
    color 0.16s ease;
}

.dataset__swatch {
  width: 22px;
  height: 22px;
  flex: 0 0 22px;
}

.dataset__palette {
  width: 26px;
  height: 16px;
  flex: 0 0 26px;
}

.dataset__palette span {
  width: 7px;
  height: 16px;
}

.dataset__name {
  min-width: 0;
  flex: 1 1 100px;
  font-weight: 600;
  font-size: 12px;
  background: transparent;
}

.dataset__type,
.dataset__axis {
  min-width: 0;
  font-size: 10px;
  height: 24px;
  padding: 0 22px 0 5px;
}

.dataset__type-label,
.dataset__axis-label {
  font-size: 9px;
}

.dataset__count {
  height: 20px;
  padding: 0 6px;
  font-size: 9.5px;
}

.dataset__group .cs-icon-btn {
  width: 26px;
  height: 26px;
}

.dataset__body {
  padding: 9px;
}

.dataset__tuning {
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
  margin-bottom: 10px;
  padding: 9px;
  border-radius: 8px;
}

.tune__label {
  font-size: 10px;
}

.value-grid {
  grid-template-columns: repeat(auto-fit, minmax(62px, 1fr));
  gap: 6px;
}

.value__label {
  font-size: 9px;
}

.value input {
  height: 28px;
  padding: 0 7px;
  font-size: 11px;
}

.points__head,
.points__row {
  grid-template-columns: repeat(2, minmax(0, 1fr)) 28px;
  gap: 5px;
}

.points--bubble .points__head,
.points--bubble .points__row {
  grid-template-columns: repeat(3, minmax(0, 1fr)) 28px;
}

.points__head {
  font-size: 9px;
}

.points__row + .points__row {
  margin-top: 5px;
}

.points__row input {
  height: 28px;
  font-size: 11px;
}

.points__remove {
  width: 26px;
  height: 26px;
}

.points__add {
  margin-top: 7px;
  height: 26px;
  padding: 0 7px;
  font-size: 11px;
}

.slice-colors {
  gap: 8px;
  margin-top: 10px;
  padding-top: 8px;
}

.slice-colors__label {
  font-size: 9.5px;
}

.slice-color {
  width: 20px;
  height: 20px;
}

.dataset__note {
  margin: 6px 0 0;
  font-size: 10px;
}

@media (max-width: 640px) {
  .dataset__count {
    display: none;
  }

  .dataset__head {
    gap: 5px;
    padding: 8px;
  }

  .dataset__body {
    padding: 10px;
  }

  .points__head,
  .points__row {
    grid-template-columns: repeat(2, minmax(0, 1fr)) 28px;
    gap: 4px;
  }

  .points--bubble .points__head,
  .points--bubble .points__row {
    grid-template-columns: repeat(3, minmax(0, 1fr)) 28px;
  }

  .points__row input {
    padding: 0 6px;
  }
}

@media (max-width: 480px) {
  .dataset__control-row {
    grid-template-columns: auto minmax(0, 1fr);
  }
}
</style>
