import { describe, expect, it } from 'vitest';
import type { ChartConfig, ChartKind } from '../../src/types/chart';
import {
  applyKind,
  combineKind,
  configToKind,
  createDefaultConfig,
  createOptionsForType,
  datasetPalette,
  emptyData,
  isCartesianType,
  isPlainObject,
  isPointType,
  isRadialType,
  normalizeConfig,
  normalizeData,
  normalizeOptions,
  parseImport,
  sampleDataForKind,
  validateConfig,
  kindToChartType,
  sliceColorsFor,
  synchronizeMixedConfig,
} from '../../src/lib/factory';
import { CHART_TYPES, PALETTE } from '../../src/lib/constants';

function validConfig(): ChartConfig {
  return normalizeConfig({
    type: 'bar',
    data: {
      labels: ['Jan', 'Feb'],
      datasets: [{ label: 'Revenue', data: [12, 18] }],
    },
    options: {},
  });
}

describe('type helpers', () => {
  it('detects plain objects', () => {
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(null)).toBe(false);
    expect(isPlainObject('x')).toBe(false);
  });

  it('classifies chart families', () => {
    expect(isRadialType('pie')).toBe(true);
    expect(isRadialType('doughnut')).toBe(true);
    expect(isRadialType('polarArea')).toBe(true);
    expect(isRadialType('bar')).toBe(false);
    expect(isPointType('bubble')).toBe(true);
    expect(isPointType('scatter')).toBe(true);
    expect(isCartesianType('line')).toBe(true);
    expect(isCartesianType('radar')).toBe(false);
  });

  it('maps kinds to Chart.js types', () => {
    expect(kindToChartType('stackedBar')).toBe('bar');
    expect(kindToChartType('line')).toBe('line');
    expect(kindToChartType('polarArea')).toBe('polarArea');
  });

  it('infers the studio kind from a config', () => {
    expect(configToKind(validConfig())).toBe('bar');
    expect(
      configToKind({
        type: 'bar',
        data: emptyData(),
        options: { scales: { x: { stacked: true } } },
      }),
    ).toBe('stackedBar');
    expect(configToKind({ type: 'line', data: emptyData(), options: {} })).toBe('line');
    expect(configToKind({ type: 'doughnut', data: emptyData(), options: {} })).toBe(
      'doughnut',
    );
    expect(configToKind({ type: 'scatter', data: emptyData(), options: {} })).toBe(
      'scatter',
    );
  });
});

describe('normalizeConfig', () => {
  it('creates a safe default configuration', () => {
    const config = normalizeConfig(null);

    expect(config.type).toBe('bar');
    expect(config.data).toEqual({ labels: [], datasets: [] });
    expect(config.options.responsive).toBe(true);
    expect(config.options.maintainAspectRatio).toBe(false);
    expect(config.options.scales.x.stacked).toBeUndefined();
  });

  it('normalizes labels, dataset names and colours', () => {
    const config = normalizeConfig({
      type: 'bar',
      data: {
        labels: ['A', 2, null],
        datasets: [{ data: ['4', 'nope', 6] }, { label: '  ', data: [1] }],
      },
    });

    expect(config.data.labels).toEqual(['A', 2, '']);
    expect(config.data.datasets[0].label).toBe('Dataset 1');
    expect(config.data.datasets[0].data).toEqual([4, 0, 6]);
    expect(config.data.datasets[0].backgroundColor).toBe(PALETTE[0].value);
    expect(config.data.datasets[1].label).toBe('Dataset 2');
  });

  it('accepts data-only configurations', () => {
    const config = normalizeConfig({
      labels: ['A'],
      datasets: [{ label: 'Series', data: [3] }],
    });

    expect(config.type).toBe('bar');
    expect(config.data.labels).toEqual(['A']);
    expect(config.data.datasets[0].data).toEqual([3]);
  });

  it('maps the stackedBar alias onto stacked bar scales', () => {
    const config = normalizeConfig({
      type: 'stackedBar',
      data: { labels: ['A'], datasets: [{ data: [1] }] },
    });

    expect(config.type).toBe('bar');
    expect(config.options.scales.x.stacked).toBe(true);
    expect(config.options.scales.y.stacked).toBe(true);
  });

  it('falls back to the provided fallback config', () => {
    const fallback = validConfig();
    const config = normalizeConfig({}, fallback);

    expect(config.type).toBe('bar');
    expect(config.data.labels).toEqual(['Jan', 'Feb']);
  });
});

