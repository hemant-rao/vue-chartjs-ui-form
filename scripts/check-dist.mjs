import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chart } from 'chart.js';

// Import the actual publishable bundle: this also catches module-scope DOM access
// and tree-shaken Chart.js registrations.
await import('../dist-lib/vue-chartjs-ui-form.js');

const scales = ['category', 'linear', 'radialLinear'];
for (const id of scales) {
  if (!Chart.registry.getScale(id)) {
    throw new Error(`Built bundle is missing the "${id}" scale registration.`);
  }
}

const elements = ['bar', 'line', 'point', 'arc'];
for (const id of elements) {
  if (!Chart.registry.getElement(id)) {
    throw new Error(`Built bundle is missing the "${id}" element registration.`);
  }
}

const plugins = ['legend', 'title', 'subtitle', 'tooltip', 'filler'];
for (const id of plugins) {
  if (!Chart.registry.getPlugin(id)) {
    throw new Error(`Built bundle is missing the "${id}" plugin registration.`);
  }
}

const bundlePath = fileURLToPath(
  new URL('../dist-lib/vue-chartjs-ui-form.js', import.meta.url),
);
const bundle = readFileSync(bundlePath, 'utf8');
if (!bundle.includes('CategoryScale')) {
  throw new Error('Built bundle does not reference CategoryScale; Chart.register was tree-shaken.');
}

const declarationsRoot = fileURLToPath(new URL('../dist-lib', import.meta.url));
for (const file of readdirSync(declarationsRoot, { recursive: true })) {
  if (!String(file).endsWith('.d.ts')) continue;
  const text = readFileSync(join(declarationsRoot, String(file)), 'utf8');
  for (const match of text.matchAll(
    /\b(?:from\s*|import\s*\(\s*)['"](\.\.?|\.\.?\/[^'"]+)['"]/g,
  )) {
    if (!/\.(?:js|json|css)$/.test(match[1])) {
      throw new Error(
        `Declaration ${file} has an extensionless relative import: ${match[1]}`,
      );
    }
  }
}

console.log('Built bundle registers the Chart.js scales, elements and plugins.');
console.log('Declaration files use Node16-compatible relative paths.');
