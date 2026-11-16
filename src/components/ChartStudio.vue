<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Chart } from 'chart.js';
import {
  Braces,
  Check,
  Download as DownloadIcon,
  Eye,
  Layers,
  Moon,
  Redo2,
  RotateCcw as ReplayIcon,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Undo2,
  Upload,
} from '@lucide/vue';
import type {
  ChartConfig,
  ChartKind,
  ChartPreset,
  StudioData,
  ThemeMode,
} from '../types/chart';
import {
  AUTOSAVE_DEBOUNCE,
  CHART_TYPE_MAP,
  DEFAULT_CHART_HEIGHT,
  PALETTE,
  STORAGE_KEYS,
} from '../lib/constants';
import {
  applyKind,
  combineKind,
  configToKind,
  createDefaultConfig,
  normalizeConfig,
  parseImport,
  synchronizeMixedConfig,
} from '../lib/factory';
import {
  loadCustomPresets,
  persistCustomPresets,
  getBuiltinPresets,
} from '../lib/presets';
import {
  buildShareUrl,
  copyText,
  deepClone,
  readShareHash,
  toHexColor,
} from '../lib/utils';
import { notify } from '../lib/toast';
import { useHistory } from '../composables/useHistory';
import { useTheme } from '../composables/useTheme';
import { useStudioActivation } from '../composables/useStudioActivation';
import ChartTypePicker from './ChartTypePicker.vue';
import ChartPreview from './ChartPreview.vue';
import DataEditor from './DataEditor.vue';
import StyleEditor from './StyleEditor.vue';
import JsonPanel from './JsonPanel.vue';
import InfoIcon from './InfoIcon.vue';
import PresetDialog from './PresetDialog.vue';
import ImportDialog from './ImportDialog.vue';
import ToastStack from './ToastStack.vue';

type TabKey = 'data' | 'style' | 'json' | 'preview';
type ChangeMode = 'debounce' | 'now' | 'skip';
type SaveState = 'idle' | 'saved' | 'saving' | 'off';

const props = withDefaults(
  defineProps<{
    modelValue?: ChartConfig | null;
    title?: string;
    storageKey?: string | null;
    defaultTheme?: ThemeMode;
    themeScope?: 'self' | 'document';
    showPresets?: boolean;
    showImport?: boolean;
    showShare?: boolean;
    chartHeight?: number;
    autosave?: boolean;
  }>(),
  {
    modelValue: null,
    title: 'Playground',
    storageKey: null,
    defaultTheme: 'system',
    themeScope: 'self',
    showPresets: true,
    showImport: true,
    showShare: true,
    chartHeight: DEFAULT_CHART_HEIGHT,
    autosave: true,
  },
);

const emit = defineEmits<{
  (event: 'update:modelValue', config: ChartConfig): void;
  (event: 'change', config: ChartConfig): void;
  (event: 'ready', chart: Chart): void;
  (event: 'share', url: string): void;
  (event: 'save-preset', preset: ChartPreset): void;
}>();

const rootRef = ref<HTMLDivElement | null>(null);
const previewRef = ref<InstanceType<typeof ChartPreview> | null>(null);
const activeTab = ref<TabKey>('data');
const presetsOpen = ref(false);
const importOpen = ref(false);
const combineMode = ref(false);

const { resolved: resolvedTheme, toggle: toggleTheme } = useTheme(rootRef, {
  storageKey: STORAGE_KEYS.theme,
  defaultMode: props.defaultTheme,
  documentScope: props.themeScope === 'document',
});

let activeShareHash: string | null = null;

function loadInitialConfig(): ChartConfig {
  if (typeof window !== 'undefined') {
    try {
      const shared = readShareHash(window.location.hash);
      if (shared) {
        const result = parseImport(shared);
        if (result.ok && result.config) {
          activeShareHash = window.location.hash;
          return result.config;
        }
      }
    } catch {
      // Ignore malformed share links and fall through.
    }

    if (props.storageKey) {
      try {
        const stored = window.localStorage.getItem(props.storageKey);
        if (stored) {
          const result = parseImport(JSON.parse(stored));
          if (result.ok && result.config) return result.config;
        }
      } catch {
        // Ignore unavailable or malformed local storage.
      }
    }
  }

  if (props.modelValue) {
    try {
      return normalizeConfig(props.modelValue);
    } catch {
      // Fall back to the curated default below.
    }
  }

  return createDefaultConfig();
}

