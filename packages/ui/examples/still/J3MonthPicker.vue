<script setup lang="ts">
import { J3MonthPicker } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--date docs-stage--flush docs-stage--desktop">
    <J3MonthPicker label="Billing months" :model-value="['2026-10', '2026-11', '2026-12']" />
  </Stage>
</template>
