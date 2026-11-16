import { nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DatasetCard from '../../src/components/DatasetCard.vue';
import StyleEditor from '../../src/components/StyleEditor.vue';
import JsonPanel from '../../src/components/JsonPanel.vue';
import JsonViewer from '../../src/components/JsonViewer.vue';
import ModalDialog from '../../src/components/ModalDialog.vue';
import ImportDialog from '../../src/components/ImportDialog.vue';
import PresetDialog from '../../src/components/PresetDialog.vue';
import ChartTypeGlyph from '../../src/components/ChartTypeGlyph.vue';
import PresetThumbnail from '../../src/components/PresetThumbnail.vue';
import ToastStack from '../../src/components/ToastStack.vue';
import type { ChartConfig, ChartKind, StudioDataset } from '../../src/types/chart';
import {
  COMBINATION_SERIES,
  INCOMPATIBLE_COMBINATION_TYPES,
} from '../../src/lib/combinations';
import { createDefaultConfig, normalizeConfig } from '../../src/lib/factory';
import { getBuiltinPresets } from '../../src/lib/presets';
import { dismissToast, notify, toasts } from '../../src/lib/toast';

const wrappers: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  wrappers.push(wrapper);
  return wrapper;
}

function currentConfig(): ChartConfig {
  return createDefaultConfig();
}

function lastDataset(wrapper: VueWrapper): StudioDataset {
  return wrapper.emitted('update')?.at(-1)?.[0] as StudioDataset;
}

function lastOptions(wrapper: VueWrapper): Record<string, any> {
  return wrapper.emitted('update:options')?.at(-1)?.[0] as Record<string, any>;
}

function dataset(overrides: Partial<StudioDataset> = {}): StudioDataset {
  return {
    label: 'Revenue',
    data: [12, 18, 24],
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
    ...overrides,
  };
}