describe('normalizeData', () => {
  it('creates slice palettes for radial charts', () => {
    const data = normalizeData('pie', {
      labels: ['A', 'B', 'C'],
      datasets: [{ data: [1, 2, 3] }],
    });

    expect(Array.isArray(data.datasets[0].backgroundColor)).toBe(true);
    expect(data.datasets[0].backgroundColor).toHaveLength(4);
  });

  it('preserves null values as chart gaps', () => {
    const data = normalizeData('line', {
      labels: ['A', 'B', 'C'],
      datasets: [{ data: [1, null, 3] }],
    });

    expect(data.datasets[0].data).toEqual([1, null, 3]);
  });

  it('extends partially imported radial palettes to the slice count', () => {
    const data = normalizeData('pie', {
      labels: ['A', 'B', 'C'],
      datasets: [{ data: [1, 2, 3], backgroundColor: ['#ff0000'] }],
    });

    expect(data.datasets[0].backgroundColor).toHaveLength(3);
    expect((data.datasets[0].backgroundColor as string[])[0]).toBe('#ff0000');
  });

  it('preserves per-point colour arrays on cartesian charts', () => {
    const data = normalizeData('bar', {
      labels: ['A', 'B'],
      datasets: [
        {
          data: [1, 2],
          backgroundColor: ['#ff0000', '#00ff00'],
          borderColor: ['#111111', '#222222'],
        },
      ],
    });

    expect(data.datasets[0].backgroundColor).toEqual(['#ff0000', '#00ff00']);
    expect(data.datasets[0].borderColor).toEqual(['#111111', '#222222']);
  });

  it('preserves a single imported colour on radial charts', () => {
    const data = normalizeData('pie', {
      labels: ['A', 'B'],
      datasets: [{ data: [1, 2], backgroundColor: '#ff0000' }],
    });

    expect(data.datasets[0].backgroundColor).toBe('#ff0000');
  });

  it('applies line defaults', () => {
    const data = normalizeData('line', {
      labels: ['A'],
      datasets: [{ data: [1] }],
    });
    const dataset = data.datasets[0];

    expect(dataset.borderWidth).toBe(3);
    expect(dataset.tension).toBe(0.38);
    expect(dataset.pointRadius).toBe(3);
    expect(dataset.fill).toBe(false);
  });

  it('normalizes bubble points and clamps radii', () => {
    const data = normalizeData('bubble', {
      labels: ['A', 'B', 'C'],
      datasets: [
        {
          data: [
            { x: '4', y: '8', r: 200 },
            { x: 2, y: 3, r: 0 },
            12,
          ],
        },
      ],
    });
    const points = data.datasets[0].data as Array<{ x: number; y: number; r: number }>;

    expect(points[0]).toMatchObject({ x: 4, y: 8, r: 120 });
    expect(points[1].r).toBe(1);
    expect(points[2].x).toBe(3);
    expect(points[2].r).toBeGreaterThanOrEqual(4);
  });

  it('keeps scatter points without radii', () => {
    const data = normalizeData('scatter', {
      labels: ['A'],
      datasets: [{ data: [{ x: 1, y: 2 }] }],
    });
    const point = data.datasets[0].data[0] as { x: number; y: number };

    expect(point).toEqual({ x: 1, y: 2 });
  });

  it('handles malformed input gracefully', () => {
    expect(normalizeData('bar', null)).toEqual({ labels: [], datasets: [] });
    expect(normalizeData('bar', { labels: 'no', datasets: 'no' })).toEqual({
      labels: [],
      datasets: [],
    });
  });
});

