<script setup lang="ts">
import { computed } from 'vue';
import { useStableId } from '../composables/useStableId';
import { toHexColor } from '../lib/utils';

type FieldType =
  | 'text'
  | 'number'
  | 'select'
  | 'toggle'
  | 'color'
  | 'range'
  | 'segmented'
  | 'textarea';

interface OptionItem {
  label: string;
  value: string | number | boolean;
}

const props = withDefaults(
  defineProps<{
    label: string;
    modelValue: string | number | boolean | null | undefined;
    type?: FieldType;
    options?: OptionItem[];
    min?: number;
    max?: number;
    step?: number;
    suffix?: string;
    hint?: string;
    placeholder?: string;
    disabled?: boolean;
    testid?: string;
  }>(),
  {
    type: 'text',
    options: () => [],
    min: 0,
    max: 100,
    step: 1,
    suffix: '',
    hint: '',
    placeholder: '',
    disabled: false,
    testid: '',
  },
);

const emit = defineEmits<{
  (event: 'update:modelValue', value: string | number | boolean): void;
}>();

const fieldId = useStableId('field');

const displayValue = computed(() => {
  if (props.type === 'range') return `${props.modelValue}${props.suffix}`;
  return props.modelValue;
});

function onText(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}

function onNumber(event: Event) {
  const raw = (event.target as HTMLInputElement).value;
  const parsed = raw === '' ? 0 : Number(raw);
  emit('update:modelValue', Number.isFinite(parsed) ? parsed : 0);
}

function onSelect(event: Event) {
  emit('update:modelValue', (event.target as HTMLSelectElement).value);
}

function onRange(event: Event) {
  emit('update:modelValue', Number((event.target as HTMLInputElement).value));
}

function toggle() {
  if (!props.disabled) emit('update:modelValue', !props.modelValue);
}

function onColor(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}
</script>

<template>
  <div class="field" :class="[`field--${type}`, { 'is-disabled': disabled }]">
    <div class="field__label-wrap">
      <label class="field__label" :for="fieldId">{{ label }}</label>
      <span v-if="hint" class="field__hint">{{ hint }}</span>
    </div>

    <div class="field__control">
      <template v-if="type === 'toggle'">
        <button
          :id="fieldId"
          type="button"
          class="switch"
          :class="{ 'is-on': Boolean(modelValue) }"
          role="switch"
          :aria-checked="Boolean(modelValue)"
          :aria-label="label"
          :disabled="disabled"
          :data-testid="testid || undefined"
          @click="toggle"
        >
          <span class="switch__thumb" />
        </button>
      </template>

      <template v-else-if="type === 'select'">
        <select
          :id="fieldId"
          class="cs-select cs-input--sm"
          :value="modelValue"
          :disabled="disabled"
          :data-testid="testid || undefined"
          @change="onSelect"
        >
          <option v-for="option in options" :key="String(option.value)" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </template>

      <template v-else-if="type === 'segmented'">
        <div class="segmented" role="group" :aria-label="label">
          <button
            v-for="option in options"
            :key="String(option.value)"
            type="button"
            class="segmented__item"
            :class="{ 'is-active': modelValue === option.value }"
            :aria-pressed="modelValue === option.value"
            :disabled="disabled"
            @click="emit('update:modelValue', option.value)"
          >
            {{ option.label }}
          </button>
        </div>
      </template>

      <template v-else-if="type === 'range'">
        <div class="range">
          <input
            :id="fieldId"
            class="cs-input"
            type="range"
            :min="min"
            :max="max"
            :step="step"
            :value="Number(modelValue)"
            :disabled="disabled"
            :data-testid="testid || undefined"
            @input="onRange"
          />
          <span class="range__value">{{ displayValue }}</span>
        </div>
      </template>

      <template v-else-if="type === 'color'">
        <div class="color">
          <input
            :id="fieldId"
            class="cs-input color__swatch"
            type="color"
            :value="toHexColor(modelValue)"
            :disabled="disabled"
            :data-testid="testid || undefined"
            @input="onColor"
          />
          <code class="color__value">{{ String(modelValue || '').toUpperCase() }}</code>
        </div>
      </template>

      <template v-else-if="type === 'number'">
        <div class="number">
          <input
            :id="fieldId"
            class="cs-input cs-input--sm"
            type="number"
            :value="modelValue === null || modelValue === undefined ? '' : modelValue"
            :min="min"
            :max="max"
            :step="step"
            :placeholder="placeholder"
            :disabled="disabled"
            :data-testid="testid || undefined"
            @input="onNumber"
          />
          <span v-if="suffix" class="number__suffix">{{ suffix }}</span>
        </div>
      </template>

      <template v-else-if="type === 'textarea'">
        <textarea
          :id="fieldId"
          class="cs-textarea"
          rows="3"
          :value="String(modelValue ?? '')"
          :placeholder="placeholder"
          :disabled="disabled"
          :data-testid="testid || undefined"
          @input="onText"
        />
      </template>

      <template v-else>
        <input
          :id="fieldId"
          class="cs-input cs-input--sm"
          type="text"
          :value="modelValue === null || modelValue === undefined ? '' : modelValue"
          :placeholder="placeholder"
          :disabled="disabled"
          :data-testid="testid || undefined"
          @input="onText"
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  grid-template-columns: minmax(118px, 0.9fr) minmax(0, 1.2fr);
  align-items: center;
  gap: 12px;
  min-height: 40px;
  padding: 3px 0;
}

