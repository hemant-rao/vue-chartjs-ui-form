import type { ChartTypeMeta } from '../types/chart';

export const CHART_TYPES: ChartTypeMeta[] = [
  {
    id: 'bar',
    label: 'Bar',
    shortLabel: 'Bar',
    description: 'Compare values across categories.',
    chartType: 'bar',
    family: 'bar',
    icon: 'bar',
  },
  {
    id: 'stackedBar',
    label: 'Stacked bar',
    shortLabel: 'Stacked',
    description: 'Show totals and composition at once.',
    chartType: 'bar',
    family: 'bar',
    stacked: true,
    icon: 'stacked',
  },
  {
    id: 'line',
    label: 'Line',
    shortLabel: 'Line',
    description: 'Track trends and momentum over time.',
    chartType: 'line',
    family: 'line',
    icon: 'line',
  },
  {
    id: 'mixed',
    label: 'Combination',
    shortLabel: 'Combination',
    description:
      'Mix bar, line, area, stepped, scatter and bubble series with shared or dual axes.',
    chartType: 'bar',
    family: 'bar',
    icon: 'mixed',
  },
  {
    id: 'doughnut',
    label: 'Doughnut',
    shortLabel: 'Doughnut',
    description: 'Part-to-whole with a modern hollow center.',
    chartType: 'doughnut',
    family: 'radial',
    icon: 'doughnut',
  },
  {
    id: 'pie',
    label: 'Pie',
    shortLabel: 'Pie',
    description: 'The classic part-to-whole breakdown.',
    chartType: 'pie',
    family: 'radial',
    icon: 'pie',
  },
  {
    id: 'polarArea',
    label: 'Polar area',
    shortLabel: 'Polar',
    description: 'Compare categories with equal angles.',
    chartType: 'polarArea',
    family: 'radial',
    icon: 'polar',
  },
  {
    id: 'radar',
    label: 'Radar',
    shortLabel: 'Radar',
    description: 'Score several dimensions at a glance.',
    chartType: 'radar',
    family: 'radar',
    icon: 'radar',
  },
  {
    id: 'bubble',
    label: 'Bubble',
    shortLabel: 'Bubble',
    description: 'Plot three values per point.',
    chartType: 'bubble',
    family: 'point',
    icon: 'bubble',
  },
  {
    id: 'scatter',
    label: 'Scatter',
    shortLabel: 'Scatter',
    description: 'Reveal correlation between two values.',
    chartType: 'scatter',
    family: 'point',
    icon: 'scatter',
  },
];

export const CHART_TYPE_MAP = Object.fromEntries(
  CHART_TYPES.map((type) => [type.id, type]),
) as Record<ChartTypeMeta['id'], ChartTypeMeta>;

export interface PaletteColor {
  name: string;
  value: string;
  soft: string;
}

export const PALETTE: PaletteColor[] = [
  { name: 'Indigo', value: '#6366f1', soft: 'rgba(99, 102, 241, 0.16)' },
  { name: 'Cyan', value: '#06b6d4', soft: 'rgba(6, 182, 212, 0.16)' },
  { name: 'Emerald', value: '#10b981', soft: 'rgba(16, 185, 129, 0.16)' },
  { name: 'Amber', value: '#f59e0b', soft: 'rgba(245, 158, 11, 0.16)' },
  { name: 'Rose', value: '#f43f5e', soft: 'rgba(244, 63, 94, 0.16)' },
  { name: 'Violet', value: '#8b5cf6', soft: 'rgba(139, 92, 246, 0.16)' },
  { name: 'Sky', value: '#0ea5e9', soft: 'rgba(14, 165, 233, 0.16)' },
  { name: 'Lime', value: '#84cc16', soft: 'rgba(132, 204, 22, 0.16)' },
  { name: 'Orange', value: '#fb923c', soft: 'rgba(251, 146, 60, 0.16)' },
  { name: 'Pink', value: '#ec4899', soft: 'rgba(236, 72, 153, 0.16)' },
];

/** Slice palettes used by pie / doughnut / polar-area charts. */
export const SLICE_PALETTES: string[][] = [
  ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#0ea5e9', '#84cc16'],
  ['#312e81', '#4f46e5', '#818cf8', '#a5b4fc', '#c7d2fe', '#e0e7ff'],
  ['#064e3b', '#047857', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'],
  ['#7c2d12', '#c2410c', '#f97316', '#fb923c', '#fdba74', '#fed7aa'],
  ['#831843', '#be185d', '#ec4899', '#f472b6', '#f9a8d4', '#fbcfe8'],
];

export const FONT_FAMILY =
  "Inter, 'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, sans-serif";

export const CHART_TEXT = '#334155';
export const CHART_MUTED = '#64748b';
export const CHART_GRID = 'rgba(15, 23, 42, 0.07)';
export const CHART_BORDER = 'rgba(15, 23, 42, 0.12)';
export const CHART_TOOLTIP_BG = '#0f172a';
export const CHART_TOOLTIP_TEXT = '#e2e8f0';
export const CHART_PAPER = '#ffffff';

export const STORAGE_KEYS = {
  config: 'vue-chart-studio:config:v1',
  presets: 'vue-chart-studio:presets:v1',
  theme: 'vue-chart-studio:theme:v1',
} as const;

export const SHARE_PREFIX = '#c=';
export const HISTORY_LIMIT = 60;
export const HISTORY_DEBOUNCE = 550;
export const AUTOSAVE_DEBOUNCE = 350;
export const DEFAULT_CHART_HEIGHT = 360;

export const TITLE_FONT_SIZE = 16;
export const LEGEND_FONT_SIZE = 12;
export const TICK_FONT_SIZE = 12;

export const RADIAL_TYPES = new Set(['doughnut', 'pie', 'polarArea']);
export const POINT_TYPES = new Set(['bubble', 'scatter']);
export const CARTESIAN_TYPES = new Set([
  'bar',
  'line',
  'bubble',
  'scatter',
]);

export const EASING_OPTIONS = [
  'linear',
  'easeInQuad',
  'easeOutQuad',
  'easeInOutQuad',
  'easeInCubic',
  'easeOutCubic',
  'easeInOutCubic',
  'easeInQuart',
  'easeOutQuart',
  'easeInOutQuart',
  'easeInSine',
  'easeOutSine',
  'easeInOutSine',
];

export const LEGEND_POSITIONS = ['top', 'right', 'bottom', 'left'] as const;
export const TOOLTIP_MODES = ['index', 'dataset', 'point', 'nearest', 'x', 'y'] as const;
