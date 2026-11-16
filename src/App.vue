<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import {
  ArrowRight,
  ArrowUpRight,
  Braces,
  Check,
  Code2,
  Copy,
  Database,
  Layers,
  Palette,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Zap,
} from '@lucide/vue';
import ChartStudio from './components/ChartStudio.vue';
import InfoIcon from './components/InfoIcon.vue';
import { copyText } from './lib/utils';

const snippet = `# 1. install the studio
npm install vue-chartjs-ui-form chart.js vue-chartjs

<!-- 2. drop it into any Vue 3 app -->
<script setup lang="ts">
import { ChartStudio } from 'vue-chartjs-ui-form';
import 'vue-chartjs-ui-form/style.css';
<\/script>

<template>
  <ChartStudio
    title="Revenue studio"
    storage-key="my-app:chart"
    default-theme="dark"
    theme-scope="document"
    @change="onConfigChange"
  />
<\/template>`;

const copied = ref(false);
let copyTimer: ReturnType<typeof setTimeout> | null = null;

async function copySnippet() {
  const ok = await copyText(snippet);
  if (!ok) return;
  copied.value = true;
  if (copyTimer) clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copied.value = false;
  }, 1800);
}

onBeforeUnmount(() => {
  if (copyTimer) clearTimeout(copyTimer);
});

const features = [
  {
    icon: Layers,
    title: 'Ten chart types',
    text: 'Bar, stacked bar, line, combination (mix bar, line, area, stepped, scatter, bubble on one canvas), doughnut, pie, polar area, radar, bubble and scatter — all rendered with real Chart.js. Radial charts and community plugin types are kept out of the cartesian picker with clear reasons.',
  },
  {
    icon: Database,
    title: 'Live data editing',
    text: 'Add labels, datasets, values and per-slice colours. The preview updates as you type, with undo and redo built in.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Deep style controls',
    text: 'Titles, legends, tooltips, axes, bar geometry, cutout, easing and animation — schema-driven and safe to edit.',
  },
  {
    icon: Braces,
    title: 'JSON in, JSON out',
    text: 'Paste any Chart.js config with validation feedback, then copy or download a clean configuration for your app.',
  },
  {
    icon: Share2,
    title: 'Presets & share links',
    text: 'Start from six crafted presets, save your own locally, and encode the entire chart state into a shareable URL.',
  },
  {
    icon: Smartphone,
    title: 'Dark mode, everywhere',
    text: 'A full design-token system, document-scoped theming and a mobile tab flow that gives the chart room to breathe.',
  },
];

const stats = [
  { value: '10', label: 'chart types' },
  { value: '0', label: 'server calls' },
  { value: '100%', label: 'TypeScript' },
];
</script>