beforeEach(() => {
  document.body.innerHTML = '';
  document.body.style.overflow = '';
  toasts.splice(0);
});

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
  document.body.style.overflow = '';
  toasts.splice(0);
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('DatasetCard', () => {
  it('edits dataset names and category values', async () => {
    const wrapper = track(
      mount(DatasetCard, {
        props: {
          dataset: dataset(),
          index: 0,
          labels: ['Jan', 'Feb', 'Mar'],
          kind: 'bar' as ChartKind,
        },
      }),
    );

    await wrapper.get('[data-testid="dataset-label-0"]').setValue('Core revenue');
    expect(lastDataset(wrapper)).toMatchObject({
      label: 'Core revenue',
    });

    await wrapper.get('[data-testid="value-0-1"]').setValue('42');
    expect(lastDataset(wrapper)).toMatchObject({
      data: [12, 42, 24],
    });

    await wrapper.get('[data-testid="value-0-2"]').setValue('');
    expect(lastDataset(wrapper).data[2]).toBeNull();
  });

  it('fills untouched value slots with null gaps when editing', async () => {
    const wrapper = track(
      mount(DatasetCard, {
        props: {
          dataset: dataset({ data: [12] }),
          index: 0,
          labels: ['Jan', 'Feb', 'Mar'],
          kind: 'bar' as ChartKind,
        },
      }),
    );

    await wrapper.get('[data-testid="value-0-2"]').setValue('30');
    expect(lastDataset(wrapper).data).toEqual([12, null, 30]);
  });

  it('emits duplicate and remove actions and collapses details', async () => {
    const wrapper = track(
      mount(DatasetCard, {
        props: {
          dataset: dataset(),
          index: 1,
          labels: ['Jan', 'Feb', 'Mar'],
          kind: 'bar' as ChartKind,
        },
      }),
    );

    await wrapper.get('[data-testid="duplicate-dataset-1"]').trigger('click');
    await wrapper.get('[data-testid="remove-dataset-1"]').trigger('click');
    expect(wrapper.emitted('duplicate')).toHaveLength(1);
    expect(wrapper.emitted('remove')).toHaveLength(1);

    await wrapper.get('.dataset__collapse').trigger('click');
    expect(wrapper.get('.dataset__collapse').attributes('aria-expanded')).toBe('false');
    expect(wrapper.find('.dataset__body').exists()).toBe(false);
  });

  it('updates line series tuning and fill state', async () => {
    const wrapper = track(
      mount(DatasetCard, {
        props: {
          dataset: dataset({ tension: 0.2, pointRadius: 2, fill: false }),
          index: 0,
          labels: ['Jan', 'Feb', 'Mar'],
          kind: 'line' as ChartKind,
        },
      }),
    );

    const ranges = wrapper.findAll('input[type="range"]');
    await ranges[0].setValue('0.6');
    expect(lastDataset(wrapper).tension).toBe(0.6);

    await ranges[1].setValue('5');
    expect(lastDataset(wrapper).pointRadius).toBe(5);

    await wrapper.get('.mini-switch').trigger('click');
    expect(lastDataset(wrapper).fill).toBe(true);
  });

  it('edits bubble points and clamps point radius', async () => {
    const wrapper = track(
      mount(DatasetCard, {
        props: {
          dataset: dataset({
            data: [{ x: 1, y: 2, r: 8 }],
          }),
          index: 0,
          labels: [],
          kind: 'bubble' as ChartKind,
        },
      }),
    );

    await wrapper.get('[data-testid="point-0-0-x"]').setValue('9');
    const afterX = wrapper.emitted('update')?.at(-1)?.[0] as StudioDataset;
    expect(afterX.data[0]).toMatchObject({ x: 9, y: 2, r: 8 });
    await wrapper.setProps({ dataset: afterX });

    await wrapper.get('[data-testid="point-0-0-r"]').setValue('0');
    const afterRadius = wrapper.emitted('update')?.at(-1)?.[0] as StudioDataset;
    expect((afterRadius.data[0] as { r: number }).r).toBe(1);
    await wrapper.setProps({ dataset: afterRadius });

    await wrapper.get('[data-testid="add-point-0"]').trigger('click');
    const added = lastDataset(wrapper).data;
    expect(added).toHaveLength(2);
    expect(added[1]).toMatchObject({ x: 17, y: 0, r: 10 });

    await wrapper.get('[data-testid="remove-point-0-0"]').trigger('click');
    expect(lastDataset(wrapper).data).toHaveLength(0);
  });

  it('keeps extra imported point fields when editing coordinates', async () => {
    const wrapper = track(
      mount(DatasetCard, {
        props: {
          dataset: dataset({
            data: [
              {
                x: 1,
                y: 2,
                backgroundColor: '#ff0000',
                custom: 'keep',
              } as any,
            ],
          }),
          index: 0,
          labels: [],
          kind: 'scatter' as ChartKind,
        },
      }),
    );

    await wrapper.get('[data-testid="point-0-0-x"]').setValue('9');
    const updated = wrapper.emitted('update')?.at(-1)?.[0] as StudioDataset;

    expect(updated.data[0]).toMatchObject({
      x: 9,
      y: 2,
      backgroundColor: '#ff0000',
      custom: 'keep',
    });
  });

  it('edits slice colours for radial charts', async () => {
    const wrapper = track(
      mount(DatasetCard, {
        props: {
          dataset: dataset({ data: [10, 20, 30] }),
          index: 0,
          labels: ['A', 'B', 'C'],
          kind: 'pie' as ChartKind,
        },
      }),
    );

    expect(wrapper.find('[data-testid="dataset-color-0"]').exists()).toBe(false);
    await wrapper.get('[data-testid="slice-color-0-1"]').setValue('#ff0000');
    const colors = lastDataset(wrapper).backgroundColor as string[];
    expect(colors[1]).toBe('#ff0000');
    expect(colors[0]).not.toBe('#ff0000');
  });
});

