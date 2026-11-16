import type { ChartType as ChartJsType } from 'chart.js';

/** Chart families supported by the studio. */
export type ChartKind =
  | 'bar'
  | 'stackedBar'
  | 'line'
  | 'mixed'
  | 'doughnut'
  | 'pie'
  | 'polarArea'
  | 'radar'
  | 'bubble'
  | 'scatter';

export type ChartFamily = 'bar' | 'line' | 'radial' | 'radar' | 'point';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ChartPoint {
  x: number;
  y: number;
  r?: number;
}

export interface StudioDataset {
  label?: string;
  data: Array<number | null | ChartPoint>;
  backgroundColor?: string | string[];
  borderColor?: string | string[];
  borderWidth?: number;
  fill?: boolean | string;
  stepped?: boolean;
  tension?: number;
  pointRadius?: number;
  pointHoverRadius?: number;
  borderRadius?: number;
  borderSkipped?: boolean | string;
  type?: string;
  yAxisID?: string;
  order?: number;
  [key: string]: any;
}

export interface StudioData {
  labels: Array<string | number>;
  datasets: StudioDataset[];
  [key: string]: any;
}

/**
 * A regular Chart.js configuration. `stackedBar` is represented by a `bar`
 * chart with stacked scales, so every export is valid Chart.js config.
 */
export interface ChartConfig {
  type: ChartJsType;
  data: StudioData;
  options: Record<string, any>;
}

export interface ChartTypeMeta {
  id: ChartKind;
  label: string;
  shortLabel: string;
  description: string;
  chartType: ChartJsType;
  family: ChartFamily;
  stacked?: boolean;
  icon: string;
}

export interface ChartPreset {
  id: string;
  name: string;
  description: string;
  accent: string;
  builtin: boolean;
  config: ChartConfig;
}

export interface ImportResult {
  ok: boolean;
  config: ChartConfig | null;
  errors: string[];
  warnings: string[];
}

export type NotifyType = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  message: string;
  type: NotifyType;
}
