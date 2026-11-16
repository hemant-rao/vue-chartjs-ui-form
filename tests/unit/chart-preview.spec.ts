import { nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('vue-chartjs', async () => {
  const { defineComponent } = await import('vue');
  const make = (id: string, name: string) =>
    defineComponent({
      name,
      props: ['data', 'options'],
      template: `<canvas data-testid="mock-${id}" />`,
    });
  return {
    Bar: make('bar', 'MockBar'),
    Bubble: make('bubble', 'MockBubble'),
    Doughnut: make('doughnut', 'MockDoughnut'),
    Line: make('line', 'MockLine'),
    Pie: make('pie', 'MockPie'),
    PolarArea: make('polarArea', 'MockPolarArea'),
    Radar: make('radar', 'MockRadar'),
    Scatter: make('scatter', 'MockScatter'),
  };
});

import ChartPreview from '../../src/components/ChartPreview.vue';
import type { ChartConfig, ChartKind } from '../../src/types/chart';
import { createDefaultConfig, emptyData, normalizeConfig } from '../../src/lib/factory';
import { toasts } from '../../src/lib/toast';

const wrappers: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  wrappers.push(wrapper);
  return wrapper;
}

function config(overrides: Partial<ChartConfig> = {}): ChartConfig {
  return { ...createDefaultConfig(), ...overrides };
}

beforeEach(() => {
  document.body.innerHTML = '';
  document.body.style.overflow = '';
  toasts.splice(0);
  window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  }) as typeof window.requestAnimationFrame;
});

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
  document.body.style.overflow = '';
  toasts.splice(0);
  vi.restoreAllMocks();
});

describe('ChartPreview', () => {
  it('renders the chart, type label and accessibility description', async () => {
    const wrapper = track(
      mount(ChartPreview, {
        props: { config: config(), kind: 'stackedBar' as ChartKind, height: 300 },
      }),
    );
    await nextTick();

    expect(wrapper.get('.preview__type').text()).toBe('Stacked bar');
    expect(wrapper.find('[data-testid="mock-bar"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="chart-wrap"]').attributes('role')).toBe('img');
    expect(wrapper.get('[data-testid="chart-wrap"]').attributes('aria-label')).toContain(
      'Revenue overview',
    );
    expect(wrapper.get('[data-testid="chart-wrap"]').attributes('style')).toContain('300px');
    expect(wrapper.text()).toContain('6 labels');
    expect(wrapper.text()).toContain('3 datasets');
  });

  it('shows a helpful empty state for category and point charts', async () => {
    const bar = track(
      mount(ChartPreview, {
        props: {
          config: normalizeConfig({ type: 'bar', data: emptyData() }),
          kind: 'bar' as ChartKind,
        },
      }),
    );
    expect(bar.get('[data-testid="chart-empty"]').text()).toContain('Nothing to plot yet');
    expect(bar.find('[data-testid="mock-bar"]').exists()).toBe(false);

    const bubble = track(
      mount(ChartPreview, {
        props: {
          config: normalizeConfig({ type: 'bubble', data: emptyData() }),
          kind: 'bubble' as ChartKind,
        },
      }),
    );
    expect(bubble.get('[data-testid="chart-empty"]').text()).toContain('No data points yet');
  });

  it('treats mixed point data without labels as data', async () => {
    const wrapper = track(
      mount(ChartPreview, {
        props: {
          config: normalizeConfig({
            type: 'bar',
            data: {
              labels: [],
              datasets: [{ type: 'scatter', data: [{ x: 1, y: 2 }] }],
            },
            options: { scales: { x: { type: 'linear' } } },
          }),
          kind: 'mixed' as ChartKind,
        },
      }),
    );
    await nextTick();
    expect(wrapper.find('[data-testid="chart-empty"]').exists()).toBe(false);
    expect(wrapper.text()).toContain('1 datasets');
  });

  it('switches renderer when the chart type changes', async () => {
    const wrapper = track(
      mount(ChartPreview, { props: { config: config(), kind: 'bar' as ChartKind } }),
    );
    await nextTick();

    await wrapper.setProps({
      config: normalizeConfig({
        type: 'line',
        data: { labels: ['A', 'B'], datasets: [{ label: 'Line', data: [1, 2] }] },
      }),
      kind: 'line' as ChartKind,
    });
    await nextTick();

    expect(wrapper.find('[data-testid="mock-bar"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="mock-line"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Line');
  });

  it('toggles fullscreen, locks scrolling and exits with Escape', async () => {
    const wrapper = track(
      mount(ChartPreview, { props: { config: config(), kind: 'bar' as ChartKind } }),
    );
    await nextTick();

    await wrapper.get('[data-testid="preview-fullscreen"]').trigger('click');
    await nextTick();

    expect(wrapper.get('[data-testid="chart-preview"]').classes()).toContain('is-fullscreen');
    expect(document.body.style.overflow).toBe('hidden');
    expect(wrapper.get('[data-testid="chart-wrap"]').attributes('style')).toContain('100vh');
    expect(wrapper.get('[data-testid="chart-wrap"]').attributes('style')).toContain('138px');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.get('[data-testid="chart-preview"]').classes()).not.toContain('is-fullscreen');
    expect(document.body.style.overflow).toBe('');
  });

  it('does not unlock page scrolling when unmounted outside fullscreen', async () => {
    document.body.style.overflow = 'hidden';
    const wrapper = mount(ChartPreview, {
      props: { config: config(), kind: 'bar' as ChartKind },
    });
    await nextTick();

    wrapper.unmount();
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('restores page scrolling when unmounted while fullscreen', async () => {
    const wrapper = mount(ChartPreview, {
      props: { config: config(), kind: 'bar' as ChartKind },
    });
    await nextTick();

    await wrapper.get('[data-testid="preview-fullscreen"]').trigger('click');
    await nextTick();
    expect(document.body.style.overflow).toBe('hidden');

    wrapper.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('reports a friendly error when exporting without a live chart', async () => {
    const wrapper = track(
      mount(ChartPreview, { props: { config: config(), kind: 'bar' as ChartKind } }),
    );
    await nextTick();

    await (wrapper.vm as unknown as { download: () => Promise<void> }).download();
    expect(toasts.at(-1)).toMatchObject({
      type: 'error',
      message: 'The chart is not ready to export yet',
    });
  });

  it('does not throw when replaying without a live chart', async () => {
    const wrapper = track(
      mount(ChartPreview, { props: { config: config(), kind: 'bar' as ChartKind } }),
    );
    await nextTick();

    expect(() =>
      (wrapper.vm as unknown as { replay: () => void }).replay(),
    ).not.toThrow();
  });
});
