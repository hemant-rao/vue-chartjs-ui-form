import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type Ref,
} from 'vue';
import type { ResolvedTheme, ThemeMode } from '../types/chart';
import { STORAGE_KEYS } from '../lib/constants';

interface ThemeOptions {
  storageKey?: string;
  defaultMode?: ThemeMode;
  documentScope?: boolean;
}

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function useTheme(
  root: Ref<HTMLElement | null>,
  options: ThemeOptions = {},
) {
  const storageKey = options.storageKey ?? STORAGE_KEYS.theme;

  let initialMode: ThemeMode = options.defaultMode ?? 'system';
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (isThemeMode(stored)) initialMode = stored;
    } catch {
      // Ignore storage restrictions.
    }
  }

  const mode = ref<ThemeMode>(initialMode);
  const systemDark = ref(false);
  let query: MediaQueryList | null = null;
  const previousDocumentTheme =
    options.documentScope && typeof document !== 'undefined'
      ? document.documentElement.dataset.theme
      : undefined;

  const resolved = computed<ResolvedTheme>(() => {
    if (mode.value === 'system') return systemDark.value ? 'dark' : 'light';
    return mode.value;
  });

  function applyTheme() {
    const theme = resolved.value;
    if (root.value) root.value.dataset.theme = theme;
    if (options.documentScope && typeof document !== 'undefined') {
      document.documentElement.dataset.theme = theme;
    }
  }

  function onSystemChange(event: MediaQueryListEvent) {
    systemDark.value = event.matches;
  }

  function setMode(next: ThemeMode) {
    mode.value = next;
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // Ignore storage restrictions.
    }
  }

  function toggle() {
    setMode(resolved.value === 'dark' ? 'light' : 'dark');
  }

  watch(resolved, applyTheme, { flush: 'post' });
  watch(mode, applyTheme, { flush: 'post' });

  onMounted(() => {
    query = window.matchMedia('(prefers-color-scheme: dark)');
    systemDark.value = query.matches;
    query.addEventListener('change', onSystemChange);
    applyTheme();
  });

  onBeforeUnmount(() => {
    query?.removeEventListener('change', onSystemChange);
    if (options.documentScope && typeof document !== 'undefined') {
      // Restore whatever was on <html> before this studio took over, so an
      // embedded studio cannot leave the page permanently themed.
      if (previousDocumentTheme === undefined) {
        delete document.documentElement.dataset.theme;
      } else {
        document.documentElement.dataset.theme = previousDocumentTheme;
      }
    }
  });

  return {
    mode,
    resolved,
    isDark: computed(() => resolved.value === 'dark'),
    setMode,
    toggle,
  };
}
