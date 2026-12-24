<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";

/* A row of links to other pages, each with an arrow. */
defineProps<{ links: readonly { label: string; href: string }[] }>();
</script>

<template>
  <div class="docs-arrow-links">
    <a v-for="link in links" :key="link.href + link.label" :href="link.href" class="j3-prose-link">
      <span class="j3-prose-ink">{{ link.label }}</span><J3Icon name="arrow" class="docs-arrow" />
    </a>
  </div>
</template>

<style scoped>
.docs-arrow-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-12) var(--v5-size-space-16);
  font: 400 var(--v5-type-font-ui) / 1.5 var(--v5-type-mono);
}

.docs-arrow-links > a {
  display: inline-flex;
  align-items: center;
  gap: var(--v5-size-link-icon-gap);
  /* The kit pads a link for its reach. The row stays one line high. */
  margin-block: -0.4em;
}

.docs-arrow {
  flex: none;
  width: 1em;
  height: 1em;
  transition: transform var(--v5-motion-motion-fast);
}

a:hover > .docs-arrow {
  transform: translateX(2px);
}

@media (max-width: 760px) {
  .docs-arrow-links {
    row-gap: var(--v5-size-space-8);
  }
}

@media (prefers-reduced-motion: reduce) {
  .docs-arrow {
    transition: none;
  }
}
</style>
