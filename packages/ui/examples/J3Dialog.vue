<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Dialog } from "@j3w1/ui";

const visible = ref(false);
</script>

<template>
  <J3Button @click="visible = true">Open dialog</J3Button>
  <J3Dialog v-model:open="visible" title="Publish release 5.0.0?">
    Creates a release with the reviewed j3w1-ui-5.0.0.tgz package and publishes its documentation. This is a simulation.
    <template #footer>
      <J3Button @click="visible = false">Cancel</J3Button>
      <J3Button variant="primary" @click="visible = false">Publish</J3Button>
    </template>
  </J3Dialog>
</template>
