<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import { withBase } from "vitepress";
import { J3ErrorState, J3Select } from "@j3w1/ui";
import { J3ApiTable } from "@j3w1/ui/docs";
import { buildApiTableRows } from "../../../lib/api-rows.mjs";
import type { ComponentPageModel } from "../types";
import ArrowLinks from "./ArrowLinks.vue";
import LateBlock from "./LateBlock.vue";

/* The API table of any component, with its picker. The first one comes with the page's script and its place keeps the
   height until it is drawn, so nothing moves; each other contract is its own file, read when its component is chosen. */
type Api = ComponentPageModel["api"];
/* `interfaces` holds the second table of the components that have one, by component name. */
const { first } = defineProps<{ names: readonly string[]; first: { name: string; rows: Api["rows"] }; interfaces: Readonly<Record<string, Api["contract"]>> }>();

const contracts = import.meta.glob<object>("../../../../exports/ui/contracts/*.json", { import: "component" });

const name = ref(first.name);
const id = computed(() => name.value.toLowerCase());
const shown = shallowRef(first);
const error = ref("");

async function load() {
  const wanted = name.value;
  error.value = "";
  try {
    const contract = await contracts[`../../../../exports/ui/contracts/${id.value}.json`]();
    if (wanted === name.value) shown.value = { name: wanted, rows: buildApiTableRows(contract) as Api["rows"] };
  } catch {
    if (wanted === name.value) error.value = `The API of ${wanted} could not be read.`;
  }
}
watch(name, load);

// The picker and its link take 61 px. The first table's height at the article's full width: 18 px of padding a row,
// then its longest cell's lines.
const height = first.rows.reduce((sum, [, type, text]) => sum + 18 + 18.4 * Math.max(1, Math.ceil(text.length / 55), Math.ceil(type.length / 26)), 61 + 28);
</script>

<template>
  <LateBlock class="docs-reference" :height="Math.round(height)" text="Every component's API is on its own page. Start with" :label="first.name" :href="withBase(`/components/${first.name.toLowerCase()}/#api`)">
    <J3Select v-model="name" searchable label="Component" :options="names" class="docs-reference-pick" />
    <ArrowLinks :links="[{ label: `View ${name} in the gallery`, href: withBase(`/components/${id}/`) }]" />
    <J3ErrorState v-if="error" title="API unavailable" :message="error" retry @retry="load" />
    <template v-else>
      <J3ApiTable :name="shown.name" :rows="shown.rows" />
      <template v-if="interfaces[shown.name]">
        <h3>{{ interfaces[shown.name]!.title }}</h3>
        <J3ApiTable :name="interfaces[shown.name]!.title" :rows="interfaces[shown.name]!.rows" contract />
      </template>
    </template>
  </LateBlock>
</template>

<style scoped>
.docs-reference {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
}

.docs-reference-pick {
  --j3-select-trigger-min-width: 225px;

  justify-self: start;
  margin-top: -2px;
}

.docs-reference > .docs-arrow-links {
  margin-top: -3px;
}

/* The arrow marks this link, as in v1.38. */
.docs-reference > .docs-arrow-links :deep(.j3-prose-ink) {
  background-image: none;
}

h3 {
  margin: 0;
}
</style>
