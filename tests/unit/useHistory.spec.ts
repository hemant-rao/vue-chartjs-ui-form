import { defineComponent } from 'vue';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useHistory } from '../../src/composables/useHistory';
import { HISTORY_DEBOUNCE, HISTORY_LIMIT } from '../../src/lib/constants';

function withHistory<T>(initial: T) {
  const holder: { history?: ReturnType<typeof useHistory<T>> } = {};
  const wrapper = mount(
    defineComponent({
      setup() {
        holder.history = useHistory(initial);
        return () => null;
      },
    }),
  );

  return { wrapper, history: holder.history! };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('useHistory', () => {
  it('starts with a single snapshot and no undo or redo', () => {
    const { wrapper, history } = withHistory({ value: 0 });

    expect(history.canUndo.value).toBe(false);
    expect(history.canRedo.value).toBe(false);
    expect(history.size.value).toBe(1);
    wrapper.unmount();
  });

  it('supports undo and redo across snapshots', () => {
    const { wrapper, history } = withHistory({ value: 0 });

    history.pushNow({ value: 1 });
    history.pushNow({ value: 2 });

    expect(history.canUndo.value).toBe(true);
    expect(history.undo()).toEqual({ value: 1 });
    expect(history.undo()).toEqual({ value: 0 });
    expect(history.undo()).toBeNull();
    expect(history.canRedo.value).toBe(true);
    expect(history.redo()).toEqual({ value: 1 });
    expect(history.redo()).toEqual({ value: 2 });
    expect(history.redo()).toBeNull();
    wrapper.unmount();
  });

  it('ignores duplicate snapshots', () => {
    const { wrapper, history } = withHistory({ value: 0 });

    history.pushNow({ value: 0 });
    expect(history.size.value).toBe(1);

    history.pushNow({ value: 1 });
    history.pushNow({ value: 1 });
    expect(history.size.value).toBe(2);
    wrapper.unmount();
  });

  it('debounces bursts into one snapshot', () => {
    vi.useFakeTimers();
    const { wrapper, history } = withHistory({ value: 0 });

    history.schedule({ value: 1 });
    history.schedule({ value: 2 });
    history.schedule({ value: 3 });

    expect(history.canUndo.value).toBe(true);
    expect(history.canRedo.value).toBe(false);

    vi.advanceTimersByTime(HISTORY_DEBOUNCE - 1);
    expect(history.size.value).toBe(1);

    vi.advanceTimersByTime(1);
    expect(history.size.value).toBe(2);
    expect(history.undo()).toEqual({ value: 0 });

    history.redo();
    expect(history.size.value).toBe(2);
    wrapper.unmount();
  });

  it('commits the current value before undoing a pending change', () => {
    vi.useFakeTimers();
    const { wrapper, history } = withHistory({ value: 0 });

    history.schedule({ value: 1 });
    const previous = history.undo({ value: 1 });

    expect(previous).toEqual({ value: 0 });
    expect(history.canRedo.value).toBe(true);
    expect(history.redo()).toEqual({ value: 1 });
    wrapper.unmount();
  });

  it('resets to a fresh baseline', () => {
    const { wrapper, history } = withHistory({ value: 0 });

    history.pushNow({ value: 1 });
    history.reset({ value: 9 });

    expect(history.size.value).toBe(1);
    expect(history.canUndo.value).toBe(false);
    expect(history.canRedo.value).toBe(false);
    expect(history.undo()).toBeNull();
    wrapper.unmount();
  });

  it('trims history to the configured limit', () => {
    const { wrapper, history } = withHistory({ value: 0 });

    for (let index = 1; index <= HISTORY_LIMIT + 10; index += 1) {
      history.pushNow({ value: index });
    }

    expect(history.size.value).toBe(HISTORY_LIMIT);
    expect(history.canUndo.value).toBe(true);
    wrapper.unmount();
  });

  it('returns cloned snapshots', () => {
    const { wrapper, history } = withHistory({ nested: { value: 0 } });

    history.pushNow({ nested: { value: 1 } });
    const snapshot = history.undo();
    expect(snapshot).toEqual({ nested: { value: 0 } });

    snapshot!.nested.value = 99;
    expect(history.undo()).toBeNull();

    history.redo();
    expect(history.redo()).toBeNull();
    wrapper.unmount();
  });
});
