<script setup lang="ts">
import { J3Button, J3Checkbox, J3Drawer } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--above docs-drawer-still">
    <J3Drawer open title="Filters">
      <J3Checkbox :model-value="true" label="Show finished" />
      <J3Checkbox label="Show idle" />
      <template #footer>
        <J3Button variant="tertiary">Reset</J3Button>
        <J3Button variant="primary">Apply</J3Button>
      </template>
    </J3Drawer>
  </Stage>
</template>

<style>
.docs-drawer-still {
  justify-items: end;
  align-items: stretch;
  max-width: 540px;
  box-sizing: border-box;
  min-height: 210px;
  border: 1px solid var(--color-v5-line);
}
</style>
