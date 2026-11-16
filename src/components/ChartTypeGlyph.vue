<script setup lang="ts">
withDefaults(
  defineProps<{
    name: string;
    size?: number;
  }>(),
  { size: 22 },
);
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'bar'">
      <rect x="3.5" y="12" width="4.2" height="8.5" rx="1.1" fill="currentColor" stroke="none" />
      <rect x="9.9" y="6.5" width="4.2" height="14" rx="1.1" fill="currentColor" stroke="none" opacity="0.78" />
      <rect x="16.3" y="9.5" width="4.2" height="11" rx="1.1" fill="currentColor" stroke="none" opacity="0.55" />
    </template>

    <template v-else-if="name === 'stacked'">
      <rect x="3.5" y="12.5" width="4.2" height="8" rx="1" fill="currentColor" stroke="none" />
      <rect x="3.5" y="6.5" width="4.2" height="4.4" rx="1" fill="currentColor" stroke="none" opacity="0.55" />
      <rect x="9.9" y="13.5" width="4.2" height="7" rx="1" fill="currentColor" stroke="none" opacity="0.78" />
      <rect x="9.9" y="7.5" width="4.2" height="4.4" rx="1" fill="currentColor" stroke="none" opacity="0.45" />
      <rect x="16.3" y="10.5" width="4.2" height="10" rx="1" fill="currentColor" stroke="none" opacity="0.68" />
      <rect x="16.3" y="4.5" width="4.2" height="4.4" rx="1" fill="currentColor" stroke="none" opacity="0.38" />
    </template>

    <template v-else-if="name === 'mixed'">
      <rect x="3.5" y="14" width="3.8" height="6.5" rx="1" fill="currentColor" stroke="none" opacity="0.55" />
      <rect x="9.4" y="10.5" width="3.8" height="10" rx="1" fill="currentColor" stroke="none" opacity="0.38" />
      <rect x="15.3" y="12.5" width="3.8" height="8" rx="1" fill="currentColor" stroke="none" opacity="0.5" />
      <path d="M5.4 11.3 9.8 7.6l4.6 1.9 5-4.2" />
      <circle cx="9.8" cy="7.6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="14.4" cy="9.5" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="19.4" cy="5.3" r="1.15" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="name === 'line'">
      <path d="M3.5 17.2 8.5 11l4.4 3.1L20.5 5.5" />
      <path d="M3.5 20.5h17" opacity="0.35" />
      <circle cx="8.5" cy="11" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12.9" cy="14.1" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="20.5" cy="5.5" r="1.3" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="name === 'doughnut'">
      <circle cx="12" cy="12" r="8.5" opacity="0.3" />
      <path d="M12 3.5a8.5 8.5 0 0 1 8.2 10.8" stroke-width="4.2" />
      <path d="M18 17.8A8.5 8.5 0 0 1 4.2 15.4" stroke-width="4.2" opacity="0.45" />
    </template>

    <template v-else-if="name === 'pie'">
      <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12Z" fill="currentColor" stroke="none" opacity="0.85" />
      <path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5H12Z" fill="currentColor" stroke="none" opacity="0.38" />
    </template>

    <template v-else-if="name === 'polar'">
      <circle cx="12" cy="12" r="8.5" opacity="0.4" />
      <path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6 6 18" opacity="0.45" />
      <path d="M12 12 18.2 5.8a8.5 8.5 0 0 1 2.3 5.1Z" fill="currentColor" stroke="none" opacity="0.8" />
    </template>

    <template v-else-if="name === 'radar'">
      <path d="m12 3.2 8 5.8-3 9.4H7l-3-9.4Z" />
      <path d="m12 7.7 4.1 3-1.6 4.8H9.5L7.9 10.7Z" opacity="0.45" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="name === 'bubble'">
      <circle cx="8" cy="15" r="4" fill="currentColor" stroke="none" opacity="0.38" />
      <circle cx="16.5" cy="8" r="5.2" fill="currentColor" stroke="none" opacity="0.22" />
      <circle cx="17" cy="16.5" r="2.3" fill="currentColor" stroke="none" opacity="0.82" />
    </template>

    <template v-else-if="name === 'scatter'">
      <circle cx="6" cy="17" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="10" cy="9" r="1.8" fill="currentColor" stroke="none" opacity="0.55" />
      <circle cx="14" cy="15" r="1.8" fill="currentColor" stroke="none" opacity="0.8" />
      <circle cx="18" cy="6.5" r="1.8" fill="currentColor" stroke="none" opacity="0.4" />
      <circle cx="19" cy="18" r="1.8" fill="currentColor" stroke="none" opacity="0.65" />
      <path d="M4 20.5h16" opacity="0.3" />
    </template>

    <template v-else>
      <rect x="4" y="4" width="16" height="16" rx="3" />
    </template>
  </svg>
</template>
