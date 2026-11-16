<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AlertTriangle, FileJson, Info, UploadCloud } from '@lucide/vue';
import type { ChartConfig, ResolvedTheme } from '../types/chart';
import { CHART_TYPE_MAP } from '../lib/constants';
import { configToKind, parseImport } from '../lib/factory';
import { notify } from '../lib/toast';
import ModalDialog from './ModalDialog.vue';

const props = defineProps<{
  modelValue: boolean;
  current: ChartConfig;
  theme: ResolvedTheme;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'apply', config: ChartConfig): void;
}>();

const text = ref('');
const filename = ref('');
const dragging = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      text.value = '';
      filename.value = '';
      dragging.value = false;
    }
  },
);

const analysis = computed(() => {
  if (!text.value.trim()) return null;
  // `parseImport` strips a UTF-8 BOM and validates the payload in one place.
  return parseImport(text.value, props.current);
});

const previewKind = computed(() => {
  if (!analysis.value?.config) return null;
  return CHART_TYPE_MAP[configToKind(analysis.value.config)];
});

const canApply = computed(
  () => Boolean(analysis.value?.ok && analysis.value.config),
);

function close() {
  emit('update:modelValue', false);
}

function apply() {
  if (!analysis.value?.config) {
    notify('Fix the validation errors before importing', 'error');
    return;
  }
  emit('apply', analysis.value.config);
  close();
}

function useCurrent() {
  text.value = JSON.stringify(props.current, null, 2);
  filename.value = '';
}

function formatJson() {
  try {
    const parsed = JSON.parse(text.value.replace(/^\uFEFF/, ''));
    text.value = JSON.stringify(parsed, null, 2);
    notify('JSON formatted');
  } catch {
    notify('That is not valid JSON yet', 'error');
  }
}

async function readFile(file: File | undefined) {
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) {
    notify('File is too large — maximum size is 2 MB', 'error');
    return;
  }
  try {
    text.value = await file.text();
    filename.value = file.name;
    notify(`Loaded ${file.name}`);
  } catch {
    notify('Could not read that file', 'error');
  }
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  void readFile(input.files?.[0]);
  input.value = '';
}

function onDrop(event: DragEvent) {
  dragging.value = false;
  void readFile(event.dataTransfer?.files?.[0]);
}
</script>

<template>
  <ModalDialog
    :model-value="modelValue"
    title="Import chart configuration"
    description="Paste a full Chart.js config or just the data object. Existing options are kept when you import data only."
    :theme="theme"
    size="lg"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="import">
      <div
        class="import__drop"
        :class="{ 'is-dragging': dragging }"
        role="button"
        tabindex="0"
        aria-label="Upload a JSON file"
        @click="fileInput?.click()"
        @keydown.enter.prevent="fileInput?.click()"
        @keydown.space.prevent="fileInput?.click()"
        @dragenter.prevent="dragging = true"
        @dragover.prevent="dragging = true"
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <span class="import__drop-icon"><UploadCloud :size="20" /></span>
        <div class="import__drop-text">
          <strong>Drop a .json file</strong>
          <span>or click to browse · max 2 MB</span>
        </div>
        <span v-if="filename" class="cs-badge">{{ filename }}</span>
      </div>
      <input
        ref="fileInput"
        type="file"
        accept=".json,application/json"
        class="import__file"
        data-testid="import-file"
        @change="onFileChange"
      />

      <div class="import__editor-head">
        <label for="import-json" class="import__label">JSON</label>
        <div class="import__editor-actions">
          <button type="button" class="cs-btn cs-btn--sm cs-btn--ghost" @click="useCurrent">
            Use current config
          </button>
          <button type="button" class="cs-btn cs-btn--sm cs-btn--ghost" :disabled="!text.trim()" @click="formatJson">
            Format
          </button>
        </div>
      </div>

      <textarea
        id="import-json"
        v-model="text"
        class="cs-textarea import__textarea"
        rows="12"
        spellcheck="false"
        autofocus
        placeholder='{
  "type": "bar",
  "data": {
    "labels": ["Jan", "Feb", "Mar"],
    "datasets": [{ "label": "Revenue", "data": [12, 19, 14] }]
  },
  "options": {}
}'
        data-testid="import-textarea"
      />

      <div v-if="analysis" class="import__feedback" data-testid="import-feedback">
        <div v-if="analysis.errors.length" class="feedback feedback--error" data-testid="import-errors">
          <span class="feedback__icon"><AlertTriangle :size="15" /></span>
          <ul>
            <li v-for="error in analysis.errors" :key="error">{{ error }}</li>
          </ul>
        </div>
        <div v-else class="feedback feedback--success" data-testid="import-summary">
          <span class="feedback__icon"><FileJson :size="15" /></span>
          <span>
            Ready to import
            <template v-if="previewKind">
              <strong>{{ previewKind.label }}</strong> ·
              {{ analysis.config?.data.labels.length }} labels ·
              {{ analysis.config?.data.datasets.length }} datasets
            </template>
          </span>
        </div>
        <div v-if="analysis.warnings.length" class="feedback feedback--warning">
          <span class="feedback__icon"><Info :size="15" /></span>
          <ul>
            <li v-for="warning in analysis.warnings" :key="warning">{{ warning }}</li>
          </ul>
        </div>
      </div>
    </div>

    <template #footer>
      <button type="button" class="cs-btn cs-btn--ghost" data-testid="import-cancel" @click="close">
        Cancel
      </button>
      <button
        type="button"
        class="cs-btn cs-btn--primary"
        :disabled="!text.trim() || (!!analysis && !canApply)"
        data-testid="import-apply"
        @click="apply"
      >
        Import configuration
      </button>
    </template>
  </ModalDialog>
