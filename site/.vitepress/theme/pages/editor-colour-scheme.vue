<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Code, J3ColorField } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import ColourValue from "../components/ColourValue.vue";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";

/* The syntax colours as swatches, in a sample and with their contrast. */
const props = defineProps<{ model: DocPageModel }>();

const roles = computed(() => props.model.sections.find(({ id }) => id === "tokens")!.tables[0].rows);
// Two roles may share a colour; its swatch is named after both.
const names = computed(() => {
  const byColour: Record<string, string> = {};
  for (const [role, colour] of roles.value) byColour[colour] = colour in byColour ? `${byColour[colour]}, ${role}` : role;
  return byColour;
});
const choice = ref(roles.value.find(([role]) => role === "keyword")![1]);
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-candidates="{ section }">
      <J3ColorField v-model="choice" label="Ember sample" swatches-only :colors="Object.keys(names)" :names="names" />
      <code class="docs-choice">{{ choice }}</code>
      <J3Code v-bind="section.code" />
      <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
    </template>
    <template #body-tokens="{ section }">
      <DocTable v-for="table in section.tables" :key="table.label" v-bind="table">
        <template #cell="{ column, value }">
          <ColourValue v-if="column === 'Hex'" :value="value" />
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-choice {
  justify-self: start;
}
</style>