describe('options', () => {
  it('removes scales for radial charts', () => {
    const options = createOptionsForType('pie');
    expect(options.scales).toBeUndefined();
  });

  it('uses a radial scale for radar', () => {
    const options = createOptionsForType('radar');
    expect(Object.keys(options.scales)).toEqual(['r']);
    expect(options.scales.r.beginAtZero).toBe(true);
  });

  it('merges cartesian overrides and drops radial scales', () => {
    const options = normalizeOptions('bar', {
      scales: {
        r: { beginAtZero: true },
        x: { stacked: true },
        y: { max: 100 },
      },
    });

    expect(options.scales.r).toBeUndefined();
    expect(options.scales.x.stacked).toBe(true);
    expect(options.scales.y.max).toBe(100);
    expect(options.scales.x.ticks.color).toBeDefined();
  });

  it('normalizes animation false to a zero-duration animation', () => {
    const options = normalizeOptions('bar', { animation: false });
    expect(options.animation).toEqual({ duration: 0, easing: 'linear' });
  });

  it('removes bar dataset defaults for non-bar charts', () => {
    const options = normalizeOptions('line', {});
    expect(options.datasets.bar).toBeUndefined();
    expect(options.indexAxis).toBeUndefined();
  });
});

describe('palettes', () => {
  it('cycles dataset colours', () => {
    expect(datasetPalette(0)).toBe(PALETTE[0]);
    expect(datasetPalette(PALETTE.length)).toBe(PALETTE[0]);
  });

  it('returns the requested number of slice colours', () => {
    const colours = sliceColorsFor(0, 5);
    expect(colours).toHaveLength(5);
    expect(sliceColorsFor(0, 0)).toHaveLength(1);
  });
});

describe('default and sample configurations', () => {
  it('creates a stacked revenue default', () => {
    const config = createDefaultConfig();

    expect(config.type).toBe('bar');
    expect(config.options.scales.x.stacked).toBe(true);
    expect(config.options.plugins.title.display).toBe(true);
    expect(config.data.datasets).toHaveLength(3);
    expect(config.data.labels).toHaveLength(6);
  });

  it.each(CHART_TYPES.map((type) => type.id))(
    'provides usable sample data for %s',
    (kind) => {
      const data = sampleDataForKind(kind as ChartKind);

      expect(data.datasets.length).toBeGreaterThan(0);
      expect(data.datasets[0].data.length).toBeGreaterThan(0);
      expect(data.labels.length).toBeGreaterThan(0);
    },
  );

  it('returns empty data', () => {
    expect(emptyData()).toEqual({ labels: [], datasets: [] });
  });
});

describe('applyKind', () => {
  const base = createDefaultConfig();

  it('enables stacked scales for stacked bars', () => {
    const config = applyKind('stackedBar', base);
    expect(config.options.scales.x.stacked).toBe(true);
    expect(config.options.scales.y.stacked).toBe(true);
  });

  it('disables stacked scales when switching to plain bars', () => {
    const config = applyKind('bar', base);
    expect(config.options.scales.x.stacked).toBe(false);
    expect(config.options.scales.y.stacked).toBe(false);
  });

  it('removes cartesian scales for radial charts', () => {
    const config = applyKind('doughnut', base);
    expect(config.type).toBe('doughnut');
    expect(config.options.scales).toBeUndefined();
    expect(config.data.datasets).toHaveLength(3);
  });

  it('uses the radar scale for radar charts', () => {
    const config = applyKind('radar', base);
    expect(Object.keys(config.options.scales)).toEqual(['r']);
  });

  it('creates axis titles for point charts', () => {
    const config = applyKind('scatter', base);
    expect(config.options.scales.x.title.text).toBe('X value');
    expect(config.options.scales.y.title.text).toBe('Y value');
    expect(config.options.scales.y.beginAtZero).toBe(false);
  });

  it('normalizes data to the new chart type', () => {
    const config = applyKind('pie', base);
    expect(Array.isArray(config.data.datasets[0].backgroundColor)).toBe(true);
  });
});

