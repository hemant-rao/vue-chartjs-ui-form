<script setup lang="ts">
import { AlertTriangle, Check, Layers } from '@lucide/vue';
import {
  COMBINATION_SERIES,
  ECOSYSTEM_PLUGIN_TYPES,
  INCOMPATIBLE_COMBINATION_TYPES,
  type CombinationAxisMode,
} from '../lib/combinations';

defineProps<{
  axisMode: CombinationAxisMode;
  datasetCount: number;
}>();
</script>

<template>
  <section class="combo-guide" data-testid="combination-guide">
    <header class="combo-guide__head">
      <span class="combo-guide__icon"><Layers :size="16" /></span>
      <div class="combo-guide__intro">
        <h4>Mix six series on one canvas</h4>
        <p>
          Bar, line, area, stepped line, scatter and bubble can share one chart.
          This chart has {{ datasetCount }} dataset{{ datasetCount === 1 ? '' : 's' }}.
        </p>
      </div>
      <span class="cs-badge">{{ COMBINATION_SERIES.length }} compatible</span>
    </header>

    <div class="combo-guide__axis" :class="`is-${axisMode}`">
      <span class="combo-guide__dot" />
      <strong>{{ axisMode === 'linear' ? 'Number X axis' : 'Category X axis' }}</strong>
      <span v-if="axisMode === 'linear'">
        This chart has a scatter or bubble series, so every point uses x and y values.
        Your labels are saved for later.
      </span>
      <span v-else>
        Bars, lines, areas and steps line up with your labels. If you add a scatter or
        bubble series, the studio switches every series to a shared number axis.
      </span>
    </div>

    <div class="combo-guide__types">
      <article v-for="series in COMBINATION_SERIES" :key="series.id" class="combo-type">
        <span class="combo-type__name">{{ series.label }}</span>
        <span class="combo-type__desc">{{ series.description }}</span>
      </article>
    </div>

    <div class="combo-guide__matrix-wrap">
      <div class="combo-guide__matrix-head">
        <h5>Compatibility matrix</h5>
        <p>All rows work with all columns. Each series can use its own Y axis.</p>
      </div>
      <div class="combo-guide__matrix-scroll">
        <table class="combo-guide__matrix">
          <thead>
            <tr>
              <th scope="col">Base / Add</th>
              <th v-for="series in COMBINATION_SERIES" :key="series.id" scope="col">
                {{ series.shortLabel }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in COMBINATION_SERIES" :key="row.id">
              <th scope="row">{{ row.shortLabel }}</th>
              <td v-for="column in COMBINATION_SERIES" :key="column.id">
                <Check :size="12" aria-hidden="true" />
                <span class="sr-only">{{ row.label }} with {{ column.label }} is compatible</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="combo-guide__blocked">
      <h5><AlertTriangle :size="13" /> Cannot mix with these</h5>
      <ul>
        <li v-for="item in INCOMPATIBLE_COMBINATION_TYPES" :key="item.id">
          <strong>{{ item.label }}</strong>
          <span>{{ item.reason }}</span>
        </li>
      </ul>
      <p class="combo-guide__note">
        Chart.js core has nine chart types. Area and stepped line are line variants.
        Other chart types (100+) come from plugins. Load the plugin package and register
        it with <code>Chart.register(...)</code> before use. They are left out of the
        picker on purpose, so a missing plugin cannot break the chart.
      </p>
    </div>

    <div class="combo-guide__ecosystem">
      <h5>Other chart types (100+)</h5>
      <p>
        Examples: {{ ECOSYSTEM_PLUGIN_TYPES.map((p) => p.label).join(', ') }}.
        Install each plugin package and register its controller with
        <code>Chart.register(...)</code> before use.
      </p>
    </div>
  </section>
</template>

<style scoped>
.combo-guide {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 13px;
  border: 1px solid var(--cs-border);
  border-radius: var(--cs-radius-md);
  background:
    radial-gradient(circle at 100% 0%, var(--cs-accent-soft), transparent 42%),
    var(--cs-surface-2);
}

.combo-guide__head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.combo-guide__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface);
  color: var(--cs-accent);
  box-shadow: var(--cs-shadow-sm);
}

.combo-guide__intro {
  min-width: 0;
  flex: 1;
}

