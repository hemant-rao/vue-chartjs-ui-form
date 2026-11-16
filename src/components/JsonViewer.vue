<script setup lang="ts">
import { computed } from 'vue';
import { escapeHtml, highlightJsonTokens } from '../lib/utils';

const props = defineProps<{ value: unknown }>();

const serialized = computed(() => {
  try {
    const output = JSON.stringify(props.value, null, 2);
    return output ?? 'null';
  } catch {
    return '// Unable to serialize this configuration.';
  }
});

const tokens = computed(() => {
  try {
    return highlightJsonTokens(JSON.parse(serialized.value));
  } catch {
    return [{ text: escapeHtml(serialized.value), className: '' }];
  }
});
</script>

<template>
  <pre class="json-viewer" aria-label="JSON configuration" data-testid="json-viewer">
    <code>
      <span
        v-for="(token, i) in tokens"
        :key="i"
        :class="token.className"
        aria-hidden="true"
      >{{ token.text }}</span>
    </code>
  </pre>
</template>

<style scoped>
.json-viewer {
  min-height: 220px;
  max-height: 560px;
  margin: 0;
  padding: 16px 18px;
  overflow: auto;
  border: 1px solid var(--cs-border);
  border-radius: var(--cs-radius-md);
  background:
    linear-gradient(var(--cs-surface-2), var(--cs-surface-2)) padding-box,
    var(--cs-surface);
  color: var(--cs-text-secondary);
  font-family: var(--cs-mono);
  font-size: 11.5px;
  line-height: 1.65;
  tab-size: 2;
  white-space: pre;
}

.json-viewer :deep(.cs-json-key) {
  color: var(--cs-accent-strong);
}

.json-viewer :deep(.cs-json-string) {
  color: var(--cs-success);
}

.json-viewer :deep(.cs-json-number) {
  color: #d97706;
}

.json-viewer :deep(.cs-json-boolean) {
  color: #db2777;
}

.json-viewer :deep(.cs-json-null) {
  color: var(--cs-faint);
  font-style: italic;
}

.cs-root[data-theme='dark'] .json-viewer :deep(.cs-json-number) {
  color: #fbbf24;
}

.cs-root[data-theme='dark'] .json-viewer :deep(.cs-json-boolean) {
  color: #f472b6;
}

@media (max-width: 640px) {
  .json-viewer {
    max-height: 420px;
    font-size: 10.5px;
  }
}
</style>
