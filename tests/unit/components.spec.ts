import { nextTick, defineComponent } from 'vue';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ChartTypePicker from '../../src/components/ChartTypePicker.vue';
import DataEditor from '../../src/components/DataEditor.vue';
import OptionField from '../../src/components/OptionField.vue';
import ChartStudio from '../../src/components/ChartStudio.vue';
import type { ChartConfig, ChartKind, StudioData } from '../../src/types/chart';
import { AUTOSAVE_DEBOUNCE } from '../../src/lib/constants';
import { buildShareUrl } from '../../src/lib/utils';
import { createDefaultConfig } from '../../src/lib/factory';

const wrappers: Array<{ unmount: () => void }> = [];

function track<T extends { unmount: () => void }>(wrapper: T): T {
  wrappers.push(wrapper);
  return wrapper;
}

function untrack<T extends { unmount: () => void }>(wrapper: T): void {
  const index = wrappers.indexOf(wrapper);
  if (index !== -1) wrappers.splice(index, 1);
  wrapper.unmount();
}

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  window.localStorage.clear();
  vi.useRealTimers();
  document.body.innerHTML = '';
  delete document.documentElement.dataset.theme;
  window.history.replaceState(null, '', '/');
});

describe('ChartTypePicker', () => {
  it('renders all supported chart types and marks the active one', () => {
    const wrapper = track(mount(ChartTypePicker, { props: { modelValue: 'bar' } }));

    expect(wrapper.findAll('[role="radio"]')).toHaveLength(10);
    expect(wrapper.get('[data-testid="type-bar"]').attributes('aria-checked')).toBe(
      'true',
    );
    expect(wrapper.get('[data-testid="type-bar"]').attributes('tabindex')).toBe('0');
    expect(
      wrapper.get('[data-testid="type-stackedBar"]').attributes('aria-checked'),
    ).toBe('false');
  });

  it('emits the selected type on click', async () => {
    const wrapper = track(mount(ChartTypePicker, { props: { modelValue: 'bar' } }));

    await wrapper.get('[data-testid="type-line"]').trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['line']]);
  });

  it('does not emit when the active type is clicked again', async () => {
    const wrapper = track(mount(ChartTypePicker, { props: { modelValue: 'bar' } }));

    await wrapper.get('[data-testid="type-bar"]').trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('repeats clicks in combine mode and disables radial types', async () => {
    const wrapper = track(
      mount(ChartTypePicker, { props: { modelValue: 'bar', combine: true } }),
    );

    await wrapper.get('[data-testid="type-bar"]').trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['bar']]);

    const pie = wrapper.get('[data-testid="type-pie"]');
    expect(pie.attributes('disabled')).toBeDefined();
    expect(pie.attributes('aria-disabled')).toBe('true');
    await pie.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
  });

  it('supports roving keyboard navigation', async () => {
    const wrapper = track(mount(ChartTypePicker, { props: { modelValue: 'bar' } }));

    await wrapper
      .get('[data-testid="type-bar"]')
      .trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')).toEqual([['stackedBar']]);

    await wrapper.setProps({ modelValue: 'stackedBar' });
    await wrapper.get('[data-testid="type-bar"]').trigger('keydown', { key: 'End' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['scatter']);

    await wrapper.setProps({ modelValue: 'scatter' });
    await wrapper.get('[data-testid="type-bar"]').trigger('keydown', { key: 'Home' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['bar']);
  });
});

