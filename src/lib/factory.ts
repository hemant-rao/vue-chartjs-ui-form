import type {
  ChartConfig,
  ChartKind,
  ChartPoint,
  ImportResult,
  StudioData,
  StudioDataset,
} from '../types/chart';
import {
  CARTESIAN_TYPES,
  CHART_TYPES,
  CHART_TYPE_MAP,
  CHART_GRID,
  CHART_MUTED,
  CHART_TEXT,
  FONT_FAMILY,
  PALETTE,
  POINT_TYPES,
  RADIAL_TYPES,
  SLICE_PALETTES,
  TICK_FONT_SIZE,
  TITLE_FONT_SIZE,
  LEGEND_FONT_SIZE,
} from './constants';
import {
  bubbleRadiusFor,
  canSynchronizeCombination,
  combinationAxisMode,
  configHasMixedSeries,
  convertDatasetForAxis,
  datasetControllerType,
  ECOSYSTEM_PLUGIN_MAP,
  isCombinationController,
  isEcosystemPluginType,
  isKnownDatasetController,
} from './combinations';
import { clamp, deepClone, deepMerge, toNumber } from './utils';

type JsonObject = Record<string, any>;

const SUPPORTED_TYPES = new Set<string>([
  ...CHART_TYPES.map((type) => String(type.chartType)),
  'stackedBar',
]);

export function isPlainObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isRadialType(type: string): boolean {
  return RADIAL_TYPES.has(type);
}

export function isPointType(type: string): boolean {
  return POINT_TYPES.has(type);
}

export function isCartesianType(type: string): boolean {
  return CARTESIAN_TYPES.has(type);
}

export function chartTypeMeta(kind: ChartKind) {
  return CHART_TYPE_MAP[kind];
}

export function kindToChartType(kind: ChartKind): ChartConfig['type'] {
  return CHART_TYPE_MAP[kind].chartType;
}

export function configToKind(config: ChartConfig): ChartKind {
  if (isCartesianType(String(config.type))) {
    if (configHasMixedSeries(config)) return 'mixed';
    if (config.type === 'bar') {
      const stacked = Boolean(
        config.options?.scales?.x?.stacked || config.options?.scales?.y?.stacked,
      );
      return stacked ? 'stackedBar' : 'bar';
    }
    if (config.type === 'line') return 'line';
    if (config.type === 'scatter') return 'scatter';
    if (config.type === 'bubble') return 'bubble';
  }
  const found = CHART_TYPES.find((type) => type.chartType === config.type && !type.stacked);
  return (found?.id ?? 'bar') as ChartKind;
}

export function createCartesianScales(): JsonObject {
  const tickFont = {
    family: FONT_FAMILY,
    size: TICK_FONT_SIZE,
    weight: '500',
  };
  const titleFont = {
    family: FONT_FAMILY,
    size: 12,
    weight: '600',
  };

  return {
    x: {
      grid: { display: false, drawTicks: false },
      border: { display: false },
      ticks: { color: CHART_MUTED, padding: 8, font: tickFont, maxRotation: 0 },
      title: { display: false, text: 'X axis', color: CHART_TEXT, font: titleFont },
    },
    y: {
      beginAtZero: true,
      grid: { color: CHART_GRID, drawTicks: false },
      border: { display: false },
      ticks: { color: CHART_MUTED, padding: 10, maxTicksLimit: 6, font: tickFont },
      title: { display: false, text: 'Y axis', color: CHART_TEXT, font: titleFont },
    },
  };
}

export function createRadarScales(): JsonObject {
  return {
    r: {
      beginAtZero: true,
      angleLines: { color: CHART_GRID },
      grid: { color: CHART_GRID },
      pointLabels: {
        color: CHART_TEXT,
        font: { family: FONT_FAMILY, size: 12, weight: '500' },
      },
      ticks: { display: false, backdropColor: 'transparent' },
    },
  };
}

export function createBaseOptions(): JsonObject {
  return {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'x',
    interaction: { mode: 'index', intersect: false },
    layout: { padding: { top: 6, right: 14, bottom: 2, left: 4 } },
    animation: { duration: 650, easing: 'easeOutQuart' },
    datasets: {
      bar: {
        barThickness: 22,
        borderRadius: 8,
        borderSkipped: false,
      },
    },
    elements: {
      bar: { borderRadius: 8, borderSkipped: false },
      line: { borderWidth: 3, tension: 0.38 },
      point: { radius: 3, hoverRadius: 6, hitRadius: 12 },
    },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'end',
        labels: {
          color: CHART_TEXT,
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 8,
          boxHeight: 8,
          padding: 18,
          font: {
            family: FONT_FAMILY,
            size: LEGEND_FONT_SIZE,
            weight: '500',
          },
        },
      },
      title: {
        display: false,
        text: '',
        color: '#0f172a',
        padding: { top: 2, bottom: 16 },
        font: {
          family: FONT_FAMILY,
          size: TITLE_FONT_SIZE,
          weight: '600',
        },
      },
      subtitle: {
        display: false,
        text: '',
        color: CHART_MUTED,
        padding: { bottom: 18 },
        font: {
          family: FONT_FAMILY,
          size: 12,
          weight: '400',
        },
      },
      tooltip: {
        enabled: true,
        mode: 'index',
        intersect: false,
        backgroundColor: '#0f172a',
        titleColor: '#f8fafc',
        bodyColor: '#cbd5e1',
        footerColor: '#94a3b8',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 10,
        displayColors: true,
        boxPadding: 5,
        titleFont: { family: FONT_FAMILY, size: 12, weight: '600' },
        bodyFont: { family: FONT_FAMILY, size: 12, weight: '400' },
        footerFont: { family: FONT_FAMILY, size: 11, weight: '400' },
      },
    },
    scales: createCartesianScales(),
  };
}

