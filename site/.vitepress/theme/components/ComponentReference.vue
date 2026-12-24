<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import { withBase } from "vitepress";
import { J3ErrorState, J3Select } from "@j3w1/ui";
import { J3ApiTable } from "@j3w1/ui/docs";
import { buildApiTableRows } from "../../../lib/api-rows.mjs";
import type { ComponentPageModel } from "../types";
import ArrowLinks from "./ArrowLinks.vue";

/* The API table of any component. The page holds the first one, so nothing moves when it loads; each other contract is
   its own file, read when its component is chosen. */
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
</script>

<template>
  <div class="docs-reference">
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
  </div>
</template>

<style scoped>
.docs-reference {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
}

.docs-reference-pick {
  --j3-select-trigger-min-width: min(225px, 100%);

  justify-self: start;
  margin-top: -1px;
}

.docs-reference > .docs-arrow-links {
  margin-top: -3px;
}

h3 {
  margin: 0;
}
</style>
