<script setup lang="ts">
import { AlertTriangle, Check, Info, X } from '@lucide/vue';
import type { ResolvedTheme } from '../types/chart';
import { dismissToast, toasts } from '../lib/toast';
import { useToastHost } from '../composables/useToastHost';

withDefaults(defineProps<{ theme?: ResolvedTheme }>(), { theme: 'light' });

const { isPrimary } = useToastHost();
</script>

<template>
  <Teleport v-if="isPrimary" to="body">
    <div
      class="cs-portal toast-stack"
      :data-theme="theme"
      aria-live="polite"
      aria-atomic="false"
    >
      <TransitionGroup name="cs-toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast"
          :class="`toast--${toast.type}`"
          role="status"
          data-testid="toast"
        >
          <span class="toast__icon">
            <Check v-if="toast.type === 'success'" :size="14" />
            <AlertTriangle v-else-if="toast.type === 'error'" :size="14" />
            <Info v-else :size="14" />
          </span>
          <span class="toast__message">{{ toast.message }}</span>
          <button
            type="button"
            class="toast__close"
            aria-label="Dismiss notification"
            @click="dismissToast(toast.id)"
          >
            <X :size="12" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  z-index: 140;
  right: 18px;
  bottom: 18px;
  display: flex;
  width: min(360px, calc(100vw - 32px));
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 10px 10px 12px;
  border: 1px solid var(--cs-border-strong);
  border-radius: 11px;
  background: var(--cs-surface);
  box-shadow: var(--cs-shadow-lg);
  color: var(--cs-text-secondary);
  pointer-events: auto;
}

.toast__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex: 0 0 26px;
  border-radius: 8px;
  background: var(--cs-surface-3);
  color: var(--cs-muted);
}

.toast--success .toast__icon {
  background: var(--cs-success-soft);
  color: var(--cs-success);
}

.toast--error .toast__icon {
  background: var(--cs-danger-soft);
  color: var(--cs-danger);
}

.toast--info .toast__icon {
  background: var(--cs-accent-soft);
  color: var(--cs-accent-strong);
}

.toast__message {
  flex: 1;
  min-width: 0;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.35;
}

.toast__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex: 0 0 24px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--cs-faint);
}

.toast__close:hover {
  background: var(--cs-surface-3);
  color: var(--cs-text);
}

:global(.cs-toast-enter-active),
:global(.cs-toast-leave-active) {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

:global(.cs-toast-enter-from),
:global(.cs-toast-leave-to) {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}

:global(.cs-toast-move) {
  transition: transform 0.2s ease;
}

@media (max-width: 560px) {
  .toast-stack {
    right: 12px;
    bottom: 12px;
    left: 12px;
    width: auto;
  }
}
</style>
