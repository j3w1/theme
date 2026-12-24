<script setup lang="ts">
import { J3Cluster, J3Icon, J3Link } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="16">
    <span class="with-icon"><J3Icon name="file" :size="12" /><J3Link href="#main" label="Read the changelog" /></span>
    <J3Link href="https://github.com/j3w1/theme/releases" label="GitHub releases" external />
  </J3Cluster>
</template>

<style scoped>
/* The icon stands beside the link, so the underline stops at the text. */
.with-icon {
  display: inline-flex;
  align-items: center;
  gap: var(--v5-size-link-icon-gap);
  color: var(--color-v5-link);
  font-size: var(--v5-type-font-ui);
}
</style>