.field--textarea {
  grid-template-columns: 1fr;
  align-items: start;
  gap: 6px;
}

.field__label-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.field__label {
  color: var(--cs-text-secondary);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.3;
  cursor: pointer;
}

.field__hint {
  color: var(--cs-faint);
  font-size: 10.5px;
  line-height: 1.3;
}

.field__control {
  min-width: 0;
}

.field.is-disabled {
  opacity: 0.55;
  pointer-events: none;
}

.switch {
  position: relative;
  width: 38px;
  height: 22px;
  padding: 0;
  border: 1px solid var(--cs-border-strong);
  border-radius: 99px;
  background: var(--cs-surface-3);
  transition:
    background 0.18s ease,
    border-color 0.18s ease;
}

.switch.is-on {
  border-color: transparent;
  background: var(--cs-accent);
}

.switch__thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.28);
  transition: transform 0.18s ease;
}

.switch.is-on .switch__thumb {
  transform: translateX(16px);
}

.segmented {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface-2);
}

.segmented__item {
  min-width: 42px;
  height: 26px;
  padding: 0 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--cs-muted);
  font-size: 11.5px;
  font-weight: 600;
  transition:
    background 0.15s ease,
    color 0.15s ease,
    box-shadow 0.15s ease;
}

.segmented__item:hover {
  color: var(--cs-text);
}

.segmented__item.is-active {
  background: var(--cs-surface);
  color: var(--cs-text);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12);
}

.range {
  display: flex;
  align-items: center;
  gap: 10px;
}

.range input {
  flex: 1;
  min-width: 60px;
}

.range__value {
  min-width: 42px;
  color: var(--cs-muted);
  font-family: var(--cs-mono);
  font-size: 11px;
  text-align: right;
}

.color {
  display: flex;
  align-items: center;
  gap: 9px;
}

.color__swatch {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  border-radius: 8px;
}

.color__value {
  overflow: hidden;
  color: var(--cs-muted);
  font-family: var(--cs-mono);
  font-size: 10.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.number {
  position: relative;
  display: flex;
  align-items: center;
}

.number__suffix {
  position: absolute;
  right: 11px;
  color: var(--cs-faint);
  font-size: 11px;
  pointer-events: none;
}

@media (max-width: 600px) {
  .field {
    grid-template-columns: minmax(100px, 0.8fr) minmax(0, 1fr);
    gap: 8px;
  }
}
</style>
