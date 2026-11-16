import { readFileSync, statSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import * as XLSX from 'xlsx';
import { expect, test, type Page } from '@playwright/test';

function writeTestExcel(): string {
  const dir = mkdtempSync(join(tmpdir(), 'chart-excel-'));
  const filePath = join(dir, 'data.xlsx');
  const workbook = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['Label', 'Revenue', 'Growth'],
    ['Jan', 12, 28],
    ['Feb', 19, 35],
  ]);
  XLSX.utils.book_append_sheet(workbook, ws, 'Sheet1');
  XLSX.writeFile(workbook, filePath);
  return filePath;
}

const TYPE_LABELS: Record<string, string> = {
  bar: 'Bar',
  stackedBar: 'Stacked bar',
  line: 'Line',
  mixed: 'Combination',
  doughnut: 'Doughnut',
  pie: 'Pie',
  polarArea: 'Polar area',
  radar: 'Radar',
  bubble: 'Bubble',
  scatter: 'Scatter',
};

let consoleErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  consoleErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
});

test.afterEach(async ({ page }) => {
  await page.waitForTimeout(80);
  expect(consoleErrors, 'browser console should stay error-free').toEqual([]);
});

async function openStudio(page: Page, options: { expectCanvas?: boolean } = {}) {
  await page.goto('/');
  const studio = page.getByTestId('studio');
  await studio.scrollIntoViewIfNeeded();
  await expect(studio).toBeVisible();
  if (options.expectCanvas !== false) {
    await expect(page.locator('[data-testid="chart-wrap"] canvas')).toBeVisible();
  }
  return studio;
}

async function expectCanvasPainted(page: Page) {
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const canvas = document.querySelector(
            '[data-testid="chart-wrap"] canvas',
          ) as HTMLCanvasElement | null;
          if (!canvas || canvas.width === 0 || canvas.height === 0) return 0;
          const context = canvas.getContext('2d');
          if (!context) return 0;
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
          let painted = 0;
          for (let index = 3; index < pixels.length; index += 160) {
            if (pixels[index] > 0) painted += 1;
            if (painted > 5) return painted;
          }
          return painted;
        }),
      { message: 'Chart.js should paint the preview canvas', timeout: 6_000 },
    )
    .toBeGreaterThan(0);
}

async function readConfig(page: Page) {
  await page.getByTestId('tab-json').click();
  await expect(page.getByTestId('json-viewer')).toBeVisible();
  const text = await page.getByTestId('json-viewer').innerText();
  return JSON.parse(text) as Record<string, any>;
}

async function openImport(page: Page) {
  await page.locator('.studio__actions').getByTestId('open-import').click();
  await expect(
    page.getByRole('dialog', { name: 'Import chart configuration' }),
  ).toBeVisible();
}

test('landing page loads with a live, painted studio chart', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Chart Studio/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    /Charts that feel like a product/,
  );
  await expect(page.getByTestId('studio')).toBeVisible();
  await expect(page.getByTestId('type-stackedBar')).toHaveAttribute(
    'aria-checked',
    'true',
  );

  await expectCanvasPainted(page);
  const box = await page.locator('[data-testid="chart-wrap"] canvas').boundingBox();
  expect(box?.width).toBeGreaterThan(260);
  expect(box?.height).toBeGreaterThan(260);
});

test('studio leads the page, the nav is not sticky and the type bar sticks', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('studio')).toBeVisible();

  const studioBox = await page.getByTestId('studio').boundingBox();
  const headlineBox = await page.getByRole('heading', { level: 1 }).boundingBox();
  expect(studioBox?.y ?? 0).toBeLessThan(headlineBox?.y ?? 0);

  await page.evaluate(() => window.scrollTo(0, 700));
  await page.waitForTimeout(150);
  const positions = await page.evaluate(() => ({
    scrollY: window.scrollY,
    navTop: document.querySelector('.nav')?.getBoundingClientRect().top ?? 0,
    navPosition: getComputedStyle(document.querySelector('.nav') as Element).position,
    typebarTop:
      document.querySelector('.studio__typebar')?.getBoundingClientRect().top ?? -1,
    typebarPosition: getComputedStyle(
      document.querySelector('.studio__typebar') as Element,
    ).position,
  }));

  expect(positions.scrollY).toBeGreaterThan(0);
  expect(positions.navPosition).toBe('relative');
  expect(positions.navTop).toBeLessThan(0);
  expect(positions.typebarPosition).toBe('sticky');
  expect(Math.round(positions.typebarTop)).toBe(0);
});

