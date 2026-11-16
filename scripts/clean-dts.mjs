import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// TypeScript keeps side-effect CSS imports in generated declaration files, but
// the stylesheet is published as `style.css` next to the bundle. Removing the
// stale path keeps consumer type-checking clean.
const target = process.argv[2] ?? 'dist-lib';

async function clean(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const location = join(directory, entry.name);
    if (entry.isDirectory()) {
      await clean(location);
      continue;
    }
    if (!entry.name.endsWith('.d.ts')) continue;
    const source = await readFile(location, 'utf8');
    let next = source.replace(/^import\s+['"][^'"]+\.css['"];\r?\n?/gm, '');
    // Node16/NodeNext require explicit extensions on relative ESM imports.
    // Bundler resolution accepts the same .js specifiers, and all of these
    // imports are type-only, so no runtime file needs to exist.
    const withExtension = (match, before, specifier, after) => {
      if (specifier === '..') return `${before}../index.js${after}`;
      if (specifier === '.') return `${before}./index.js${after}`;
      return /\.(?:js|mjs|cjs|json|css)$/.test(specifier)
        ? match
        : `${before}${specifier}.js${after}`;
    };
    next = next.replace(
      /(\bfrom\s*['"])(\.\.?\/[^'"]+|\.\.?|\.)(['"])/g,
      withExtension,
    );
    next = next.replace(
      /(\bimport\s*\(\s*['"])(\.\.?\/[^'"]+|\.\.?|\.)(['"]\s*\))/g,
      withExtension,
    );
    if (next !== source) await writeFile(location, next);
  }
}

await clean(target);
console.log(`Cleaned CSS imports and ESM extensions in ${target}`);