describe('DatasetCard combination behavior', () => {
  const mixedProps = (overrides: Partial<StudioDataset> = {}) => ({
    dataset: dataset({ type: 'bar', data: [12, 19, 3], ...overrides }),
    index: 0,
    labels: ['Jan', 'Feb', 'Mar'],
    kind: 'mixed' as ChartKind,
  });

  it('lists six compatible series and four disabled incompatible series', () => {
    const wrapper = track(mount(DatasetCard, { props: mixedProps() }));
    const select = wrapper.get('[data-testid="dataset-type-0"]');
    const options = select.findAll('option');
    const labels = options.map((o) => o.text().trim());
    for (const series of COMBINATION_SERIES) {
      expect(labels).toContain(series.label);
    }
    for (const item of INCOMPATIBLE_COMBINATION_TYPES) {
      const opt = options.find((o) => o.text().trim().startsWith(item.label));
      expect(opt?.attributes('disabled')).toBeDefined();
    }
  });

  it('switching dataset type updates type and resets fill/stepped for line variants', async () => {
    const wrapper = track(mount(DatasetCard, { props: mixedProps() }));
    await wrapper.get('[data-testid="dataset-type-0"]').setValue('area');
    expect(lastDataset(wrapper).type).toBe('line');
    expect(lastDataset(wrapper).fill).toBe(true);

    await wrapper.setProps({ dataset: lastDataset(wrapper) });
    await wrapper.get('[data-testid="dataset-type-0"]').setValue('stepped');
    expect(lastDataset(wrapper).type).toBe('line');
    expect(lastDataset(wrapper).stepped).toBe(true);

    await wrapper.setProps({ dataset: lastDataset(wrapper) });
    await wrapper.get('[data-testid="dataset-type-0"]').setValue('scatter');
    expect(lastDataset(wrapper).type).toBe('scatter');
    expect(lastDataset(wrapper).fill).toBeUndefined();
    expect(lastDataset(wrapper).stepped).toBeUndefined();
  });

  it('axis selector updates yAxisID between y and y1', async () => {
    const wrapper = track(
      mount(DatasetCard, { props: mixedProps({ yAxisID: 'y' }) }),
    );
    await wrapper.get('[data-testid="dataset-axis-0"]').setValue('y1');
    expect(lastDataset(wrapper).yAxisID).toBe('y1');

    await wrapper.setProps({ dataset: lastDataset(wrapper) });
    await wrapper.get('[data-testid="dataset-axis-0"]').setValue('y');
    expect(lastDataset(wrapper).yAxisID).toBe('y');
  });

  it('preserves existing point X when editing Y in coordinate mode', async () => {
    const wrapper = track(
      mount(DatasetCard, {
        props: { ...mixedProps({ data: [{ x: 7, y: 3, r: 8 }] }), coordinateMode: true },
      }),
    );
    await wrapper.get('[data-testid="point-0-0-y"]').setValue('42');
    expect(lastDataset(wrapper).data[0]).toMatchObject({ x: 7, y: 42 });
  });
});