<template>
  <div class="site">
    <div class="site__glow site__glow--one" aria-hidden="true" />
    <div class="site__glow site__glow--two" aria-hidden="true" />
    <div class="site__grid" aria-hidden="true" />

    <header class="nav">
      <a class="nav__brand" href="#top" aria-label="Chart Studio home">
        <span class="brand-mark" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 19V9" />
            <path d="M10 19V5" />
            <path d="M16 19v-7" />
            <path d="m4 9 6-4 6 4 4-3" opacity="0.6" />
          </svg>
        </span>
        <span class="nav__name">Chart Studio</span>
        <span class="nav__version">v1.0</span>
      </a>

      <nav class="nav__links" aria-label="Primary">
        <a href="#features">Features</a>
        <a href="#studio">Studio</a>
        <a href="#developers">Developers</a>
      </nav>

      <div class="nav__actions">
        <a
          class="nav__github"
          href="https://github.com/hemant-rao/vue-chartjs-ui-form"
          target="_blank"
          rel="noreferrer"
          aria-label="View on GitHub"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49l-.01-1.7c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.9-.63.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.4 9.4 0 0 1 2.5-.34c.85 0 1.71.12 2.5.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9l-.01 2.82c0 .27.18.6.69.49A10.05 10.05 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
          </svg>
        </a>
        <a class="btn btn--primary btn--sm" href="#studio">
          Open studio
          <ArrowRight :size="14" />
        </a>
      </div>
    </header>

    <main id="top">
      <section id="studio" class="section section--studio section--studio-first">
        <ChartStudio
          title="Chart Studio"
          storage-key="vue-chart-studio:demo:v1"
          default-theme="dark"
          theme-scope="document"
          :chart-height="380"
        />

        <div class="section__head section__head--studio">
          <span class="eyebrow">The playground</span>
          <h2>Every control, one live canvas.</h2>
          <p>
            Edit data on the left, tune the style, inspect the JSON, then export a PNG
            or share the entire state as a link. On mobile the studio switches to a
            focused tab flow so the chart never gets squeezed.
          </p>
        </div>
      </section>

      <section class="hero">
        <span class="pill">
          <span class="pill__dot" />
          Rebuilt for Vue 3 · Vite 8 · Chart.js 4
        </span>

        <h1>
          Charts that feel like a product,
          <em>not a form.</em>
        </h1>

        <p class="hero__lede">
          A complete chart studio for Vue 3: live data editing, expert-level style
          controls, JSON import/export, presets, sharing, history and a design system
          that looks at home on a landing page and inside a dashboard alike.
        </p>

        <div class="hero__actions">
          <a class="btn btn--primary btn--lg" href="#studio">
            <Sparkles :size="16" />
            Build a chart now
          </a>
          <a class="btn btn--lg" href="#developers">
            <Code2 :size="16" />
            Developer quickstart
          </a>
        </div>

        <ul class="hero__points">
          <li><Check :size="14" /> No backend</li>
          <li><Check :size="14" /> Fully typed</li>
          <li><Check :size="14" /> Keyboard friendly</li>
          <li><Check :size="14" /> MIT licensed</li>
        </ul>

        <dl class="hero__stats">
          <div v-for="stat in stats" :key="stat.label">
            <dt>{{ stat.label }}</dt>
            <dd>{{ stat.value }}</dd>
          </div>
        </dl>
      </section>

      <section id="features" class="section">
        <div class="section__head section__head--center">
          <span class="eyebrow">Everything included</span>
          <h2>A studio, not a settings dump.</h2>
          <p>
            Every panel is designed around a real editing workflow — with sensible
            defaults, inline validation and zero configuration required.
          </p>
        </div>

        <div class="features">
          <article v-for="feature in features" :key="feature.title" class="feature">
            <div class="feature__head">
              <span class="feature__icon">
                <component :is="feature.icon" :size="18" />
              </span>
              <InfoIcon
                :title="feature.title"
                :content="feature.text"
                size="sm"
              />
            </div>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.text }}</p>
          </article>
        </div>
      </section>

      <section id="developers" class="section section--developers">
        <div class="dev">
          <div class="dev__copy">
            <span class="eyebrow">Developer first</span>
            <h2>Drop it in. Ship it.</h2>
            <p>
              The studio is a single component with typed props and events. It works
              with <code>v-model</code>, autosaves to local storage, and produces
              standard Chart.js configuration you can hand to any renderer.
            </p>
            <ul class="dev__list">
              <li><Check :size="14" /> Vue 3, Chart.js 4 and vue-chartjs as peer dependencies</li>
              <li><Check :size="14" /> Namespaced <code>cs-</code> styles — no Bootstrap, no resets</li>
              <li><Check :size="14" /> ES module, UMD bundle and full declaration files</li>
              <li><Check :size="14" /> Unit tested with Vitest, E2E tested with Playwright</li>
            </ul>
            <div class="dev__links">
              <a class="btn btn--primary" href="#studio">
                Try the studio
                <ArrowUpRight :size="15" />
              </a>
              <a
                class="btn"
                href="https://github.com/hemant-rao/vue-chartjs-ui-form"
                target="_blank"
                rel="noreferrer"
              >
                GitHub repository
              </a>
            </div>
          </div>

          <div class="dev__code">
            <div class="code__head">
              <span class="code__dots" aria-hidden="true"><i /><i /><i /></span>
              <span class="code__name">Quickstart</span>
              <button type="button" class="code__copy" @click="copySnippet">
                <Check v-if="copied" :size="13" />
                <Copy v-else :size="13" />
                {{ copied ? 'Copied' : 'Copy' }}
              </button>
            </div>
            <pre><code>{{ snippet }}</code></pre>
          </div>
        </div>

        <div class="perks">
          <div class="perk">
            <Zap :size="16" />
            <div>
              <strong>Instant preview</strong>
              <span>Chart.js animations replay on demand, no reload.</span>
            </div>
          </div>
          <div class="perk">
            <Palette :size="16" />
            <div>
              <strong>Theme aware</strong>
              <span>Document or scoped theming in light and dark.</span>
            </div>
          </div>
          <div class="perk">
            <Share2 :size="16" />
            <div>
              <strong>Shareable state</strong>
              <span>URL-encoded configs reopen exactly as shared.</span>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="footer__brand">
        <span class="brand-mark brand-mark--sm" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 19V9" />
            <path d="M10 19V5" />
            <path d="M16 19v-7" />
          </svg>
        </span>
        <span>Chart Studio by Hemant Rao</span>
      </div>
      <p>Vue 3 · Chart.js 4 · MIT licensed · Built for people who ship charts.</p>
      <div class="footer__links">
        <a href="https://odiobook.com/hemant-rao" target="_blank" rel="noreferrer">Support OdioBook</a>
        <a href="https://github.com/sponsors/hemant-rao" target="_blank" rel="noreferrer">Sponsor</a>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  </div>
