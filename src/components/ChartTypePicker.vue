<script setup lang="ts">
import { nextTick, ref } from 'vue';
import type { ChartKind } from '../types/chart';
import { CHART_TYPES, CHART_TYPE_MAP } from '../lib/constants';
import ChartTypeGlyph from './ChartTypeGlyph.vue';

const props = withDefaults(
  defineProps<{ modelValue: ChartKind; combine?: boolean }>(),
  { combine: false },
);
const emit = defineEmits<{ (event: 'update:modelValue', value: ChartKind): void }>();

const buttons = ref<HTMLButtonElement[]>([]);

function isDisabled(kind: ChartKind): boolean {
  if (!props.combine) return false;
  return !['bar', 'line', 'point'].includes(CHART_TYPE_MAP[kind].family);
}

function select(kind: ChartKind) {
  if (isDisabled(kind)) return;
  if (kind !== props.modelValue || props.combine) {
    emit('update:modelValue', kind);
  }
}

function setButtonRef(element: unknown, index: number) {
  if (element instanceof HTMLButtonElement) buttons.value[index] = element;
}

function stepIndex(start: number, direction: 1 | -1): number {
  let next = start;
  for (let attempt = 0; attempt < CHART_TYPES.length; attempt += 1) {
    next = (next + direction + CHART_TYPES.length) % CHART_TYPES.length;
    if (!isDisabled(CHART_TYPES[next].id)) return next;
  }
  return start;
}

function edgeIndex(fromEnd: boolean): number {
  const indexes = CHART_TYPES.map((_, index) => index).filter(
    (index) => !isDisabled(CHART_TYPES[index].id),
  );
  if (!indexes.length) return 0;
  return fromEnd ? indexes[indexes.length - 1] : indexes[0];
}

function onKeydown(event: KeyboardEvent, index: number) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();

  let next = index;
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    next = stepIndex(index, 1);
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    next = stepIndex(index, -1);
  } else if (event.key === 'Home') {
    next = edgeIndex(false);
  } else if (event.key === 'End') {
    next = edgeIndex(true);
  }

  select(CHART_TYPES[next].id);
  nextTick(() => buttons.value[next]?.focus());
}
</script>

<template>
  <div class="type-picker" role="radiogroup" aria-label="Chart type">
    <button
      v-for="(type, index) in CHART_TYPES"
      :key="type.id"
      :ref="(element) => setButtonRef(element, index)"
      type="button"
      class="type-picker__item"
      :class="{ 'is-active': modelValue === type.id, 'is-disabled': isDisabled(type.id) }"
      role="radio"
      :aria-checked="modelValue === type.id"
      :aria-disabled="isDisabled(type.id) || undefined"
      :disabled="isDisabled(type.id)"
      :tabindex="modelValue === type.id ? 0 : -1"
      :title="
        isDisabled(type.id)
          ? `${type.label} cannot be part of a combination`
          : type.description
      "
      :data-testid="`type-${type.id}`"
      @click="select(type.id)"
      @keydown="onKeydown($event, index)"
    >
      <span class="type-picker__glyph">
        <ChartTypeGlyph :name="type.icon" :size="20" />
      </span>
      <span class="type-picker__label">{{ type.shortLabel }}</span>
      <span v-if="modelValue === type.id" class="type-picker__dot" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.type-picker {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(78px, 1fr));
  gap: 5px;
  min-width: 0;
}

.type-picker__item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  padding: 8px 5px 7px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--cs-muted);
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease;
}

.type-picker__item:hover {
  background: var(--cs-surface-3);
  color: var(--cs-text);
}

.type-picker__item.is-active {
  border-color: color-mix(in srgb, var(--cs-accent) 30%, transparent);
  background: var(--cs-accent-soft);
  color: var(--cs-accent-strong);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cs-accent) 8%, transparent);
}

.type-picker__item.is-disabled {
  cursor: not-allowed;
  opacity: 0.38;
}

.type-picker__item.is-disabled:hover {
  background: transparent;
  color: var(--cs-muted);
}

.type-picker__glyph {
  display: inline-flex;
  transition: transform 0.18s ease;
}

.type-picker__item:hover .type-picker__glyph {
  transform: translateY(-1px) scale(1.04);
}

.type-picker__label {
  max-width: 100%;
  overflow: hidden;
  color: inherit;
  font-size: 9.5px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: 0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.type-picker__dot {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--cs-accent);
  box-shadow: 0 0 0 3px var(--cs-accent-soft);
}

@media (max-width: 900px) {
  .type-picker {
    display: flex;
    gap: 4px;
    margin: 0 -2px;
    padding: 2px;
    overflow-x: auto;
    scrollbar-width: none;
    scroll-snap-type: x proximity;
  }

  .type-picker::-webkit-scrollbar {
    display: none;
  }

  .type-picker__item {
    flex: 0 0 70px;
    scroll-snap-align: start;
  }
}
</style>
