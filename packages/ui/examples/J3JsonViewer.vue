<script setup lang="ts">
import { J3JsonViewer } from "@j3w1/ui";

const manifest = {
  name: "@j3w1/ui",
  components: 153,
  tokens: { canvas: "#000000", accent: "#f73f35" },
};
</script>

<template>
  <J3JsonViewer
    class="tree"
    label="order"
    :value="manifest"
    :expand-depth="2"
    selectable
  />
</template>

<style scoped>
.tree {
  width: 100%;
}
</style>