</template>

<style>
html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  background: #05070f;
  color: #e2e8f0;
  font-family: 'Inter Variable', 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

html[data-theme='light'] body {
  background: #f4f6fb;
  color: #0f172a;
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
}
</style>

<style scoped>
.site {
  --site-bg: #05070f;
  --site-text: #e8edf6;
  --site-muted: #94a3b8;
  --site-faint: #64748b;
  --site-surface: rgba(148, 163, 184, 0.06);
  --site-border: rgba(148, 163, 184, 0.14);
  --site-border-strong: rgba(148, 163, 184, 0.26);
  --site-accent: #818cf8;
  --site-accent-strong: #6366f1;

  position: relative;
  z-index: 0;
  min-height: 100vh;
  overflow-x: clip;
  color: var(--site-text);
  font-family: 'Inter Variable', 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
}

html[data-theme='light'] .site {
  --site-bg: #f4f6fb;
  --site-text: #0f172a;
  --site-muted: #475569;
  --site-faint: #64748b;
  --site-surface: rgba(15, 23, 42, 0.03);
  --site-border: rgba(15, 23, 42, 0.09);
  --site-border-strong: rgba(15, 23, 42, 0.18);
  --site-accent: #4f46e5;
  --site-accent-strong: #6366f1;
}

.site__glow {
  position: absolute;
  z-index: -2;
  border-radius: 50%;
  filter: blur(110px);
  pointer-events: none;
}

.site__glow--one {
  top: -260px;
  left: 50%;
  width: 900px;
  height: 560px;
  transform: translateX(-50%);
  background: radial-gradient(closest-side, rgba(99, 102, 241, 0.35), transparent);
}

.site__glow--two {
  top: 620px;
  right: -220px;
  width: 620px;
  height: 620px;
  background: radial-gradient(closest-side, rgba(6, 182, 212, 0.16), transparent);
}

html[data-theme='light'] .site__glow--one {
  background: radial-gradient(closest-side, rgba(99, 102, 241, 0.22), transparent);
}

.site__grid {
  position: absolute;
  z-index: -1;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(148, 163, 184, 0.06) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(148, 163, 184, 0.06) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(ellipse 90% 46% at 50% 0%, black 10%, transparent 72%);
  pointer-events: none;
}

html[data-theme='light'] .site__grid {
  background-image:
    linear-gradient(to right, rgba(15, 23, 42, 0.05) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(15, 23, 42, 0.05) 1px, transparent 1px);
}