describe('StyleEditor', () => {
  const options = currentConfig().options;

  it('opens and closes sections and exposes initial fields', async () => {
    const wrapper = track(
      mount(StyleEditor, { props: { options, kind: 'bar' as ChartKind } }),
    );

    expect(wrapper.find('#section-appearance').exists()).toBe(true);
    expect(wrapper.find('#section-title').exists()).toBe(true);
    expect(wrapper.find('#section-legend').exists()).toBe(false);

    await wrapper.get('[data-testid="section-legend"]').trigger('click');
    expect(wrapper.find('#section-legend').exists()).toBe(true);

    await wrapper.get('[data-testid="section-appearance"]').trigger('click');
    expect(wrapper.find('#section-appearance').exists()).toBe(false);
  });

  it('writes title, subtitle and legend options', async () => {
    const wrapper = track(
      mount(StyleEditor, { props: { options, kind: 'bar' as ChartKind } }),
    );

    await wrapper.get('[data-testid="option-title-text"]').setValue('Quarterly revenue');
    expect(lastOptions(wrapper)).toMatchObject({
      plugins: { title: { text: 'Quarterly revenue' } },
    });

    await wrapper.get('[data-testid="option-subtitle-text"]').setValue('FY26');
    expect(lastOptions(wrapper)).toMatchObject({
      plugins: { subtitle: { text: 'FY26', display: true } },
    });

    await wrapper.get('[data-testid="option-subtitle-text"]').setValue('');
    expect(lastOptions(wrapper)).toMatchObject({
      plugins: { subtitle: { text: '', display: false } },
    });

    await wrapper.get('[data-testid="section-legend"]').trigger('click');
    await wrapper.get('[data-testid="option-legend-position"]').setValue('bottom');
    expect(lastOptions(wrapper)).toMatchObject({
      plugins: { legend: { position: 'bottom' } },
    });
  });

  it('toggles stacked scales on both axes', async () => {
    const plainBar = normalizeConfig({
      type: 'bar',
      data: currentConfig().data,
    });
    const wrapper = track(
      mount(StyleEditor, { props: { options: plainBar.options, kind: 'bar' as ChartKind } }),
    );

    await wrapper.get('[data-testid="option-stacked"]').trigger('click');
    const updated = lastOptions(wrapper);
    expect(updated.scales.x.stacked).toBe(true);
    expect(updated.scales.y.stacked).toBe(true);
  });

  it('configures axes for cartesian charts', async () => {
    const wrapper = track(
      mount(StyleEditor, { props: { options, kind: 'line' as ChartKind } }),
    );

    await wrapper.get('[data-testid="section-axes"]').trigger('click');
    await wrapper.get('[data-testid="option-begin-at-zero"]').trigger('click');
    expect(lastOptions(wrapper).scales.y.beginAtZero).toBe(false);

    const axisInputs = wrapper.findAll('#section-axes input[type="text"]');
    await axisInputs[0].setValue('Month');
    expect(lastOptions(wrapper).scales.x.title).toMatchObject({
      text: 'Month',
      display: true,
    });
  });

  it('shows radial controls for radar and hides axes for pie', async () => {
    const radar = track(
      mount(StyleEditor, {
        props: { options: normalizeConfig({ type: 'radar' }).options, kind: 'radar' as ChartKind },
      }),
    );
    expect(radar.find('[data-testid="section-axes"]').exists()).toBe(true);
    await radar.get('[data-testid="section-axes"]').trigger('click');
    expect(radar.text()).toContain('Radial grid');
    expect(radar.text()).not.toContain('X-axis title');

    const pie = track(
      mount(StyleEditor, {
        props: { options: normalizeConfig({ type: 'pie' }).options, kind: 'pie' as ChartKind },
      }),
    );
    expect(pie.find('[data-testid="section-axes"]').exists()).toBe(false);
  });

  it('exposes doughnut cutout and animation duration', async () => {
    const wrapper = track(
      mount(StyleEditor, { props: { options, kind: 'doughnut' as ChartKind } }),
    );

    expect(wrapper.text()).toContain('Cutout');

    await wrapper.get('[data-testid="section-animation"]').trigger('click');
    await wrapper.get('[data-testid="option-animation-duration"]').setValue('0');
    expect(lastOptions(wrapper).animation.duration).toBe(0);

    await wrapper.get('[data-testid="option-animation-easing"]').setValue('linear');
    expect(lastOptions(wrapper).animation.easing).toBe('linear');
  });
});