export function createOptionsForType(type: ChartConfig['type']): JsonObject {
  const options = createBaseOptions();
  if (isRadialType(type)) {
    delete options.scales;
  } else if (type === 'radar') {
    options.scales = createRadarScales();
  }
  return options;
}

export function sliceColorsFor(index: number, count = 6): string[] {
  const palette = SLICE_PALETTES[index % SLICE_PALETTES.length];
  return Array.from({ length: Math.max(count, 1) }, (_, item) => palette[item % palette.length]);
}

export function datasetPalette(index: number) {
  return PALETTE[index % PALETTE.length];
}

function normalizePointEntry(
  entry: unknown,
  index: number,
  bubble: boolean,
): ChartPoint {
  if (isPlainObject(entry)) {
    const point: ChartPoint = {
      ...entry,
      x: toNumber(entry.x, index + 1),
      y: toNumber(entry.y, 0),
    } as ChartPoint;
    if (bubble) point.r = clamp(toNumber(entry.r, 10), 1, 120);
    return point;
  }
  const point: ChartPoint = { x: index + 1, y: toNumber(entry, 0) };
  if (bubble) point.r = bubbleRadiusFor(toNumber(entry, 20));
  return point;
}

function normalizeDataset(
  type: ChartConfig['type'],
  dataset: unknown,
  index: number,
  labelCount: number,
): StudioDataset {
  const source = isPlainObject(dataset) ? dataset : {};
  const rawData = Array.isArray(source.data) ? source.data : [];
  const palette = datasetPalette(index);
  const datasetType = (typeof source.type === 'string' ? source.type : type) as ChartConfig['type'];
  const radial = isRadialType(datasetType);
  const bubble = datasetType === 'bubble';
  const point = isPointType(datasetType);

  const data = rawData.map((entry, entryIndex) => {
    if (point) return normalizePointEntry(entry, entryIndex, bubble);
    // Chart.js uses `null` to break a line or leave a bar empty. Imported
    // gaps must survive normalization instead of silently becoming zero.
    if (entry === null) return null;
    if (isPlainObject(entry)) return toNumber(entry.y, 0);
    return toNumber(entry, 0);
  });

  let backgroundColor: string | string[] | undefined = source.backgroundColor as
    | string
    | string[]
    | undefined;
  if (Array.isArray(backgroundColor)) {
    // Per-point arrays are valid Chart.js colours — keep them intact.
    backgroundColor = backgroundColor.map((color) => String(color));
    if (radial) {
      // A partially imported slice palette would leave the remaining slices
      // colourless in Chart.js, so extend it to the actual slice count.
      const palette = sliceColorsFor(index, Math.max(data.length, labelCount, 1));
      while (backgroundColor.length < Math.max(data.length, labelCount)) {
        backgroundColor.push(palette[backgroundColor.length % palette.length]);
      }
    }
  } else if (typeof backgroundColor !== 'string') {
    backgroundColor = radial
      ? sliceColorsFor(index, Math.max(labelCount, data.length, 4))
      : datasetType === 'line' || datasetType === 'radar'
        ? palette.soft
        : palette.value;
  }

  let borderColor: string | string[] | undefined = source.borderColor as
    | string
    | string[]
    | undefined;
  if (Array.isArray(borderColor)) {
    borderColor = borderColor.map((color) => String(color));
  } else if (typeof borderColor !== 'string') {
    borderColor = palette.value;
  }

  const normalized: StudioDataset = {
    ...source,
    label:
      typeof source.label === 'string' && source.label.trim()
        ? source.label
        : `Dataset ${index + 1}`,
    type: datasetType,
    data,
    backgroundColor,
    borderColor,
  };

  if (datasetType === 'line') {
    normalized.borderWidth = toNumber(source.borderWidth, 3);
    normalized.tension = clamp(toNumber(source.tension, 0.38), 0, 1);
    normalized.fill = source.fill ?? false;
    normalized.stepped = source.stepped ?? false;
    normalized.pointRadius = toNumber(source.pointRadius, 3);
    normalized.pointHoverRadius = toNumber(source.pointHoverRadius, 6);
  }

  if (datasetType === 'radar') {
    normalized.borderWidth = toNumber(source.borderWidth, 2);
    normalized.fill = source.fill ?? true;
  }

  if (bubble) {
    normalized.borderWidth = toNumber(source.borderWidth, 1.5);
  }

  return normalized;
}

