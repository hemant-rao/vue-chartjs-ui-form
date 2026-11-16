import type { ChartConfig, ChartKind, ChartPreset } from '../types/chart';
import { PALETTE, SLICE_PALETTES, STORAGE_KEYS } from './constants';
import { normalizeConfig } from './factory';
import { deepClone } from './utils';

function makeConfig(
  type: ChartConfig['type'],
  data: ChartConfig['data'],
  options: Record<string, any>,
): ChartConfig {
  return normalizeConfig({ type, data, options });
}

function titleBlock(text: string, subtitle: string) {
  return {
    title: { display: true, text },
    subtitle: { display: subtitle ? true : false, text: subtitle },
  };
}

const stackedBar = makeConfig(
  'bar',
  {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Product',
        data: [32, 41, 38, 52, 48, 61],
        backgroundColor: PALETTE[0].value,
      },
      {
        label: 'Services',
        data: [18, 22, 25, 24, 31, 36],
        backgroundColor: PALETTE[1].value,
      },
      {
        label: 'Other',
        data: [7, 9, 8, 12, 10, 14],
        backgroundColor: PALETTE[2].value,
      },
    ],
  },
  {
    scales: { x: { stacked: true }, y: { stacked: true } },
    datasets: { bar: { barThickness: 26, borderRadius: 7 } },
    plugins: titleBlock('Revenue pulse', 'Monthly revenue by stream · USD thousands'),
  },
);

const growthLine = makeConfig(
  'line',
  {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    datasets: [
      {
        label: 'Revenue',
        data: [24, 31, 29, 44, 48, 58, 65, 78],
        backgroundColor: PALETTE[0].soft,
        borderColor: PALETTE[0].value,
        fill: true,
        tension: 0.42,
      },
      {
        label: 'Forecast',
        data: [22, 27, 33, 38, 45, 51, 60, 69],
        backgroundColor: PALETTE[1].soft,
        borderColor: PALETTE[1].value,
        fill: true,
        tension: 0.42,
      },
    ],
  },
  {
    plugins: titleBlock('Growth curve', 'Actual vs forecast · indexed performance'),
    scales: { y: { beginAtZero: true } },
  },
);

const trafficDoughnut = makeConfig(
  'doughnut',
  {
    labels: ['Direct', 'Organic', 'Social', 'Referral', 'Email'],
    datasets: [
      {
        label: 'Sessions',
        data: [38, 26, 18, 10, 8],
        backgroundColor: SLICE_PALETTES[0],
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverOffset: 8,
      },
    ],
  },
  {
    cutout: '68%',
    plugins: {
      ...titleBlock('Traffic mix', 'Share of sessions · last 30 days'),
      legend: { display: true, position: 'right', align: 'center' },
    },
  },
);

const teamRadar = makeConfig(
  'radar',
  {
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
        backgroundColor: PALETTE[3].soft,
        borderColor: PALETTE[3].value,
        fill: true,
      },
    ],
  },
  {
    plugins: {
      ...titleBlock('Team scorecard', 'Quarter over quarter'),
      legend: { display: true, position: 'bottom', align: 'center' },
    },
  },
);

const channelBars = makeConfig(
  'bar',
  {
    labels: ['Product', 'Marketing', 'Support', 'Operations'],
    datasets: [
      {
        label: 'This month',
        data: [72, 58, 64, 49],
        backgroundColor: PALETTE[5].value,
      },
      {
        label: 'Last month',
        data: [61, 52, 55, 42],
        backgroundColor: PALETTE[6].value,
      },
    ],
  },
  {
    indexAxis: 'y',
    datasets: { bar: { barThickness: 18, borderRadius: 6 } },
    plugins: titleBlock('Channel performance', 'NPS by team · higher is better'),
    scales: {
      x: { beginAtZero: true, max: 100 },
      y: { grid: { display: false } },
    },
  },
);

const opportunityBubble = makeConfig(
  'bubble',
  {
    labels: ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'],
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
        backgroundColor: 'rgba(99, 102, 241, 0.5)',
        borderColor: PALETTE[0].value,
        borderWidth: 1.5,
      },
    ],
  },
  {
    plugins: {
      ...titleBlock('Opportunity map', 'Bubble size represents deal value'),
      legend: { display: false },
    },
    scales: {
      x: { title: { display: true, text: 'Reach' }, beginAtZero: true },
      y: { title: { display: true, text: 'Impact' }, beginAtZero: false },
    },
  },
);

const BUILTIN_PRESETS: ChartPreset[] = [
  {
    id: 'revenue-pulse',
    name: 'Revenue pulse',
    description: 'Stacked bars with a clean monthly breakdown.',
    accent: PALETTE[0].value,
    builtin: true,
    config: stackedBar,
  },
  {
    id: 'growth-curve',
    name: 'Growth curve',
    description: 'Smooth area lines for actual vs forecast.',
    accent: PALETTE[1].value,
    builtin: true,
    config: growthLine,
  },
  {
    id: 'traffic-mix',
    name: 'Traffic mix',
    description: 'A doughnut with room for a center metric.',
    accent: PALETTE[4].value,
    builtin: true,
    config: trafficDoughnut,
  },
  {
    id: 'team-scorecard',
    name: 'Team scorecard',
    description: 'Radar chart for multi-dimensional scores.',
    accent: PALETTE[3].value,
    builtin: true,
    config: teamRadar,
  },
  {
    id: 'channel-performance',
    name: 'Channel performance',
    description: 'Horizontal bars that read like a ranking.',
    accent: PALETTE[5].value,
    builtin: true,
    config: channelBars,
  },
  {
    id: 'opportunity-map',
    name: 'Opportunity map',
    description: 'A bubble chart for three values at once.',
    accent: PALETTE[6].value,
    builtin: true,
    config: opportunityBubble,
  },
];

export function getBuiltinPresets(): ChartPreset[] {
  return BUILTIN_PRESETS.map((preset) => deepClone(preset));
}

export function isChartKind(value: unknown): value is ChartKind {
  return [
    'bar',
    'stackedBar',
    'line',
    'mixed',
    'doughnut',
    'pie',
    'polarArea',
    'radar',
    'bubble',
    'scatter',
  ].includes(String(value));
}

export function loadCustomPresets(storageKey: string = STORAGE_KEYS.presets): ChartPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item) => item && typeof item === 'object' && item.config)
      .map((item, index) => {
        const config = normalizeConfig(item.config);
        return {
          id: typeof item.id === 'string' ? item.id : `user-${index}`,
          name: typeof item.name === 'string' ? item.name : `Preset ${index + 1}`,
          description:
            typeof item.description === 'string'
              ? item.description
              : 'Saved from the playground.',
          accent: typeof item.accent === 'string' ? item.accent : PALETTE[0].value,
          builtin: false,
          config,
        } satisfies ChartPreset;
      });
  } catch {
    return [];
  }
}

export function persistCustomPresets(
  presets: ChartPreset[],
  storageKey: string = STORAGE_KEYS.presets,
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(presets));
  } catch {
    // Storage can be unavailable in private mode — ignore gracefully.
  }
}
