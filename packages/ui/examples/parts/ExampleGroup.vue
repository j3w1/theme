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

.example-group > small {
  display: block;
  margin-bottom: var(--v5-size-space-6);
  font-size: var(--v5-type-font-caption);
  line-height: 16px;
  color: var(--color-v5-subtle);
}
</style>
