<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  List,
  MessageSquare,
  Palette,
  Play,
  Ruler,
  Type,
} from '@lucide/vue';
import type { ChartKind } from '../types/chart';
import {
  CHART_TYPE_MAP,
  EASING_OPTIONS,
  LEGEND_POSITIONS,
  RADIAL_TYPES,
  TOOLTIP_MODES,
} from '../lib/constants';
import { getByPath, setByPath } from '../lib/utils';
import OptionField from './OptionField.vue';

const props = defineProps<{
  options: Record<string, any>;
  kind: ChartKind;
}>();

const emit = defineEmits<{
  (event: 'update:options', options: Record<string, any>): void;
}>();

const meta = computed(() => CHART_TYPE_MAP[props.kind]);
const chartType = computed(() => meta.value.chartType);
const isBar = computed(() => chartType.value === 'bar');
const isDoughnut = computed(() => chartType.value === 'doughnut');
const isRadial = computed(() => RADIAL_TYPES.has(chartType.value));
const isRadar = computed(() => chartType.value === 'radar');
const isMixed = computed(() => props.kind === 'mixed');
const showAxes = computed(
  () => !isRadial.value && chartType.value !== 'radar',
);

const openSections = ref<string[]>(['appearance', 'title']);

function isOpen(section: string) {
  return openSections.value.includes(section);
}

function toggleSection(section: string) {
  openSections.value = isOpen(section)
    ? openSections.value.filter((item) => item !== section)
    : [...openSections.value, section];
}

function get(path: string[], fallback: unknown): any {
  const value = getByPath(props.options, path);
  return value === undefined ? fallback : value;
}

function set(path: string[], value: unknown) {
  emit('update:options', setByPath(props.options, path, value));
}

function setStacked(value: boolean) {
  let next = setByPath(props.options, ['scales', 'x', 'stacked'], value);
  next = setByPath(next, ['scales', 'y', 'stacked'], value);
  emit('update:options', next);
}

function setSubtitle(value: string | number | boolean) {
  const text = String(value);
  let next = setByPath(props.options, ['plugins', 'subtitle', 'text'], text);
  next = setByPath(next, ['plugins', 'subtitle', 'display'], text.trim().length > 0);
  emit('update:options', next);
}

function setAxisTitle(axis: 'x' | 'y' | 'y1', value: string | number | boolean) {
  const text = String(value);
  let next = setByPath(props.options, ['scales', axis, 'title', 'text'], text);
  next = setByPath(next, ['scales', axis, 'title', 'display'], text.trim().length > 0);
  emit('update:options', next);
}

const sectionMeta = [
  { id: 'appearance', label: 'Appearance', icon: Palette, hint: 'Canvas, axes and bar geometry.' },
  { id: 'title', label: 'Title & subtitle', icon: Type, hint: 'The headline above your chart.' },
  { id: 'legend', label: 'Legend', icon: List, hint: 'Series keys and their placement.' },
  { id: 'tooltip', label: 'Tooltip', icon: MessageSquare, hint: 'The hover card shown on values.' },
  { id: 'axes', label: 'Axes', icon: Ruler, hint: 'Grid lines, titles and scale behaviour.' },
  { id: 'animation', label: 'Animation', icon: Play, hint: 'Entrance motion and easing.' },
] as const;

const visibleSections = computed(() =>
  sectionMeta.filter((section) => {
    if (section.id === 'axes') return showAxes.value || isRadar.value;
    return true;
  }),
);
</script>

