<script setup lang="ts">
import { ref, watch } from "vue";
import { J3InlineEdit, J3TextField } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const name = ref("Release");
const draft = ref("Release");
const notice = ref("");
watch(name, (value) => { draft.value = value; });

// v1.38 pictures the editing state as its field alone. The keys do what J3InlineEdit does with them.
function finish(event: KeyboardEvent): void {
  if (event.isComposing) return;
  if (event.key === "Enter") {
    name.value = draft.value;
    notice.value = "Saved";
  } else if (event.key === "Escape") {
    draft.value = name.value;
    notice.value = "Cancelled";
  }
}
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Read (click to edit)</small>
      <div class="docs-state-render">
        <J3InlineEdit v-model="name" label="Name" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Editing (Enter / Esc)</small>
      <div class="docs-state-render">
        <J3TextField v-model="draft" label="Editing" @keydown="finish" />
        <small v-if="notice" role="status">{{ notice }}</small>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3InlineEdit label="Name" model-value="Release" disabled />
      </div>
    </div>
  </StateGrid>
</template>
