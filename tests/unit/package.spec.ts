import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';
import { version } from '../../src';

const root = process.cwd();

const publishedPaths = [
  pkg.main,
  pkg.module,
  pkg.types,
  pkg.style,
  pkg.exports['.'].types,
  pkg.exports['.'].import,
  pkg.exports['.'].require,
  pkg.exports['./style.css'],
];

describe('package metadata', () => {
  it('exposes the same version as package.json', () => {
    expect(version).toBe(pkg.version);
  });

  it('points every published entry at a real file', () => {
    for (const path of publishedPaths) {
      expect(existsSync(resolve(root, path)), `${path} is missing`).toBe(true);
    }
  });
});
