<script setup lang="ts">
import { ref } from "vue";
import { J3TagInput } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const none = ref<string[]>([]);
const some = ref(["Review", "Draft"]);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3TagInput v-model="none" label="Labels" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Populated</small>
      <div class="docs-state-render">
        <J3TagInput v-model="some" label="Labels" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3TagInput label="Labels" :model-value="['Review', 'Draft']" disabled />
      </div>
    </div>
  </StateGrid>
</template>
