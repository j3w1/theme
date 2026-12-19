<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Tooltip } from "@j3w1/ui";

const copied = ref(false);
function copy() {
  copied.value = true;
  setTimeout(() => (copied.value = false), 1500);
}
</script>

<template>
  <p>
    <J3Tooltip text="Reload keeps the current layout" shortcut="R">
      <J3Button>Reload</J3Button>
    </J3Tooltip>
    <J3Tooltip :text="copied ? 'Copied' : 'Copy the SHA-256 digest'" :open="copied">
      <J3Button @click="copy">Copy digest</J3Button>
    </J3Tooltip>
  </p>
</template>
