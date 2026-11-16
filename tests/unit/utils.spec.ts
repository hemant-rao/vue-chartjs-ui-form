import { describe, expect, it, vi } from 'vitest';
import {
  buildShareUrl,
  clamp,
  copyText,
  decodeShareState,
  deepClone,
  deepMerge,
  downloadText,
  encodeShareState,
  escapeHtml,
  formatBytes,
  getByPath,
  highlightJsonTokens,
  readShareHash,
  sanitizeFilename,
  setByPath,
  toHexColor,
  toNumber,
  withAlpha,
} from '../../src/lib/utils';

describe('deepClone', () => {
  it('clones nested objects and arrays without sharing references', () => {
    const source = { nested: { list: [1, { value: 2 }] } };
    const clone = deepClone(source);

    expect(clone).toEqual(source);
    expect(clone).not.toBe(source);
    expect(clone.nested).not.toBe(source.nested);
    expect(clone.nested.list[1]).not.toBe(source.nested.list[1]);
  });

  it('clones dates, maps and sets', () => {
    const date = new Date('2026-01-02T03:04:05Z');
    const source = { date, map: new Map([['a', { b: 1 }]]), set: new Set([1, 2]) };
    const clone = deepClone(source);

    expect(clone.date.getTime()).toBe(date.getTime());
    expect(clone.date).not.toBe(date);
    expect(clone.map.get('a')).toEqual({ b: 1 });
    expect(clone.map.get('a')).not.toBe(source.map.get('a'));
    expect([...clone.set]).toEqual([1, 2]);
  });
});

describe('deepMerge', () => {
  it('merges nested objects and replaces arrays', () => {
    const source = { a: { b: 1, c: [1, 2] }, keep: true };
    const merged = deepMerge(source, { a: { c: [3], d: 4 }, extra: 'x' });

    expect(merged).toEqual({
      a: { b: 1, c: [3], d: 4 },
      keep: true,
      extra: 'x',
    });
    expect(source.a.c).toEqual([1, 2]);
  });

  it('returns a clone when the patch is undefined', () => {
    const source = { a: { b: 1 } };
    const merged = deepMerge(source, undefined);

    expect(merged).toEqual(source);
    expect(merged).not.toBe(source);
  });

  it('replaces primitives and arrays at the root', () => {
    expect(deepMerge({ a: 1 }, null)).toBeNull();
    expect(deepMerge({ a: 1 }, [1, 2])).toEqual([1, 2]);
  });
});

describe('setByPath and getByPath', () => {
  it('creates nested objects immutably', () => {
    const source = { a: 1 };
    const next = setByPath(source, ['deep', 'nested', 'value'], 42);

    expect(next).toEqual({ a: 1, deep: { nested: { value: 42 } } });
    expect(source).toEqual({ a: 1 });
    expect(getByPath(next, ['deep', 'nested', 'value'])).toBe(42);
  });

  it('replaces non-object intermediates', () => {
    const next = setByPath({ a: 'text' }, ['a', 'b'], 2);
    expect(next).toEqual({ a: { b: 2 } });
  });

  it('reads missing paths without throwing', () => {
    expect(getByPath({ a: null }, ['a', 'b'])).toBeUndefined();
    expect(getByPath(undefined, ['a'])).toBeUndefined();
  });
});

describe('JSON helpers', () => {
  it('escapes HTML entities', () => {
    expect(escapeHtml('<a href="x">&\'</a>')).toBe(
      '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;',
    );
  });

  it('highlights JSON tokens without injecting raw HTML', () => {
    const tokens = highlightJsonTokens({ ok: true, count: 3, label: '<script>' });

    const classNames = tokens.map((t) => t.className);
    expect(classNames).toContain('cs-json-key');
    expect(classNames).toContain('cs-json-boolean');
    expect(classNames).toContain('cs-json-number');
    expect(classNames).toContain('cs-json-string');

    // No HTML span markup in tokens (we never return HTML strings).
    const joined = tokens.map((t) => t.text).join('');
    expect(joined).not.toContain('<span');
    expect(joined).not.toContain('class=');
    // Data is preserved; Vue's {{ }} interpolation escapes it safely at render time.
    expect(joined).toContain('"label": "<script>"');
  });
});

describe('colour and formatting helpers', () => {
  it('normalises hex colours', () => {
    expect(toHexColor('#ABC')).toBe('#aabbcc');
    expect(toHexColor('  #A1B2C3 ')).toBe('#a1b2c3');
    expect(toHexColor('#ff000080')).toBe('#ff0000');
    expect(toHexColor('red')).toBe('#6366f1');
    expect(toHexColor(undefined, '#000000')).toBe('#000000');
  });

  it('converts rgb values for native colour inputs', () => {
    expect(toHexColor('rgb(255, 0, 0)')).toBe('#ff0000');
    expect(toHexColor('rgba(6, 182, 212, 0.5)')).toBe('#06b6d4');
    expect(toHexColor('rgb(100% 0% 50%)')).toBe('#ff0080');
  });

  it('converts colours to rgba', () => {
    expect(withAlpha('#6366f1', 0.5)).toBe('rgba(99, 102, 241, 0.5)');
  });

  it('formats byte sizes', () => {
    expect(formatBytes(-1)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB');
  });

  it('sanitises filenames', () => {
    expect(sanitizeFilename('  My Revenue Chart! ')).toBe('my-revenue-chart');
    expect(sanitizeFilename('***')).toBe('chart');
    expect(sanitizeFilename('***', 'fallback')).toBe('fallback');
  });

  it('clamps and parses numbers', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(toNumber('12.5')).toBe(12.5);
    expect(toNumber('')).toBe(0);
    expect(toNumber('nope', 7)).toBe(7);
    expect(toNumber(Infinity, 3)).toBe(3);
  });
});

describe('share state encoding', () => {
  it('round-trips unicode configuration objects', () => {
    const config = { type: 'bar', data: { labels: ['Revenue', 'मूल्य'], datasets: [] } };
    const encoded = encodeShareState(config);

    expect(encoded).not.toContain('+');
    expect(encoded).not.toContain('/');
    expect(encoded).not.toContain('=');
    expect(decodeShareState(encoded)).toEqual(config);
  });

  it('returns null for malformed payloads', () => {
    expect(decodeShareState('not-valid-base64!')).toBeNull();
    expect(decodeShareState('eyJhIjoxfQ')).toEqual({ a: 1 });
  });

  it('reads the share prefix only', () => {
    const encoded = encodeShareState({ a: 1 });
    expect(readShareHash(`#c=${encoded}`)).toEqual({ a: 1 });
    expect(readShareHash('#other=value')).toBeNull();
    expect(readShareHash(`#c=${encodeURIComponent(encoded)}`)).toEqual({ a: 1 });
  });

  it('builds a URL with the encoded hash', () => {
    const url = buildShareUrl({ type: 'line' });
    expect(url).toContain('#c=');
    expect(decodeShareState(url.split('#c=')[1])).toEqual({ type: 'line' });
  });
});

describe('clipboard and downloads', () => {
  it('copies through the clipboard API when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    await expect(copyText('hello')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('falls back to execCommand when the clipboard API fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.assign(navigator, { clipboard: { writeText } });
    document.execCommand = vi.fn(() => true) as unknown as typeof document.execCommand;

    await expect(copyText('fallback')).resolves.toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith('copy');
  });

  it('triggers a download for text content', () => {
    const createObjectURL = vi.fn(() => 'blob:test');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadText('{"a":1}', 'chart.json');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });
});