describe('validateConfig', () => {
  it('rejects non-objects', () => {
    expect(validateConfig(null).errors).toHaveLength(1);
    expect(validateConfig('nope').errors[0]).toContain('JSON object');
  });

  it('rejects unsupported chart types', () => {
    const result = validateConfig({ type: 'area', data: { labels: [], datasets: [] } });
    expect(result.errors[0]).toContain('Unsupported chart type');
  });

  it('accepts a valid configuration', () => {
    const result = validateConfig(validConfig());
    expect(result.errors).toEqual([]);
  });

  it('validates labels and datasets', () => {
    const result = validateConfig({
      type: 'bar',
      data: { labels: 'A', datasets: [{ data: 'nope' }] },
    });

    expect(result.errors.some((error) => error.includes('"labels"'))).toBe(true);
    expect(result.errors.some((error) => error.includes('must be an array'))).toBe(true);
  });

  it('warns about empty labels and datasets', () => {
    const result = validateConfig({ type: 'bar', data: { labels: [], datasets: [] } });
    expect(result.warnings.some((warning) => warning.includes('No labels'))).toBe(true);
    expect(result.warnings.some((warning) => warning.includes('No datasets'))).toBe(true);
  });

  it('warns when values do not match labels', () => {
    const result = validateConfig({
      type: 'bar',
      data: { labels: ['A', 'B'], datasets: [{ label: 'Series', data: [1] }] },
    });
    expect(result.warnings[0]).toContain('1 values for 2 labels');
  });

  it('validates point data', () => {
    const invalid = validateConfig({
      type: 'bubble',
      data: {
        labels: [],
        datasets: [{ data: [{ x: 'nope', y: 2 }, 'bad'] }],
      },
    });
    expect(invalid.errors.length).toBeGreaterThanOrEqual(2);

    const valid = validateConfig({
      type: 'scatter',
      data: {
        labels: [],
        datasets: [{ data: [{ x: 1, y: 2 }, 3] }],
      },
    });
    expect(valid.errors).toEqual([]);
  });

  it('warns about multi-dataset pie charts', () => {
    const result = validateConfig({
      type: 'pie',
      data: {
        labels: ['A'],
        datasets: [{ data: [1] }, { data: [2] }],
      },
    });
    expect(result.warnings.some((warning) => warning.includes('single dataset'))).toBe(
      true,
    );
  });
});

describe('parseImport', () => {
  it('reports invalid JSON', () => {
    const result = parseImport('{ nope');
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toContain('Invalid JSON');
  });

  it('rejects unsupported types', () => {
    const result = parseImport({
      type: 'radialBar',
      data: { labels: [], datasets: [] },
    });
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toContain('Unsupported chart type');
  });

  it('imports a full configuration', () => {
    const result = parseImport({
      type: 'line',
      data: { labels: ['A'], datasets: [{ label: 'One', data: [4] }] },
      options: { plugins: { title: { display: true, text: 'Imported' } } },
    });

    expect(result.ok).toBe(true);
    expect(result.config?.type).toBe('line');
    expect(result.config?.options.plugins.title.text).toBe('Imported');
    expect(result.errors).toEqual([]);
  });

  it('honours a root-level type on data-only payloads', () => {
    const result = parseImport({
      type: 'line',
      labels: ['A'],
      datasets: [{ data: [2] }],
      options: { plugins: { title: { text: 'Should not leak into data' } } },
    });

    expect(result.ok).toBe(true);
    expect(result.config?.type).toBe('line');
    expect(result.config?.data.labels).toEqual(['A']);
    expect(result.config?.data).not.toHaveProperty('type');
    expect(result.config?.data).not.toHaveProperty('options');
    expect(result.config?.options.plugins.title.text).toBe(
      'Should not leak into data',
    );
  });

  it('accepts JSON strings with a UTF-8 BOM', () => {
    const result = parseImport(
      '\uFEFF{"type":"line","data":{"labels":["A"],"datasets":[{"data":[1]}]}}',
    );

    expect(result.ok).toBe(true);
    expect(result.config?.type).toBe('line');
  });

  it('imports data-only payloads using the current type', () => {
    const current = applyKind('line', createDefaultConfig());
    const result = parseImport(
      { labels: ['A'], datasets: [{ data: [2] }] },
      current,
    );

    expect(result.ok).toBe(true);
    expect(result.config?.type).toBe('line');
    expect(result.config?.data.labels).toEqual(['A']);
  });

  it('keeps the stackedBar alias stacked after import', () => {
    const result = parseImport({
      type: 'stackedBar',
      data: { labels: ['A'], datasets: [{ data: [1] }] },
    });

    expect(result.ok).toBe(true);
    expect(result.config?.options.scales.x.stacked).toBe(true);
    expect(result.config?.options.scales.y.stacked).toBe(true);
  });

  it('rejects payloads without data', () => {
    const result = parseImport({ hello: 'world' });
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toContain('No chart data found');
  });
});