/* Navigation ------------------------------------------------------------- */
.nav {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 14px 24px;
  border-bottom: 1px solid var(--site-border);
  background: color-mix(in srgb, var(--site-bg) 78%, transparent);
  backdrop-filter: blur(18px) saturate(140%);
}

.nav__brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--site-text);
  text-decoration: none;
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: linear-gradient(135deg, #6366f1, #06b6d4);
  color: #fff;
  box-shadow:
    0 8px 20px -8px rgba(99, 102, 241, 0.8),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.brand-mark--sm {
  width: 26px;
  height: 26px;
  border-radius: 7px;
}

.nav__name {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.nav__version {
  padding: 2px 7px;
  border: 1px solid var(--site-border);
  border-radius: 99px;
  color: var(--site-muted);
  font-size: 10px;
  font-weight: 600;
}

.nav__links {
  display: flex;
  align-items: center;
  gap: 26px;
}

.nav__links a {
  color: var(--site-muted);
  font-size: 12.5px;
  font-weight: 500;
  text-decoration: none;
  transition: color 0.16s ease;
}

.nav__links a:hover {
  color: var(--site-text);
}

.nav__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav__github {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--site-border);
  border-radius: 9px;
  background: var(--site-surface);
  color: var(--site-muted);
  transition:
    color 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease;
}

.nav__github:hover {
  border-color: var(--site-border-strong);
  background: var(--site-surface);
  color: var(--site-text);
}

/* Buttons ---------------------------------------------------------------- */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 40px;
  padding: 0 16px;
  border: 1px solid var(--site-border);
  border-radius: 10px;
  background: var(--site-surface);
  color: var(--site-text);
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-decoration: none;
  white-space: nowrap;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;
}

.btn:hover {
  border-color: var(--site-border-strong);
  transform: translateY(-1px);
}

.btn--primary {
  border-color: transparent;
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: #fff;
  box-shadow:
    0 14px 34px -14px rgba(99, 102, 241, 0.9),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.btn--primary:hover {
  border-color: transparent;
  background: linear-gradient(135deg, #7079f5, #5b52ee);
  box-shadow:
    0 18px 44px -14px rgba(99, 102, 241, 1),
    inset 0 1px 0 rgba(255, 255, 255, 0.24);
}

.btn--sm {
  height: 34px;
  padding: 0 12px;
  font-size: 11.5px;
  border-radius: 8px;
}

.btn--lg {
  height: 46px;
  padding: 0 20px;
  font-size: 13px;
  border-radius: 12px;
}

/* Hero ------------------------------------------------------------------- */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 1000px;
  margin: 0 auto;
  padding: clamp(52px, 8vw, 96px) 24px clamp(36px, 5vw, 64px);
  text-align: center;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 13px;
  border: 1px solid var(--site-border-strong);
  border-radius: 99px;
  background: var(--site-surface);
  color: var(--site-muted);
  font-size: 11px;
  font-weight: 550;
  letter-spacing: 0.01em;
}

.pill__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #34d399;
  box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.16);
}

.hero h1 {
  margin: 22px 0 0;
  max-width: 900px;
  color: var(--site-text);
  font-size: clamp(2.2rem, 4.2vw, 3.4rem);
  font-weight: 760;
  line-height: 1.06;
  letter-spacing: -0.04em;
}

.hero h1 em {
  display: block;
  background: linear-gradient(100deg, #a5b4fc, #67e8f9 46%, #a5b4fc 88%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-style: normal;
}

html[data-theme='light'] .hero h1 em {
  background: linear-gradient(100deg, #4f46e5, #0891b2 52%, #4f46e5 90%);
  -webkit-background-clip: text;
  background-clip: text;
}

.hero__lede {
  max-width: 660px;
  margin: 22px 0 0;
  color: var(--site-muted);
  font-size: clamp(0.9rem, 1.5vw, 1.02rem);
  line-height: 1.65;
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 30px;
}

.hero__points {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 22px;
  margin: 26px 0 0;
  padding: 0;
  list-style: none;
}

.hero__points li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--site-faint);
  font-size: 11.5px;
  font-weight: 500;
}

.hero__points svg {
  color: #34d399;
}