describe('JsonViewer and JsonPanel', () => {
  it('renders highlighted, escaped JSON', () => {
    const wrapper = track(
      mount(JsonViewer, {
        props: { value: { label: '<script>', count: 2, ok: true, missing: null } },
      }),
    );

    expect(wrapper.findAll('.cs-json-key').length).toBeGreaterThan(0);
    expect(wrapper.findAll('.cs-json-string').length).toBeGreaterThan(0);
    expect(wrapper.findAll('.cs-json-number').length).toBeGreaterThan(0);
    expect(wrapper.findAll('.cs-json-boolean').length).toBeGreaterThan(0);
    expect(wrapper.html()).not.toContain('<script>');
  });

  it('switches JSON views and emits import', async () => {
    const wrapper = track(mount(JsonPanel, { props: { config: currentConfig() } }));

    expect(wrapper.get('[data-testid="json-tab-full"]').attributes('aria-selected')).toBe('true');
    expect(wrapper.get('[data-testid="json-viewer"]').text()).toContain('"type": "bar"');

    await wrapper.get('[data-testid="json-tab-data"]').trigger('click');
    expect(wrapper.get('[data-testid="json-viewer"]').text()).toContain('"labels"');
    expect(wrapper.get('[data-testid="json-viewer"]').text()).not.toContain('"options"');

    await wrapper.get('[data-testid="json-tab-options"]').trigger('click');
    expect(wrapper.get('[data-testid="json-viewer"]').text()).toContain('"plugins"');

    await wrapper.get('[data-testid="open-import"]').trigger('click');
    expect(wrapper.emitted('open-import')).toHaveLength(1);
  });

  it('hides the import action when imports are disabled', () => {
    const wrapper = track(
      mount(JsonPanel, {
        props: { config: currentConfig(), showImport: false },
      }),
    );

    expect(wrapper.find('[data-testid="open-import"]').exists()).toBe(false);
  });

  it('copies the selected JSON view to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const wrapper = track(mount(JsonPanel, { props: { config: currentConfig() } }));

    await wrapper.get('[data-testid="copy-json"]').trigger('click');
    await nextTick();
    await nextTick();

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('"type": "bar"');
    expect(toasts.at(-1)?.message).toContain('copied');
  });

  it('downloads the selected JSON view', async () => {
    const createObjectURL = vi.fn(() => 'blob:test');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const wrapper = track(mount(JsonPanel, { props: { config: currentConfig() } }));

    await wrapper.get('[data-testid="download-json"]').trigger('click');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(toasts.at(-1)?.message).toContain('.json');
  });
});

describe('ModalDialog', () => {
  it('opens, closes with Escape and restores body scrolling', async () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Open';
    document.body.appendChild(trigger);
    trigger.focus();

    const wrapper = track(
      mount(ModalDialog, {
        props: { modelValue: false, title: 'Test dialog' },
        slots: { default: '<p>Body</p>' },
      }),
    );

    await wrapper.setProps({ modelValue: true });
    await nextTick();
    await nextTick();

    expect(document.body.querySelector('.modal')).not.toBeNull();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.querySelector('.modal__title')?.textContent).toBe('Test dialog');
    expect(document.activeElement).toBe(document.body.querySelector('.modal__close'));

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);

    await wrapper.setProps({ modelValue: false });
    await nextTick();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it('closes from the close button and the overlay only', async () => {
    const wrapper = track(
      mount(ModalDialog, {
        props: { modelValue: true, title: 'Overlay dialog' },
        slots: { default: '<p>Body</p>' },
      }),
    );
    await nextTick();
    await nextTick();

    const overlay = document.body.querySelector('.modal-overlay') as HTMLElement;
    const modal = document.body.querySelector('.modal') as HTMLElement;
    modal.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    overlay.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);

    const close = document.body.querySelector('.modal__close') as HTMLButtonElement;
    close.click();
    expect(wrapper.emitted('update:modelValue')).toHaveLength(2);
  });
});

