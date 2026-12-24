<script setup lang="ts">
/* A short caption above one part of an example, as v1.38's Examples sections draw it. */
defineProps<{ caption: string }>();
</script>

<template>
  <div class="example-group">
    <div class="caption"><small>{{ caption }}</small></div>
    <slot />
  </div>
</template>

<style scoped>
.example-group {
  min-width: 0;
}

/* v1.38's caption is inline text of 11 / 16 px: it sits on the baseline of a 13 px line of the page's text (1.6). */
.caption {
  font-size: var(--v5-type-font-panel);
  line-height: 1.6;
}

.caption > small {
  font-size: var(--v5-type-font-caption);
  line-height: calc(1.230769rem * 0.8125);
  color: var(--color-v5-subtle);
}
</style>
