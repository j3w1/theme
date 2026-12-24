<script setup lang="ts">
import { J3TimePicker } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--beside">
    <J3TimePicker label="End time" model-value="09:30" :minute-step="30" />
  </Stage>
</template>
