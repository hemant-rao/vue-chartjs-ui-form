# vue-chartjs-ui-form

A polished, fully typed **Vue 3 chart studio** built on **Chart.js 4**. Edit data live, tune expert-level styles, import or export standard Chart.js JSON, start from presets, share the complete state as a URL, and export the result as a PNG — all in one component.

This is a ground-up 1.0 rewrite: Vue 3 + Vite 8 + TypeScript, a namespaced design system, dark/light themes, keyboard support, mobile tab flow, unit tests and Playwright E2E coverage. No Bootstrap, no backend.

---

> **Sponsored by [Odio Book](https://odiobook.com)** — the all-in-one AI video & audio studio: AI video editing, auto subtitles, scene detection, voice generation and text-to-speech, all in the browser. Odio Book funds the time that goes into this package. **[Try it free →](https://odiobook.com)**

---

## Highlights

- **Ten chart types** — bar, stacked bar, line, **combination (mixed)**, doughnut, pie, polar area, radar, bubble and scatter, rendered with real Chart.js. A combination mixes any of six cartesian series — bar, line, area, stepped line, scatter and bubble — on one canvas, with per-dataset type, Y-axis (left/right `y1`) and drawing order. Pie, doughnut, polar area and radar are radial and cannot share a cartesian canvas, so they show as disabled options with clear reasons. The "100+ charts" figure refers to community Chart.js plugins (boxplot, treemap, sankey, matrix, wordcloud, financial, etc.); they need their own package plus `Chart.register(...)` and are deliberately not bundled into the core picker.
- **Combine mode** — toggle near undo/import to click chart types one by one and build a mixed chart without using the dataset Type dropdown. Radial types are disabled while combine mode is on, with live hints in the sticky type bar.
- **Live data editing** — labels, datasets, values, per-dataset colours, bubble/scatter X-Y-radius points, and slice colours. Dataset cards are compact with Type/Axis side-by-side and copy/delete at the top.
- **Deep style controls** — title, subtitle, legend, tooltip, axes, bar geometry, doughnut cutout, animation duration and easing.
- **Standard JSON in/out** — paste a full Chart.js config or just `{ labels, datasets }`, validate inline, then copy/download clean JSON.
- **Presets** — six built-in starting points plus unlimited locally saved presets.
- **Share links** — the complete configuration is encoded into the URL hash and restored on load.
- **Undo / redo / reset** — debounced history with `Ctrl+Z`, `Ctrl+Y` and `Ctrl+Shift+Z`, plus a dedicated reset button to return to defaults.
- **Autosave** — optional local-storage persistence via a storage key.
- **Themes** — light and dark tokens, self-scoped or document-scoped, with system preference support.
- **PNG export** — downloads the live canvas on a white background with a sanitized filename.
- **Excel import/export** — load `.xlsx` / `.xls` / `.csv` into the editor and export chart data to Excel.
- **Responsive & compact UI** — sticky chart-type bar, static top nav, landing page shows the studio first, and reduced paddings/font sizes let more form fit in less space.
- **Accessible** — semantic tabs with roving keyboard navigation, focus-trapped modals, a roving keyboard chart-type picker, labelled fields and reduced-motion support.

---

## Requirements

| Dependency | Version |
| --- | --- |
| Node.js | `^20.19.0` or `>=22.12.0` |
| Vue | `^3.5.0` |
| Chart.js | `^4.4.0` |
| vue-chartjs | `^5.3.0` |

Lucide icons and the Excel reader are bundled into the library, so no extra install is needed; everything else is peer-provided.

---

## Install

```bash
npm install vue-chartjs-ui-form chart.js vue-chartjs
```

## Quick start

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { ChartStudio, type ChartConfig } from 'vue-chartjs-ui-form';
import 'vue-chartjs-ui-form/style.css';

const config = ref<ChartConfig | null>(null);

function onConfigChange(next: ChartConfig) {
  console.log('chart changed', next);
}
</script>

<template>
  <ChartStudio
    v-model="config"
    title="Revenue studio"
    storage-key="my-app:chart"
    default-theme="dark"
    theme-scope="document"
    :chart-height="380"
    @change="onConfigChange"
  />
</template>
```

The stylesheet is required once. The component registers the Chart.js scales, elements and plugins it needs, so no extra `Chart.register(...)` call is necessary.

### Global registration

```ts
import { createApp } from 'vue';
import VueChartJsUiForm from 'vue-chartjs-ui-form';
import 'vue-chartjs-ui-form/style.css';
import App from './App.vue';

createApp(App).use(VueChartJsUiForm).mount('#app');
```

---

## `ChartStudio` API

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `ChartConfig \| null` | `null` | Controlled chart configuration (`v-model`). |
| `title` | `string` | `'Playground'` | Studio heading. |
| `storageKey` | `string \| null` | `null` | Local-storage key for autosave. Persistence is off when `null`. |
| `defaultTheme` | `'light' \| 'dark' \| 'system'` | `'system'` | Initial theme when nothing is stored. |
| `themeScope` | `'self' \| 'document'` | `'self'` | Apply the theme to the studio root or to `<html>`. |
| `showPresets` | `boolean` | `true` | Show the preset library button and dialog. |
| `showImport` | `boolean` | `true` | Show the JSON import button and dialog. |
| `showShare` | `boolean` | `true` | Show the share button. |
| `chartHeight` | `number` | `360` | Preview canvas height in pixels. |
| `autosave` | `boolean` | `true` | Enable local-storage autosave when `storageKey` is set. |

### Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `ChartConfig` | Emitted on every configuration change. |
| `change` | `ChartConfig` | Same payload, convenient for side effects. |
| `ready` | `Chart` | The live Chart.js instance once the preview is ready. |
| `share` | `string` | The generated share URL. |
| `save-preset` | `ChartPreset` | A new custom preset was saved. |

### Exposed methods

Access these through a template ref:

```vue
<ChartStudio ref="studio" />
```

```ts
studio.value.getConfig();      // deep-cloned ChartConfig
studio.value.undo();
studio.value.redo();
studio.value.share();
studio.value.download();       // PNG
studio.value.reset();          // curated default chart
studio.value.openPresets();
studio.value.openImport();
```

---

## Configuration format

The public format is a regular Chart.js configuration — no proprietary wrapper:

```json
{
  "type": "bar",
  "data": {
    "labels": ["Jan", "Feb", "Mar"],
    "datasets": [
      { "label": "Product", "data": [32, 41, 38], "backgroundColor": "#6366f1" },
      { "label": "Services", "data": [18, 22, 25], "backgroundColor": "#06b6d4" }
    ]
  },
  "options": {
    "plugins": {
      "title": { "display": true, "text": "Revenue overview" }
    },
    "scales": {
      "x": { "stacked": true },
      "y": { "stacked": true }
    }
  }
}
```

Notes:

- Supported `type` values: `bar`, `line`, `doughnut`, `pie`, `polarArea`, `radar`, `bubble`, `scatter`. Mixed/combination charts are represented as `type: 'bar'` (or `line`/`scatter`/`bubble`) with per-dataset `type` and optional `yAxisID`. **Area** is a `line` dataset with `fill: true`; **stepped line** is a `line` dataset with `stepped: true`. Adding a scatter or bubble series switches every dataset to `{ x, y }` points on a shared linear X axis; scalar bar/line values are converted automatically.
- **Stacked bar** is represented as `type: 'bar'` plus `options.scales.x.stacked` and `options.scales.y.stacked`. The importer also accepts the convenience alias `type: 'stackedBar'` and converts it to standard Chart.js output.
- **Bubble / scatter** datasets use `{ x, y }` points; bubble additionally supports `{ r }` for radius. **Order** controls which dataset is drawn on top in mixed charts.
- Community chart types (the 100+ ecosystem plugins such as boxplot, treemap, sankey, matrix, wordcloud and financial) are **not** part of Chart.js core. Install their package and register the controller with `Chart.register(...)` before use; the studio flags unregistered plugin types during validation so they never silently break the canvas.
- The import dialog accepts a full config or a data-only object `{ labels, datasets }` (current options are kept).
- A data-only object may include a root-level `type` and `options`; they are applied without leaking into `data`.
- `null` values are preserved as gaps, so line breaks and empty bars survive an import.
- JSON files that start with a UTF-8 BOM are accepted.
- Imported configs are normalized with safe defaults, so partial configs still render.
- **Excel / CSV import** — from the Data editor, import a spreadsheet whose first row is headers (`Label`, then one column per dataset) and whose first column holds category labels. Numeric cells become values; `"x,y"` / `"x,y,r"` cells become scatter/bubble points. **Export** downloads the current data as `.xlsx`.

> **Excel safety:** the bundled SheetJS (`xlsx`) reader has a known upstream high-severity advisory (ReDoS and prototype pollution) with no fixed release yet. The parser guards prototype pollution, validates cells and caps rows/columns, but avoid opening untrusted `.xlsx` / `.xls` files until the upstream fix lands. Normal spreadsheets and CSV files are unaffected.

Share links use the hash prefix `#c=` followed by URL-safe base64-encoded JSON. They take precedence over autosaved state on load, so a shared chart always opens exactly as shared. Editing a shared chart clears the stale hash, so later reloads use the newer autosave.

---

## Theming

The studio ships with a self-contained `cs-` design system driven by CSS custom properties. Override tokens on the themed root:

```css
.cs-root[data-theme='light'] {
  --cs-accent: #0284c7;
  --cs-accent-strong: #0369a1;
  --cs-bg: #f8fafc;
}

.cs-root[data-theme='dark'] {
  --cs-accent: #38bdf8;
  --cs-accent-strong: #7dd3fc;
  --cs-bg: #050b17;
  --cs-surface: #0b1424;
}
```

Useful tokens include `--cs-bg`, `--cs-surface`, `--cs-surface-2`, `--cs-surface-3`, `--cs-text`, `--cs-text-secondary`, `--cs-muted`, `--cs-faint`, `--cs-border`, `--cs-border-strong`, `--cs-accent`, `--cs-accent-strong`, `--cs-success`, `--cs-warning`, `--cs-danger`, `--cs-radius-*`, `--cs-shadow-*`, `--cs-font` and `--cs-mono`.

- `themeScope="self"` (default) scopes theming to the component — ideal for embedding multiple studios.
- `themeScope="document"` writes `data-theme` to `<html>` and themes the entire page.
- Theme choice is persisted under `vue-chart-studio:theme:v1`.

---

## Other exports

```ts
import {
  ChartPreview,
  DataEditor,
  StyleEditor,
  JsonPanel,
  JsonViewer,
  OptionField,
  ModalDialog,
  ImportDialog,
  PresetDialog,
  PresetThumbnail,
  ToastStack,
  ChartTypePicker,
  ChartTypeGlyph,
  DatasetCard,
  useHistory,
  useTheme,
  Chart,
  normalizeConfig,
  applyKind,
  parseImport,
  validateConfig,
  getBuiltinPresets,
  loadCustomPresets,
  persistCustomPresets,
  encodeShareState,
  decodeShareState,
  version,
} from 'vue-chartjs-ui-form';
```

All chart types, preset types, factory helpers and utilities are exported with declaration files for full IntelliSense.

---

## Development

```bash
npm install
npm run dev          # landing page + studio at http://localhost:5173
```

### Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Vite dev server for the demo. |
| `npm run build` | Type-check, then build the demo site to `dist/`. |
| `npm run build:lib` | Build ES + UMD library bundles, CSS and declarations to `dist-lib/`. |
| `npm run typecheck` | `vue-tsc --noEmit` across source, tests and config. |
| `npm test` | Vitest unit suite. |
| `npm run test:watch` | Vitest in watch mode. |
| `npm run test:e2e` | Playwright E2E suite against a production preview. |
| `npm run test:e2e:ui` | Playwright interactive UI mode. |
| `npm run preview` | Preview the built demo. |

### Testing

The project has **225 unit tests** and **18 end-to-end scenarios**:

- Unit coverage: config normalization, stacked-bar inference, validation, import/export, share encoding, presets, history debouncing, theme helpers, every UI component (data cards, style editor, JSON viewer/panel, dialogs, preview, toasts, glyphs and thumbnails) and full studio interactions, including mixed/combination charts and Excel import/export.
- E2E coverage: painted canvas, all ten chart types including combination, live data edits, add/remove labels and datasets, undo/redo, style controls, JSON import validation, Excel import/export, presets, custom preset persistence, share-link restore, theme persistence, autosave reload, keyboard shortcuts, PNG/JSON downloads, fullscreen and mobile tab flow with overflow checks.

E2E uses the installed Google Chrome channel. To use another installed channel:

```powershell
$env:PW_CHANNEL = 'msedge'
npm run test:e2e
```

TypeScript is pinned to `5.9.x`: the current `vue-tsc` release still targets the TypeScript 5 compiler API, so TypeScript 7 cannot type-check `.vue` files yet. All other dependencies are kept on their latest releases, and npm `overrides` pin patched `glob`/`minimatch` versions. The production dependency tree reports zero vulnerabilities (`npm audit --omit=dev`); the bundled Excel reader is covered by the safety note above.

---

## Project structure

```text
src/
  components/          # studio UI (charts, editors, dialogs, primitives)
  composables/         # useHistory, useTheme
  lib/                 # factory, presets, utils, Chart.js registration, toast
  styles/main.css      # cs- design system + light/dark tokens
  types/chart.ts       # public types
  App.vue              # demo landing page
  index.ts             # library entry
  main.ts              # demo entry
tests/unit/            # Vitest suites and jsdom setup
e2e/studio.spec.ts     # Playwright scenarios
scripts/clean-dts.mjs  # strips CSS side-effect imports from declarations
```

The demo builds to `dist/`; the publishable package builds to `dist-lib/` with:

```text
dist-lib/
  vue-chartjs-ui-form.js       # ES module
  vue-chartjs-ui-form.umd.cjs  # UMD bundle
  style.css
  index.d.ts + component/lib declarations
```

---

## Support this project

`vue-chartjs-ui-form` is free and MIT-licensed, built and maintained in my own time. If it saved you a day of work — or your company ships it in production — you can back its maintenance:

[![Sponsor on GitHub](https://img.shields.io/badge/Sponsor-%E2%9D%A4-db61a2?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/hemant-rao)
&nbsp;
[![Star on GitHub](https://img.shields.io/github/stars/hemant-rao/vue-chartjs-ui-form?style=for-the-badge&logo=github&color=444)](https://github.com/hemant-rao/vue-chartjs-ui-form)

**[Become a sponsor](https://github.com/sponsors/hemant-rao)** — one-time or monthly, any amount.

Sponsorship funds bug fixes, new features and keeping the docs honest. Starring the repo and reporting issues helps just as much.

---

## Sponsor: Odio Book

Maintenance of this package is sponsored by **[Odio Book](https://odiobook.com)**, built by the same developer.

**[Odio Book](https://odiobook.com) is an all-in-one AI video & audio studio that runs in your browser** — describe the edit in plain English and it happens. No install, no watermarks, and your files never leave the tab.

| | |
| --- | --- |
| **[AI Video Editor](https://odiobook.com)** | Plain-English editing instead of a timeline |
| **[AI Subtitles](https://odiobook.com)** | Auto-generate and burn in subtitles |
| **[AI Scene Detection](https://odiobook.com)** | Find cuts, export clips, chapters or a cut list |
| **[AI Voice Generator](https://odiobook.com)** | Natural speech in 7 languages, plus text-to-speech |
| **[Voice Studio](https://odiobook.com)** | Multi-character scripts into finished audio |
| **Manual toolkit** | Trim, merge, convert, resize, compress, stabilize, add music |

**[Start free at odiobook.com](https://odiobook.com)**

If this package saved you time, the best thank-you is giving Odio Book a spin — it is what keeps this library maintained.

---

## License

MIT © [Hemant Rao](https://github.com/hemant-rao)

Contributions, issues and feature requests are welcome at [github.com/hemant-rao/vue-chartjs-ui-form](https://github.com/hemant-rao/vue-chartjs-ui-form).
