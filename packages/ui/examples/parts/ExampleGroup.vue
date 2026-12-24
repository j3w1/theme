<script setup lang="ts">
/* A short caption above one part of an example, as v1.38's Examples sections draw it. */
defineProps<{ caption: string }>();
</script>

<template>
  <div class="example-group">
    <small>{{ caption }}</small>
    <slot />
  </div>
</template>

<style scoped>
.example-group {
  min-width: 0;
}

/* v1.38's caption is inline text: it sits on a line of the page's text (1.6), and its margin adds nothing. */
.example-group > small {
  display: block;
  font-size: var(--v5-type-font-caption);
  line-height: calc(var(--v5-type-font-panel) * 1.6);
  color: var(--color-v5-subtle);
}
</style>
