<!-- The text size and gaps of v1.38's usage box, for pages whose Examples or States repeat the usage sample. -->
<template>
  <div class="docs-usage-box"><slot /></div>
</template>

<style>
.docs-usage-box {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-8);
  min-width: 0;
  font-size: var(--v5-type-font-panel);
  line-height: calc(1.384615rem * 0.8125);
}
</style>
