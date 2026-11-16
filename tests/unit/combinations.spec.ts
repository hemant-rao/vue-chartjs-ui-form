import { describe, expect, it } from 'vitest';
import type { ChartConfig, StudioData, StudioDataset } from '../../src/types/chart';
import {
  COMBINATION_SERIES,
  COMBINATION_SERIES_MAP,
  ECOSYSTEM_PLUGIN_TYPES,
  ECOSYSTEM_PLUGIN_MAP,
  combinationAxisMode,
  combinationSeriesFor,
  configHasMixedSeries,
  convertDatasetForAxis,
  datasetControllerType,
  isCombinationController,
  isEcosystemPluginType,
  isKnownDatasetController,
  summarizeCombination,
  incompatibleReason,
} from '../../src/lib/combinations';

function dataset(overrides: Partial<StudioDataset> = {}): StudioDataset {
  return { label: 'Series', data: [10, 20], ...overrides };
}

describe('combination series metadata', () => {
  it('exposes six cartesian series', () => {
    expect(COMBINATION_SERIES).toHaveLength(6);
    const ids = COMBINATION_SERIES.map((s) => s.id);
    expect(ids).toEqual(['bar', 'line', 'area', 'stepped', 'scatter', 'bubble']);
  });

  it('maps area and stepped to the line controller', () => {
    expect(COMBINATION_SERIES_MAP.area.chartType).toBe('line');
    expect(COMBINATION_SERIES_MAP.area.fill).toBe(true);
    expect(COMBINATION_SERIES_MAP.stepped.chartType).toBe('line');
    expect(COMBINATION_SERIES_MAP.stepped.stepped).toBe(true);
    expect(COMBINATION_SERIES_MAP.scatter.point).toBe(true);
    expect(COMBINATION_SERIES_MAP.bubble.point).toBe(true);
  });

  it('resolves series variants from dataset fields', () => {
    expect(combinationSeriesFor({ type: 'bar' }, 'bar')?.id).toBe('bar');
    expect(combinationSeriesFor({ type: 'line' }, 'line')?.id).toBe('line');
    expect(combinationSeriesFor({ type: 'line', fill: true }, 'line')?.id).toBe(
      'area',
    );
    expect(combinationSeriesFor({ type: 'line', stepped: true }, 'line')?.id).toBe(
      'stepped',
    );
    expect(combinationSeriesFor({ type: 'scatter' }, 'scatter')?.id).toBe('scatter');
    expect(combinationSeriesFor({ type: 'bubble' }, 'bubble')?.id).toBe('bubble');
    expect(combinationSeriesFor({ type: 'pie' } as any, 'bar')).toBeNull();
  });

  it('datasetControllerType falls back to the base type', () => {
    expect(datasetControllerType({}, 'bar')).toBe('bar');
    expect(datasetControllerType({ type: 'line' }, 'bar')).toBe('line');
    expect(datasetControllerType({ type: '' } as any, 'bar')).toBe('bar');
  });
});

describe('combination controller classification', () => {
  it('classifies combination vs known vs ecosystem controllers', () => {
    for (const ctrl of ['bar', 'line', 'scatter', 'bubble']) {
      expect(isCombinationController(ctrl)).toBe(true);
      expect(isKnownDatasetController(ctrl)).toBe(true);
      expect(isEcosystemPluginType(ctrl)).toBe(false);
    }
    for (const ctrl of ['pie', 'doughnut', 'polarArea', 'radar']) {
      expect(isCombinationController(ctrl)).toBe(false);
      expect(isKnownDatasetController(ctrl)).toBe(true);
      expect(isEcosystemPluginType(ctrl)).toBe(false);
    }
    for (const plugin of ECOSYSTEM_PLUGIN_TYPES) {
      expect(isKnownDatasetController(plugin.id)).toBe(false);
      expect(isEcosystemPluginType(plugin.id)).toBe(true);
      expect(ECOSYSTEM_PLUGIN_MAP[plugin.id]).toBe(plugin);
    }
    expect(isEcosystemPluginType('boxplot')).toBe(true);
    expect(isEcosystemPluginType('treemap')).toBe(true);
    expect(isEcosystemPluginType('madeup')).toBe(false);
  });
});

describe('combination axis mode', () => {
  const data = (datasets: StudioDataset[]): StudioData => ({ labels: [], datasets });

  it('defaults to category axis', () => {
    expect(combinationAxisMode(data([dataset()]), 'bar')).toBe('category');
    expect(
      combinationAxisMode(data([dataset({ type: 'line' }), dataset({ type: 'area' })]), 'bar'),
    ).toBe('category');
  });

  it('switches to linear when scatter or bubble is present', () => {
    expect(combinationAxisMode(data([dataset({ type: 'scatter' })]), 'bar')).toBe(
      'linear',
    );
    expect(combinationAxisMode(data([dataset({ type: 'bubble' })]), 'bar')).toBe(
      'linear',
    );
    expect(
      combinationAxisMode(
        data([dataset({ type: 'bar' }), dataset({ type: 'scatter' })]),
        'bar',
      ),
    ).toBe('linear');
  });
});

