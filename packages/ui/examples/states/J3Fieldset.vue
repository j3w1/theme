<script setup lang="ts">
import { ref } from "vue";
import { J3Checkbox, J3Fieldset } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const deploy = ref(true);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Enabled</small>
      <div class="docs-state-render">
        <J3Fieldset legend="Active" data-j3-component="J3Fieldset" data-j3-state="enabled">
          <J3Checkbox v-model="deploy" label="Deploy docs" />
        </J3Fieldset>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3Fieldset legend="Locked" disabled>
          <J3Checkbox label="Deploy docs" :model-value="true" disabled />
        </J3Fieldset>
      </div>
    </div>
  </StateGrid>
</template>
