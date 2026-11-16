<script setup lang="ts">
import { computed, ref } from 'vue';
import { Save, Sparkles, Trash2 } from '@lucide/vue';
import type { ChartPreset, ResolvedTheme } from '../types/chart';
import ModalDialog from './ModalDialog.vue';
import PresetThumbnail from './PresetThumbnail.vue';

const props = defineProps<{
  modelValue: boolean;
  presets: ChartPreset[];
  theme: ResolvedTheme;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'apply', preset: ChartPreset): void;
  (event: 'save', name: string): void;
  (event: 'delete', id: string): void;
}>();

const name = ref('');

const builtin = computed(() => props.presets.filter((preset) => preset.builtin));
const saved = computed(() => props.presets.filter((preset) => !preset.builtin));

function apply(preset: ChartPreset) {
  emit('apply', preset);
  emit('update:modelValue', false);
}

function save() {
  const trimmed = name.value.trim();
  if (!trimmed) return;
  emit('save', trimmed);
  name.value = '';
}
</script>

<template>
  <ModalDialog
    :model-value="modelValue"
    title="Preset library"
    description="Start from a hand-crafted starting point, or save the chart you have built for later."
    :theme="theme"
    size="lg"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="presets">
      <section>
        <div class="presets__head">
          <h3>Built-in presets</h3>
          <span class="cs-badge">{{ builtin.length }}</span>
        </div>
        <div class="presets__grid">
          <article v-for="preset in builtin" :key="preset.id" class="preset">
            <button
              type="button"
              class="preset__apply"
              :data-testid="`preset-${preset.id}`"
              @click="apply(preset)"
            >
              <PresetThumbnail
                :type="preset.config.type"
                :accent="preset.accent"
                :stacked="Boolean(preset.config.options?.scales?.x?.stacked)"
              />
              <span class="preset__body">
                <span class="preset__title">{{ preset.name }}</span>
                <span class="preset__description">{{ preset.description }}</span>
              </span>
              <Sparkles :size="14" class="preset__spark" />
            </button>
          </article>
        </div>
      </section>

      <section v-if="saved.length">
        <div class="presets__head">
          <h3>Your presets</h3>
          <span class="cs-badge">{{ saved.length }}</span>
        </div>
        <div class="presets__grid">
          <article v-for="preset in saved" :key="preset.id" class="preset preset--saved">
            <button
              type="button"
              class="preset__apply"
              :data-testid="`preset-${preset.id}`"
              @click="apply(preset)"
            >
              <PresetThumbnail
                :type="preset.config.type"
                :accent="preset.accent"
                :stacked="Boolean(preset.config.options?.scales?.x?.stacked)"
              />
              <span class="preset__body">
                <span class="preset__title">{{ preset.name }}</span>
                <span class="preset__description">{{ preset.description }}</span>
              </span>
            </button>
            <button
              type="button"
              class="cs-icon-btn preset__delete"
              :aria-label="`Delete ${preset.name}`"
              :title="`Delete ${preset.name}`"
              :data-testid="`delete-preset-${preset.id}`"
              @click="emit('delete', preset.id)"
            >
              <Trash2 />
            </button>
          </article>
        </div>
      </section>

      <section class="save">
        <div class="save__text">
          <span class="save__icon"><Save :size="16" /></span>
          <div>
            <h3>Save current chart</h3>
            <p>Presets are stored locally in this browser.</p>
          </div>
        </div>
        <form class="save__form" @submit.prevent="save">
          <input
            v-model="name"
            class="cs-input cs-input--sm"
            type="text"
            placeholder="My revenue chart"
            aria-label="Preset name"
            data-testid="preset-name-input"
          />
          <button
            type="submit"
            class="cs-btn cs-btn--sm cs-btn--primary"
            :disabled="!name.trim()"
            data-testid="preset-save"
          >
            Save preset
          </button>
        </form>
      </section>
    </div>

    <template #footer>
      <button type="button" class="cs-btn cs-btn--ghost" @click="emit('update:modelValue', false)">
        Close
      </button>
    </template>
  </ModalDialog>
</template>

<style scoped>
.presets {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.presets__head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 9px;
}

.presets__head h3 {
  margin: 0;
  color: var(--cs-text);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.presets__head .cs-badge {
  height: 19px;
  padding: 0 6px;
  font-size: 9.5px;
}

.presets__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.preset {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--cs-border);
  border-radius: 13px;
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-sm);
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.preset:hover {
  border-color: var(--cs-border-strong);
  box-shadow: var(--cs-shadow-md);
  transform: translateY(-1px);
}

.preset__apply {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 9px;
  padding: 8px;
  border: 0;
  background: transparent;
  text-align: left;
}

.preset__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 3px 4px;
}

.preset__title {
  color: var(--cs-text);
  font-size: 12px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.preset__description {
  color: var(--cs-faint);
  font-size: 10px;
  line-height: 1.35;
}

.preset__spark {
  position: absolute;
  top: 14px;
  right: 14px;
  color: var(--cs-accent);
  opacity: 0;
  transition: opacity 0.16s ease;
}

.preset:hover .preset__spark {
  opacity: 1;
}

.preset__delete {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 27px;
  height: 27px;
  border: 1px solid var(--cs-border);
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-sm);
}

.preset__delete:hover {
  color: var(--cs-danger);
  background: var(--cs-danger-soft);
}

.save {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px;
  border: 1px solid var(--cs-border);
  border-radius: 12px;
  background: var(--cs-surface-2);
}

.save__text {
  display: flex;
  align-items: center;
  gap: 9px;
}

.save__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--cs-accent-soft);
  color: var(--cs-accent-strong);
}

.save h3 {
  margin: 0;
  font-size: 11.5px;
  font-weight: 650;
}

.save p {
  margin: 1px 0 0;
  color: var(--cs-faint);
  font-size: 9.5px;
}

.save__form {
  display: flex;
  gap: 6px;
}

.save__form input {
  width: 180px;
}

@media (max-width: 640px) {
  .presets__grid {
    grid-template-columns: 1fr;
  }

  .save {
    align-items: stretch;
    flex-direction: column;
  }

  .save__form input {
    width: 100%;
  }

  .save__form {
    flex: 1;
  }
}
</style>
