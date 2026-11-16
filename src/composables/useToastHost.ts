import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue';

const hosts: symbol[] = [];
const primaryHost = shallowRef<symbol | null>(null);

/**
 * Toasts are global, so only the first mounted `ToastStack` should render
 * them. Additional studios still share the queue but do not duplicate the
 * visible list.
 */
export function useToastHost() {
  const id = Symbol('toast-host');
  const isPrimary = computed(() => primaryHost.value === id);

  onMounted(() => {
    hosts.push(id);
    if (!primaryHost.value) primaryHost.value = id;
  });

  onBeforeUnmount(() => {
    const index = hosts.indexOf(id);
    if (index !== -1) hosts.splice(index, 1);
    if (primaryHost.value === id) {
      primaryHost.value = hosts[0] ?? null;
    }
  });

  return { isPrimary };
}
