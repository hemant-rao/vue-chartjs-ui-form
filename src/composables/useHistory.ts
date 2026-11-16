import { computed, onBeforeUnmount, shallowRef, ref } from 'vue';
import { HISTORY_DEBOUNCE, HISTORY_LIMIT } from '../lib/constants';
import { deepClone } from '../lib/utils';

/**
 * Snapshot history with a short debounce so a burst of typing becomes one
 * undo step instead of one step per character.
 */
export function useHistory<T>(initial: T) {
  const entries = shallowRef<T[]>([deepClone(initial)]);
  const index = ref(0);
  const pending = ref(false);
  let timer: ReturnType<typeof setTimeout> | null = null;

  const canUndo = computed(() => pending.value || index.value > 0);
  const canRedo = computed(
    () => !pending.value && index.value < entries.value.length - 1,
  );
  const size = computed(() => entries.value.length);

  function clearTimer() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    pending.value = false;
  }

  function push(value: T) {
    pending.value = false;
    const snapshot = deepClone(value);
    if (JSON.stringify(snapshot) === JSON.stringify(entries.value[index.value])) return;

    const next = entries.value.slice(0, index.value + 1);
    next.push(snapshot);
    while (next.length > HISTORY_LIMIT) next.shift();
    entries.value = next;
    index.value = next.length - 1;
  }

  function schedule(value: T) {
    clearTimer();
    pending.value = true;
    timer = setTimeout(() => {
      timer = null;
      pending.value = false;
      push(value);
    }, HISTORY_DEBOUNCE);
  }

  function pushNow(value: T) {
    clearTimer();
    push(value);
  }

  function flush(value?: T) {
    if (timer) {
      clearTimer();
      if (value !== undefined) push(value);
    }
  }

  function undo(current?: T): T | null {
    if (timer) {
      clearTimer();
      if (current !== undefined) push(current);
    }
    if (index.value <= 0) return null;
    index.value -= 1;
    return deepClone(entries.value[index.value]);
  }

  function redo(): T | null {
    clearTimer();
    if (index.value >= entries.value.length - 1) return null;
    index.value += 1;
    return deepClone(entries.value[index.value]);
  }

  function reset(value: T) {
    clearTimer();
    entries.value = [deepClone(value)];
    index.value = 0;
  }

  onBeforeUnmount(clearTimer);

  return { canUndo, canRedo, size, schedule, pushNow, flush, undo, redo, reset };
}
