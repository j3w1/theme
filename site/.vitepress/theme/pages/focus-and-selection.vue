<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3ListRow, J3Segmented, J3Text, J3TextField } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* Controls to tab through, text to select, a row that answers next to one that does not, and the three values of
   `selectable` on live content. */
defineProps<{ model: DocPageModel }>();

const message = ref("");
const draft = ref("Draft 18");
const open = ref(false);
const mode = ref("True");
const selectable = computed(() => (mode.value === "All" ? "all" : mode.value === "True"));
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #section-focus-ring>
      <J3Cluster>
        <J3Button variant="primary" @click="message = 'Draft saved locally'">Save changes</J3Button>
        <J3Button @click="message = 'Preview opened'">Preview</J3Button>
        <J3Button variant="tertiary" @click="message = 'Cancelled'">Cancel</J3Button>
        <J3Button variant="danger" icon="trash" @click="message = 'Simulated removal'">Delete workspace</J3Button>
        <span role="status">{{ message }}</span>
      </J3Cluster>
    </template>
    <template #section-selection>
      <div class="docs-field"><J3TextField v-model="draft" label="Selected text" /></div>
    </template>
    <template #section-hover>
      <J3ListRow title="Open batch" interactive :active="open" @activate="open = !open" />
      <J3ListRow title="Recorded yesterday" meta="Read only" />
    </template>
    <template #section-per-component-selectable>
      <small>Live selectable mode:</small>
      <J3Segmented v-model="mode" class="docs-start" label="Selection" :items="['True', 'False', 'All']" />
      <J3Text kind="code" text="release/queue/R14" :selectable="selectable" />
      <div class="docs-field"><J3TextField v-model="draft" label="Editable value" :selectable="selectable" /></div>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-field {
  width: min(300px, 100%);
}

.docs-start {
  justify-self: start;
}
</style>
