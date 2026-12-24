<!-- Draws the section's box itself, so that a second heading and its sample stand outside it, as in v1.38. -->
<template>
  <div class="docs-case-box"><slot /></div>
</template>

<style>
.docs-case:has(> .docs-case-box) {
  padding: 0;
  border: 0;
}

.docs-case-box {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  min-width: 0;
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-primary);
}
</style>
