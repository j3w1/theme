<script setup lang="ts">
import { computed, ref } from "vue";
import { J3RadioGroup, type J3ChoiceValue } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const focused = ref<J3ChoiceValue>("Focused option row");
const publish = ref<J3ChoiceValue>();
const error = computed(() => (publish.value ? "" : "Choose when to publish."));
</script>

<template>
  <h3 class="docs-states-heading">Focus and error states</h3>
  <StateGrid>
    <div class="docs-state-unit">
      <div class="docs-state-render docs-state-render--focus">
        <J3RadioGroup v-model="focused" label="Focus outline around the row" :items="['Focused option row', 'Another option']" />
      </div>
    </div>
    <div class="docs-state-unit">
      <div class="docs-state-render">
        <J3RadioGroup
          v-model="publish"
          label="Error state"
          :items="['Release now', 'Schedule for later']"
          :error="error"
        />
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.docs-states-heading {
  margin: 0 0 calc(-1 * var(--v5-size-space-4));
}
</style>