<template>
  <section class="style-editor">
    <p class="style-editor__intro">
      Fine-tune the chart without touching a single line of configuration.
    </p>

    <div
      v-for="section in visibleSections"
      :key="section.id"
      class="section"
      :class="{ 'is-open': isOpen(section.id) }"
    >
      <button
        type="button"
        class="section__head"
        :aria-expanded="isOpen(section.id)"
        :aria-controls="`section-${section.id}`"
        :data-testid="`section-${section.id}`"
        @click="toggleSection(section.id)"
      >
        <span class="section__icon">
          <component :is="section.icon" :size="15" />
        </span>
        <span class="section__text">
          <span class="section__title">{{ section.label }}</span>
          <span class="section__hint">{{ section.hint }}</span>
        </span>
        <span class="section__chevron" :class="{ 'is-open': isOpen(section.id) }">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>

      <div
        v-if="isOpen(section.id)"
        :id="`section-${section.id}`"
        class="section__body"
      >
        <template v-if="section.id === 'appearance'">
          <OptionField
            label="Responsive"
            type="toggle"
            :model-value="get(['responsive'], true)"
            testid="option-responsive"
            @update:model-value="set(['responsive'], $event)"
          />
          <OptionField
            label="Fixed aspect"
            type="toggle"
            hint="Off lets the chart fill its container."
            :model-value="get(['maintainAspectRatio'], false)"
            testid="option-maintain-aspect"
            @update:model-value="set(['maintainAspectRatio'], $event)"
          />
          <OptionField
            v-if="get(['maintainAspectRatio'], false)"
            label="Aspect ratio"
            type="range"
            :min="0.5"
            :max="3"
            :step="0.1"
            :model-value="get(['aspectRatio'], 2)"
            @update:model-value="set(['aspectRatio'], $event)"
          />

          <template v-if="isBar">
            <OptionField
              label="Direction"
              type="segmented"
              :model-value="get(['indexAxis'], 'x')"
              :options="[
                { label: 'Vertical', value: 'x' },
                { label: 'Horizontal', value: 'y' },
              ]"
              @update:model-value="set(['indexAxis'], $event)"
            />
            <OptionField
              label="Stacked"
              type="toggle"
              hint="Stack datasets on top of each other."
              :model-value="Boolean(get(['scales', 'x', 'stacked'], meta.stacked))"
              testid="option-stacked"
              @update:model-value="setStacked(Boolean($event))"
            />
            <OptionField
              label="Bar thickness"
              type="range"
              :min="6"
              :max="64"
              suffix="px"
              :model-value="get(['datasets', 'bar', 'barThickness'], 22)"
              @update:model-value="set(['datasets', 'bar', 'barThickness'], $event)"
            />
            <OptionField
              label="Corner radius"
              type="range"
              :min="0"
              :max="24"
              suffix="px"
              :model-value="get(['datasets', 'bar', 'borderRadius'], 8)"
              @update:model-value="set(['datasets', 'bar', 'borderRadius'], $event)"
            />
          </template>

          <OptionField
            v-if="isDoughnut"
            label="Cutout"
            type="range"
            :min="20"
            :max="85"
            suffix="%"
            :model-value="parseFloat(String(get(['cutout'], 50))) || 50"
            @update:model-value="set(['cutout'], `${$event}%`)"
          />
        </template>

        <template v-else-if="section.id === 'title'">
          <OptionField
            label="Show title"
            type="toggle"
            :model-value="Boolean(get(['plugins', 'title', 'display'], false))"
            testid="option-title-display"
            @update:model-value="set(['plugins', 'title', 'display'], $event)"
          />
          <OptionField
            label="Title"
            type="text"
            placeholder="Revenue overview"
            :model-value="get(['plugins', 'title', 'text'], '')"
            testid="option-title-text"
            @update:model-value="set(['plugins', 'title', 'text'], $event)"
          />
          <OptionField
            label="Subtitle"
            type="text"
            placeholder="Optional supporting line"
            :model-value="get(['plugins', 'subtitle', 'text'], '')"
            testid="option-subtitle-text"
            @update:model-value="setSubtitle($event)"
          />
          <OptionField
            label="Title size"
            type="range"
            :min="10"
            :max="34"
            suffix="px"
            :model-value="Number(get(['plugins', 'title', 'font', 'size'], 16))"
            @update:model-value="set(['plugins', 'title', 'font', 'size'], $event)"
          />
          <OptionField
            label="Title colour"
            type="color"
            :model-value="get(['plugins', 'title', 'color'], '#0f172a')"
            @update:model-value="set(['plugins', 'title', 'color'], $event)"
          />
        </template>

        <template v-else-if="section.id === 'legend'">
          <OptionField
            label="Show legend"
            type="toggle"
            :model-value="Boolean(get(['plugins', 'legend', 'display'], true))"
            testid="option-legend-display"
            @update:model-value="set(['plugins', 'legend', 'display'], $event)"
          />
          <OptionField
            label="Position"
            type="select"
            :options="LEGEND_POSITIONS.map((position) => ({ label: position, value: position }))"
            :model-value="get(['plugins', 'legend', 'position'], 'top')"
            testid="option-legend-position"
            @update:model-value="set(['plugins', 'legend', 'position'], $event)"
          />
          <OptionField
            label="Alignment"
            type="select"
            :options="[
              { label: 'Start', value: 'start' },
              { label: 'Center', value: 'center' },
              { label: 'End', value: 'end' },
            ]"
            :model-value="get(['plugins', 'legend', 'align'], 'end')"
            @update:model-value="set(['plugins', 'legend', 'align'], $event)"
          />
          <OptionField
            label="Point markers"
            type="toggle"
            :model-value="Boolean(get(['plugins', 'legend', 'labels', 'usePointStyle'], true))"
            @update:model-value="set(['plugins', 'legend', 'labels', 'usePointStyle'], $event)"
          />
          <OptionField
            label="Font size"
            type="range"
            :min="9"
            :max="18"
            suffix="px"
            :model-value="Number(get(['plugins', 'legend', 'labels', 'font', 'size'], 12))"
            @update:model-value="set(['plugins', 'legend', 'labels', 'font', 'size'], $event)"
          />
        </template>

        <template v-else-if="section.id === 'tooltip'">
          <OptionField
            label="Enabled"
            type="toggle"
            :model-value="Boolean(get(['plugins', 'tooltip', 'enabled'], true))"
            testid="option-tooltip-enabled"
            @update:model-value="set(['plugins', 'tooltip', 'enabled'], $event)"
          />
          <OptionField
            label="Trigger mode"
            type="select"
            :options="TOOLTIP_MODES.map((mode) => ({ label: mode, value: mode }))"
            :model-value="get(['plugins', 'tooltip', 'mode'], 'index')"
            testid="option-tooltip-mode"
            @update:model-value="set(['plugins', 'tooltip', 'mode'], $event)"
          />
          <OptionField
            label="Require hover"
            type="toggle"
            hint="Off shows the card when the cursor is near."
            :model-value="Boolean(get(['plugins', 'tooltip', 'intersect'], false))"
            @update:model-value="set(['plugins', 'tooltip', 'intersect'], $event)"
          />
          <OptionField
            label="Series colours"
            type="toggle"
            :model-value="Boolean(get(['plugins', 'tooltip', 'displayColors'], true))"
            @update:model-value="set(['plugins', 'tooltip', 'displayColors'], $event)"
          />
          <OptionField
            label="Background"
            type="color"
            :model-value="get(['plugins', 'tooltip', 'backgroundColor'], '#0f172a')"
            @update:model-value="set(['plugins', 'tooltip', 'backgroundColor'], $event)"
          />
          <OptionField
            label="Text colour"
            type="color"
            :model-value="get(['plugins', 'tooltip', 'bodyColor'], '#cbd5e1')"
            @update:model-value="set(['plugins', 'tooltip', 'bodyColor'], $event)"
          />
          <OptionField
            label="Corner radius"
            type="range"
            :min="0"
            :max="20"
            suffix="px"
            :model-value="Number(get(['plugins', 'tooltip', 'cornerRadius'], 10))"
            @update:model-value="set(['plugins', 'tooltip', 'cornerRadius'], $event)"
          />
        </template>

        <template v-else-if="section.id === 'axes'">
          <template v-if="showAxes">
            <OptionField
              label="Begin at zero"
              type="toggle"
              :model-value="Boolean(get(['scales', 'y', 'beginAtZero'], true))"
              testid="option-begin-at-zero"
              @update:model-value="set(['scales', 'y', 'beginAtZero'], $event)"
            />
            <OptionField
              label="Stack values"
              type="toggle"
              :model-value="Boolean(get(['scales', 'y', 'stacked'], false))"
              @update:model-value="setStacked(Boolean($event))"
            />
            <OptionField
              label="Horizontal grid"
              type="toggle"
              :model-value="get(['scales', 'y', 'grid', 'display'], true) !== false"
              @update:model-value="set(['scales', 'y', 'grid', 'display'], $event)"
            />
            <OptionField
              label="Vertical grid"
              type="toggle"
              :model-value="get(['scales', 'x', 'grid', 'display'], false) === true"
              @update:model-value="set(['scales', 'x', 'grid', 'display'], $event)"
            />
            <OptionField
              label="X-axis title"
              type="text"
              placeholder="e.g. Month"
              :model-value="get(['scales', 'x', 'title', 'text'], '')"
              @update:model-value="setAxisTitle('x', $event)"
            />
            <OptionField
              label="Y-axis title"
              type="text"
              placeholder="e.g. Revenue"
              :model-value="get(['scales', 'y', 'title', 'text'], '')"
              @update:model-value="setAxisTitle('y', $event)"
            />
            <template v-if="isMixed">
              <OptionField
                label="Right axis title"
                type="text"
                placeholder="e.g. Growth %"
                testid="option-y1-title"
                :model-value="get(['scales', 'y1', 'title', 'text'], '')"
                @update:model-value="setAxisTitle('y1', $event)"
              />
              <OptionField
                label="Right axis starts at zero"
                type="toggle"
                :model-value="Boolean(get(['scales', 'y1', 'beginAtZero'], true))"
                @update:model-value="set(['scales', 'y1', 'beginAtZero'], $event)"
              />
              <OptionField
                label="Right axis grid"
                type="toggle"
                :model-value="get(['scales', 'y1', 'grid', 'display'], false) === true"
                @update:model-value="set(['scales', 'y1', 'grid', 'display'], $event)"
              />
            </template>
            <OptionField
              label="Tick colour"
              type="color"
              :model-value="get(['scales', 'x', 'ticks', 'color'], '#64748b')"
              @update:model-value="set(['scales', 'x', 'ticks', 'color'], $event)"
            />
          </template>

          <template v-else-if="isRadar">
            <OptionField
              label="Begin at zero"
              type="toggle"
              :model-value="Boolean(get(['scales', 'r', 'beginAtZero'], true))"
              @update:model-value="set(['scales', 'r', 'beginAtZero'], $event)"
            />
            <OptionField
              label="Radial grid"
              type="toggle"
              :model-value="get(['scales', 'r', 'grid', 'display'], true) !== false"
              @update:model-value="set(['scales', 'r', 'grid', 'display'], $event)"
            />
            <OptionField
              label="Angle lines"
              type="toggle"
              :model-value="get(['scales', 'r', 'angleLines', 'display'], true) !== false"
              @update:model-value="set(['scales', 'r', 'angleLines', 'display'], $event)"
            />
          </template>
        </template>

        <template v-else-if="section.id === 'animation'">
          <OptionField
            label="Duration"
            type="range"
            :min="0"
            :max="1600"
            :step="50"
            suffix="ms"
            :model-value="Number(get(['animation', 'duration'], 650))"
            testid="option-animation-duration"
            @update:model-value="set(['animation', 'duration'], $event)"
          />
          <OptionField
            label="Easing"
            type="select"
            :options="EASING_OPTIONS.map((easing) => ({ label: easing, value: easing }))"
            :model-value="get(['animation', 'easing'], 'easeOutQuart')"
            testid="option-animation-easing"
            @update:model-value="set(['animation', 'easing'], $event)"
          />
          <p class="section__note">
            Set the duration to 0 to disable entrance animation entirely.
          </p>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