.hero__stats {
  display: flex;
  gap: 0;
  margin: 46px 0 0;
  border: 1px solid var(--site-border);
  border-radius: 16px;
  background: var(--site-surface);
  overflow: hidden;
  backdrop-filter: blur(10px);
}

.hero__stats > div {
  display: flex;
  min-width: 132px;
  flex-direction: column-reverse;
  gap: 2px;
  padding: 16px 26px;
}

.hero__stats > div + div {
  border-left: 1px solid var(--site-border);
}

.hero__stats dd {
  margin: 0;
  color: var(--site-text);
  font-size: 23px;
  font-weight: 720;
  letter-spacing: -0.03em;
  line-height: 1;
}

.hero__stats dt {
  color: var(--site-faint);
  font-size: 10px;
  font-weight: 550;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

/* Sections --------------------------------------------------------------- */
.section {
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: clamp(48px, 7vw, 86px) 24px;
  scroll-margin-top: 16px;
}

.section--studio {
  padding-top: clamp(36px, 4vw, 54px);
}

.section--studio-first {
  padding-top: clamp(18px, 2.6vw, 30px);
}

.section__head {
  max-width: 640px;
  margin-bottom: 26px;
}

.section__head--studio {
  max-width: 720px;
  margin: clamp(24px, 3.4vw, 38px) 0 0;
}

.section__head--center {
  margin-right: auto;
  margin-left: auto;
  text-align: center;
}

.eyebrow {
  color: var(--site-accent);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.section__head h2,
.dev__copy h2 {
  margin: 9px 0 0;
  color: var(--site-text);
  font-size: clamp(1.6rem, 3.4vw, 2.3rem);
  font-weight: 730;
  line-height: 1.12;
  letter-spacing: -0.035em;
}

.section__head p,
.dev__copy > p {
  margin: 12px 0 0;
  color: var(--site-muted);
  font-size: 13px;
  line-height: 1.65;
}

/* Features --------------------------------------------------------------- */
.features {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 30px;
}

.feature {
  position: relative;
  padding: 20px 20px;
  border: 1px solid var(--site-border);
  border-radius: 16px;
  background:
    linear-gradient(180deg, rgba(148, 163, 184, 0.055), transparent 68%),
    var(--site-surface);
  overflow: hidden;
  transition:
    border-color 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.feature__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
}

.feature::after {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  background: radial-gradient(360px circle at 20% 0%, rgba(99, 102, 241, 0.14), transparent 62%);
  opacity: 0;
  transition: opacity 0.25s ease;
  pointer-events: none;
}

.feature:hover {
  border-color: var(--site-border-strong);
  transform: translateY(-2px);
  box-shadow: 0 22px 60px -30px rgba(2, 6, 23, 0.9);
}

.feature:hover::after {
  opacity: 1;
}

.feature__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 1px solid color-mix(in srgb, var(--site-accent) 26%, transparent);
  border-radius: 11px;
  background: color-mix(in srgb, var(--site-accent) 12%, transparent);
  color: var(--site-accent);
}

.feature h3 {
  margin: 12px 0 0;
  color: var(--site-text);
  font-size: 14.5px;
  font-weight: 650;
  letter-spacing: -0.015em;
}

.feature p {
  margin: 6px 0 0;
  color: var(--site-muted);
  font-size: 12px;
  line-height: 1.6;
}

/* Developers ------------------------------------------------------------- */
.section--developers {
  padding-top: clamp(28px, 4vw, 46px);
}

.dev {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  align-items: center;
  gap: clamp(28px, 4vw, 56px);
  padding: clamp(26px, 4vw, 46px);
  border: 1px solid var(--site-border);
  border-radius: 24px;
  background:
    radial-gradient(720px circle at 100% 0%, rgba(99, 102, 241, 0.13), transparent 58%),
    var(--site-surface);
  overflow: hidden;
}

.dev__copy h2 {
  margin-top: 10px;
}

.dev code {
  padding: 1px 5px;
  border: 1px solid var(--site-border);
  border-radius: 5px;
  background: color-mix(in srgb, var(--site-accent) 8%, transparent);
  color: var(--site-accent);
  font-family: 'JetBrains Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 0.88em;
}

.dev__list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
}

