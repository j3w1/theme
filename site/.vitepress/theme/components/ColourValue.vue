<script setup lang="ts">
/* A colour's value beside a dot in that colour. */
defineProps<{ value: string }>();
</script>

<template>
  <code class="docs-colour-value"><i :style="{ background: value }" />{{ value }}</code>
</template>

<style scoped>
.docs-colour-value {
  white-space: nowrap;
}

.docs-colour-value > i {
  display: inline-block;
  width: 0.78em;
  height: 0.78em;
  margin-inline-end: 0.45em;
  border-radius: 2px;
}
</style>
