<script setup lang="ts">
import { J3BarcodeLabel, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="16" align="start">
    <J3BarcodeLabel
      kind="barcode"
      code="NP00012345A"
      name="Taza de cerámica roja 350 ml"
      category="陶瓷杯"
      language="zh"
    />
    <J3BarcodeLabel
      kind="mark"
      code="NP00012345"
      name="Taza de cerámica roja 350 ml"
      category="陶瓷杯"
      language="es"
    />
  </J3Cluster>
</template>
