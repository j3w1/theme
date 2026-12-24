<script setup lang="ts">
import { ref } from "vue";
import { J3JsonViewer, type J3JsonSelectPayload } from "@j3w1/ui";

const manifest = {
  name: "@j3w1/ui",
  components: 153,
  tokens: { canvas: "#000000", accent: "#f73f35" },
};
const selected = ref<J3JsonSelectPayload | null>(null);
</script>

<template>
  <J3JsonViewer
    class="tree"
    label="order"
    :value="manifest"
    :expand-depth="2"
    selectable
    @select="(payload) => { selected = payload; }"
  />
</template>

<style scoped>
.tree {
  width: 100%;
}
</style>