test('combine mode adds clicked chart types to one chart', async ({ page }) => {
  await openStudio(page);
  const toggle = page.getByTestId('combine-toggle');

  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('type-pie')).toBeDisabled();
  await expect(page.locator('.studio__typebar-hint')).toContainText(
    'Combine mode',
  );

  await page.getByTestId('type-line').click();
  await page.getByTestId('type-scatter').click();
  await expectCanvasPainted(page);

  let config = await readConfig(page);
  expect(config.type).toBe('bar');
  expect(config.data.datasets.some((dataset: any) => dataset.type === 'line')).toBe(
    true,
  );
  expect(
    config.data.datasets.some((dataset: any) => dataset.type === 'scatter'),
  ).toBe(true);
  expect(config.options.scales.y1).toBeTruthy();
  expect(config.options.scales.x.type).toBe('linear');

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await page.getByTestId('type-pie').click();
  config = await readConfig(page);
  expect(config.type).toBe('pie');
});

test('all ten chart types render without errors', async ({ page }) => {
  test.slow();
  await openStudio(page);

  for (const [kind, label] of Object.entries(TYPE_LABELS)) {
    await page.getByTestId(`type-${kind}`).click();
    await expect(page.getByTestId(`type-${kind}`)).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.locator('.preview__type')).toHaveText(label);
    await expectCanvasPainted(page);
    await page.waitForTimeout(120);
  }

  const config = await readConfig(page);
  expect(config.type).toBe('scatter');
  expect(config.data.datasets.length).toBeGreaterThan(0);
  expect(config.data.datasets[0].data[0]).toHaveProperty('x');
  expect(config.data.datasets[0].data[0]).toHaveProperty('y');
});

