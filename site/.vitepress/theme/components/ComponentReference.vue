<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from "vue";
import { withBase } from "vitepress";
import { J3ErrorState, J3Select, J3Skeleton } from "@j3w1/ui";
import { J3ApiTable } from "@j3w1/ui/docs";
import { buildApiTableRows } from "../../../lib/api-rows.mjs";
import type { ComponentPageModel } from "../types";
import ArrowLinks from "./ArrowLinks.vue";

/* The API table of any component. Each contract is its own file, read when the table comes into view or when its
   component is chosen. */
type Api = ComponentPageModel["api"];
/* `interfaces` holds the second table of the components that have one, by component name. */
defineProps<{ names: readonly string[]; interfaces: Readonly<Record<string, Api["contract"]>> }>();

const contracts = import.meta.glob<object>("../../../../exports/ui/contracts/*.json", { import: "component" });

const name = ref("J3Button");
const id = computed(() => name.value.toLowerCase());
const shown = shallowRef<{ name: string; rows: Api["rows"] }>();
const error = ref("");
const root = useTemplateRef<HTMLElement>("root");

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

let observer: IntersectionObserver | undefined;
onMounted(() => {
  observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer?.disconnect();
    if (!shown.value) load();
  }, { rootMargin: "200px" });
  observer.observe(root.value!);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div ref="root" class="docs-reference">
    <J3Select v-model="name" searchable label="Component" :options="names" class="docs-reference-pick" />
    <ArrowLinks :links="[{ label: `View ${name} in the gallery`, href: withBase(`/components/${id}/`) }]" />
    <J3ErrorState v-if="error" title="API unavailable" :message="error" retry @retry="load" />
    <template v-else-if="shown">
      <J3ApiTable :name="shown.name" :rows="shown.rows" />
      <template v-if="interfaces[shown.name]">
        <h3>{{ interfaces[shown.name]!.title }}</h3>
        <J3ApiTable :name="interfaces[shown.name]!.title" :rows="interfaces[shown.name]!.rows" contract />
      </template>
    </template>
    <J3Skeleton v-else :lines="8" />
  </div>
</template>

<style scoped>
.docs-reference {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
}

.docs-reference-pick {
  justify-self: start;
  width: min(225px, 100%);
}

h3 {
  margin: 0;
}
</style>
