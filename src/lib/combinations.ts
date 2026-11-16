import type { ChartConfig, StudioData, StudioDataset } from '../types/chart';
import { POINT_TYPES, RADIAL_TYPES } from './constants';
import { clamp, deepClone, toNumber } from './utils';

/** Series types the studio can combine on one cartesian canvas. */
export type CombinationSeriesId =
  | 'bar'
  | 'line'
  | 'area'
  | 'stepped'
  | 'scatter'
  | 'bubble';

export type CombinationAxisMode = 'category' | 'linear';

export interface CombinationSeriesMeta {
  id: CombinationSeriesId;
  label: string;
  shortLabel: string;
  description: string;
  /** The actual Chart.js dataset controller. Area and stepped line both use `line`. */
  chartType: 'bar' | 'line' | 'scatter' | 'bubble';
  point: boolean;
  fill?: boolean;
  stepped?: boolean;
}

export const COMBINATION_SERIES: CombinationSeriesMeta[] = [
  {
    id: 'bar',
    label: 'Bar',
    shortLabel: 'Bar',
    description: 'Compare totals with bars on a shared axis.',
    chartType: 'bar',
    point: false,
  },
  {
    id: 'line',
    label: 'Line',
    shortLabel: 'Line',
    description: 'Connect values to show a trend over time.',
    chartType: 'line',
    point: false,
  },
  {
    id: 'area',
    label: 'Area',
    shortLabel: 'Area',
    description: 'A line with the space below it filled in.',
    chartType: 'line',
    point: false,
    fill: true,
  },
  {
    id: 'stepped',
    label: 'Stepped line',
    shortLabel: 'Stepped',
    description: 'A line that moves in clear square steps.',
    chartType: 'line',
    point: false,
    stepped: true,
  },
  {
    id: 'scatter',
    label: 'Scatter',
    shortLabel: 'Scatter',
    description: 'Compare two numbers; changes the X axis to a number axis.',
    chartType: 'scatter',
    point: true,
  },
  {
    id: 'bubble',
    label: 'Bubble',
    shortLabel: 'Bubble',
    description: 'A scatter series with an extra size value for each point.',
    chartType: 'bubble',
    point: true,
  },
];

export const COMBINATION_SERIES_MAP = Object.fromEntries(
  COMBINATION_SERIES.map((series) => [series.id, series]),
) as Record<CombinationSeriesId, CombinationSeriesMeta>;

export interface IncompatibleChartType {
  id: string;
  label: string;
  reason: string;
}

/**
 * Chart.js core types that cannot share a cartesian combination canvas.
 * The 100+ charts in the wider ecosystem are plugin controllers and are not
 * bundled into the studio, so they are intentionally not part of the picker.
 */
export const INCOMPATIBLE_COMBINATION_TYPES: IncompatibleChartType[] = [
  {
    id: 'pie',
    label: 'Pie',
    reason: 'Uses a circle of slices, not X and Y axes.',
  },
  {
    id: 'doughnut',
    label: 'Doughnut',
    reason: 'Uses a ring of slices, not X and Y axes.',
  },
  {
    id: 'polarArea',
    label: 'Polar area',
    reason: 'Uses angles and distance from the centre, so it cannot share X and Y axes.',
  },
  {
    id: 'radar',
    label: 'Radar',
    reason: 'Uses a round scale with category spokes, not X and Y axes.',
  },
];

const COMBINATION_CONTROLLERS = new Set(['bar', 'line', 'scatter', 'bubble']);

const CORE_DATASET_CONTROLLERS = new Set([
  'bar',
  'line',
  'scatter',
  'bubble',
  'pie',
  'doughnut',
  'polarArea',
  'radar',
]);

/**
 * Community-maintained Chart.js chart types (the "100+ charts"). These are
 * NOT part of Chart.js core. Each one must be loaded from its own package and
 * registered with `Chart.register(...)` before it can render. They are
 * intentionally excluded from the studio's visual picker so an unregistered
 * controller can never break the canvas.
 */
export const ECOSYSTEM_PLUGIN_TYPES: ReadonlyArray<{
  id: string;
  label: string;
  package: string;
  note: string;
}> = [
  {
    id: 'boxplot',
    label: 'Box plot',
    package: 'chartjs-chart-boxplot',
    note: 'Register with Chart.register(BoxPlotController) from chartjs-chart-boxplot.',
  },
  {
    id: 'candlestick',
    label: 'Candlestick / OHLC',
    package: 'chartjs-chart-financial',
    note: 'Register with Chart.register(CandlestickController) from chartjs-chart-financial.',
  },
  {
    id: 'matrix',
    label: 'Matrix / heatmap',
    package: 'chartjs-chart-matrix',
    note: 'Register with Chart.register(MatrixController) from chartjs-chart-matrix.',
  },
  {
    id: 'treemap',
    label: 'Treemap',
    package: 'chartjs-chart-treemap',
    note: 'Register with Chart.register(TreemapController) from chartjs-chart-treemap.',
  },
  {
    id: 'sankey',
    label: 'Sankey',
    package: 'chartjs-chart-sankey',
    note: 'Register with Chart.register(SankeyController) from chartjs-chart-sankey.',
  },
  {
    id: 'hierarchical',
    label: 'Hierarchical / sunburst',
    package: 'chartjs-chart-hierarchical',
    note: 'Register with Chart.register from chartjs-chart-hierarchical.',
  },
  {
    id: 'wordcloud',
    label: 'Word cloud',
    package: 'chartjs-chart-wordcloud',
    note: 'Register with Chart.register(WordCloudController) from chartjs-chart-wordcloud.',
  },
];