test('combination mixes cartesian series with dual axes and a linear X axis', async ({
  page,
}) => {
  await openStudio(page);

  await page.getByTestId('type-mixed').click();
  await expect(page.getByTestId('type-mixed')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.preview__type')).toHaveText('Combination');
  await expect(page.getByTestId('combination-guide-info')).toBeVisible();
  await expect(page.getByTestId('combination-guide')).toHaveCount(0);

  await page.getByTestId('combination-guide-info').click();
  const guideDialog = page.getByRole('dialog', { name: 'Combination guide' });
  await expect(guideDialog).toBeVisible();
  await expect(guideDialog.getByTestId('combination-guide')).toBeVisible();
  await expect(guideDialog).toContainText('Mix six series on one canvas');
  await expect(guideDialog).toContainText('Category X axis');
  await guideDialog.getByRole('button', { name: 'Got it' }).click();
  await expect(guideDialog).toBeHidden();
  await expectCanvasPainted(page);

  // Switch the first dataset to scatter — every series should move to a
  // shared numeric X axis and keep painting.
  await page.getByTestId('dataset-type-0').selectOption('scatter');
  await expect(page.getByTestId('combination-guide-info')).toBeVisible();
  await page.getByTestId('combination-guide-info').click();
  await expect(guideDialog).toContainText('Number X axis');
  await guideDialog.getByRole('button', { name: 'Got it' }).click();
  await expect(guideDialog).toBeHidden();
  await expectCanvasPainted(page);
  await page.getByTestId('add-dataset').waitFor({ state: 'visible', timeout: 10_000 });
  await page.getByTestId('add-dataset').click();
  await page.getByTestId('dataset-type-1').selectOption('bubble');
  await page.getByTestId('dataset-axis-1').selectOption('y1');
  await expectCanvasPainted(page);

  const config = await readConfig(page);
  expect(config.type).toBe('bar');
  expect(config.data.datasets.length).toBeGreaterThanOrEqual(3);
  // The dataset switched to scatter is now points on the shared linear X axis.
  expect(config.data.datasets[0].type).toBe('scatter');
  expect(config.data.datasets[0].data[0]).toMatchObject({ x: expect.any(Number), y: expect.any(Number) });
  // At least one series uses the right axis.
  expect(config.data.datasets.some((ds: any) => ds.yAxisID === 'y1')).toBe(true);
  expect(config.options.scales.y1).toBeTruthy();
  expect(config.options.scales.x.type).toBe('linear');
});

test('excel export downloads a spreadsheet', async ({ page }) => {
  await openStudio(page);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-excel').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/);
  const path = await download.path();
  expect(path).toBeTruthy();
  expect(statSync(path as string).size).toBeGreaterThan(0);
});

test('excel import loads labels and datasets into the editor', async ({ page }) => {
  await openStudio(page);
  await page.setInputFiles('[data-testid="import-excel-file"]', writeTestExcel());
  await page.waitForTimeout(500);
  await expect(page.getByTestId('label-input-0')).toHaveValue('Jan');
  await expect(page.getByTestId('label-input-1')).toHaveValue('Feb');
  await expect(page.getByTestId('dataset-label-0')).toHaveValue('Revenue');
  await expect(page.getByTestId('dataset-label-1')).toHaveValue('Growth');
  await expectCanvasPainted(page);
});


test('data edits flow into the live chart and exported JSON', async ({ page }) => {
  await openStudio(page);

  await page.getByTestId('label-input-0').fill('January');
  await page.getByTestId('dataset-label-0').fill('Core revenue');
  await page.getByTestId('value-0-0').fill('99');

  await expect(page.getByTestId('label-input-0')).toHaveValue('January');
  await expect(page.getByTestId('dataset-label-0')).toHaveValue('Core revenue');
  await expectCanvasPainted(page);

  const config = await readConfig(page);
  expect(config.data.labels[0]).toBe('January');
  expect(config.data.datasets[0].label).toBe('Core revenue');
  expect(config.data.datasets[0].data[0]).toBe(99);
  expect(config.options.plugins.title.text).toBe('Revenue overview');
});

test('labels and datasets can be added, removed, undone and redone', async ({
  page,
}) => {
  await openStudio(page);
  const labels = page.locator('[data-testid^="label-input-"]');
  const datasetLabels = page.locator('[data-testid^="dataset-label-"]');

  await expect(labels).toHaveCount(6);
  await expect(datasetLabels).toHaveCount(3);

  await page.getByTestId('add-label').click();
  await expect(labels).toHaveCount(7);
  // Let the debounced history snapshot commit before the next edit so undo
  // targets only the latest action.
  await page.waitForTimeout(700);

  await page.getByTestId('add-dataset').click();
  await expect(datasetLabels).toHaveCount(4);
  await page.waitForTimeout(700);

  await expect(page.getByTestId('undo')).toBeEnabled();
  await page.getByTestId('undo').click();
  await expect(datasetLabels).toHaveCount(3);
  await expect(labels).toHaveCount(7);

  await expect(page.getByTestId('redo')).toBeEnabled();
  await page.getByTestId('redo').click();
  await expect(datasetLabels).toHaveCount(4);
  await expect(labels).toHaveCount(7);

  await page.getByTestId('remove-label-0').click();
  await expect(labels).toHaveCount(6);
  await page.getByTestId('remove-dataset-0').click();
  await expect(datasetLabels).toHaveCount(3);
  await expectCanvasPainted(page);
});

test('style controls update the configuration', async ({ page }) => {
  await openStudio(page);
  await page.getByTestId('tab-style').click();

  await page.getByTestId('option-title-text').fill('E2E revenue');
  await page.getByTestId('option-subtitle-text').fill('Verified by Playwright');

  await page.getByTestId('section-legend').click();
  await page.getByTestId('option-legend-position').selectOption('bottom');

  await page.getByTestId('section-animation').click();
  const duration = page.getByTestId('option-animation-duration');
  await duration.focus();
  await duration.press('Home');
  await expect(duration).toHaveValue('0');

  const config = await readConfig(page);
  expect(config.options.plugins.title.text).toBe('E2E revenue');
  expect(config.options.plugins.subtitle.text).toBe('Verified by Playwright');
  expect(config.options.plugins.legend.position).toBe('bottom');
  expect(config.options.animation.duration).toBe(0);
  expect(config.options.animation.easing).toBe('easeOutQuart');
});

test('import dialog validates JSON, applies configs and keeps options for data-only input', async ({
  page,
}) => {
  await openStudio(page);
  await openImport(page);

  const textarea = page.getByTestId('import-textarea');
  const apply = page.getByTestId('import-apply');

  await textarea.fill('{ not json');
  await expect(page.getByTestId('import-feedback')).toBeVisible();
  await expect(page.getByTestId('import-errors')).toContainText('Invalid JSON');
  await expect(apply).toBeDisabled();

  await textarea.fill(
    JSON.stringify({ type: 'area', data: { labels: [], datasets: [] } }),
  );
  await expect(page.getByTestId('import-errors')).toContainText(
    'Unsupported chart type',
  );
  await expect(apply).toBeDisabled();

  await textarea.fill(
    JSON.stringify({
      type: 'line',
      data: {
        labels: ['Alpha', 'Beta'],
        datasets: [{ label: 'Imported', data: [5, 9], borderColor: '#123456' }],
      },
      options: {
        plugins: { title: { display: true, text: 'Imported chart' } },
      },
    }),
  );
  await expect(page.getByTestId('import-summary')).toContainText('Ready to import');
  await expect(page.getByTestId('import-summary')).toContainText('Line');
  await expect(apply).toBeEnabled();
  await apply.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await expect(page.getByTestId('type-line')).toHaveAttribute('aria-checked', 'true');
  let config = await readConfig(page);
  expect(config.type).toBe('line');
  expect(config.data.labels).toEqual(['Alpha', 'Beta']);
  expect(config.data.datasets[0].label).toBe('Imported');
  expect(config.options.plugins.title.text).toBe('Imported chart');

  await openImport(page);
  await page.getByTestId('import-textarea').fill(
    '\uFEFF' +
      JSON.stringify({
        type: 'bar',
        labels: ['One', 'Two'],
        datasets: [{ label: 'Data only', data: [1, null] }],
      }),
  );
  await expect(page.getByTestId('import-summary')).toBeVisible();
  await page.getByTestId('import-apply').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  config = await readConfig(page);
  expect(config.type).toBe('bar');
  expect(config.data.labels).toEqual(['One', 'Two']);
  expect(config.data.datasets[0].label).toBe('Data only');
  expect(config.data.datasets[0].data).toEqual([1, null]);
  expect(config.options.plugins.title.text).toBe('Imported chart');
});

test('built-in presets apply and custom presets persist across reloads', async ({
  page,
}) => {
  await openStudio(page);
  await page.getByTestId('open-presets').click();

  const dialog = page.getByRole('dialog', { name: 'Preset library' });
  await expect(dialog).toBeVisible();
  for (const id of [
    'revenue-pulse',
    'growth-curve',
    'traffic-mix',
    'team-scorecard',
    'channel-performance',
    'opportunity-map',
  ]) {
    await expect(page.getByTestId(`preset-${id}`)).toBeVisible();
  }

  await page.getByTestId('preset-growth-curve').click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('type-line')).toHaveAttribute('aria-checked', 'true');
  await expect.poll(async () => (await readConfig(page)).options.plugins.title.text).toBe(
    'Growth curve',
  );
  await page.getByTestId('tab-json').click();

  await page.getByTestId('open-presets').click();
  await page.getByTestId('preset-name-input').fill('My E2E preset');
  await page.getByTestId('preset-save').click();
  await expect(page.getByTestId('toast').first()).toContainText('My E2E preset');
  await expect(dialog).toContainText('My E2E preset');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.reload();
  const studio = page.getByTestId('studio');
  await studio.scrollIntoViewIfNeeded();
  await expect(studio).toBeVisible();
  await page.getByTestId('open-presets').click();
  await expect(page.getByRole('dialog', { name: 'Preset library' })).toContainText(
    'My E2E preset',
  );
});