const config = ref<ChartConfig>(loadInitialConfig());

const kind = computed(() => configToKind(config.value));
const kindMeta = computed(() => CHART_TYPE_MAP[kind.value]);
const dataPointCount = computed(() =>
  config.value.data.datasets.reduce((total, dataset) => total + dataset.data.length, 0),
);

function sparkHeight(index: number): string {
  const values = config.value.data.datasets.flatMap((d) => d.data as number[]);
  if (!values.length) return '40%';
  const max = Math.max(...values);
  const val = values[index % values.length] ?? 0;
  return `${Math.max(25, (val / max) * 70)}%`;
}
const activation = useStudioActivation();
const historyState = useHistory(config.value);

function hasStoredConfig(key: string | null): boolean {
  if (!key || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

const saveState = ref<SaveState>(
  props.storageKey && props.autosave
    ? hasStoredConfig(props.storageKey)
      ? 'saved'
      : 'idle'
    : 'off',
);

let autosaveTimer: ReturnType<typeof setTimeout> | null = null;

function emitConfig(next: ChartConfig) {
  const snapshot = deepClone(next);
  emit('update:modelValue', snapshot);
  emit('change', snapshot);
}

/**
 * Once the shared configuration has been loaded and edited, the stale
 * share hash must go — otherwise reloading the page would restore the old
 * shared chart instead of the newer locally autosaved one.
 */
function clearActiveShareHash() {
  if (!activeShareHash || typeof window === 'undefined') return;
  const hash = activeShareHash;
  activeShareHash = null;
  if (window.location.hash !== hash) return;
  try {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`,
    );
  } catch {
    // Restricted embedding contexts may block history updates; editing
    // should still proceed.
  }
}

function commit(next: ChartConfig, mode: ChangeMode = 'debounce') {
  clearActiveShareHash();
  config.value = next;
  emitConfig(next);
  if (mode === 'now') historyState.pushNow(next);
  else if (mode === 'debounce') historyState.schedule(next);
}

const selectedKind = computed<ChartKind>({
  get: () => kind.value,
  set: (nextKind) => {
    if (combineMode.value) {
      if (nextKind === 'mixed' && kind.value === 'mixed') return;
      commit(
        nextKind === 'mixed'
          ? applyKind('mixed', config.value)
          : combineKind(nextKind, config.value),
        'now',
      );
      activeTab.value = 'data';
      return;
    }

    if (nextKind === kind.value) return;
    commit(applyKind(nextKind, config.value), 'now');
    activeTab.value = 'data';
  },
});

function toggleCombineMode() {
  combineMode.value = !combineMode.value;
  activeTab.value = 'data';
  notify(
    combineMode.value
      ? 'Combine mode on. Click chart types to add them to one chart.'
      : 'Combine mode off. Each chart type now replaces the chart.',
    'info',
  );
}

function updateData(data: StudioData) {
  // Switching a dataset to scatter/bubble must also update the shared scale
  // mode and convert the other datasets to matching point objects.
  commit(synchronizeMixedConfig({ ...config.value, data }), 'debounce');
}

function updateOptions(options: Record<string, any>) {
  commit(synchronizeMixedConfig({ ...config.value, options }), 'debounce');
}

function undo() {
  const next = historyState.undo(config.value);
  if (!next) return;
  commit(next, 'skip');
}

function redo() {
  const next = historyState.redo();
  if (!next) return;
  commit(next, 'skip');
}

function resetConfig() {
  const ok = typeof window !== 'undefined' ? window.confirm('Reset chart to defaults? Current changes will be lost.') : true;
  if (!ok) return;
  const base = createDefaultConfig();
  commit(base, 'now');
  combineMode.value = false;
  notify('Chart reset', 'info');
}

const builtinPresets = getBuiltinPresets();
const customPresets = ref<ChartPreset[]>(loadCustomPresets());
const allPresets = computed(() => [...builtinPresets, ...customPresets.value]);

function presetAccent(source: ChartConfig): string {
  const dataset = source.data.datasets[0];
  const color = dataset?.borderColor ?? dataset?.backgroundColor;
  if (typeof color === 'string') return toHexColor(color);
  if (Array.isArray(color) && typeof color[0] === 'string') return toHexColor(color[0]);
  return PALETTE[0].value;
}

function applyPreset(preset: ChartPreset) {
  commit(normalizeConfig(deepClone(preset.config)), 'now');
  activeTab.value = 'data';
  notify(`Applied “${preset.name}”`);
}

function savePreset(name: string) {
  const existing = new Set(customPresets.value.map((preset) => preset.name.toLowerCase()));
  let uniqueName = name;
  let suffix = 2;
  while (existing.has(uniqueName.toLowerCase())) {
    uniqueName = `${name} ${suffix}`;
    suffix += 1;
  }

  const preset: ChartPreset = {
    id: `user-${Date.now().toString(36)}`,
    name: uniqueName,
    description: `${config.value.data.labels.length} labels · ${config.value.data.datasets.length} datasets`,
    accent: presetAccent(config.value),
    builtin: false,
    config: normalizeConfig(deepClone(config.value)),
  };

  customPresets.value = [preset, ...customPresets.value];
  persistCustomPresets(customPresets.value);
  notify(`Saved “${uniqueName}” to your presets`);
  emit('save-preset', preset);
}

function deletePreset(id: string) {
  const target = customPresets.value.find((preset) => preset.id === id);
  customPresets.value = customPresets.value.filter((preset) => preset.id !== id);
  persistCustomPresets(customPresets.value);
  if (target) notify(`Deleted “${target.name}”`, 'info');
}

function applyImport(imported: ChartConfig) {
  commit(normalizeConfig(imported), 'now');
  activeTab.value = 'data';
  notify('Configuration imported successfully');
}

async function share() {
  const url = buildShareUrl(config.value);
  window.history.replaceState(null, '', url);
  activeShareHash = window.location.hash;
  const copied = await copyText(url);
  notify(
    copied
      ? 'Share link copied to clipboard'
      : 'Share link updated in the address bar',
    copied ? 'success' : 'info',
  );
  emit('share', url);
}

function reset() {
  commit(createDefaultConfig(), 'now');
  activeTab.value = 'data';
  notify('Reset to the default chart');
}

function download() {
  previewRef.value?.download();
}

function replayPreview() {
  previewRef.value?.replay();
}

function openPresets() {
  presetsOpen.value = true;
}

function openImport() {
  importOpen.value = true;
}

watch(
  () => props.modelValue,
  (value) => {
    if (!value) return;
    try {
      if (JSON.stringify(value) === JSON.stringify(config.value)) return;
    } catch {
      // Comparison failed, adopt the incoming config anyway.
    }
    const next = normalizeConfig(value);
    config.value = next;
    historyState.reset(next);
  },
  { deep: true },
);

function persistNow() {
  if (!props.storageKey || !props.autosave) return;
  try {
    window.localStorage.setItem(props.storageKey, JSON.stringify(config.value));
    saveState.value = 'saved';
  } catch {
    saveState.value = 'off';
  }
}

/** Write a pending debounced change immediately (unmount/page hide). */
function flushAutosave() {
  if (!autosaveTimer) return;
  clearTimeout(autosaveTimer);
  autosaveTimer = null;
  persistNow();
}

watch(
  config,
  () => {
    if (!props.storageKey || !props.autosave) return;
    saveState.value = 'saving';
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      autosaveTimer = null;
      persistNow();
    }, AUTOSAVE_DEBOUNCE);
  },
  { deep: true },
);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
  );
}

function onKeydown(event: KeyboardEvent) {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
  if (isEditableTarget(event.target)) return;

  // With multiple studios on one page, only the studio that last received
  // focus/pointer interaction should react to the global undo/redo keys.
  const insideRoot =
    event.target instanceof Node && Boolean(rootRef.value?.contains(event.target));
  if (!insideRoot && !activation.isActive()) return;

  const key = event.key.toLowerCase();
  if (key === 'z') {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
  } else if (key === 'y') {
    event.preventDefault();
    redo();
  }
}

const tabs = [
  { id: 'data' as const, label: 'Data', icon: Layers, mobileOnly: false },
  { id: 'style' as const, label: 'Style', icon: SlidersHorizontal, mobileOnly: false },
  { id: 'json' as const, label: 'JSON', icon: Braces, mobileOnly: false },
  { id: 'preview' as const, label: 'Preview', icon: Eye, mobileOnly: true },
];

const tabInfo = {
  data: 'Edit labels and dataset values. Every change appears in the preview right away.',
  style: 'Change the chart look: title, legend, tooltip, axes, bar shape and animation.',
  json: 'View, copy or download the full Chart.js config. You can import it here too.',
  preview: 'See the chart live. Export a PNG, copy a share link or replay the animation.',
} as Record<TabKey, string>;

const tabButtons = ref<HTMLButtonElement[]>([]);

const activeTabMeta = computed(
  () => tabs.find((tab) => tab.id === activeTab.value) ?? tabs[0],
);

function setTabButtonRef(element: unknown, index: number) {
  if (element instanceof HTMLButtonElement) tabButtons.value[index] = element;
}

function setTab(tab: TabKey) {
  activeTab.value = tab;
  if (tab === 'preview') nextTick(() => rootRef.value?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
}

function onTabKeydown(event: KeyboardEvent, index: number) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();

  let next = index;
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    next = (index + 1) % tabs.length;
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    next = (index - 1 + tabs.length) % tabs.length;
  } else if (event.key === 'Home') {
    next = 0;
  } else if (event.key === 'End') {
    next = tabs.length - 1;
  }

  setTab(tabs[next].id);
  nextTick(() => tabButtons.value[next]?.focus());
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('pagehide', flushAutosave);
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  window.removeEventListener('pagehide', flushAutosave);
  // Do not drop the last few keystrokes when the host unmounts before the
  // debounce fires.
  flushAutosave();
});

defineExpose({
  undo,
  redo,
  share,
  download,
  reset,
  openPresets,
  openImport,
  getConfig: () => deepClone(config.value),
});
</script>

<template>
  <div
    ref="rootRef"
    class="cs-root studio"
    :data-theme="resolvedTheme"
    data-testid="studio"
    @pointerdown.capture="activation.activate"
    @focusin="activation.activate"
  >
    <div class="studio__aura" aria-hidden="true" />

    <header class="studio__top">
      <div class="studio__brand">
        <span class="studio__mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 19V9" />
            <path d="M10 19V5" />
            <path d="M16 19v-7" />
            <path d="m4 9 6-4 6 4 4-3" opacity="0.6" />
          </svg>
        </span>
        <div class="studio__title-wrap">
          <div class="studio__title-row">
            <h2 class="studio__title">{{ title }}</h2>
            <span class="cs-badge cs-badge--live"><span class="cs-live-dot" /> Live</span>
          </div>
          <p class="studio__subtitle">Chart.js studio · v1.0</p>
        </div>
      </div>

      <div class="studio__actions">
        <div class="studio__group" role="group" aria-label="History">
          <button
            type="button"
            class="cs-icon-btn"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            :disabled="!historyState.canUndo.value"
            data-testid="undo"
            @click="undo"
          >
            <Undo2 />
          </button>
          <button
            type="button"
            class="cs-icon-btn"
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            :disabled="!historyState.canRedo.value"
            data-testid="redo"
            @click="redo"
          >
            <Redo2 />
          </button>
          <button
            type="button"
            class="cs-icon-btn"
            title="Reset chart to defaults"
            aria-label="Reset"
            data-testid="reset"
            @click="resetConfig"
          >
            <ReplayIcon />
          </button>
        </div>

        <span class="cs-divider" />

        <button
          type="button"
          class="studio__combine"
          :class="{ 'is-on': combineMode }"
          role="switch"
          :aria-checked="combineMode"
          title="Combine mode: click chart types to add them to one chart"
          data-testid="combine-toggle"
          @click="toggleCombineMode"
        >
          <Layers :size="13" />
          <span class="studio__combine-label">Combine</span>
          <span class="studio__switch" aria-hidden="true"><span /></span>
        </button>

        <span class="cs-divider" />

        <button
          v-if="showPresets"
          type="button"
          class="cs-btn cs-btn--ghost studio__action"
          data-testid="open-presets"
          @click="openPresets"
        >
          <Sparkles />
          <span class="studio__action-label">Presets</span>
        </button>
        <button
          v-if="showImport"
          type="button"
          class="cs-btn cs-btn--ghost studio__action"
          data-testid="open-import"
          @click="openImport"
        >
          <Upload />
          <span class="studio__action-label">Import</span>
        </button>
        <button
          v-if="showShare"
          type="button"
          class="cs-btn cs-btn--ghost studio__action"
          data-testid="share"
          @click="share"
        >
          <Share2 />
          <span class="studio__action-label">Share</span>
        </button>

        <span class="cs-divider studio__divider--theme" />

        <button
          type="button"
          class="cs-icon-btn cs-icon-btn--bordered"
          :title="resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          :aria-label="resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          data-testid="theme-toggle"
          @click="toggleTheme"
        >
          <Sun v-if="resolvedTheme === 'dark'" />
          <Moon v-else />
        </button>
      </div>
    </header>

    <div class="studio__typebar">
      <div class="studio__typebar-head">
        <span class="studio__eyebrow">Chart type</span>
        <span
          v-if="combineMode"
          class="studio__typebar-hint studio__typebar-hint--combine"
        >
          Combine mode: click chart types to add them
        </span>
        <span v-else class="studio__typebar-hint">{{ kindMeta.label }} · {{ config.data.datasets.length }} datasets</span>
        <InfoIcon
          title="Chart type"
          content="Pick the chart type you need: bar, line, doughnut, pie, radar, bubble, scatter and combination. Each type has its own data and style options. Turn on Combine mode to click types and build one chart."
          size="sm"
        />
      </div>
      <ChartTypePicker v-model="selectedKind" :combine="combineMode" />
    </div>

    <div class="studio__workspace">
      <section
        class="studio__config"
        :class="{ 'is-preview-tab': activeTab === 'preview' }"
      >
        <div class="studio-tabs-wrap">
          <div class="studio-tabs" role="tablist" aria-label="Editor sections">
            <button
              v-for="(tab, index) in tabs"
              :key="tab.id"
              :id="`studio-tab-${tab.id}`"
              :ref="(element) => setTabButtonRef(element, index)"
              type="button"
              class="studio-tabs__item"
              :class="{ 'is-active': activeTab === tab.id, 'is-mobile-only': tab.mobileOnly }"
              role="tab"
              :aria-selected="activeTab === tab.id"
              :aria-controls="`panel-${tab.id}`"
              :tabindex="activeTab === tab.id ? 0 : -1"
              :data-testid="`tab-${tab.id}`"
              @click="setTab(tab.id)"
              @keydown="onTabKeydown($event, index)"
            >
              <component :is="tab.icon" :size="13" />
              <span>{{ tab.label }}</span>
            </button>
          </div>
          <InfoIcon
            :title="`${activeTabMeta.label} editor`"
            :content="tabInfo[activeTab]"
            size="sm"
            test-id="tab-info"
          />
        </div>

        <div class="studio__config-body">
          <div
            v-show="activeTab === 'data'"
            id="panel-data"
            role="tabpanel"
            aria-labelledby="studio-tab-data"
            :aria-hidden="activeTab !== 'data'"
          >
            <DataEditor :data="config.data" :kind="kind" @update:data="updateData" />
          </div>

          <div
            v-show="activeTab === 'style'"
            id="panel-style"
            role="tabpanel"
            aria-labelledby="studio-tab-style"
            :aria-hidden="activeTab !== 'style'"
          >
            <StyleEditor :options="config.options" :kind="kind" @update:options="updateOptions" />
          </div>

          <div
            v-show="activeTab === 'json'"
            id="panel-json"
            role="tabpanel"
            aria-labelledby="studio-tab-json"
            :aria-hidden="activeTab !== 'json'"
          >
            <JsonPanel
              :config="config"
              :show-import="showImport"
              @open-import="openImport"
            />
          </div>
        </div>
      </section>

      <aside
        id="panel-preview"
        class="studio__preview"
        :class="{ 'is-mobile-active': activeTab === 'preview' }"
      >
        <ChartPreview
          ref="previewRef"
          :config="config"
          :kind="kind"
          :height="chartHeight"
          @ready="emit('ready', $event)"
        />
        <div class="studio__preview-note">
          <span class="studio__note-dot" />
          <p>
            Charts are rendered locally with
            <strong>Chart.js {{ '4' }}</strong> — no images, no server round-trips.
          </p>
        </div>

        <div class="studio__snapshot" aria-label="Chart snapshot">
          <div class="studio__snapshot-head">
            <span class="studio__eyebrow">Chart snapshot</span>
            <span class="studio__snapshot-badge">{{ kindMeta.label }}</span>
          </div>

          <div class="studio__snapshot-visual" aria-hidden="true">
            <div class="studio__sparkline">
              <span v-for="n in 6" :key="n" class="studio__spark-bar" :style="{ height: sparkHeight(n) }"></span>
            </div>
            <span class="studio__spark-label">{{ config.data.labels.length }} points</span>
          </div>

          <dl class="studio__snapshot-stats">
            <div>
              <dt>Labels</dt>
              <dd>{{ config.data.labels.length }}</dd>
            </div>
            <div>
              <dt>Datasets</dt>
              <dd>{{ config.data.datasets.length }}</dd>
            </div>
            <div>
              <dt>Points</dt>
              <dd>{{ dataPointCount }}</dd>
            </div>
          </dl>

          <div class="studio__snapshot-actions">
            <button
              type="button"
              class="studio__snapshot-action"
              title="Export the chart as a PNG"
              @click="download"
            >
              <DownloadIcon :size="12" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              class="studio__snapshot-action"
              title="Copy a shareable link"
              @click="share"
            >
              <Share2 :size="12" />
              <span>Share</span>
            </button>
            <button
              type="button"
              class="studio__snapshot-action"
              title="Replay the chart animation"
              @click="replayPreview"
            >
              <ReplayIcon :size="12" />
              <span>Replay</span>
            </button>
          </div>
        </div>
      </aside>
    </div>

    <footer class="studio__foot">
      <span class="studio__save" :class="`studio__save--${saveState}`">
        <Check v-if="saveState === 'saved'" :size="12" />
        <span v-else class="studio__save-dot" />
        {{ saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Autosaved locally' : saveState === 'idle' ? 'Autosave on' : 'Session only' }}
      </span>
      <span class="studio__foot-hint">
        <span class="cs-kbd">Ctrl</span>
        <span class="cs-kbd">Z</span>
        undo ·
        <span class="cs-kbd">Shift</span>
        <span class="cs-kbd">Ctrl</span>
        <span class="cs-kbd">Z</span>
        redo
      </span>
    </footer>

    <PresetDialog
      v-if="showPresets"
      v-model="presetsOpen"
      :presets="allPresets"
      :theme="resolvedTheme"
      @apply="applyPreset"
      @save="savePreset"
      @delete="deletePreset"
    />
    <ImportDialog
      v-if="showImport"
      v-model="importOpen"
      :current="config"
      :theme="resolvedTheme"
      @apply="applyImport"
    />
    <ToastStack :theme="resolvedTheme" />
  </div>
</template>

<style scoped>
.studio {
  position: relative;
  padding: 10px;
  border: 1px solid var(--cs-border);
  border-radius: 20px;
  background: var(--cs-bg);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.45) inset,
    var(--cs-shadow-lg);
  isolation: isolate;
}

.studio__aura {
  position: absolute;
  z-index: -1;
  top: -80px;
  left: 8%;
  width: 60%;
  height: 180px;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(99, 102, 241, 0.2), transparent);
  filter: blur(50px);
  pointer-events: none;
}

.studio__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px 10px;
  border-bottom: 1px solid var(--cs-border);
}

.studio__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.studio__mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  border-radius: 9px;
  background: linear-gradient(135deg, #6366f1, #06b6d4);
  color: #fff;
  box-shadow:
    0 6px 14px -8px rgba(99, 102, 241, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.studio__title-wrap {
  min-width: 0;
}

.studio__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.studio__title {
  margin: 0;
  overflow: hidden;
  color: var(--cs-text);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.025em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.studio__subtitle {
  margin: 1px 0 0;
  color: var(--cs-faint);
  font-size: 9px;
  font-weight: 500;
}

.studio__top .cs-badge--live {
  height: 20px;
  padding: 0 7px;
  font-size: 9px;
}

.studio__actions {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-wrap: nowrap;
}

.studio__group {
  display: flex;
  gap: 1px;
}

.studio__group .cs-icon-btn {
  width: 28px;
  height: 28px;
}

.studio__action {
  height: 28px;
  padding: 0 8px;
  font-size: 11px;
}

.studio__action-label {
  display: inline;
}

.studio__combine {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--cs-border);
  border-radius: 8px;
  background: var(--cs-surface-2);
  color: var(--cs-muted);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    color 0.16s ease;
}

.studio__combine:hover {
  border-color: var(--cs-border-strong);
  color: var(--cs-text);
}

.studio__combine.is-on {
  border-color: color-mix(in srgb, var(--cs-accent) 40%, transparent);
  background: var(--cs-accent-soft);
  color: var(--cs-accent-strong);
}

.studio__switch {
  position: relative;
  display: inline-flex;
  width: 28px;
  height: 16px;
  flex: 0 0 28px;
  border: 1px solid var(--cs-border-strong);
  border-radius: 99px;
  background: var(--cs-surface-3);
  transition:
    background 0.16s ease,
    border-color 0.16s ease;
}

.studio__switch span {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--cs-muted);
  transition:
    transform 0.16s ease,
    background 0.16s ease;
}

.studio__combine.is-on .studio__switch {
  border-color: transparent;
  background: var(--cs-accent);
}

.studio__combine.is-on .studio__switch span {
  transform: translateX(12px);
  background: #fff;
}

.studio__actions .cs-divider {
  margin: 0 4px;
}

.studio__typebar {
  position: sticky;
  z-index: 20;
  top: 0;
  padding: 6px 10px 6px;
  border: 1px solid var(--cs-border);
  border-radius: 10px;
  background:
    var(--cs-header-gradient),
    var(--cs-surface-2);
  box-shadow: var(--cs-shadow-sm);
}

.studio__typebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.studio__eyebrow {
  color: var(--cs-faint);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.11em;
  text-transform: uppercase;
}

.studio__typebar-hint {
  overflow: hidden;
  color: var(--cs-faint);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 220px;
}

.studio__typebar-hint--combine {
  color: var(--cs-accent-strong);
  font-weight: 600;
}

.studio__workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 8px;
  padding: 6px 0;
}

.studio__config {
  min-width: 0;
}

.studio-tabs-wrap {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 8px;
}

.studio-tabs {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1;
  min-width: 0;
  padding: 3px;
  border: 1px solid var(--cs-border);
  border-radius: 10px;
  background: var(--cs-surface-2);
}

.studio-tabs__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 30px;
  flex: 1;
  padding: 0 9px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--cs-muted);
  font-size: 11px;
  font-weight: 600;
  transition:
    background 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease;
}

.studio-tabs__item:hover {
  color: var(--cs-text);
}

.studio-tabs__item.is-active {
  background: var(--cs-surface);
  color: var(--cs-text);
  box-shadow: var(--cs-shadow-sm);
}

.studio-tabs__item.is-mobile-only {
  display: none;
}

.studio__config-body {
  min-width: 0;
}

.studio__config-body > div {
  animation: cs-fade-in 0.2s ease;
}

.studio__config-body :deep(.data-editor),
.studio__config-body :deep(.style-editor),
.studio__config-body :deep(.json-panel) {
  padding: 12px;
  border: 1px solid var(--cs-border);
  border-radius: var(--cs-radius-lg);
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-sm);
}

.studio__preview {
  position: sticky;
  top: 18px;
  align-self: start;
  min-width: 0;
}

.studio__preview-note {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 10px 4px 0;
}

.studio__note-dot {
  width: 5px;
  height: 5px;
  margin-top: 5px;
  flex: 0 0 5px;
  border-radius: 50%;
  background: var(--cs-accent);
  opacity: 0.6;
}

.studio__preview-note p {
  margin: 0;
  color: var(--cs-faint);
  font-size: 9.5px;
  line-height: 1.45;
}

.studio__preview-note strong {
  color: var(--cs-muted);
  font-weight: 600;
}

.studio__snapshot {
  margin-top: 10px;
  padding: 11px;
  border: 1px solid var(--cs-border);
  border-radius: var(--cs-radius-lg);
  background:
    linear-gradient(180deg, var(--cs-header-gradient), transparent 72%),
    var(--cs-surface);
  box-shadow: var(--cs-shadow-sm);
}

.studio__snapshot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.studio__snapshot-badge {
  padding: 2px 7px;
  border-radius: 99px;
  background: var(--cs-accent-soft);
  color: var(--cs-accent-strong);
  font-size: 9px;
  font-weight: 650;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.studio__snapshot-visual {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 34px;
  padding: 6px 8px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface-2);
  margin-bottom: 8px;
}

.studio__sparkline {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 100%;
}

.studio__spark-bar {
  width: 6px;
  background: linear-gradient(180deg, var(--cs-accent), var(--cs-accent-strong));
  border-radius: 2px;
  opacity: 0.85;
}

.studio__spark-label {
  margin-left: 6px;
  padding-left: 6px;
  border-left: 1px solid var(--cs-border);
  color: var(--cs-muted);
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
}

.studio__snapshot-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  margin: 6px 0 0;
}

.studio__snapshot-stats > div {
  padding: 7px 9px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface-2);
}

.studio__snapshot-stats dt {
  color: var(--cs-faint);
  font-size: 8px;
  font-weight: 650;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.studio__snapshot-stats dd {
  margin: 1px 0 0;
  color: var(--cs-text);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.studio__snapshot-actions {
  display: flex;
  gap: 5px;
  margin-top: 7px;
}

.studio__snapshot-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 29px;
  flex: 1;
  min-width: 0;
  padding: 0 7px;
  border: 1px solid var(--cs-border);
  border-radius: 8px;
  background: var(--cs-surface);
  color: var(--cs-muted);
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    color 0.16s ease;
}

.studio__snapshot-action:hover {
  border-color: color-mix(in srgb, var(--cs-accent) 32%, transparent);
  background: var(--cs-accent-soft);
  color: var(--cs-accent-strong);
}

.studio__snapshot-action svg,
.studio__snapshot-action span {
  flex: 0 0 auto;
}

.studio__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 12px 2px;
  border-top: 1px solid var(--cs-border);
  color: var(--cs-faint);
  font-size: 9.5px;
}

.studio__save {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 500;
}

.studio__save--saved {
  color: var(--cs-success);
}

.studio__save--off {
  color: var(--cs-faint);
}

.studio__save-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.studio__save--saving .studio__save-dot {
  animation: cs-pulse 1s ease-in-out infinite;
}

.studio__foot-hint {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.studio__foot-hint .cs-kbd {
  height: 17px;
  min-width: 18px;
  font-size: 8.5px;
}

@keyframes cs-pulse {
  50% {
    opacity: 0.25;
  }
}

@media (max-width: 1080px) {
  .studio__action-label,
  .studio__combine-label {
    display: none;
  }

  .studio__action {
    width: 32px;
    padding: 0;
  }

  .studio__combine {
    padding: 0 7px;
  }

  .studio__workspace {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  }
}

@media (max-width: 900px) {
  .studio {
    padding: 10px;
    border-radius: 20px;
  }

  .studio__top {
    flex-wrap: wrap;
    padding: 6px 6px 10px;
    gap: 8px;
  }

  .studio__subtitle {
    display: none;
  }

  .studio__divider--theme {
    display: none;
  }

  .studio__actions {
    gap: 2px;
  }

  .studio__typebar {
    padding: 9px 6px 8px;
  }

  .studio__workspace {
    grid-template-columns: minmax(0, 1fr);
    padding: 10px 0;
    gap: 10px;
  }

  .studio-tabs__item.is-mobile-only {
    display: inline-flex;
  }

  .studio__config.is-preview-tab .studio__config-body {
    display: none;
  }

  .studio__config.is-preview-tab .studio-tabs-wrap {
    margin-bottom: 0;
  }

  .studio__preview {
    display: none;
    position: static;
  }

  .studio__preview.is-mobile-active {
    display: block;
    animation: cs-fade-up 0.22s ease;
  }

  .studio__config-body :deep(.data-editor),
  .studio__config-body :deep(.style-editor),
  .studio__config-body :deep(.json-panel) {
    padding: 12px;
  }

  .studio__foot {
    padding: 9px 6px 0;
  }
}

@media (max-width: 600px) {
  .studio__actions .cs-divider {
    display: none;
  }

  .studio__title {
    font-size: 14px;
  }

  .studio__mark {
    width: 32px;
    height: 32px;
    flex-basis: 32px;
  }

  .studio__group .cs-icon-btn {
    width: 29px;
    height: 29px;
  }

  .studio__action {
    width: 29px;
    height: 29px;
  }

  .studio__brand {
    gap: 8px;
  }

  .studio__top {
    gap: 6px;
  }

  .studio__actions {
    margin-left: auto;
  }

  .studio__foot-hint {
    display: none;
  }

  .studio-tabs__item {
    padding: 0 6px;
    font-size: 10.5px;
    gap: 5px;
  }

  .studio-tabs__item svg {
    display: none;
  }
}
</style>
