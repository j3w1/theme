<script setup lang="ts">
import { ref } from "vue";
import { J3Wizard } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const steps = ["Prepare", "Verify", "Send"];
const first = ref(0);
const middle = ref(1);
const final = ref(2);
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Step 1 (Back disabled)</small>
      <div class="docs-state-render">
        <J3Wizard v-model="first" :steps="steps" data-j3-component="J3Wizard" data-j3-state="first" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Busy Next (12 px arc)</small>
      <div class="docs-state-render">
        <J3Wizard v-model="middle" :steps="steps" busy />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Final step</small>
      <div class="docs-state-render">
        <J3Wizard v-model="final" :steps="steps" />
      </div>
    </div>
  </StateGrid>
</template>