.combo-guide__intro h4 {
  margin: 0;
  font-size: 12.5px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.combo-guide__intro p {
  margin: 2px 0 0;
  color: var(--cs-muted);
  font-size: 10.5px;
  line-height: 1.45;
}

.combo-guide__axis {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
  padding: 8px 10px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface);
  color: var(--cs-muted);
  font-size: 10.5px;
  line-height: 1.5;
}

.combo-guide__axis strong {
  color: var(--cs-text);
  font-size: 10.5px;
}

.combo-guide__axis code {
  padding: 0 4px;
  border-radius: 4px;
  background: var(--cs-surface-3);
  font-family: var(--cs-mono);
  font-size: 9.5px;
}

.combo-guide__dot {
  width: 6px;
  height: 6px;
  flex: 0 0 6px;
  border-radius: 50%;
  background: var(--cs-accent);
}

.combo-guide__axis.is-linear .combo-guide__dot {
  background: var(--cs-warning, #f59e0b);
}

.combo-guide__types {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 6px;
}

.combo-type {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 7px 9px;
  border: 1px solid var(--cs-border);
  border-radius: 8px;
  background: var(--cs-surface);
}

.combo-type__name {
  color: var(--cs-text);
  font-size: 10.5px;
  font-weight: 650;
}

.combo-type__desc {
  color: var(--cs-faint);
  font-size: 9.5px;
  line-height: 1.4;
}

.combo-guide__matrix-wrap {
  padding: 10px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface);
}

.combo-guide__matrix-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px 12px;
  margin-bottom: 7px;
}

.combo-guide__matrix-head h5,
.combo-guide__blocked h5 {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 0;
  color: var(--cs-text);
  font-size: 10.5px;
  font-weight: 650;
}

.combo-guide__matrix-head p {
  margin: 0;
  color: var(--cs-faint);
  font-size: 9.5px;
}

.combo-guide__matrix-scroll {
  overflow-x: auto;
}

.combo-guide__matrix {
  width: 100%;
  border-collapse: collapse;
  font-size: 9.5px;
  text-align: center;
}

.combo-guide__matrix th,
.combo-guide__matrix td {
  padding: 4px 5px;
  border: 1px solid var(--cs-border);
}

.combo-guide__matrix thead th {
  color: var(--cs-faint);
  font-weight: 600;
  white-space: nowrap;
}

.combo-guide__matrix tbody th {
  color: var(--cs-muted);
  font-weight: 600;
  text-align: right;
  white-space: nowrap;
}

.combo-guide__matrix td {
  color: var(--cs-success, #10b981);
  background: var(--cs-surface-2);
}

.combo-guide__blocked {
  padding: 10px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface);
}

.combo-guide__blocked h5 {
  color: var(--cs-warning, #b45309);
}

.combo-guide__blocked ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 4px 14px;
  margin: 7px 0 0;
  padding: 0;
  list-style: none;
}

.combo-guide__blocked li {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  color: var(--cs-faint);
  font-size: 9.5px;
  line-height: 1.4;
}

.combo-guide__blocked li strong {
  color: var(--cs-text-secondary);
  font-size: 10px;
}

.combo-guide__ecosystem {
  padding: 10px;
  border: 1px solid var(--cs-border);
  border-radius: 9px;
  background: var(--cs-surface);
}

.combo-guide__ecosystem h5 {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 0;
  color: var(--cs-text-secondary);
  font-size: 10.5px;
  font-weight: 650;
}

.combo-guide__ecosystem p {
  margin: 0 0 7px;
  color: var(--cs-faint);
  font-size: 9.5px;
  line-height: 1.5;
}

.combo-guide__ecosystem p code {
  padding: 0 4px;
  border-radius: 4px;
  background: var(--cs-surface-3);
  font-family: var(--cs-mono);
  font-size: 9.5px;
}

.combo-guide__ecosystem ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 4px 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.combo-guide__ecosystem li {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  color: var(--cs-faint);
  font-size: 9.5px;
  line-height: 1.4;
}

.combo-guide__ecosystem li strong {
  color: var(--cs-text-secondary);
  font-size: 10px;
}

.combo-guide__note {
  margin: 9px 0 0;
  padding-top: 8px;
  border-top: 1px dashed var(--cs-border);
  color: var(--cs-faint);
  font-size: 9.5px;
  line-height: 1.5;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 560px) {
  .combo-guide__types {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  }
}
</style>