.style-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.style-editor__intro {
  margin: 0 0 3px;
  color: var(--cs-muted);
  font-size: 11.5px;
  line-height: 1.45;
}

.section {
  border: 1px solid var(--cs-border);
  border-radius: var(--cs-radius-md);
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-sm);
  overflow: hidden;
}

.section__head {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  background: transparent;
  text-align: left;
  transition: background 0.16s ease;
}

.section__head:hover {
  background: var(--cs-surface-2);
}

.section.is-open .section__head {
  background: var(--cs-surface-2);
  border-bottom: 1px solid var(--cs-border);
}

.section__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  border-radius: 8px;
  background: var(--cs-accent-soft);
  color: var(--cs-accent-strong);
}

.section__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.section__title {
  color: var(--cs-text);
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1.3;
}

.section__hint {
  overflow: hidden;
  color: var(--cs-faint);
  font-size: 10px;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.section__chevron {
  display: inline-flex;
  color: var(--cs-faint);
  transition: transform 0.18s ease;
}

.section__chevron.is-open {
  transform: rotate(180deg);
}

.section__body {
  padding: 6px 12px 12px;
  animation: cs-fade-in 0.16s ease;
}

.section__note {
  margin: 8px 0 0;
  color: var(--cs-faint);
  font-size: 10.5px;
  line-height: 1.45;
}

@media (max-width: 560px) {
  .section__hint {
    white-space: normal;
  }
}
</style>