export function normalizeData(
  type: ChartConfig['type'],
  input: unknown,
): StudioData {
  const source = isPlainObject(input) ? input : {};
  const labels = Array.isArray(source.labels)
    ? source.labels.map((label) => {
        if (typeof label === 'number') return label;
        if (label === null || label === undefined) return '';
        return String(label);
      })
    : [];
  const datasets = Array.isArray(source.datasets)
    ? source.datasets.map((dataset, index) =>
        normalizeDataset(type, dataset, index, labels.length),
      )
    : [];

  return { ...source, labels, datasets };
}

function normalizeChartType(
  value: unknown,
  fallback: ChartConfig['type'] = 'bar',
): ChartConfig['type'] {
  if (typeof value === 'string' && SUPPORTED_TYPES.has(value)) {
    return (value === 'stackedBar' ? 'bar' : value) as ChartConfig['type'];
  }
  return fallback;
}

export function normalizeOptions(
  type: ChartConfig['type'],
  input: unknown,
): JsonObject {
  const base = createOptionsForType(type);
  let options = deepMerge(base, input);

  if (!isPlainObject(options.animation)) {
    options.animation = options.animation === false
      ? { duration: 0, easing: 'linear' }
      : deepClone(base.animation);
  }

  if (isRadialType(type)) {
    delete options.scales;
    delete options.indexAxis;
  } else if (type === 'radar') {
    const providedRadar = isPlainObject(options.scales) && isPlainObject(options.scales.r)
      ? options.scales.r
      : {};
    options.scales = { r: deepMerge(createRadarScales().r, providedRadar) };
    delete options.indexAxis;
  } else {
    const defaults = createCartesianScales();
    const providedScales = isPlainObject(options.scales) ? options.scales : {};
    options.scales = {
      ...providedScales,
      x: deepMerge(defaults.x, providedScales.x),
      y: deepMerge(defaults.y, providedScales.y),
    };
    delete options.scales.r;
  }

  if (type !== 'bar') {
    delete options.indexAxis;
    if (isPlainObject(options.datasets)) delete options.datasets.bar;
  }

  return options;
}

/**
 * Keep a combination chart internally consistent:
 * - bar / line / area / stepped series can share a category X axis;
 * - adding scatter or bubble switches every dataset to `{ x, y }` points on
 *   a shared linear X axis, because Chart.js cannot place scalar bars on a
 *   linear scale;
 * - the optional right-hand `y1` axis exists only while a dataset uses it.
 */
export function synchronizeMixedConfig(config: ChartConfig): ChartConfig {
  if (!configHasMixedSeries(config)) return config;

  const baseType = String(config.type);
  if (!canSynchronizeCombination(config.data, baseType)) return config;

  const axisMode = combinationAxisMode(config.data, baseType);
  const datasets = config.data.datasets.map((dataset) => {
    const controller = datasetControllerType(dataset, baseType);
    const converted = convertDatasetForAxis(dataset, axisMode, baseType);
    return {
      ...converted,
      type: controller,
      yAxisID: dataset.yAxisID === 'y1' ? 'y1' : 'y',
    } as StudioDataset;
  });

  const options = deepClone(config.options ?? {});
  const defaults = createCartesianScales();
  const providedScales = isPlainObject(options.scales) ? options.scales : {};
  const x = deepMerge(defaults.x, providedScales.x);
  const y = deepMerge(defaults.y, providedScales.y);
  x.type = axisMode === 'linear' ? 'linear' : 'category';
  y.type = 'linear';
  options.scales = { ...providedScales, x, y };

  if (axisMode === 'linear') {
    // Horizontal bars would swap the meaning of x/y and break numeric points.
    options.indexAxis = 'x';
  }

  delete options.scales.r;

  const usesRightAxis =
    datasets.some((dataset) => dataset.yAxisID === 'y1') ||
    isPlainObject(providedScales.y1);
  if (usesRightAxis) {
    const rightDefaults = {
      type: 'linear',
      position: 'right',
      beginAtZero: true,
      grid: { display: false },
      border: { display: false },
      ticks: deepClone(defaults.y.ticks),
      title: deepClone(defaults.y.title),
    };
    options.scales.y1 = deepMerge(
      rightDefaults,
      isPlainObject(providedScales.y1) ? providedScales.y1 : {},
    );
    options.scales.y1.type = 'linear';
  } else {
    delete options.scales.y1;
  }

  if (isPlainObject(options.datasets)) {
    options.datasets.bar = deepMerge(
      { barThickness: 22, borderRadius: 8, borderSkipped: false },
      options.datasets.bar,
    );
  }

  return { ...config, data: { ...config.data, datasets }, options };
}

