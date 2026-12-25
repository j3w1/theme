<script setup lang="ts">
import { J3SkipLink } from "@j3w1/ui";
</script>

<template>
  <div class="skip-landmarks">
    <div class="skip-links" inert aria-hidden="true">
      <span class="docs-state-render docs-state-render--focus">
        <J3SkipLink href="#main" label="Skip to main content" tabindex="-1" />
      </span>
      <span class="docs-state-render docs-state-render--focus">
        <J3SkipLink href="#examples" label="Skip to navigation" tabindex="-1" />
      </span>
    </div>
    <div class="landmark-map" aria-hidden="true">
      <span>header · banner</span>
      <span>nav · navigation</span>
      <span class="landmark-main">main · #main</span>
      <span>footer · contentinfo</span>
    </div>
    <small>Both links revealed for comparison. On a page they stay hidden until Tab, in DOM order before the banner.</small>
  </div>
</template>

<style scoped>
small {
  line-height: calc(1.230769rem * 0.8125);
  color: var(--color-v5-text);
}

.skip-landmarks {
  display: grid;
  gap: var(--v5-size-space-8);
  max-width: 560px;
}

.skip-links {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--v5-size-space-8);
  padding: var(--v5-size-space-4);
}

.landmark-map {
  display: grid;
  gap: var(--v5-size-space-4);
}

.landmark-map > span {
  padding: var(--v5-size-space-2) var(--v5-size-space-8);
  border: 1px solid var(--color-v5-line);
  color: var(--color-v5-muted);
  font-size: var(--v5-type-font-caption);
}

.landmark-map > .landmark-main {
  min-height: 40px;
  color: var(--color-v5-heading);
}
</style>