describe('ImportDialog', () => {
  it('validates JSON and applies a parsed configuration', async () => {
    const wrapper = track(
      mount(ImportDialog, {
        props: { modelValue: true, current: currentConfig(), theme: 'light' },
      }),
    );
    await nextTick();
    await nextTick();

    const textarea = document.body.querySelector(
      '[data-testid="import-textarea"]',
    ) as HTMLTextAreaElement;
    textarea.value = '{ not json';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(document.body.querySelector('[data-testid="import-errors"]')?.textContent).toContain(
      'Invalid JSON',
    );
    const apply = document.body.querySelector('[data-testid="import-apply"]') as HTMLButtonElement;
    expect(apply.disabled).toBe(true);

    textarea.value = JSON.stringify({
      type: 'line',
      data: { labels: ['A'], datasets: [{ label: 'Imported', data: [3] }] },
    });
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(apply.disabled).toBe(false);
    apply.click();
    await nextTick();

    const emitted = wrapper.emitted('apply')?.at(-1)?.[0] as ChartConfig;
    expect(emitted.type).toBe('line');
    expect(emitted.data.datasets[0].label).toBe('Imported');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);
  });

  it('accepts JSON payloads that start with a UTF-8 BOM', async () => {
    track(
      mount(ImportDialog, {
        props: { modelValue: true, current: currentConfig(), theme: 'light' },
      }),
    );
    await nextTick();
    await nextTick();

    const textarea = document.body.querySelector(
      '[data-testid="import-textarea"]',
    ) as HTMLTextAreaElement;
    textarea.value =
      '\uFEFF' +
      JSON.stringify({
        type: 'line',
        data: { labels: ['A'], datasets: [{ data: [1] }] },
      });
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(document.body.querySelector('[data-testid="import-summary"]')).not.toBeNull();
    expect(document.body.querySelector('[data-testid="import-errors"]')).toBeNull();
    const apply = document.body.querySelector(
      '[data-testid="import-apply"]',
    ) as HTMLButtonElement;
    expect(apply.disabled).toBe(false);
  });

  it('loads the current config and formats valid JSON', async () => {
    const wrapper = track(
      mount(ImportDialog, {
        props: { modelValue: true, current: currentConfig(), theme: 'light' },
      }),
    );
    await nextTick();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.import button'));
    const useCurrent = buttons.find((button) => button.textContent?.includes('Use current config'));
    useCurrent?.click();
    await nextTick();

    const textarea = document.body.querySelector(
      '[data-testid="import-textarea"]',
    ) as HTMLTextAreaElement;
    expect(textarea.value).toContain('"type": "bar"');
    expect(document.body.querySelector('[data-testid="import-summary"]')).not.toBeNull();

    const format = buttons.find((button) => button.textContent?.includes('Format'));
    format?.click();
    await nextTick();
    expect(textarea.value).toContain('\n  "type": "bar"');
    expect(toasts.at(-1)?.message).toBe('JSON formatted');

    expect(wrapper.emitted('apply')).toBeUndefined();
  });
});

describe('PresetDialog', () => {
  const presets = [
    ...getBuiltinPresets(),
    {
      id: 'user-1',
      name: 'My saved chart',
      description: 'Saved locally',
      accent: '#6366f1',
      builtin: false,
      config: currentConfig(),
    },
  ];

  it('applies a built-in preset and closes', async () => {
    const wrapper = track(
      mount(PresetDialog, {
        props: { modelValue: true, presets, theme: 'light' },
      }),
    );
    await nextTick();
    await nextTick();

    const apply = document.body.querySelector(
      '[data-testid="preset-growth-curve"]',
    ) as HTMLButtonElement;
    expect(apply).not.toBeNull();
    apply.click();
    await nextTick();

    expect(wrapper.emitted('apply')?.[0]?.[0]).toMatchObject({
      id: 'growth-curve',
      builtin: true,
    });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);
  });

  it('saves a named preset, deletes a custom preset and closes from the footer', async () => {
    const wrapper = track(
      mount(PresetDialog, {
        props: { modelValue: true, presets, theme: 'light' },
      }),
    );
    await nextTick();
    await nextTick();

    const input = document.body.querySelector(
      '[data-testid="preset-name-input"]',
    ) as HTMLInputElement;
    const save = document.body.querySelector('[data-testid="preset-save"]') as HTMLButtonElement;
    expect(save.disabled).toBe(true);

    input.value = '  My preset  ';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(save.disabled).toBe(false);

    document.body.querySelector('form.save__form')?.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await nextTick();
    expect(wrapper.emitted('save')?.[0]).toEqual(['My preset']);
    expect(input.value).toBe('');

    const remove = document.body.querySelector(
      '[data-testid="delete-preset-user-1"]',
    ) as HTMLButtonElement;
    remove.click();
    expect(wrapper.emitted('delete')?.[0]).toEqual(['user-1']);

    const close = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.modal__foot button')).find(
      (button) => button.textContent?.trim() === 'Close',
    );
    close?.click();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);
  });
});

