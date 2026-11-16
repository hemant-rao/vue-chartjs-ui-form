import { getCurrentInstance } from 'vue';

let fallback = 0;
const counters = new WeakMap<object, number>();

/**
 * Stable element id for accessible label/input pairs.
 *
 * Vue 3.5 introduced `useId()`, but this package keeps a small local helper.
 * Deriving the id from the component instance uid keeps ids unique per
 * component (and per call) on both versions.
 */
export function useStableId(prefix = 'cs'): string {
  const instance = getCurrentInstance();
  if (!instance) return `${prefix}-${++fallback}`;

  const count = (counters.get(instance) ?? 0) + 1;
  counters.set(instance, count);
  return `${prefix}-${instance.uid}-${count}`;
}
