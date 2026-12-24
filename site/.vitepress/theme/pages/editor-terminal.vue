<script setup lang="ts">
import { J3Terminal, type J3TerminalLine } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import ColourValue from "../components/ColourValue.vue";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";

/* The terminal palette and a recorded session. */
defineProps<{ model: DocPageModel }>();

const transcript: J3TerminalLine[] = [
  "$ cd packages/ui",
  "$ pnpm build",
  { level: "info", text: "Reading the theme palette" },
  { level: "ok", text: "Built the component bundle" },
  { level: "warning", text: "One preview is out of date" },
  "$ pnpm test",
  { level: "error", text: "Missing an accessible name on a close button" },
  "  Dialog.vue · close control",
  "$ pnpm test --filter dialog",
  { level: "ok", text: "The close button has a name" },
];
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-ansi-16="{ section }">
      <DocTable v-for="table in section.tables" :key="table.label" v-bind="table">
        <template #cell="{ column, value }">
          <ColourValue v-if="column === 'Colour'" :value="value" />
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
    </template>
    <template #section-session>
      <J3Terminal :lines="transcript" :height="230" />
    </template>
  </DocPageTemplate>
</template>
