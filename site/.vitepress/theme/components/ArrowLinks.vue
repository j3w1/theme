<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";

/* A row of links to other pages, each with an arrow. */
defineProps<{ links: readonly { label: string; href: string }[] }>();

// v1.38 trims the empty sides of a link's arrow: its box becomes the drawing plus half its line, set against the text.
const trimArrow = (link: unknown) => {
  const svg = link instanceof Element ? link.querySelector("svg") : null;
  const box = svg?.getBBox();
  if (!svg || !box?.width || !box.height) return;
  const pad = parseFloat(getComputedStyle(svg).strokeWidth) / 2;
  svg.setAttribute("viewBox", `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`);
  svg.setAttribute("preserveAspectRatio", "xMinYMid meet");
};
</script>

<template>
  <div class="docs-arrow-links">
    <a v-for="link in links" :key="link.href + link.label" :ref="trimArrow" :href="link.href" class="j3-prose-link">
      <span class="j3-prose-ink docs-arrow-label">{{ link.label }}</span><J3Icon name="arrow" class="docs-arrow" />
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
  margin-block: -0.2em;
}

/* One padding is enough: a second one moves the underline a pixel off v1.38's. */
.docs-arrow-links > a > .docs-arrow-label {
  padding-block: 0;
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
