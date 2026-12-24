<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3ToggleButton } from "@j3w1/ui";

const checked = ref(false);
</script>

<template>
  <J3Cluster>
    <J3ToggleButton
      v-model="checked"
      label="Check"
      variant="danger"
      disabled
      data-j3-component="J3ToggleButton"
      data-j3-state="disabled"
    />
  </J3Cluster>
</template>
