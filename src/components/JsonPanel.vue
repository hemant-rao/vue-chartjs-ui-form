<script setup lang="ts">
import { computed, ref } from 'vue';
import { Braces, Check, Copy, Database, Download, SlidersHorizontal, Upload } from '@lucide/vue';
import type { ChartConfig } from '../types/chart';
import { CHART_TYPE_MAP } from '../lib/constants';
import { configToKind } from '../lib/factory';
import { copyText, downloadText, formatBytes, sanitizeFilename } from '../lib/utils';
import { notify } from '../lib/toast';
import JsonViewer from './JsonViewer.vue';

const props = withDefaults(
  defineProps<{ config: ChartConfig; showImport?: boolean }>(),
  { showImport: true },
);
const emit = defineEmits<{ (event: 'open-import'): void }>();

type ViewKey = 'full' | 'data' | 'options';

const view = ref<ViewKey>('full');
const views = [
  { id: 'full', label: 'Full config', icon: Braces },
  { id: 'data', label: 'Data', icon: Database },
  { id: 'options', label: 'Options', icon: SlidersHorizontal },
] as const;

const selected = computed(() => {
  if (view.value === 'data') return props.config.data;
  if (view.value === 'options') return props.config.options;
  return props.config;
});

const kind = computed(() => configToKind(props.config));
const typeLabel = computed(() => CHART_TYPE_MAP[kind.value]?.label ?? props.config.type);
const json = computed(() => JSON.stringify(selected.value, null, 2));
const bytes = computed(() => new Blob([json.value]).size);

async function copy() {
  const ok = await copyText(json.value);
  notify(ok ? 'Configuration copied to clipboard' : 'Could not access the clipboard', ok ? 'success' : 'error');
}

function download() {
  const name = `${sanitizeFilename(`chart-${kind.value}-config`)}.json`;
  downloadText(json.value, name);
  notify(`Downloaded ${name}`);
}
</script>

<template>
  <section class="json-panel">
    <div class="json-panel__top">
      <div>
        <h3 class="json-panel__title">Configuration</h3>
        <p class="json-panel__hint">
          Standard Chart.js JSON — copy it, download it, or drop it into your app.
        </p>
      </div>
      <span class="cs-badge cs-badge--accent">{{ typeLabel }} · {{ formatBytes(bytes) }}</span>
    </div>

    <div class="json-panel__toolbar">
      <div class="json-tabs" role="tablist" aria-label="JSON view">
        <button
          v-for="item in views"
          :key="item.id"
          type="button"
          role="tab"
          class="json-tabs__item"
          :class="{ 'is-active': view === item.id }"
          :aria-selected="view === item.id"
          :data-testid="`json-tab-${item.id}`"
          @click="view = item.id"
        >
          <component :is="item.icon" :size="13" />
          <span>{{ item.label }}</span>
        </button>
      </div>

      <div class="json-panel__actions">
        <button
          v-if="showImport"
          type="button"
          class="cs-btn cs-btn--sm"
          data-testid="open-import"
          @click="emit('open-import')"
        >
          <Upload /> Import
        </button>
        <button type="button" class="cs-icon-btn cs-icon-btn--bordered" data-testid="copy-json" title="Copy JSON" aria-label="Copy JSON" @click="copy">
          <Copy />
        </button>
        <button type="button" class="cs-icon-btn cs-icon-btn--bordered" data-testid="download-json" title="Download JSON" aria-label="Download JSON" @click="download">
          <Download />
        </button>
      </div>
    </div>

    <JsonViewer :value="selected" />

    <footer class="json-panel__footer">
      <span class="json-panel__valid">
        <Check :size="13" /> Valid Chart.js configuration
      </span>
      <span>{{ config.data.labels.length }} labels · {{ config.data.datasets.length }} datasets</span>
    </footer>
  </section>
</template>

<style scoped>
.json-panel {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.json-panel__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.json-panel__title {
  margin: 0;
  font-size: 13px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.json-panel__hint {
  max-width: 390px;
  margin: 3px 0 0;
  color: var(--cs-faint);
  font-size: 10.5px;
  line-height: 1.45;
}

.json-panel__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.json-tabs {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface-2);
}

.json-tabs__item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--cs-muted);
  font-size: 10.5px;
  font-weight: 600;
  transition:
    background 0.15s ease,
    color 0.15s ease,
    box-shadow 0.15s ease;
}

.json-tabs__item:hover {
  color: var(--cs-text);
}

.json-tabs__item.is-active {
  background: var(--cs-surface);
  color: var(--cs-text);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12);
}

.json-panel__actions {
  display: flex;
  align-items: center;
  gap: 5px;
}

.json-panel__actions .cs-icon-btn {
  width: 32px;
  height: 32px;
}

.json-panel__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--cs-faint);
  font-size: 10px;
}

.json-panel__valid {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--cs-success);
  font-weight: 600;
}

@media (max-width: 560px) {
  .json-panel__top {
    flex-direction: column;
  }

  .json-panel__toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .json-tabs {
    justify-content: space-between;
  }

  .json-tabs__item {
    flex: 1;
    justify-content: center;
    padding: 0 6px;
  }

  .json-panel__actions {
    justify-content: flex-end;
  }
}
</style>
