<script setup lang="ts">
import { J3ConfirmDialog } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-confirm-still">
    <J3ConfirmDialog open title="Publish v5.0.0?" message="Create a simulated release." confirm="Publish" />
    <J3ConfirmDialog open danger title="Delete draft?" message="Remove this local draft." confirm="Delete" />
  </Stage>
</template>

<style>
.docs-confirm-still {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 295px), 1fr));
}
</style>