export function normalizeConfig(
  input: unknown,
  fallback?: Partial<ChartConfig> | null,
): ChartConfig {
  const source = isPlainObject(input) ? input : {};
  const wasStackedAlias = source.type === 'stackedBar';
  const type = normalizeChartType(source.type, fallback?.type ?? 'bar');

  let dataSource: unknown = source.data;
  if (!isPlainObject(dataSource) && (Array.isArray(source.labels) || Array.isArray(source.datasets))) {
    // A data-only payload may still carry a root-level `type` or `options`.
    // Keep those out of `config.data` while normalizing the data itself.
    const { type: _type, options: _options, ...dataOnly } = source;
    dataSource = dataOnly;
  }
  if (!isPlainObject(dataSource)) dataSource = fallback?.data ?? { labels: [], datasets: [] };
  if (!Array.isArray((dataSource as JsonObject).labels) && !Array.isArray((dataSource as JsonObject).datasets)) {
    dataSource = fallback?.data ?? { labels: [], datasets: [] };
  }

  const optionsSource = isPlainObject(source.options)
    ? source.options
    : fallback?.options ?? {};
  let options = normalizeOptions(type, optionsSource);

  if (wasStackedAlias && type === 'bar') {
    options = normalizeOptions(type, {
      ...options,
      scales: {
        ...(options.scales as JsonObject),
        x: { ...(options.scales as JsonObject).x, stacked: true },
        y: { ...(options.scales as JsonObject).y, stacked: true },
      },
    });
  }

  return synchronizeMixedConfig({
    type,
    data: normalizeData(type, dataSource),
    options,
  });
}

export function emptyData(): StudioData {
  return { labels: [], datasets: [] };
}

export function sampleDataForKind(kind: ChartKind): StudioData {
  if (kind === 'pie' || kind === 'doughnut') {
    return {
      labels: ['Direct', 'Organic', 'Social', 'Referral', 'Email'],
      datasets: [
        {
          label: 'Traffic sources',
          data: [38, 26, 18, 10, 8],
          backgroundColor: sliceColorsFor(0, 5),
        },
      ],
    };
  }

  if (kind === 'polarArea') {
    return {
      labels: ['Speed', 'Quality', 'Value', 'Support', 'Design'],
      datasets: [
        {
          label: 'Score',
          data: [82, 68, 74, 61, 88],
          backgroundColor: sliceColorsFor(1, 5),
        },
      ],
    };
  }

  if (kind === 'radar') {
    return {
      labels: ['Speed', 'Quality', 'Reliability', 'UX', 'Value', 'Support'],
      datasets: [
        {
          label: 'This quarter',
          data: [82, 74, 88, 69, 91, 77],
          backgroundColor: PALETTE[0].soft,
          borderColor: PALETTE[0].value,
          fill: true,
        },
        {
          label: 'Last quarter',
          data: [68, 66, 74, 61, 78, 70],
          backgroundColor: PALETTE[1].soft,
          borderColor: PALETTE[1].value,
          fill: true,
        },
      ],
    };
  }

  if (kind === 'bubble') {
    return {
      labels: ['A', 'B', 'C', 'D', 'E', 'F'],
      datasets: [
        {
          label: 'Opportunity',
          data: [
            { x: 12, y: 48, r: 18 },
            { x: 24, y: 62, r: 12 },
            { x: 36, y: 41, r: 24 },
            { x: 48, y: 78, r: 16 },
            { x: 62, y: 57, r: 28 },
            { x: 76, y: 86, r: 14 },
          ],
          backgroundColor: 'rgba(99, 102, 241, 0.55)',
          borderColor: PALETTE[0].value,
        },
      ],
    };
  }

  if (kind === 'scatter') {
    return {
      labels: ['A', 'B', 'C', 'D', 'E', 'F'],
      datasets: [
        {
          label: 'Correlation',
          data: [
            { x: 8, y: 22 },
            { x: 14, y: 31 },
            { x: 22, y: 28 },
            { x: 31, y: 46 },
            { x: 42, y: 52 },
            { x: 55, y: 68 },
          ],
          backgroundColor: 'rgba(6, 182, 212, 0.8)',
          borderColor: PALETTE[1].value,
        },
      ],
    };
  }

  if (kind === 'stackedBar') {
    return {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [
        { label: 'Product', data: [32, 41, 38, 52, 48, 61], backgroundColor: PALETTE[0].value },
        { label: 'Services', data: [18, 22, 25, 24, 31, 36], backgroundColor: PALETTE[1].value },
        { label: 'Other', data: [7, 9, 8, 12, 10, 14], backgroundColor: PALETTE[2].value },
      ],
    };
  }

  if (kind === 'line') {
    return {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
      datasets: [
        {
          label: 'Revenue',
          data: [24, 31, 29, 44, 48, 58, 65, 78],
          backgroundColor: PALETTE[0].soft,
          borderColor: PALETTE[0].value,
          fill: true,
          tension: 0.4,
        },
        {
          label: 'Forecast',
          data: [22, 27, 33, 38, 45, 51, 60, 69],
          backgroundColor: PALETTE[1].soft,
          borderColor: PALETTE[1].value,
          fill: true,
          tension: 0.4,
        },
      ],
    };
  }

  if (kind === 'mixed') {
    return {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [
        {
          label: 'Units',
          type: 'bar',
          data: [12, 19, 3, 5, 2, 3],
          backgroundColor: PALETTE[0].value,
          yAxisID: 'y',
        },
        {
          label: 'Growth %',
          type: 'line',
          data: [28, 35, 22, 41, 38, 45],
          backgroundColor: PALETTE[1].soft,
          borderColor: PALETTE[1].value,
          borderWidth: 3,
          tension: 0.4,
          fill: true,
          yAxisID: 'y1',
        },
        {
          label: 'Target',
          type: 'line',
          data: [30, 34, 30, 44, 40, 48],
          backgroundColor: 'transparent',
          borderColor: PALETTE[2].value,
          borderWidth: 2,
          stepped: true,
          borderDash: [6, 4],
          yAxisID: 'y1',
        },
      ],
    };
  }

  return {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      { label: 'Revenue', data: [42, 58, 51, 74, 68, 92], backgroundColor: PALETTE[0].value },
      { label: 'Forecast', data: [38, 49, 55, 62, 71, 84], backgroundColor: PALETTE[1].value },
    ],
  };
}

