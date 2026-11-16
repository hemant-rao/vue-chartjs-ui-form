import { onBeforeUnmount, onMounted } from 'vue';

let activeStudio: symbol | null = null;
const mountedStudios = new Set<symbol>();

/**
 * Track which studio last received interaction. Global keyboard shortcuts
 * (undo/redo) belong to that studio only, so embedding two studios cannot
 * make one instance edit another instance's history.
 */
export function useStudioActivation() {
  const id = Symbol('chart-studio');

  onMounted(() => {
    mountedStudios.add(id);
    if (!activeStudio) activeStudio = id;
  });

  onBeforeUnmount(() => {
    mountedStudios.delete(id);
    if (activeStudio === id) {
      activeStudio = mountedStudios.values().next().value ?? null;
    }
  });

  return {
    activate() {
      activeStudio = id;
    },
    isActive() {
      return activeStudio === id;
    },
  };
}