describe('combination (mixed) config handling', () => {
  const barLine: ChartConfig = {
    type: 'bar',
    data: {
      labels: ['Jan', 'Feb', 'Mar'],
      datasets: [
        { label: 'Units', type: 'bar', data: [12, 19, 3], yAxisID: 'y' },
        { label: 'Growth', type: 'line', data: [28, 35, 22], yAxisID: 'y1' },
      ],
    },
    options: {},
  };

  it('configToKind detects mixed from dataset types and y1', () => {
    expect(configToKind(barLine)).toBe('mixed');
    expect(
      configToKind({
        type: 'line',
        data: { labels: [], datasets: [{ type: 'scatter', data: [] }] },
        options: {},
      }),
    ).toBe('mixed');
  });

  it('configToKind keeps plain bar/line/scatter/bubble as their kind', () => {
    expect(configToKind({ type: 'bar', data: { labels: [], datasets: [] }, options: {} })).toBe(
      'bar',
    );
    expect(configToKind({ type: 'line', data: { labels: [], datasets: [] }, options: {} })).toBe(
      'line',
    );
    expect(configToKind({ type: 'scatter', data: { labels: [], datasets: [] }, options: {} })).toBe(
      'scatter',
    );
    expect(configToKind({ type: 'bubble', data: { labels: [], datasets: [] }, options: {} })).toBe(
      'bubble',
    );
  });

  it('applyKind("mixed") assigns per-dataset types/axes and creates y1', () => {
    const base = normalizeConfig({
      type: 'bar',
      data: { labels: ['Jan', 'Feb'], datasets: [{ label: 'A', data: [1, 2] }] },
    });
    const out = applyKind('mixed', base);
    expect(out.type).toBe('bar');
    expect(out.data.datasets[0].type).toBe('bar');
    expect(out.data.datasets[0].yAxisID).toBe('y');
    expect(out.options.scales.y1).toBeDefined();
    expect(out.options.scales.y1.type).toBe('linear');
    expect(out.options.scales.x.type).toBe('category');
  });

  it('applyKind("mixed") switches to linear X when scatter/bubble present', () => {
    const base = normalizeConfig({
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb'],
        datasets: [{ label: 'A', data: [1, 2] }, { label: 'B', type: 'scatter', data: [{ x: 3, y: 7 }] }],
      },
    });
    const out = applyKind('mixed', base);
    expect(out.options.scales.x.type).toBe('linear');
    expect(out.data.datasets.every((ds) => !Array.isArray(ds.data) || typeof ds.data[0] === 'object')).toBe(
      true,
    );
  });

  it('leaving mixed strips dataset type/yAxisID and y1 scale', () => {
    const mixed = applyKind('mixed', createDefaultConfig());
    const out = applyKind('line', mixed);
    expect(out.type).toBe('line');
    expect(out.data.datasets.every((ds) => ds.type === undefined && ds.yAxisID === undefined)).toBe(
      true,
    );
    expect(out.options.scales.y1).toBeUndefined();
  });

  it('normalizeConfig syncs a mixed config and keeps y1', () => {
    const out = normalizeConfig(barLine);
    expect(configToKind(out)).toBe('mixed');
    expect(out.options.scales.y1).toBeDefined();
  });

  it('synchronizeMixedConfig converts scalar series to points on linear X', () => {
    const out = synchronizeMixedConfig(barLine);
    expect(out.options.scales.x.type).toBe('category');
    // barLine is category (no scatter/bubble), so values stay scalar
    expect(typeof out.data.datasets[0].data[0]).toBe('number');

    const linear = synchronizeMixedConfig({
      ...barLine,
      data: {
        labels: [],
        datasets: [
          { label: 'Units', type: 'bar', data: [12, 19] },
          { label: 'Pts', type: 'scatter', data: [{ x: 1, y: 5 }] },
        ],
      },
    });
    expect(linear.options.scales.x.type).toBe('linear');
    expect(typeof linear.data.datasets[0].data[0]).toBe('object');
  });

  it('mixed sample data has bar + area + stepped line', () => {
    const data = sampleDataForKind('mixed');
    expect(data.datasets).toHaveLength(3);
    expect(data.datasets[0].type).toBe('bar');
    expect(data.datasets[1].fill).toBe(true);
    expect(data.datasets[2].stepped).toBe(true);
  });

  it('combineKind appends the clicked type and keeps the existing series', () => {
    const base = normalizeConfig({
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb', 'Mar'],
        datasets: [{ label: 'Product', data: [32, 41, 38] }],
      },
    });

    const out = combineKind('line', base);

    expect(configToKind(out)).toBe('mixed');
    expect(out.data.datasets).toHaveLength(2);
    expect(out.data.datasets[0].type).toBe('bar');
    expect(out.data.datasets[1].type).toBe('line');
    expect(out.data.datasets[1].label).toBe('Line');
    expect(out.data.datasets[1].yAxisID).toBe('y1');
    expect(out.data.datasets[1].data).toHaveLength(3);
  });

  it('combineKind switches every series to points when scatter is clicked', () => {
    const base = normalizeConfig({
      type: 'line',
      data: {
        labels: ['Jan', 'Feb'],
        datasets: [{ label: 'Trend', data: [10, 20] }],
      },
    });

    const out = combineKind('scatter', base);

    expect(configToKind(out)).toBe('mixed');
    expect(out.options.scales.x.type).toBe('linear');
    expect(out.data.datasets).toHaveLength(2);
    expect(out.data.datasets[0].data[0]).toMatchObject({
      x: expect.any(Number),
      y: expect.any(Number),
    });
    expect(out.data.datasets[1].type).toBe('scatter');
    expect(out.data.datasets[1].data[0]).toMatchObject({
      x: expect.any(Number),
      y: expect.any(Number),
    });
  });

  it('combineKind gives repeated clicks unique labels', () => {
    const base = normalizeConfig({
      type: 'bar',
      data: { labels: ['A'], datasets: [{ label: 'Base', data: [1] }] },
    });

    const once = combineKind('line', base);
    const twice = combineKind('line', once);

    expect(twice.data.datasets.map((dataset) => dataset.label)).toEqual([
      'Base',
      'Line',
      'Line 2',
    ]);
  });
});

