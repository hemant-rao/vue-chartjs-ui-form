// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import ChartStudio from '../../src/components/ChartStudio.vue';
import ModalDialog from '../../src/components/ModalDialog.vue';
import { createDefaultConfig } from '../../src/lib/factory';

describe('server-side rendering safety', () => {
  it('renders the studio without a DOM', async () => {
    const app = createSSRApp({
      render: () =>
        h(ChartStudio, {
          modelValue: createDefaultConfig(),
          title: 'SSR studio',
        }),
    });

    const html = await renderToString(app);
    expect(html).toContain('SSR studio');
    expect(html).toContain('data-testid="studio"');
  });

  it('renders a closed modal without touching document', async () => {
    const app = createSSRApp({
      render: () => h(ModalDialog, { modelValue: false, title: 'SSR modal' }),
    });

    await expect(renderToString(app)).resolves.toBeTypeOf('string');
  });
});