describe('ChartTypeGlyph and PresetThumbnail', () => {
  it('renders distinct glyphs for every chart type', () => {
    for (const name of [
      'bar',
      'stacked',
      'line',
      'mixed',
      'doughnut',
      'pie',
      'polar',
      'radar',
      'bubble',
      'scatter',
      'unknown',
    ]) {
      const wrapper = track(mount(ChartTypeGlyph, { props: { name, size: 18 } }));
      const svg = wrapper.get('svg');
      expect(svg.attributes('width')).toBe('18');
      expect(svg.attributes('height')).toBe('18');
      expect(svg.element.childElementCount).toBeGreaterThan(0);
    }
  });

  it('renders thumbnails for each preset family', () => {
    for (const type of ['bar', 'line', 'doughnut', 'pie', 'polarArea', 'radar', 'bubble', 'scatter']) {
      const wrapper = track(
        mount(PresetThumbnail, { props: { type, accent: '#6366f1' } }),
      );
      expect(wrapper.get('.thumb').classes()).toContain(`thumb--${type}`);
    }

    const stacked = track(
      mount(PresetThumbnail, {
        props: { type: 'bar', accent: '#6366f1', stacked: true },
      }),
    );
    expect(stacked.get('.thumb').classes()).toContain('thumb--stacked');
  });
});

describe('ToastStack', () => {
  it('renders success, error and info toasts and dismisses them', async () => {
    track(mount(ToastStack, { props: { theme: 'dark' } }));

    notify('Saved', 'success');
    notify('Failed', 'error');
    notify('Heads up', 'info');
    await nextTick();

    const items = Array.from(
      document.body.querySelectorAll<HTMLElement>('[data-testid="toast"]'),
    );
    expect(items).toHaveLength(3);
    expect(items[0].className).toContain('toast--success');
    expect(items[1].className).toContain('toast--error');
    expect(items[2].className).toContain('toast--info');
    expect(items[0].textContent).toContain('Saved');

    (items[0].querySelector('button') as HTMLButtonElement).click();
    await nextTick();
    expect(toasts).toHaveLength(2);
    expect(toasts.some((toast) => toast.message === 'Saved')).toBe(false);

    dismissToast(toasts[0].id);
    await nextTick();
    expect(toasts).toHaveLength(1);
  });

  it('caps the stack at four messages', async () => {
    track(mount(ToastStack, { props: { theme: 'light' } }));

    for (let index = 0; index < 6; index += 1) notify(`Message ${index}`);
    await nextTick();

    expect(toasts).toHaveLength(4);
    expect(toasts[0].message).toBe('Message 2');
  });

  it('renders one shared stack when several hosts are mounted', async () => {
    const first = mount(ToastStack, { props: { theme: 'light' } });
    track(mount(ToastStack, { props: { theme: 'dark' } }));

    notify('Only once');
    await nextTick();
    expect(document.body.querySelectorAll('[data-testid="toast"]')).toHaveLength(1);

    first.unmount();
    await nextTick();
    notify('After switching hosts');
    await nextTick();
    expect(document.body.querySelectorAll('[data-testid="toast"]')).toHaveLength(2);
  });
});