</template>

<style scoped>
.import {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.import__drop {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 13px 15px;
  border: 1px dashed var(--cs-border-strong);
  border-radius: var(--cs-radius-md);
  background: var(--cs-surface-2);
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background 0.16s ease;
}

.import__drop:hover,
.import__drop.is-dragging {
  border-color: var(--cs-accent);
  background: var(--cs-accent-soft);
}

.import__drop-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  border-radius: 10px;
  background: var(--cs-accent-soft);
  color: var(--cs-accent-strong);
}

.import__drop-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.import__drop-text strong {
  color: var(--cs-text);
  font-size: 12px;
  font-weight: 600;
}

.import__drop-text span {
  color: var(--cs-faint);
  font-size: 10px;
}

.import__drop .cs-badge {
  max-width: 180px;
  margin-left: auto;
  overflow: hidden;
  text-overflow: ellipsis;
}

.import__file {
  display: none;
}

.import__editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.import__label {
  color: var(--cs-text-secondary);
  font-size: 11px;
  font-weight: 650;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.import__editor-actions {
  display: flex;
  gap: 4px;
}

.import__editor-actions .cs-btn {
  height: 27px;
  padding: 0 8px;
  font-size: 10.5px;
}

.import__textarea {
  min-height: 250px;
  font-family: var(--cs-mono);
  font-size: 11.5px;
  line-height: 1.55;
  resize: vertical;
}

.import__textarea:focus {
  border-color: var(--cs-accent);
  box-shadow: 0 0 0 3px var(--cs-accent-soft);
}

.import__feedback {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.feedback {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: 9px;
  font-size: 11px;
  line-height: 1.45;
}

.feedback ul {
  margin: 0;
  padding-left: 16px;
}

.feedback li + li {
  margin-top: 3px;
}

.feedback__icon {
  flex: 0 0 auto;
  margin-top: 1px;
}

.feedback--success {
  border-color: color-mix(in srgb, var(--cs-success) 22%, transparent);
  background: var(--cs-success-soft);
  color: var(--cs-success);
}

.feedback--error {
  border-color: color-mix(in srgb, var(--cs-danger) 22%, transparent);
  background: var(--cs-danger-soft);
  color: var(--cs-danger);
}

.feedback--warning {
  border-color: color-mix(in srgb, var(--cs-warning) 24%, transparent);
  background: var(--cs-warning-soft);
  color: var(--cs-warning);
}

@media (max-width: 560px) {
  .import__drop {
    padding: 11px;
  }

  .import__drop .cs-badge {
    display: none;
  }

  .import__textarea {
    min-height: 200px;
  }
}
</style>