describe('configHasMixedSeries', () => {
  it('returns false for non-cartesian base types', () => {
    expect(
      configHasMixedSeries({
        type: 'pie',
        data: { labels: [], datasets: [] },
        options: {},
      } as ChartConfig),
    ).toBe(false);
    expect(
      configHasMixedSeries({
        type: 'radar',
        data: { labels: [], datasets: [] },
        options: {},
      } as ChartConfig),
    ).toBe(false);
  });

  it('detects mixed via a differing dataset type', () => {
    expect(
      configHasMixedSeries({
        type: 'bar',
        data: { labels: [], datasets: [dataset(), dataset({ type: 'line' })] },
        options: {},
      } as ChartConfig),
    ).toBe(true);
    expect(
      configHasMixedSeries({
        type: 'line',
        data: { labels: [], datasets: [dataset({ type: 'bar' })] },
        options: {},
      } as ChartConfig),
    ).toBe(true);
  });

  it('detects mixed via yAxisID y1', () => {
    expect(
      configHasMixedSeries({
        type: 'bar',
        data: { labels: [], datasets: [dataset({ yAxisID: 'y1' })] },
        options: {},
      } as ChartConfig),
    ).toBe(true);
  });

  it('detects mixed via configured scales.y1 even with one dataset', () => {
    expect(
      configHasMixedSeries({
        type: 'bar',
        data: { labels: [], datasets: [dataset()] },
        options: { scales: { y1: { position: 'right' } } },
      }),
    ).toBe(true);
  });

  it('returns false for a plain single-dataset bar chart', () => {
    expect(
      configHasMixedSeries({
        type: 'bar',
        data: { labels: [], datasets: [dataset()] },
        options: {},
      }),
    ).toBe(false);
  });
});

describe('convertDatasetForAxis', () => {
  it('converts scalar bar values to { x, y } points in linear mode', () => {
    const out = convertDatasetForAxis(
      dataset({ data: [10, 20, 30] }),
      'linear',
      'bar',
    );
    expect(out.data).toEqual([
      { x: 1, y: 10 },
      { x: 2, y: 20 },
      { x: 3, y: 30 },
    ]);
  });

  it('keeps null gaps and preserves extra point fields', () => {
    const out = convertDatasetForAxis(
      dataset({ data: [10, null, { x: 5, y: 99, custom: 'keep' } as any] }),
      'linear',
      'bar',
    );
    expect(out.data).toEqual([
      { x: 1, y: 10 },
      null,
      { x: 5, y: 99, custom: 'keep' },
    ]);
  });

  it('assigns bubble radius for scalar values in linear mode', () => {
    const out = convertDatasetForAxis(
      dataset({ type: 'bubble', data: [10] }),
      'linear',
      'bubble',
    );
    expect((out.data[0] as any).r).toBeGreaterThanOrEqual(4);
    expect((out.data[0] as any).r).toBeLessThanOrEqual(60);
  });

  it('converts point objects back to scalars in category mode', () => {
    const out = convertDatasetForAxis(
      dataset({ data: [{ x: 3, y: 50 }, { x: 4, y: 60 }] }),
      'category',
      'bar',
    );
    expect(out.data).toEqual([50, 60]);
  });

  it('leaves non-combination controllers untouched', () => {
    const ds = dataset({ type: 'pie' as any, data: [1, 2] });
    expect(convertDatasetForAxis(ds, 'linear', 'pie' as any)).toBe(ds);
  });
});

describe('summarizeCombination', () => {
  it('counts point vs category series and right axis usage', () => {
    const data: StudioData = {
      labels: [],
      datasets: [
        dataset({ type: 'bar', yAxisID: 'y' }),
        dataset({ type: 'scatter', yAxisID: 'y1' }),
        dataset({ type: 'line', fill: true }),
      ],
    };
    const summary = summarizeCombination(data, 'bar');
    expect(summary.total).toBe(3);
    expect(summary.point).toBe(1); // scatter
    expect(summary.category).toBe(2); // bar + area
    expect(summary.rightAxis).toBe(1);
    expect(summary.series).toContain('bar');
    expect(summary.series).toContain('scatter');
    expect(summary.series).toContain('area');
  });
});

describe('incompatible reasons', () => {
  it('gives plain-English reasons for radial types and null otherwise', () => {
    expect(incompatibleReason('pie')).toContain('X and Y axes');
    expect(incompatibleReason('doughnut')).toContain('X and Y axes');
    expect(incompatibleReason('polarArea')).toContain('X and Y axes');
    expect(incompatibleReason('radar')).toContain('X and Y axes');
    expect(incompatibleReason('bar')).toBeNull();
    expect(incompatibleReason('scatter')).toBeNull();
  });
});
