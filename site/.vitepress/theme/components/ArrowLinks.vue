<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";
import { vTrimIcons } from "../trim-icons";

/* A row of links to other pages, each with an arrow. In a plain row the arrow alone marks the link, with no line under it. */
defineProps<{ links: readonly { label: string; href: string }[]; plain?: boolean }>();
</script>

<template>
  <div :class="['docs-arrow-links', { 'docs-arrow-links--plain': plain }]">
    <a v-for="link in links" :key="link.href + link.label" v-trim-icons :href="link.href" class="j3-prose-link">
      <span><span :class="{ 'j3-prose-ink': !plain }">{{ link.label }}</span></span><J3Icon name="arrow" class="docs-arrow" />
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
  /* As in v1.38 only the inline text is padded. Its underline is set against that text, not against the line. */
  padding-block: 0;
}

.docs-arrow-links--plain {
  font-size: 0.75rem;
  line-height: 1.6;
}

.docs-arrow-links--plain > a {
  color: var(--color-v5-bright);
}

.docs-arrow-links--plain > a:hover {
  color: var(--color-v5-heading);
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

/* v1.38 moves the links of a row closer on every touch screen. */
@media (pointer: coarse) {
  .docs-arrow-links {
    gap: var(--v5-size-space-8);
  }
}

@media (prefers-reduced-motion: reduce) {
  .docs-arrow {
    transition: none;
  }
}
</style>