test('share link restores the full configuration after reload', async ({ page }) => {
  await openStudio(page);

  await page.getByTestId('label-input-0').fill('Shared label');
  await page.getByTestId('value-0-0').fill('120');

  await page.getByTestId('share').click();
  await expect(page.getByTestId('toast').first()).toContainText(/Share link/);
  await expect.poll(() => page.url()).toContain('#c=');

  await page.reload();
  const studio = page.getByTestId('studio');
  await studio.scrollIntoViewIfNeeded();
  await expect(studio).toBeVisible();

  const config = await readConfig(page);
  expect(config.data.labels[0]).toBe('Shared label');
  expect(config.data.datasets[0].data[0]).toBe(120);
});

test('theme toggle updates the document and persists across reloads', async ({
  page,
}) => {
  await openStudio(page);
  const root = page.getByTestId('studio');

  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.getByTestId('theme-toggle').click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.reload();
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.getByTestId('theme-toggle').click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
});

test('autosave restores edits after a reload', async ({ page }) => {
  await openStudio(page);

  await page.getByTestId('label-input-0').fill('Persisted label');
  await expect
    .poll(async () =>
      page.evaluate(() =>
        window.localStorage.getItem('vue-chart-studio:demo:v1'),
      ),
    )
    .toContain('Persisted label');
  await expect(page.locator('.studio__save')).toContainText('Autosaved locally');

  await page.reload();
  const studio = page.getByTestId('studio');
  await studio.scrollIntoViewIfNeeded();
  await expect(studio).toBeVisible();

  await expect(page.getByTestId('label-input-0')).toHaveValue('Persisted label');
  const config = await readConfig(page);
  expect(config.data.labels[0]).toBe('Persisted label');
});