describe('validateConfig combination rules', () => {
  it('flags unknown dataset controller types', () => {
    const result = validateConfig({
      type: 'bar',
      data: { labels: [], datasets: [{ type: 'radialBar' as any, data: [] }] },
    });
    expect(result.errors.some((e) => e.includes('not a Chart.js controller'))).toBe(true);
  });

  it('warns about ecosystem plugin types needing registration', () => {
    const result = validateConfig({
      type: 'bar',
      data: { labels: [], datasets: [{ type: 'treemap', data: [] }] },
    });
    expect(result.warnings.some((w) => w.includes('community Chart.js chart type'))).toBe(true);
    expect(result.warnings.some((w) => w.includes('Chart.register'))).toBe(true);
  });

  it('flags radial datasets on a cartesian base', () => {
    const result = validateConfig({
      type: 'bar',
      data: { labels: [], datasets: [{ type: 'pie', data: [] }] },
    });
    expect(result.errors.some((e) => e.includes('cannot share a cartesian canvas'))).toBe(true);
  });

  it('warns when scalar series mix with point series on linear X', () => {
    const result = validateConfig({
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          { type: 'bar', data: [1, 2] },
          { type: 'scatter', data: [{ x: 1, y: 2 }] },
        ],
      },
      options: { scales: { x: { type: 'linear' } } },
    });
    expect(result.warnings.some((w) => w.includes('{ x, y } points'))).toBe(true);
  });

  it('accepts a valid mixed config without errors', () => {
    const result = validateConfig({
      type: 'bar',
      data: {
        labels: ['A', 'B'],
        datasets: [
          { type: 'bar', data: [1, 2], yAxisID: 'y' },
          { type: 'line', data: [3, 4], yAxisID: 'y1' },
        ],
      },
      options: {},
    });
    expect(result.errors).toEqual([]);
  });
});