.dev__list li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: var(--site-muted);
  font-size: 12px;
  line-height: 1.5;
}

.dev__list svg {
  flex: 0 0 auto;
  margin-top: 2px;
  color: #34d399;
}

.dev__links {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 26px;
}

.dev__code {
  border: 1px solid var(--site-border-strong);
  border-radius: 16px;
  background: #070b15;
  box-shadow:
    0 30px 80px -34px rgba(2, 6, 23, 0.95),
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
  overflow: hidden;
}

.code__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(148, 163, 184, 0.05);
}

.code__dots {
  display: inline-flex;
  gap: 5px;
}

.code__dots i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.3);
}

.code__dots i:first-child {
  background: #f87171;
  opacity: 0.75;
}

.code__dots i:nth-child(2) {
  background: #fbbf24;
  opacity: 0.75;
}

.code__dots i:nth-child(3) {
  background: #34d399;
  opacity: 0.75;
}

.code__name {
  color: #94a3b8;
  font-family: 'JetBrains Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 10.5px;
}

.code__copy {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 25px;
  margin-left: auto;
  padding: 0 9px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 6px;
  background: rgba(148, 163, 184, 0.08);
  color: #cbd5e1;
  font-size: 10px;
  font-weight: 600;
  transition:
    background 0.16s ease,
    color 0.16s ease;
}

.code__copy:hover {
  background: rgba(148, 163, 184, 0.16);
  color: #f8fafc;
}

.dev__code pre {
  max-height: 430px;
  margin: 0;
  padding: 18px;
  overflow: auto;
  color: #c7d2fe;
  font-family: 'JetBrains Mono', 'Cascadia Code', Consolas, 'Liberation Mono', monospace;
  font-size: 11.2px;
  line-height: 1.7;
  tab-size: 2;
  white-space: pre;
}

.perks {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
}

.perk {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 15px;
  border: 1px solid var(--site-border);
  border-radius: 13px;
  background: var(--site-surface);
}

.perk > svg {
  flex: 0 0 auto;
  margin-top: 1px;
  color: var(--site-accent);
}

.perk div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.perk strong {
  color: var(--site-text);
  font-size: 12px;
  font-weight: 620;
}

.perk span {
  color: var(--site-faint);
  font-size: 10.5px;
  line-height: 1.45;
}

/* Footer ----------------------------------------------------------------- */
.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 28px 24px 40px;
  border-top: 1px solid var(--site-border);
  color: var(--site-faint);
  font-size: 11px;
}

.footer__brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: var(--site-muted);
  font-weight: 550;
}

.footer p {
  margin: 0;
}

.footer__links {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.footer a {
  color: var(--site-muted);
  font-weight: 550;
  text-decoration: none;
}

.footer a:hover {
  color: var(--site-text);
}

/* Responsive ------------------------------------------------------------- */
@media (max-width: 1024px) {
  .features,
  .perks {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dev {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 860px) {
  .nav__links {
    display: none;
  }

  .footer {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }
}

@media (max-width: 640px) {
  .nav {
    padding: 11px 16px;
  }

  .nav__version {
    display: none;
  }

  .nav__github {
    display: none;
  }

  .section {
    padding-right: 16px;
    padding-left: 16px;
  }

  .hero {
    padding-right: 16px;
    padding-left: 16px;
  }

  .hero__actions {
    width: 100%;
    flex-direction: column;
  }

  .hero__actions .btn {
    width: 100%;
  }

  .hero__stats {
    width: 100%;
  }

  .hero__stats > div {
    min-width: 0;
    flex: 1;
    padding: 13px 10px;
  }

  .features,
  .perks {
    grid-template-columns: minmax(0, 1fr);
  }

  .dev {
    padding: 22px 16px;
    border-radius: 18px;
  }

  .dev__code pre {
    font-size: 10.4px;
  }

  .footer {
    padding-right: 16px;
    padding-left: 16px;
  }
}
</style>