describe('DataEditor', () => {
  const data: StudioData = {
    labels: ['Jan', 'Feb'],
    datasets: [{ label: 'Revenue', data: [12, 18], backgroundColor: '#6366f1' }],
  };

  it('edits labels and keeps dataset values aligned', async () => {
    const wrapper = track(
      mount(DataEditor, { props: { data, kind: 'bar' } }),
    );

    await wrapper.get('[data-testid="label-input-0"]').setValue('Q1');
    const edited = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;
    expect(edited.labels[0]).toBe('Q1');
    expect(edited.datasets[0].data).toEqual([12, 18]);
    await wrapper.setProps({ data: edited });

    await wrapper.get('[data-testid="add-label"]').trigger('click');
    const added = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;
    expect(added.labels).toEqual(['Q1', 'Feb', 'Label 3']);
    expect(added.datasets[0].data).toHaveLength(3);
    await wrapper.setProps({ data: added });

    await wrapper.get('[data-testid="remove-label-0"]').trigger('click');
    const removed = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;
    expect(removed.labels).toEqual(['Feb', 'Label 3']);
    expect(removed.datasets[0].data).toEqual([18, 0]);
  });

  it('adds and removes datasets', async () => {
    const wrapper = track(
      mount(DataEditor, { props: { data, kind: 'bar' } }),
    );

    await wrapper.get('[data-testid="add-dataset"]').trigger('click');
    const added = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;
    expect(added.datasets).toHaveLength(2);
    expect(added.datasets[1].label).toBe('Dataset 2');
    expect(added.datasets[1].data).toEqual([0, 0]);
    await wrapper.setProps({ data: added });

    await wrapper.get('[data-testid="remove-dataset-1"]').trigger('click');
    const removed = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;
    expect(removed.datasets).toHaveLength(1);
    expect(removed.datasets[0].label).toBe('Revenue');
  });

  it('keeps per-slice colour arrays aligned when labels change', async () => {
    const colored: StudioData = {
      labels: ['A', 'B'],
      datasets: [
        {
          label: 'Slices',
          data: [1, 2],
          backgroundColor: ['#ff0000', '#00ff00'],
          borderColor: ['#111111', '#222222'],
        },
      ],
    };
    const wrapper = track(
      mount(DataEditor, { props: { data: colored, kind: 'pie' } }),
    );

    await wrapper.get('[data-testid="add-label"]').trigger('click');
    const added = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;
    expect(added.datasets[0].data).toHaveLength(3);
    expect(added.datasets[0].backgroundColor).toHaveLength(3);
    expect(added.datasets[0].borderColor).toHaveLength(3);
    await wrapper.setProps({ data: added });

    await wrapper.get('[data-testid="remove-label-0"]').trigger('click');
    const removed = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;
    expect(removed.datasets[0].data).toHaveLength(2);
    expect(removed.datasets[0].backgroundColor).toHaveLength(2);
    expect(removed.datasets[0].backgroundColor as string[]).not.toContain('#ff0000');
    expect(removed.datasets[0].borderColor).toHaveLength(2);
  });

  it('uses X/Y points for bubble charts', async () => {
    const empty: StudioData = { labels: [], datasets: [] };
    const wrapper = track(
      mount(DataEditor, { props: { data: empty, kind: 'bubble' as ChartKind } }),
    );

    expect(wrapper.find('[data-testid="add-label"]').exists()).toBe(false);
    await wrapper.get('[data-testid="add-dataset"]').trigger('click');
    const added = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;

    expect(added.datasets[0].data).toEqual([{ x: 10, y: 20, r: 12 }]);
  });

  it('loads sample data from the empty state', async () => {
    const empty: StudioData = { labels: [], datasets: [] };
    const wrapper = track(
      mount(DataEditor, { props: { data: empty, kind: 'pie' } }),
    );

    await wrapper.get('[data-testid="load-sample"]').trigger('click');
    const loaded = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;

    expect(loaded.labels).toHaveLength(5);
    expect(loaded.datasets).toHaveLength(1);
    expect(Array.isArray(loaded.datasets[0].backgroundColor)).toBe(true);
  });

  it('opens the combination guide from its info icon in mixed charts', async () => {
    const mixed: StudioData = {
      labels: ['Jan', 'Feb'],
      datasets: [{ label: 'Units', type: 'bar', data: [12, 18], yAxisID: 'y' }],
    };
    const wrapper = track(
      mount(DataEditor, { props: { data: mixed, kind: 'mixed' as ChartKind } }),
    );

    expect(wrapper.find('[data-testid="combination-guide"]').exists()).toBe(false);
    const trigger = wrapper.get('[data-testid="combination-guide-info"]');
    expect(trigger.attributes('aria-label')).toBe(
      'Show Combination guide information',
    );

    await trigger.trigger('click');
    await nextTick();
    await nextTick();

    const guide = document.body.querySelector(
      '[data-testid="combination-guide"]',
    );
    expect(guide).not.toBeNull();
    expect(guide?.textContent).toContain('Mix six series on one canvas');
    expect(document.body.querySelector('.modal__title')?.textContent).toBe(
      'Combination guide',
    );
  });

  it('does not show the combination guide for non-combination charts', () => {
    const wrapper = track(mount(DataEditor, { props: { data, kind: 'bar' } }));

    expect(wrapper.find('[data-testid="combination-guide-info"]').exists()).toBe(
      false,
    );
  });

  it('hides labels and shows point note when a mixed chart turns linear', async () => {
    const mixed: StudioData = {
      labels: [],
      datasets: [{ label: 'Pts', type: 'scatter', data: [{ x: 1, y: 2 }] }],
    };
    const wrapper = track(
      mount(DataEditor, { props: { data: mixed, kind: 'mixed' as ChartKind } }),
    );
    expect(wrapper.find('[data-testid="add-label"]').exists()).toBe(false);
    expect(wrapper.text()).toContain('numeric X axis');
  });

  it('adds point-aligned datasets in linear mixed mode', async () => {
    const mixed: StudioData = {
      labels: [],
      datasets: [{ label: 'Pts', type: 'scatter', data: [{ x: 1, y: 2 }] }],
    };
    const wrapper = track(
      mount(DataEditor, { props: { data: mixed, kind: 'mixed' as ChartKind } }),
    );
    await wrapper.get('[data-testid="add-dataset"]').trigger('click');
    const added = wrapper.emitted('update:data')?.at(-1)?.[0] as StudioData;
    expect(added.datasets[1].data[0]).toMatchObject({ x: expect.any(Number), y: 0 });
  });
});