export function createDefaultConfig(): ChartConfig {
  const options = normalizeOptions('bar', {
    datasets: {
      bar: { barThickness: 24, borderRadius: 8, borderSkipped: false },
    },
    scales: {
      x: { stacked: true },
      y: { stacked: true },
    },
    plugins: {
      title: {
        display: true,
        text: 'Revenue overview',
      },
      subtitle: {
        display: true,
        text: 'Monthly revenue by stream · USD thousands',
      },
    },
  });

  return {
    type: 'bar',
    data: sampleDataForKind('stackedBar'),
    options,
  };
}

export function applyKind(kind: ChartKind, current: ChartConfig): ChartConfig {
  const meta = CHART_TYPE_MAP[kind];
  const type = meta.chartType;
  const options = deepClone(current.options);
  const isMixed = kind === 'mixed';
  const wasMixed = configToKind(current) === 'mixed';

  if (type === 'bar' || type === 'line') {
    const defaults = createCartesianScales();
    const scales = isPlainObject(options.scales) ? options.scales : {};
    options.scales = {
      ...scales,
      x: deepMerge(defaults.x, scales.x),
      y: deepMerge(defaults.y, scales.y),
    };
    const stacked = Boolean(meta.stacked) && !isMixed;
    options.scales.x.stacked = stacked;
    options.scales.y.stacked = stacked;
    if (isMixed) {
      delete options.scales.x.stacked;
      delete options.scales.y.stacked;
      options.scales.y1 = deepMerge(
        {
          type: 'linear',
          position: 'right',
          beginAtZero: true,
          grid: { display: false },
          border: { display: false },
          ticks: deepClone(defaults.y.ticks),
          title: deepClone(defaults.y.title),
        },
        isPlainObject(scales.y1) ? scales.y1 : {},
      );
      options.scales.y1.type = 'linear';
    } else {
      delete options.scales.y1;
    }
    delete options.scales.r;
  } else if (isRadialType(type)) {
    delete options.scales;
  } else if (type === 'radar') {
    const provided = isPlainObject(options.scales) && isPlainObject(options.scales.r)
      ? options.scales.r
      : {};
    options.scales = { r: deepMerge(createRadarScales().r, provided) };
  } else {
    const defaults = createCartesianScales();
    const point = isPointType(type);
    if (point) defaults.y.beginAtZero = false;
    const scales = isPlainObject(options.scales) ? options.scales : {};
    options.scales = {
      ...scales,
      x: deepMerge(defaults.x, scales.x),
      y: deepMerge(defaults.y, scales.y),
    };
    if (point) {
      options.scales.x.title = { ...options.scales.x.title, text: 'X value' };
      options.scales.y.title = { ...options.scales.y.title, text: 'Y value' };
      options.scales.y.beginAtZero = false;
    }
    delete options.scales.r;
    delete options.scales.y1;
  }

  if (type !== 'bar') {
    delete options.indexAxis;
    if (isPlainObject(options.datasets)) delete options.datasets.bar;
  } else {
    options.indexAxis = options.indexAxis === 'y' ? 'y' : 'x';
    options.datasets = isPlainObject(options.datasets) ? options.datasets : {};
    options.datasets.bar = deepMerge(
      { barThickness: 22, borderRadius: 8, borderSkipped: false },
      options.datasets.bar,
    );
  }

  if (isRadialType(type)) {
    options.plugins = isPlainObject(options.plugins) ? options.plugins : {};
    options.plugins.legend = deepMerge(
      { display: true, position: 'right' },
      options.plugins.legend,
    );
  }

  // Preserve numeric point coordinates when a scatter/bubble chart becomes a
  // combination. For every other source the target base type is the correct
  // normalizer.
  const sourceType = isMixed && isCartesianType(String(current.type))
    ? current.type
    : type;
  const data = normalizeData(sourceType, current.data);

  // Switching from a cartesian chart to a radial one should look like a
  // radial chart: derive a slice palette unless the data already has one.
  if (isRadialType(type) && !isRadialType(current.type)) {
    data.datasets = data.datasets.map((dataset, index) => ({
      ...dataset,
      backgroundColor: Array.isArray(dataset.backgroundColor)
        ? dataset.backgroundColor
        : sliceColorsFor(index, Math.max(data.labels.length, dataset.data.length, 4)),
    }));
  }

  if (isMixed) {
    const currentType = String(current.type);
    const defaultController = currentType === 'scatter'
      ? 'scatter'
      : currentType === 'bubble'
        ? 'bubble'
        : null;
    const cycle = currentType === 'scatter'
      ? ['scatter', 'line']
      : currentType === 'bubble'
        ? ['bubble', 'scatter']
        : ['bar', 'line'];

    data.datasets = data.datasets.map((dataset, index) => {
      const existing = datasetControllerType(dataset, type);
      const controller = wasMixed && isCombinationController(existing)
        ? existing
        : defaultController ?? cycle[index % cycle.length];
      return {
        ...dataset,
        type: controller,
        yAxisID: index % 2 === 0 ? 'y' : 'y1',
      };
    });

    return synchronizeMixedConfig({ type, data, options });
  }

  // Clean up mixed-specific fields when leaving mixed mode.
  data.datasets = data.datasets.map((dataset) => {
    const { type: _t, yAxisID: _y, ...rest } = dataset as any;
    return rest;
  });

  delete (options.scales as JsonObject | undefined)?.y1;

  return { type, data, options };
}

