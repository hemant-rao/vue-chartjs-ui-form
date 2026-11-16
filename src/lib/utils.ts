import { SHARE_PREFIX } from './constants';

/** Clone plain data while keeping functions and other references intact. */
export function deepClone<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => deepClone(item)) as T;
  if (value instanceof Date) return new Date(value.getTime()) as T;
  if (value instanceof Map) {
    return new Map(Array.from(value.entries()).map(([k, v]) => [deepClone(k), deepClone(v)])) as T;
  }
  if (value instanceof Set) return new Set(Array.from(value).map(deepClone)) as T;

  const output: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    output[key] = deepClone(nested);
  }
  return output as T;
}

/** Merge plain objects recursively. Arrays and functions are replaced. */
export function deepMerge<T>(base: T, patch: unknown): T {
  if (patch === undefined) return deepClone(base);
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    return deepClone(patch) as T;
  }
  if (base === null || typeof base !== 'object' || Array.isArray(base)) {
    return deepClone(patch) as T;
  }

  const output: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
    if (value === undefined) continue;
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      output[key] !== null &&
      typeof output[key] === 'object' &&
      !Array.isArray(output[key])
    ) {
      output[key] = deepMerge(output[key], value);
    } else {
      output[key] = deepClone(value);
    }
  }
  return output as T;
}

/** Create an immutable, nested update for a plain object. */
export function setByPath<T extends Record<string, any>>(
  source: T,
  path: string[],
  value: unknown,
): T {
  const next = deepClone(source);
  let cursor: Record<string, any> = next;

  for (let index = 0; index < path.length - 1; index += 1) {
    const key = path[index];
    if (cursor[key] === null || typeof cursor[key] !== 'object' || Array.isArray(cursor[key])) {
      cursor[key] = {};
    }
    cursor = cursor[key];
  }

  cursor[path[path.length - 1]] = value;
  return next;
}

/** Read a nested value without throwing. */
export function getByPath(source: unknown, path: string[]): unknown {
  let cursor: any = source;
  for (const key of path) {
    if (cursor === null || cursor === undefined) return undefined;
    cursor = cursor[key];
  }
  return cursor;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** A single syntax-highlighted JSON token. Rendered via Vue elements (never v-html). */
export interface JsonToken {
  text: string;
  className: string;
}

/** Syntax-highlight JSON into safe token objects (never HTML strings). */
export function highlightJsonTokens(value: unknown): JsonToken[] {
  const json = JSON.stringify(value, null, 2);
  const pattern =
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

  const tokens: JsonToken[] = [];
  let cursor = 0;
  for (const match of json.matchAll(pattern)) {
    const index = match.index ?? 0;
    const gap = json.slice(cursor, index);
    if (gap) tokens.push({ text: gap, className: '' });

    const token = match[0];
    let className = 'cs-json-number';
    if (token.startsWith('"')) {
      className = /:\s*$/.test(token) ? 'cs-json-key' : 'cs-json-string';
    } else if (token === 'true' || token === 'false') {
      className = 'cs-json-boolean';
    } else if (token === 'null') {
      className = 'cs-json-null';
    }

    tokens.push({ text: token, className });
    cursor = index + token.length;
  }

  const tail = json.slice(cursor);
  if (tail) tokens.push({ text: tail, className: '' });
  return tokens;
}

/** Deprecated: kept for backwards compatibility. Prefer highlightJsonTokens. */
export function highlightJson(value: unknown): string {
  return highlightJsonTokens(value).map((t) => t.text).join('');
}

/** Return a hex colour usable by `<input type="color">`. */
export function toHexColor(color: unknown, fallback = '#6366f1'): string {
  if (typeof color !== 'string') return fallback;
  const value = color.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(value)) return value;
  if (/^#[0-9a-f]{3}$/.test(value)) {
    return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
  }
  if (/^#[0-9a-f]{8}$/.test(value)) return value.slice(0, 7);
  if (/^#[0-9a-f]{4}$/.test(value)) {
    return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
  }

  // `<input type="color">` only understands hex values. Convert the common
  // rgb()/rgba() forms so imported colours do not show up as black.
  const rgb = value.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const channels = rgb[1]
      .split(/[,\s/]+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((part) =>
        part.endsWith('%')
          ? Math.round((Number.parseFloat(part) / 100) * 255)
          : Math.round(Number.parseFloat(part)),
      );
    if (
      channels.length === 3 &&
      channels.every((channel) => Number.isFinite(channel))
    ) {
      return `#${channels
        .map((channel) => clamp(channel, 0, 255).toString(16).padStart(2, '0'))
        .join('')}`;
    }
  }

  return fallback;
}

export function withAlpha(color: string, alpha: number): string {
  const hex = toHexColor(color);
  const red = Number.parseInt(hex.slice(1, 3), 16);
  const green = Number.parseInt(hex.slice(3, 5), 16);
  const blue = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function sanitizeFilename(value: string, fallback = 'chart'): string {
  const normalized = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return normalized || fallback;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path below.
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadText(
  text: string,
  filename: string,
  mime = 'application/json',
): void {
  downloadBlob(new Blob([text], { type: `${mime};charset=utf-8` }), filename);
}

export function downloadCanvasPng(
  canvas: HTMLCanvasElement,
  filename: string,
  background = '#ffffff',
): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const output = document.createElement('canvas');
      output.width = canvas.width;
      output.height = canvas.height;
      const context = output.getContext('2d');
      if (!context) {
        reject(new Error('Canvas 2D context is not available.'));
        return;
      }
      context.fillStyle = background;
      context.fillRect(0, 0, output.width, output.height);
      context.drawImage(canvas, 0, 0);
      output.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Could not create the image.'));
          return;
        }
        downloadBlob(blob, filename);
        resolve();
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function encodeShareState(config: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(config));
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeShareState(encoded: string): unknown | null {
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const json = new TextDecoder().decode(base64ToBytes(padded)).replace(/^\uFEFF/, '');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function readShareHash(hash: string): unknown | null {
  if (!hash.startsWith(SHARE_PREFIX)) return null;
  let encoded = hash.slice(SHARE_PREFIX.length);
  try {
    encoded = decodeURIComponent(encoded);
  } catch {
    // Keep the raw value and let the decoder fail gracefully.
  }
  return decodeShareState(encoded);
}

export function buildShareUrl(config: unknown): string {
  const url = new URL(window.location.href);
  url.hash = `${SHARE_PREFIX.slice(1)}${encodeShareState(config)}`;
  return url.toString();
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}