describe('OptionField', () => {
  it('links labels to stable, unique field ids', () => {
    const first = track(
      mount(OptionField, { props: { label: 'Title', modelValue: '' } }),
    );
    const id = first.get('input').attributes('id');

    expect(id).toBeTruthy();
    expect(first.get('label').attributes('for')).toBe(id);

    const second = track(
      mount(OptionField, { props: { label: 'Subtitle', modelValue: '' } }),
    );
    expect(second.get('input').attributes('id')).not.toBe(id);
  });

  it('emits text changes', async () => {
    const wrapper = track(
      mount(OptionField, { props: { label: 'Title', modelValue: 'Hello' } }),
    );

    await wrapper.get('input').setValue('World');
    expect(wrapper.emitted('update:modelValue')).toEqual([['World']]);
  });

  it('emits parsed numbers', async () => {
    const wrapper = track(
      mount(OptionField, {
        props: { label: 'Maximum', type: 'number', modelValue: 10 },
      }),
    );

    await wrapper.get('input').setValue('42');
    expect(wrapper.emitted('update:modelValue')).toEqual([[42]]);

    await wrapper.get('input').setValue('');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0]);
  });

  it('toggles switches and respects the disabled state', async () => {
    const wrapper = track(
      mount(OptionField, {
        props: { label: 'Legend', type: 'toggle', modelValue: false },
      }),
    );

    await wrapper.get('button').trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]]);

    const disabled = track(
      mount(OptionField, {
        props: {
          label: 'Legend',
          type: 'toggle',
          modelValue: false,
          disabled: true,
        },
      }),
    );
    await disabled.get('button').trigger('click');
    expect(disabled.emitted('update:modelValue')).toBeUndefined();
  });

  it('emits select and segmented changes', async () => {
    const select = track(
      mount(OptionField, {
        props: {
          label: 'Position',
          type: 'select',
          modelValue: 'top',
          options: [
            { label: 'Top', value: 'top' },
            { label: 'Bottom', value: 'bottom' },
          ],
        },
      }),
    );
    await select.get('select').setValue('bottom');
    expect(select.emitted('update:modelValue')).toEqual([['bottom']]);

    const segmented = track(
      mount(OptionField, {
        props: {
          label: 'Align',
          type: 'segmented',
          modelValue: 'start',
          options: [
            { label: 'Start', value: 'start' },
            { label: 'End', value: 'end' },
          ],
        },
      }),
    );
    await segmented.findAll('button')[1].trigger('click');
    expect(segmented.emitted('update:modelValue')).toEqual([['end']]);
  });

  it('renders range and color controls', async () => {
    const range = track(
      mount(OptionField, {
        props: {
          label: 'Radius',
          type: 'range',
          modelValue: 3,
          min: 0,
          max: 10,
          suffix: 'px',
        },
      }),
    );
    expect(range.text()).toContain('3px');
    await range.get('input').setValue('6');
    expect(range.emitted('update:modelValue')).toEqual([[6]]);

    const color = track(
      mount(OptionField, {
        props: { label: 'Colour', type: 'color', modelValue: '#6366f1' },
      }),
    );
    await color.get('input').setValue('#ff0000');
    expect(color.emitted('update:modelValue')).toEqual([['#ff0000']]);

    const rgba = track(
      mount(OptionField, {
        props: {
          label: 'Imported colour',
          type: 'color',
          modelValue: 'rgba(255, 0, 0, 0.45)',
        },
      }),
    );
    expect((rgba.get('input').element as HTMLInputElement).value).toBe('#ff0000');
  });
});

