<script setup lang="ts">
import { J3DateRangePicker } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--panel docs-stage--date-range docs-stage--flush docs-stage--desktop">
    <J3DateRangePicker label="Reporting period" :model-value="{ start: '2026-12-10', end: '2026-12-16' }" />
  </Stage>
</template>
