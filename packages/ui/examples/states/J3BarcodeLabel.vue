<script setup lang="ts">
import { J3BarcodeLabel } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle :min="300" fill>
    <div class="docs-state-unit">
      <small>Product barcode · Chinese category</small>
      <div class="docs-state-render">
        <J3BarcodeLabel kind="barcode" code="NP00012345A" name="Taza de cerámica roja 350 ml" category="陶瓷杯" language="zh" data-j3-component="J3BarcodeLabel" data-j3-state="barcodeZh" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Product barcode · Spanish</small>
      <div class="docs-state-render">
        <J3BarcodeLabel kind="barcode" code="NP00012345A" name="Taza de cerámica roja 350 ml" category="Tazas" language="es" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Carton mark (base code)</small>
      <div class="docs-state-render">
        <J3BarcodeLabel kind="mark" code="NP00012345" name="Taza de cerámica roja 350 ml" category="陶瓷杯" language="es" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Pattern mismatch · restricted to digits</small>
      <div class="docs-state-render">
        <J3BarcodeLabel kind="barcode" code="NP123" pattern="[0-9]+" name="Taza" language="es" />
      </div>
    </div>
  </StateGrid>
</template>
