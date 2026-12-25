<script setup lang="ts">
import { J3SkipLink } from "@j3w1/ui";
</script>

<template>
  <!-- In an app it comes first in the page, before the app bar. Here it shows at the top right of this box. -->
  <div class="box">
    <J3SkipLink class="link" href="#usage" label="Skip to content" />
    <p>Shown focused above (24 px, dark red fill, one solid 1 px ring). Hidden until keyboard focus — press Tab to see it.</p>
  </div>
</template>

<style scoped>
.box {
  position: relative;
  max-width: 560px;
  padding: 40px var(--v5-size-space-12) var(--v5-size-space-8);
  border: 1px solid var(--color-v5-line);
}

.link {
  inset: var(--v5-size-space-8) var(--v5-size-space-12) auto auto;
}

p {
  margin: 0;
  line-height: calc(20 / 13);
}
</style>
