import { beforeEach, describe, expect, it } from 'vitest';
import {
  getBuiltinPresets,
  isChartKind,
  loadCustomPresets,
  persistCustomPresets,
} from '../../src/lib/presets';
import { validateConfig } from '../../src/lib/factory';
import type { ChartPreset } from '../../src/types/chart';

const STORAGE_KEY = 'test:presets';

beforeEach(() => {
  window.localStorage.clear();
});

describe('built-in presets', () => {
  it('ships six valid presets', () => {
    const presets = getBuiltinPresets();

    expect(presets).toHaveLength(6);
    expect(new Set(presets.map((preset) => preset.id)).size).toBe(6);

    for (const preset of presets) {
      expect(preset.builtin).toBe(true);
      expect(preset.name.length).toBeGreaterThan(0);
      expect(preset.description.length).toBeGreaterThan(0);
      expect(validateConfig(preset.config).errors).toEqual([]);
    }
  });

  it('returns deep clones so callers cannot mutate the library', () => {
    const first = getBuiltinPresets();
    first[0].config.data.labels.push('MUTATED');
    first[0].name = 'Mutated';

    const second = getBuiltinPresets();
    expect(second[0].name).not.toBe('Mutated');
    expect(second[0].config.data.labels).not.toContain('MUTATED');
  });

  it('recognises supported chart kinds', () => {
    expect(isChartKind('stackedBar')).toBe(true);
    expect(isChartKind('polarArea')).toBe(true);
    expect(isChartKind('area')).toBe(false);
    expect(isChartKind(null)).toBe(false);
  });
});

describe('custom presets', () => {
  it('returns an empty list without storage', () => {
    expect(loadCustomPresets(STORAGE_KEY)).toEqual([]);
  });

  it('loads and normalizes stored presets', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        {
          id: 'custom-1',
          name: 'My chart',
          description: 'Saved locally',
          accent: '#123456',
          config: {
            type: 'line',
            data: { labels: ['A'], datasets: [{ data: [1] }] },
          },
        },
        {
          name: 'Missing id',
          config: {
            type: 'bar',
            data: { labels: ['B'], datasets: [{ data: [2] }] },
          },
        },
        { name: 'No config' },
        null,
      ]),
    );

    const presets = loadCustomPresets(STORAGE_KEY);

    expect(presets).toHaveLength(2);
    expect(presets[0]).toMatchObject({
      id: 'custom-1',
      name: 'My chart',
      description: 'Saved locally',
      accent: '#123456',
      builtin: false,
    });
    expect(presets[0].config.type).toBe('line');
    expect(presets[1].id).toBe('user-1');
    expect(presets[1].name).toBe('Missing id');
    expect(presets[1].description).toBe('Saved from the playground.');
  });

  it('ignores malformed storage contents', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadCustomPresets(STORAGE_KEY)).toEqual([]);

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ a: 1 }));
    expect(loadCustomPresets(STORAGE_KEY)).toEqual([]);
  });

  it('persists and reloads presets', () => {
    const presets: ChartPreset[] = [
      {
        id: 'user-1',
        name: 'Round trip',
        description: 'One dataset',
        accent: '#6366f1',
        builtin: false,
        config: {
          type: 'bar',
          data: { labels: ['A'], datasets: [{ label: 'Series', data: [5] }] },
          options: {},
        },
      },
    ];

    persistCustomPresets(presets, STORAGE_KEY);
    const loaded = loadCustomPresets(STORAGE_KEY);

    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe('Round trip');
    expect(loaded[0].config.data.datasets[0].data).toEqual([5]);
  });
});
