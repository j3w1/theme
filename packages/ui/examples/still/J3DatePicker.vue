<script setup lang="ts">
import { J3DatePicker } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--date docs-stage--flush docs-stage--desktop">
    <J3DatePicker label="Release date" model-value="2026-12-12" />
  </Stage>
</template>
