<script setup lang="ts">
import { ref } from "vue";
import { J3CodeEditor } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const source = ref("const x = 42;");
const locked = "// read-only view\nconst x = 42;";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Editable (#000)</small>
      <div class="docs-state-render">
        <J3CodeEditor v-model="source" language="js" label="Source" :rows="2" :active-line="1" data-j3-component="J3CodeEditor" data-j3-state="editable" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Read-only</small>
      <div class="docs-state-render">
        <J3CodeEditor :model-value="locked" language="js" label="Source" :rows="2" readonly />
      </div>
    </div>
  </StateGrid>
</template>