/** Pick a readable, unique label for a series added in combine mode. */
function combinationDatasetLabel(
  datasets: StudioDataset[],
  base: string,
): string {
  const used = new Set(datasets.map((dataset) => dataset.label));
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base} ${suffix}`)) suffix += 1;
  return `${base} ${suffix}`;
}

/**
 * Add one series to the current chart without leaving combination mode.
 * The existing chart is converted to a combination first, then the clicked
 * chart type is appended with readable sample values.
 */
export function combineKind(kind: ChartKind, current: ChartConfig): ChartConfig {
  if (kind === 'mixed') return applyKind('mixed', current);

  const meta = CHART_TYPE_MAP[kind];
  const controller = String(meta.chartType);
  if (!isCartesianType(controller)) return applyKind(kind, current);

  const mixed = applyKind('mixed', current);
  if (!mixed.data.labels.length) {
    mixed.data.labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  }

  const datasets = mixed.data.datasets;
  const index = datasets.length;
  const palette = datasetPalette(index);
  const axisMode = combinationAxisMode(mixed.data, String(mixed.type));
  const pointSeries = axisMode === 'linear' || isPointType(controller);
  const bubble = controller === 'bubble';
  const source = datasets[0]?.data ?? [];

  const values = mixed.data.labels.map((_, position) => {
    const entry = source[position];
    const baseValue =
      entry !== null && typeof entry === 'object'
        ? toNumber(entry.y, 0)
        : toNumber(entry, 0);
    if (baseValue > 0) {
      return Math.max(1, Math.round(baseValue * (0.55 + (index % 5) * 0.11)));
    }
    return 18 + ((position * 13 + index * 7) % 55);
  });

  const data = values.map((value, position) =>
    pointSeries
      ? bubble
        ? { x: position + 1, y: value, r: bubbleRadiusFor(value) }
        : { x: position + 1, y: value }
      : value,
  );

  const dataset: StudioDataset = {
    label: combinationDatasetLabel(datasets, meta.label),
    data,
    type: controller,
    yAxisID: index % 2 === 0 ? 'y' : 'y1',
    backgroundColor:
      controller === 'line' || controller === 'bubble'
        ? palette.soft
        : palette.value,
    borderColor: palette.value,
  };

  if (controller === 'line') {
    dataset.tension = 0.38;
    dataset.pointRadius = 3;
    dataset.fill = false;
    dataset.stepped = false;
  }

  if (controller === 'bar') {
    dataset.borderRadius = 6;
    dataset.borderSkipped = false;
  }

  datasets.push(dataset);

  return synchronizeMixedConfig({
    ...mixed,
    data: { ...mixed.data, datasets },
  });
}

export function validateConfig(input: unknown): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isPlainObject(input)) {
    return { errors: ['The configuration must be a JSON object.'], warnings };
  }

  const typeValue = input.type;
  if (typeValue !== undefined && (typeof typeValue !== 'string' || !SUPPORTED_TYPES.has(typeValue))) {
    errors.push(
      `Unsupported chart type "${String(typeValue)}". Use bar, line, doughnut, pie, polarArea, radar, bubble or scatter as the base type, plus per-dataset types for a combination chart.`,
    );
  }

  const data = isPlainObject(input.data) ? input.data : input;
  if (!isPlainObject(data)) {
    errors.push('Could not find chart data. Expected "data": { "labels": [], "datasets": [] }.');
    return { errors, warnings };
  }

  if (input.options !== undefined && !isPlainObject(input.options)) {
    errors.push('"options" must be a JSON object.');
  }

  const chartType = typeValue === 'stackedBar' ? 'bar' : typeValue ?? 'bar';
  const baseType = String(chartType);
  const baseIsCartesian = isCartesianType(baseType);
  const baseIsPoint = isPointType(baseType);
  const baseIsRadial = isRadialType(baseType) || baseType === 'radar';

  if (data.labels !== undefined) {
    if (!Array.isArray(data.labels)) {
      errors.push('"labels" must be an array.');
    } else if (data.labels.length === 0 && !baseIsPoint) {
      warnings.push('No labels found — add labels to make the chart easier to read.');
    }
  } else if (!baseIsPoint) {
    warnings.push('No "labels" array found.');
  }

  if (!Array.isArray(data.datasets)) {
    errors.push('"datasets" must be an array.');
    return { errors, warnings };
  }

  if (data.datasets.length === 0) {
    warnings.push('No datasets found — the preview will be empty.');
  }

  const controllers: string[] = [];

  data.datasets.forEach((dataset: unknown, index: number) => {
    if (!isPlainObject(dataset)) {
      errors.push(`datasets[${index}] must be an object.`);
      controllers.push(baseType);
      return;
    }
    if (!Array.isArray(dataset.data)) {
      errors.push(`datasets[${index}].data must be an array.`);
      controllers.push(baseType);
      return;
    }

    let controller = baseType;
    if (dataset.type !== undefined) {
      if (typeof dataset.type !== 'string' || !dataset.type.trim()) {
        errors.push(`datasets[${index}].type must be a non-empty string.`);
      } else if (!isKnownDatasetController(dataset.type)) {
        if (isEcosystemPluginType(dataset.type)) {
          const plugin = ECOSYSTEM_PLUGIN_MAP[dataset.type];
          warnings.push(
            `datasets[${index}].type "${dataset.type}" is a community Chart.js chart type. Install "${plugin.package}" and register it with Chart.register(...) before it can render; it is not part of Chart.js core.`,
          );
        } else {
          errors.push(
            `datasets[${index}].type "${dataset.type}" is not a Chart.js controller. Use bar, line, scatter or bubble in a combination chart, or register a community chart plugin first.`,
          );
        }
      } else {
        controller = dataset.type;
        if (baseIsCartesian && !isCombinationController(controller)) {
          errors.push(
            `datasets[${index}].type "${controller}" cannot share a cartesian canvas with base type "${baseType}". ${incompatibleReasonText(controller)} Use bar, line, scatter or bubble instead.`,
          );
        } else if (baseIsRadial && controller !== baseType) {
          errors.push(
            `datasets[${index}].type "${controller}" cannot be combined with a "${baseType}" chart. Radial and radar charts own their scale and cannot share a canvas with another chart family.`,
          );
        }
      }
    }
    controllers.push(controller);

    if (dataset.yAxisID !== undefined && (typeof dataset.yAxisID !== 'string' || !dataset.yAxisID.trim())) {
      errors.push(`datasets[${index}].yAxisID must be a non-empty string when provided.`);
    }

    const point = isPointType(controller);
    dataset.data.forEach((entry: unknown, entryIndex: number) => {
      if (point) {
        if (entry !== null && typeof entry !== 'number' && !isPlainObject(entry)) {
          errors.push(
            `datasets[${index}].data[${entryIndex}] must be a number, null or an { x, y } point.`,
          );
        } else if (isPlainObject(entry) && (!Number.isFinite(Number(entry.x)) || !Number.isFinite(Number(entry.y)))) {
          errors.push(
            `datasets[${index}].data[${entryIndex}] needs numeric "x" and "y" values.`,
          );
        } else if (
          controller === 'bubble' &&
          isPlainObject(entry) &&
          entry.r !== undefined &&
          !Number.isFinite(Number(entry.r))
        ) {
          errors.push(
            `datasets[${index}].data[${entryIndex}] needs a numeric "r" radius.`,
          );
        }
      } else if (entry !== null && typeof entry !== 'number' && typeof entry !== 'string') {
        errors.push(`datasets[${index}].data[${entryIndex}] must be a number or null.`);
      }
    });
  });

  const usesPointData = controllers.some((controller) => isPointType(controller));
  const hasMixedSeries = controllers.some((controller, index) => {
    const dataset = data.datasets[index];
    return (
      (isCombinationController(controller) && controller !== baseType) ||
      (isPlainObject(dataset) && dataset.yAxisID === 'y1')
    );
  });

  if (Array.isArray(data.labels) && !baseIsPoint) {
    data.datasets.forEach((dataset: unknown, index: number) => {
      if (!isPlainObject(dataset) || !Array.isArray(dataset.data)) return;
      const controller = controllers[index] ?? baseType;
      if (isPointType(controller) || usesPointData) return;
      if (dataset.data.length !== data.labels!.length) {
        warnings.push(
          `"${dataset.label ?? `Dataset ${index + 1}`}" has ${dataset.data.length} values for ${data.labels!.length} labels.`,
        );
      }
    });
  }

  if (baseIsCartesian && hasMixedSeries && usesPointData) {
    const scalarSeries = data.datasets.filter((dataset: unknown, index: number) => {
      if (!isPlainObject(dataset) || !Array.isArray(dataset.data)) return false;
      if (isPointType(controllers[index] ?? baseType)) return false;
      return dataset.data.some(
        (entry: unknown) => typeof entry === 'number' || typeof entry === 'string',
      );
    });
    if (scalarSeries.length) {
      warnings.push(
        'Combination charts with scatter or bubble series need { x, y } points for every dataset. The studio converts scalar values automatically, but external renderers may need the point format.',
      );
    }
    const xType = input.options?.scales?.x?.type;
    if (xType !== undefined && xType !== 'linear') {
      warnings.push(
        'Scatter and bubble series use a numeric X axis. The studio switches options.scales.x.type to "linear" when this combination is loaded.',
      );
    }
  }

  if (chartType === 'pie' || chartType === 'doughnut') {
    if (data.datasets.length > 1) {
      warnings.push('Pie and doughnut charts look best with a single dataset.');
    }
  }

  return { errors, warnings };
}

function incompatibleReasonText(type: string): string {
  if (type === 'pie' || type === 'doughnut' || type === 'polarArea') {
    return 'Pie, doughnut and polar area charts use a radial slice scale.';
  }
  if (type === 'radar') {
    return 'Radar charts use a radial category scale.';
  }
  return 'That controller does not use cartesian axes.';
}

export function parseImport(raw: unknown, current?: ChartConfig | null): ImportResult {
  if (typeof raw === 'string') {
    try {
      // Files saved on Windows often start with a UTF-8 BOM. JSON.parse
      // rejects it, so strip the marker before parsing.
      raw = JSON.parse(raw.replace(/^\uFEFF/, ''));
    } catch (error) {
      return {
        ok: false,
        config: null,
        errors: [`Invalid JSON: ${(error as Error).message}`],
        warnings: [],
      };
    }
  }

  if (!isPlainObject(raw)) {
    return { ok: false, config: null, ...validateConfig(raw) };
  }

  const input = raw;
  const hasDataShape =
    'data' in input || 'labels' in input || 'datasets' in input;
  if (!hasDataShape) {
    return {
      ok: false,
      config: null,
      errors: [
        'No chart data found. Provide a full config ({ type, data, options }) or at least { labels, datasets }.',
      ],
      warnings: [],
    };
  }

  const validation = validateConfig(raw);
  if (validation.errors.length) {
    return { ok: false, config: null, ...validation };
  }

  const isFullConfig = isPlainObject(input.data) && Array.isArray(input.data.datasets);

  let dataOnly = input;
  if (!isFullConfig) {
    // A root-level data object can still carry `type`/`options` metadata.
    // Strip it before it is wrapped as `config.data`.
    const { type: _type, options: _options, ...rest } = input;
    dataOnly = rest;
  }

  const config = normalizeConfig(
    isFullConfig
      ? {
          type: input.type ?? current?.type ?? 'bar',
          data: input.data,
          options: input.options ?? current?.options ?? {},
        }
      : {
          type: input.type ?? current?.type ?? 'bar',
          data: dataOnly,
          options: input.options ?? current?.options ?? {},
        },
    current,
  );

  if (input.type === 'stackedBar') {
    config.options.scales = config.options.scales ?? {};
    config.options.scales.x = { ...config.options.scales.x, stacked: true };
    config.options.scales.y = { ...config.options.scales.y, stacked: true };
  }

  return {
    ok: true,
    config,
    errors: [],
    warnings: validation.warnings,
  };
}