export const ECOSYSTEM_PLUGIN_MAP = Object.fromEntries(
  ECOSYSTEM_PLUGIN_TYPES.map((item) => [item.id, item]),
) as Record<string, (typeof ECOSYSTEM_PLUGIN_TYPES)[number]>;

export function isEcosystemPluginType(value: string): boolean {
  return ECOSYSTEM_PLUGIN_MAP.hasOwnProperty(value);
}

export function isKnownDatasetController(value: string): boolean {
  return CORE_DATASET_CONTROLLERS.has(value);
}

export function isCombinationController(value: string): boolean {
  return COMBINATION_CONTROLLERS.has(value);
}

export function datasetControllerType(
  dataset: { type?: string },
  fallback: string,
): string {
  return typeof dataset.type === 'string' && dataset.type.trim()
    ? dataset.type
    : fallback;
}

/** Resolve the display variant (area, stepped, etc.) for a dataset. */
export function combinationSeriesFor(
  dataset: { type?: string; fill?: boolean | string; stepped?: boolean },
  fallback: string,
): CombinationSeriesMeta | null {
  const controller = datasetControllerType(dataset, fallback);
  if (controller === 'bar') return COMBINATION_SERIES_MAP.bar;
  if (controller === 'scatter') return COMBINATION_SERIES_MAP.scatter;
  if (controller === 'bubble') return COMBINATION_SERIES_MAP.bubble;
  if (controller === 'line') {
    if (dataset.stepped) return COMBINATION_SERIES_MAP.stepped;
    if (dataset.fill) return COMBINATION_SERIES_MAP.area;
    return COMBINATION_SERIES_MAP.line;
  }
  return null;
}

export function combinationAxisMode(data: StudioData, fallback: string): CombinationAxisMode {
  return data.datasets.some((dataset) =>
    POINT_TYPES.has(datasetControllerType(dataset, fallback)),
  )
    ? 'linear'
    : 'category';
}

export function hasPointSeries(data: StudioData, fallback: string): boolean {
  return combinationAxisMode(data, fallback) === 'linear';
}

/** True when every series belongs to the cartesian combination family. */
export function canSynchronizeCombination(data: StudioData, baseType: string): boolean {
  if (!isCombinationController(baseType)) return false;
  return data.datasets.every((dataset) =>
    isCombinationController(datasetControllerType(dataset, baseType)),
  );
}

export function configHasMixedSeries(config: ChartConfig): boolean {
  const baseType = String(config.type);
  if (!isCombinationController(baseType)) return false;
  const scales = config.options?.scales;
  // A configured right-hand axis keeps single-dataset combinations in the
  // Combination workspace even when every visible dataset is the base type.
  if (
    scales &&
    typeof scales === 'object' &&
    scales.y1 &&
    typeof scales.y1 === 'object'
  ) {
    return true;
  }
  const datasets = config.data?.datasets;
  if (!Array.isArray(datasets)) return false;
  return datasets.some((dataset) => {
    const controller = datasetControllerType(dataset, baseType);
    if (controller !== baseType) return true;
    return Boolean(dataset.yAxisID && dataset.yAxisID !== 'y');
  });
}

/** Bubble radius derived from a scalar value, matching the importer defaults. */
export function bubbleRadiusFor(value: number): number {
  return clamp(Math.abs(value) / 6 + 6, 4, 60);
}

function normalizeObjectRadius(value: unknown): number {
  return clamp(toNumber(value, 10), 1, 120);
}

function isPointObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Convert one dataset between category values (`number | null`) and numeric
 * point objects (`{ x, y }` / `{ x, y, r }`). Existing point extras such as
 * per-point colours are preserved.
 */
export function convertDatasetForAxis(
  dataset: StudioDataset,
  mode: CombinationAxisMode,
  fallback: string,
): StudioDataset {
  const controller = datasetControllerType(dataset, fallback);
  if (!isCombinationController(controller)) return dataset;
  const bubble = controller === 'bubble';

  const data = dataset.data.map((entry, index) => {
    if (entry === null) return null;

    if (mode === 'linear') {
      if (isPointObject(entry)) {
        const point: Record<string, any> = {
          ...entry,
          x: toNumber(entry.x, index + 1),
          y: toNumber(entry.y, 0),
        };
        if (bubble) point.r = normalizeObjectRadius(entry.r);
        return point;
      }
      const value = toNumber(entry, 0);
      return bubble
        ? { x: index + 1, y: value, r: bubbleRadiusFor(value) }
        : { x: index + 1, y: value };
    }

    if (isPointObject(entry)) return toNumber(entry.y, 0);
    return entry;
  });

  return { ...deepClone(dataset), data: data as StudioDataset['data'] };
}

export interface CombinationDatasetSummary {
  total: number;
  point: number;
  category: number;
  series: CombinationSeriesId[];
  rightAxis: number;
}

export function summarizeCombination(data: StudioData, fallback: string): CombinationDatasetSummary {
  const summary: CombinationDatasetSummary = {
    total: data.datasets.length,
    point: 0,
    category: 0,
    series: [],
    rightAxis: 0,
  };
  for (const dataset of data.datasets) {
    const series = combinationSeriesFor(dataset, fallback);
    if (series) {
      summary.series.push(series.id);
      if (series.point) summary.point += 1;
      else summary.category += 1;
    }
    if (dataset.yAxisID === 'y1') summary.rightAxis += 1;
  }
  return summary;
}

export function incompatibleReason(type: string): string | null {
  if (RADIAL_TYPES.has(type)) {
    return INCOMPATIBLE_COMBINATION_TYPES.find((item) => item.id === type)?.reason ?? null;
  }
  if (type === 'radar') {
    return INCOMPATIBLE_COMBINATION_TYPES.find((item) => item.id === 'radar')?.reason ?? null;
  }
  return null;
}
