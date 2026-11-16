<script setup lang="ts">
import { Info } from '@lucide/vue';
import { ref } from 'vue';
import ModalDialog from './ModalDialog.vue';

const props = withDefaults(
  defineProps<{
    title: string;
    /** Short text shown inside the modal when no default slot is used. */
    content?: string;
    /** Optional visible label next to the icon. */
    label?: string;
    size?: 'sm' | 'md' | 'lg';
    /** Optional test hook for the trigger button. */
    testId?: string;
  }>(),
  { content: '', label: '', size: 'md', testId: undefined }
);

const open = ref(false);
</script>

<template>
  <button
    type="button"
    class="info-btn"
    :class="{ 'info-btn--labelled': props.label }"
    :aria-label="`Show ${title} information`"
    :title="title"
    :data-testid="props.testId"
    @click="open = true"
  >
    <Info :size="12" />
    <span v-if="props.label" class="info-btn__label">{{ props.label }}</span>
  </button>

  <ModalDialog
    v-model="open"
    :title="title"
    :size="size"
    theme="dark"
  >
    <div class="info-content">
      <slot>
        <p v-if="content">{{ content }}</p>
      </slot>
    </div>
    <template #footer>
      <button type="button" class="cs-btn cs-btn--primary" @click="open = false">
        Got it
      </button>
    </template>
  </ModalDialog>
</template>

<style scoped>
.info-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid var(--cs-border);
  border-radius: 8px;
  background: var(--cs-surface-2);
  color: var(--cs-muted);
  cursor: pointer;
  transition: all 0.16s ease;
  flex: 0 0 auto;
  padding: 0;
}

.info-btn--labelled {
  width: auto;
  height: 28px;
  gap: 5px;
  padding: 0 9px;
  border-radius: 8px;
  font-size: 10.5px;
  font-weight: 600;
}

.info-btn:hover {
  border-color: var(--cs-accent);
  color: var(--cs-accent);
  background: var(--cs-accent-soft);
}

.info-btn:focus-visible {
  outline: 2px solid var(--cs-accent);
  outline-offset: 2px;
}

.info-btn__label {
  white-space: nowrap;
}

.info-content p {
  margin: 0;
  color: var(--cs-muted);
  font-size: 12.5px;
  line-height: 1.6;
  white-space: pre-wrap;
}
</style>
