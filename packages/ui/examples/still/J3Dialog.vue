<script setup lang="ts">
import { J3Button, J3Dialog } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage>
    <J3Dialog open title="Publish release 5.0.0?">
      Create a release from the reviewed package.
      <template #footer>
        <J3Button>Cancel</J3Button>
        <J3Button variant="primary">Publish</J3Button>
      </template>
    </J3Dialog>
  </Stage>
</template>
