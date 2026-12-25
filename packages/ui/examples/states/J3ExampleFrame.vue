<script setup lang="ts">
import { J3Status } from "@j3w1/ui";
import { J3ExampleFrame } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";

const code = '<J3Status state="ok" label="Delivered" />';
</script>

<template>
  <StateGrid subtle>
    <div class="docs-state-unit">
      <small>Source open</small>
      <div class="docs-state-render">
        <J3ExampleFrame :code="code" playground="#main" expanded data-j3-component="J3ExampleFrame" data-j3-state="source-open">
          <J3Status state="ok" label="Delivered" />
        </J3ExampleFrame>
      </div>
    </div>
  </StateGrid>
</template>
