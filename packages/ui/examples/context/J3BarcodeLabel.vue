<script setup lang="ts">
import { J3BarcodeLabel } from "@j3w1/ui";
</script>

<template>
  <div class="labels">
    <J3BarcodeLabel kind="barcode" code="NP00012345A" name="Taza de cerámica roja 350 ml" category="陶瓷杯" language="zh" />
    <J3BarcodeLabel kind="mark" code="NP00012345" name="Taza de cerámica roja 350 ml" category="陶瓷杯" language="es" />
  </div>
</template>

<style scoped>
.labels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: var(--v5-size-space-16);
  align-items: start;
}
</style>