test('keyboard undo and redo shortcuts switch chart types', async ({ page }) => {
  await openStudio(page);

  await page.getByTestId('type-line').click();
  await expect(page.getByTestId('type-line')).toHaveAttribute('aria-checked', 'true');

  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('type-stackedBar')).toHaveAttribute(
    'aria-checked',
    'true',
  );

  await page.keyboard.press('Control+y');
  await expect(page.getByTestId('type-line')).toHaveAttribute('aria-checked', 'true');

  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('type-stackedBar')).toHaveAttribute(
    'aria-checked',
    'true',
  );

  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByTestId('type-line')).toHaveAttribute('aria-checked', 'true');
});

test('PNG and JSON exports download real files', async ({ page }) => {
  await openStudio(page);
  await expectCanvasPainted(page);

  const [png] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('preview-download').click(),
  ]);
  expect(png.suggestedFilename()).toMatch(/^revenue-overview\.png$/);
  const pngPath = await png.path();
  expect(pngPath).toBeTruthy();
  expect(statSync(pngPath as string).size).toBeGreaterThan(1_000);

  await page.getByTestId('tab-json').click();
  const [json] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('download-json').click(),
  ]);
  expect(json.suggestedFilename()).toMatch(/\.json$/);
  const jsonPath = await json.path();
  expect(jsonPath).toBeTruthy();
  const parsed = JSON.parse(readFileSync(jsonPath as string, 'utf8'));
  expect(parsed.type).toBe('bar');
  expect(parsed.data.datasets).toHaveLength(3);

  await page.getByTestId('preview-fullscreen').click();
  const preview = page.getByTestId('chart-preview');
  await expect(preview).toHaveClass(/is-fullscreen/);
  await page.keyboard.press('Escape');
  await expect(preview).not.toHaveClass(/is-fullscreen/);

  await page.getByTestId('preview-replay').click();
  await expectCanvasPainted(page);
});

test.describe('mobile layout', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('has no horizontal overflow and uses the preview tab flow', async ({ page }) => {
    await openStudio(page, { expectCanvas: false });
    const labels = page.locator('[data-testid^="label-input-"]');

    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);

    await expect(page.getByTestId('chart-preview')).toBeHidden();
    await expect(labels).toHaveCount(6);

    await page.getByTestId('tab-preview').click();
    await expect(page.getByTestId('chart-preview')).toBeVisible();
    await expectCanvasPainted(page);

    const canvas = await page
      .locator('[data-testid="chart-wrap"] canvas')
      .boundingBox();
    expect(canvas?.width).toBeGreaterThan(300);
    expect(canvas?.height).toBeGreaterThan(300);

    const previewMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(previewMetrics.scrollWidth).toBeLessThanOrEqual(previewMetrics.clientWidth);

    await page.getByTestId('tab-data').click();
    await expect(page.getByTestId('chart-preview')).toBeHidden();
    await expect(labels).toHaveCount(6);
    await expect(labels.first()).toBeVisible();

    await page.getByTestId('add-label').click();
    await expect(labels).toHaveCount(7);

    const finalMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(finalMetrics.scrollWidth).toBeLessThanOrEqual(finalMetrics.clientWidth);
  });
});