const ChartPreviewStub = defineComponent({
  name: 'ChartPreview',
  props: {
    config: { type: Object, required: true },
    kind: { type: String, required: true },
    height: { type: Number, default: 360 },
  },
  emits: ['ready'],
  template: '<div data-testid="chart-stub" />',
  methods: {
    download() {
      return undefined;
    },
  },
});

function mountStudio(props: Record<string, unknown> = {}) {
  return track(
    mount(ChartStudio, {
      props: {
        title: 'Test studio',
        defaultTheme: 'light',
        ...props,
      },
      global: {
        stubs: { ChartPreview: ChartPreviewStub },
      },
    }),
  );
}

function studioConfig(wrapper: ReturnType<typeof mountStudio>): ChartConfig {
  return (
    wrapper.vm as unknown as { getConfig: () => ChartConfig }
  ).getConfig();
}

describe('ChartStudio', () => {
  it('renders the editor, type bar and live preview shell', () => {
    const wrapper = mountStudio();

    expect(wrapper.get('[data-testid="studio"]').attributes('data-theme')).toBe('light');
    expect(wrapper.findAll('[data-testid^="type-"]')).toHaveLength(10);
    expect(wrapper.find('[data-testid="chart-stub"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Test studio');
    expect(wrapper.text()).toContain('Session only');
  });

  it('shows session-only status when autosave is disabled', () => {
    const wrapper = mountStudio({
      storageKey: 'test:autosave-disabled',
      autosave: false,
    });

    expect(wrapper.text()).toContain('Session only');
    expect(wrapper.text()).not.toContain('Autosaved locally');
  });

  it('hides every import action when imports are disabled', async () => {
    const wrapper = mountStudio({ showImport: false });

    expect(wrapper.find('[data-testid="open-import"]').exists()).toBe(false);

    await wrapper.get('[data-testid="tab-json"]').trigger('click');
    expect(wrapper.find('[data-testid="open-import"]').exists()).toBe(false);
  });

  it('switches chart types and emits configuration changes', async () => {
    const wrapper = mountStudio();

    await wrapper.get('[data-testid="type-line"]').trigger('click');

    const config = studioConfig(wrapper);
    expect(config.type).toBe('line');
    expect(config.options.scales.x.stacked).toBe(false);
    expect(wrapper.emitted('change')).toHaveLength(1);
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
  });

  it('builds a combination when combine mode is on', async () => {
    const wrapper = mountStudio();
    const initial = studioConfig(wrapper).data.datasets.length;
    const toggle = wrapper.get('[data-testid="combine-toggle"]');

    expect(toggle.attributes('aria-checked')).toBe('false');
    await toggle.trigger('click');
    expect(toggle.attributes('aria-checked')).toBe('true');
    expect(toggle.classes()).toContain('is-on');
    expect(wrapper.get('[data-testid="type-pie"]').attributes('disabled')).toBeDefined();

    await wrapper.get('[data-testid="type-line"]').trigger('click');
    let config = studioConfig(wrapper);
    expect(config.data.datasets).toHaveLength(initial + 1);
    expect(config.data.datasets.at(-1)?.type).toBe('line');
    expect(wrapper.get('[data-testid="type-mixed"]').attributes('aria-checked')).toBe(
      'true',
    );

    await wrapper.get('[data-testid="type-scatter"]').trigger('click');
    config = studioConfig(wrapper);
    expect(config.data.datasets).toHaveLength(initial + 2);
    expect(config.data.datasets.at(-1)?.type).toBe('scatter');
    expect(config.options.scales.x.type).toBe('linear');

    await toggle.trigger('click');
    expect(toggle.attributes('aria-checked')).toBe('false');
    await wrapper.get('[data-testid="type-pie"]').trigger('click');
    expect(studioConfig(wrapper).type).toBe('pie');
  });

  it('resets chart to defaults via reset button', async () => {
    const wrapper = mountStudio();
    const initial = studioConfig(wrapper);

    // Make a change first.
    await wrapper.get('[data-testid="type-line"]').trigger('click');
    expect(studioConfig(wrapper).type).toBe('line');
    expect(studioConfig(wrapper).data.datasets).not.toEqual(initial.data.datasets);

    // Reset.
    await wrapper.get('[data-testid="reset"]').trigger('click');
    const config = studioConfig(wrapper);
    expect(config.type).toBe('bar');
    expect(config.data.datasets).toEqual(initial.data.datasets);
    expect(wrapper.get('[data-testid="combine-toggle"]').attributes('aria-checked')).toBe(
      'false',
    );
  });

  it('adds labels and datasets, then undoes and redoes changes', async () => {
    const wrapper = mountStudio();
    const initial = studioConfig(wrapper);

    await wrapper.get('[data-testid="add-label"]').trigger('click');
    expect(studioConfig(wrapper).data.labels).toHaveLength(
      initial.data.labels.length + 1,
    );

    await wrapper.get('[data-testid="add-dataset"]').trigger('click');
    expect(studioConfig(wrapper).data.datasets).toHaveLength(
      initial.data.datasets.length + 1,
    );

    // A burst of edits is debounced into one undo step.
    await wrapper.get('[data-testid="undo"]').trigger('click');
    expect(studioConfig(wrapper).data.datasets).toHaveLength(
      initial.data.datasets.length,
    );
    expect(studioConfig(wrapper).data.labels).toHaveLength(
      initial.data.labels.length,
    );

    expect(wrapper.get('[data-testid="redo"]').attributes('disabled')).toBeUndefined();
    await wrapper.get('[data-testid="redo"]').trigger('click');
    expect(studioConfig(wrapper).data.datasets).toHaveLength(
      initial.data.datasets.length + 1,
    );
    expect(studioConfig(wrapper).data.labels).toHaveLength(
      initial.data.labels.length + 1,
    );
  });

  it('exposes JSON, style and preview tabs', async () => {
    const wrapper = mountStudio();

    await wrapper.get('[data-testid="tab-json"]').trigger('click');
    expect(wrapper.get('#panel-json').attributes('aria-hidden')).toBe('false');
    expect(wrapper.get('[data-testid="json-viewer"]').text()).toContain('"type": "bar"');

    await wrapper.get('[data-testid="tab-style"]').trigger('click');
    expect(wrapper.get('#panel-style').attributes('aria-hidden')).toBe('false');
    expect(wrapper.get('#panel-json').attributes('aria-hidden')).toBe('true');

    await wrapper.get('[data-testid="tab-preview"]').trigger('click');
    expect(wrapper.get('[data-testid="tab-preview"]').attributes('aria-selected')).toBe(
      'true',
    );
  });

  it('supports roving keyboard navigation between editor tabs', async () => {
    const wrapper = mountStudio();
    const dataTab = wrapper.get('[data-testid="tab-data"]');

    expect(dataTab.attributes('tabindex')).toBe('0');
    expect(dataTab.attributes('id')).toBe('studio-tab-data');
    expect(wrapper.get('#panel-data').attributes('aria-labelledby')).toBe(
      'studio-tab-data',
    );

    await dataTab.trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.get('[data-testid="tab-style"]').attributes('aria-selected')).toBe(
      'true',
    );
    expect(wrapper.get('[data-testid="tab-style"]').attributes('tabindex')).toBe('0');
    expect(wrapper.get('[data-testid="tab-data"]').attributes('tabindex')).toBe('-1');
    expect(wrapper.get('#panel-style').attributes('aria-hidden')).toBe('false');

    await wrapper.get('[data-testid="tab-style"]').trigger('keydown', { key: 'End' });
    expect(wrapper.get('[data-testid="tab-preview"]').attributes('aria-selected')).toBe(
      'true',
    );
    expect(wrapper.find('#panel-preview').exists()).toBe(true);
  });

  it('toggles the theme on the studio root', async () => {
    const wrapper = mountStudio();
    const root = wrapper.get('[data-testid="studio"]');

    expect(root.attributes('data-theme')).toBe('light');
    await wrapper.get('[data-testid="theme-toggle"]').trigger('click');
    await nextTick();
    expect(root.attributes('data-theme')).toBe('dark');

    await wrapper.get('[data-testid="theme-toggle"]').trigger('click');
    await nextTick();
    expect(root.attributes('data-theme')).toBe('light');
  });

  it('removes document-scoped theming when the studio unmounts', async () => {
    document.documentElement.dataset.theme = 'dark';
    const first = mount(ChartStudio, {
      props: { defaultTheme: 'light', themeScope: 'document' },
      global: { stubs: { ChartPreview: ChartPreviewStub } },
    });
    await nextTick();
    expect(document.documentElement.dataset.theme).toBe('light');

    untrack(first);
    expect(document.documentElement.dataset.theme).toBe('dark');

    delete document.documentElement.dataset.theme;
    const second = mount(ChartStudio, {
      props: { defaultTheme: 'dark', themeScope: 'document' },
      global: { stubs: { ChartPreview: ChartPreviewStub } },
    });
    await nextTick();
    expect(document.documentElement.dataset.theme).toBe('dark');

    untrack(second);
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('reports a fresh autosave as enabled instead of already saved', async () => {
    vi.useFakeTimers();
    const wrapper = mountStudio({ storageKey: 'test:autosave-status' });

    expect(wrapper.text()).toContain('Autosave on');
    expect(wrapper.text()).not.toContain('Autosaved locally');

    await wrapper.get('[data-testid="add-label"]').trigger('click');
    await nextTick();
    await nextTick();
    vi.advanceTimersByTime(AUTOSAVE_DEBOUNCE);
    await nextTick();

    expect(wrapper.text()).toContain('Autosaved locally');
  });

  it('flushes a pending autosave when the studio unmounts', async () => {
    vi.useFakeTimers();
    const wrapper = mountStudio({ storageKey: 'test:autosave-unmount' });
    const initialCount = studioConfig(wrapper).data.labels.length;

    await wrapper.get('[data-testid="add-label"]').trigger('click');
    await nextTick();
    await nextTick();
    expect(window.localStorage.getItem('test:autosave-unmount')).toBeNull();

    untrack(wrapper);
    const stored = window.localStorage.getItem('test:autosave-unmount');
    expect(stored).not.toBeNull();
    expect((JSON.parse(stored as string) as ChartConfig).data.labels).toHaveLength(
      initialCount + 1,
    );
  });

  it('routes global undo shortcuts only to the active studio', async () => {
    const first = mountStudio();
    const second = mountStudio();
    const initial = studioConfig(first).data.labels.length;

    await first.get('[data-testid="add-label"]').trigger('click');
    await second.get('[data-testid="add-label"]').trigger('click');
    expect(studioConfig(first).data.labels).toHaveLength(initial + 1);
    expect(studioConfig(second).data.labels).toHaveLength(initial + 1);

    await second.get('[data-testid="studio"]').trigger('pointerdown');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }));
    await nextTick();

    expect(studioConfig(second).data.labels).toHaveLength(initial);
    expect(studioConfig(first).data.labels).toHaveLength(initial + 1);
  });

  it('persists the configuration after the autosave debounce', async () => {
    vi.useFakeTimers();
    const wrapper = mountStudio({ storageKey: 'test:autosave' });
    const initialCount = studioConfig(wrapper).data.labels.length;

    await wrapper.get('[data-testid="add-label"]').trigger('click');
    await nextTick();
    await nextTick();
    vi.advanceTimersByTime(AUTOSAVE_DEBOUNCE);

    const stored = window.localStorage.getItem('test:autosave');
    expect(stored).not.toBeNull();
    const parsed = JSON.parse(stored as string) as ChartConfig;
    expect(parsed.data.labels).toHaveLength(initialCount + 1);
  });

  it('drops a stale share hash after editing so autosave wins on reload', async () => {
    const shared = createDefaultConfig();
    shared.data.labels[0] = 'Shared label';
    window.history.replaceState(null, '', buildShareUrl(shared));

    const wrapper = mountStudio({ storageKey: 'test:share-hash' });
    expect(studioConfig(wrapper).data.labels[0]).toBe('Shared label');
    expect(window.location.hash).not.toBe('');

    await wrapper.get('[data-testid="label-input-0"]').setValue('Edited label');
    expect(window.location.hash).toBe('');
  });

  it('opens the preset dialog and applies a built-in preset', async () => {
    const wrapper = mountStudio();

    await wrapper.get('[data-testid="open-presets"]').trigger('click');
    await nextTick();
    await nextTick();

    const preset = document.body.querySelector(
      '[data-testid="preset-growth-curve"]',
    ) as HTMLButtonElement | null;
    expect(preset).not.toBeNull();
    preset?.click();
    await nextTick();
    await nextTick();

    expect(studioConfig(wrapper).type).toBe('line');
  });
});
