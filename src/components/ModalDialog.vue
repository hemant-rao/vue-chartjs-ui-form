<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { X } from '@lucide/vue';
import { useStableId } from '../composables/useStableId';
import type { ResolvedTheme } from '../types/chart';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    title: string;
    description?: string;
    theme?: ResolvedTheme;
    size?: 'sm' | 'md' | 'lg';
  }>(),
  {
    description: '',
    theme: 'light',
    size: 'md',
  },
);

const emit = defineEmits<{ (event: 'update:modelValue', value: boolean): void }>();

const titleId = useStableId('modal-title');
const descriptionId = useStableId('modal-description');
const dialogRef = ref<HTMLDivElement | null>(null);
let previousFocus: HTMLElement | null = null;
let previousOverflow = '';

const focusableSelector =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function canUseDom() {
  return typeof document !== 'undefined' && typeof window !== 'undefined';
}

function close() {
  emit('update:modelValue', false);
}

function onOverlay(event: MouseEvent) {
  if (event.target === event.currentTarget) close();
}

function onKeydown(event: KeyboardEvent) {
  if (!props.modelValue) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
    return;
  }
  if (event.key !== 'Tab' || !dialogRef.value) return;

  const focusable = Array.from(
    dialogRef.value.querySelectorAll<HTMLElement>(focusableSelector),
  ).filter((element) => element.offsetParent !== null || element === document.activeElement);

  if (!focusable.length) {
    event.preventDefault();
    dialogRef.value.focus();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function activate() {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKeydown);
  nextTick(() => {
    const preferred = dialogRef.value?.querySelector<HTMLElement>('[autofocus]');
    const first = dialogRef.value?.querySelector<HTMLElement>(focusableSelector);
    (preferred ?? first ?? dialogRef.value)?.focus();
  });
}

function deactivate() {
  document.removeEventListener('keydown', onKeydown);
  document.body.style.overflow = previousOverflow;
  previousFocus?.focus?.();
  previousFocus = null;
}

watch(
  () => props.modelValue,
  (open) => {
    // The watcher runs during SSR setup too, where there is no DOM.
    if (!canUseDom()) return;
    if (open) activate();
    else deactivate();
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (!canUseDom()) return;
  document.removeEventListener('keydown', onKeydown);
  if (props.modelValue) document.body.style.overflow = previousOverflow;
});
</script>

<template>
  <Teleport to="body">
    <Transition name="cs-modal">
      <div
        v-if="modelValue"
        class="cs-portal modal-overlay"
        :data-theme="theme"
        @mousedown="onOverlay"
      >
        <div
          ref="dialogRef"
          class="modal"
          :class="`modal--${size}`"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="description ? descriptionId : undefined"
          tabindex="-1"
        >
          <header class="modal__head">
            <div class="modal__heading">
              <h2 :id="titleId" class="modal__title">{{ title }}</h2>
              <p v-if="description" :id="descriptionId" class="modal__description">
                {{ description }}
              </p>
            </div>
            <button
              type="button"
              class="cs-icon-btn modal__close"
              aria-label="Close dialog"
              @click="close"
            >
              <X />
            </button>
          </header>

          <div class="modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="modal__foot">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  z-index: 120;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(2, 6, 23, 0.58);
  backdrop-filter: blur(7px);
}

.modal {
  display: flex;
  width: 100%;
  max-height: min(88vh, 840px);
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--cs-border);
  border-radius: var(--cs-radius-xl);
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-lg);
  outline: none;
}

.modal--sm {
  max-width: 460px;
}

.modal--md {
  max-width: 640px;
}

.modal--lg {
  max-width: 860px;
}

.modal__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 22px 16px;
  border-bottom: 1px solid var(--cs-border);
}

.modal__heading {
  min-width: 0;
}

.modal__title {
  margin: 0;
  color: var(--cs-text);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.modal__description {
  max-width: 520px;
  margin: 4px 0 0;
  color: var(--cs-muted);
  font-size: 11.5px;
  line-height: 1.5;
}

.modal__close {
  flex: 0 0 auto;
  margin: -4px -6px 0 0;
}

.modal__body {
  flex: 1;
  padding: 20px 22px;
  overflow-y: auto;
}

.modal__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 14px 22px;
  border-top: 1px solid var(--cs-border);
  background: var(--cs-surface-2);
}

:global(.cs-modal-enter-active),
:global(.cs-modal-leave-active) {
  transition: opacity 0.18s ease;
}

:global(.cs-modal-enter-active .modal),
:global(.cs-modal-leave-active .modal) {
  transition:
    transform 0.18s cubic-bezier(0.2, 0.9, 0.3, 1.1),
    opacity 0.18s ease;
}

:global(.cs-modal-enter-from),
:global(.cs-modal-leave-to) {
  opacity: 0;
}

:global(.cs-modal-enter-from .modal),
:global(.cs-modal-leave-to .modal) {
  opacity: 0;
  transform: translateY(10px) scale(0.98);
}

@media (max-width: 640px) {
  .modal-overlay {
    align-items: flex-end;
    padding: 10px;
  }

  .modal {
    max-height: 92vh;
    border-radius: 20px;
  }

  .modal__head {
    padding: 16px 16px 13px;
  }

  .modal__body {
    padding: 16px;
  }

  .modal__foot {
    padding: 12px 16px;
  }
}
</style>
