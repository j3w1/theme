<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3Code, J3ListRow, J3Segmented, J3TextField } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import MarkedText from "../components/MarkedText.vue";

/* Controls to tab through, text to select, a row that answers next to one that does not, and the three values of
   `selectable` on live content. */
defineProps<{ model: DocPageModel }>();

const message = ref("");
const draft = ref("Draft 18");
const open = ref(false);
const mode = ref("True");
// The four places to set it, from the whole app down to one component's own code.
const ways = `// Every component in the app
app.use(J3w1UI, { selectable: false })

<!-- Everything inside a provider -->
<J3Provider :selectable="false">…</J3Provider>

<!-- One element and what it holds -->
<p v-j3-selectable="'all'">release/queue/R14</p>

// In your own component: content is selectable unless something above says otherwise
const selectable = useSelectable("content")`;
const selectable = computed(() => (mode.value === "All" ? "all" : mode.value === "True"));
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #section-focus-ring>
      <J3Cluster class="docs-frame">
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
    <template #body-per-component-selectable="{ section }">
      <p><MarkedText :text="section.paragraphs[0]" /></p>
      <small class="docs-mode">Live selectable mode:</small>
      <J3Segmented v-model="mode" class="docs-start" label="Selection" :items="['True', 'False', 'All']" />
      <!-- Reading text: inline code keeps the look it has in every paragraph. -->
      <code v-j3-selectable="selectable">release/queue/R14</code>
      <div class="docs-field"><J3TextField v-model="draft" label="Editable value" :selectable="selectable" /></div>
      <p v-for="paragraph in section.paragraphs.slice(1)" :key="paragraph"><MarkedText :text="paragraph" /></p>
      <J3Code lang="vue" label="Four ways to set selectable" :text="ways" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-field {
  width: min(300px, 100%);
}

.docs-frame {
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-primary);
}

@media (max-width: 600px) {
  .docs-frame {
    padding: var(--v5-size-space-10);
  }
}

/* Shorter than small text on the reading pages. v1.38's own value: a hair under 16 px, which places the switch below. */
p + small.docs-mode {
  line-height: calc(1.230769rem * 0.8125);
}

.docs-start {
  justify-self: start;
}
</style>
