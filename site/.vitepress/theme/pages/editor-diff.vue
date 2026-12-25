<script setup lang="ts">
import { J3DiffView, J3Grid, J3Stack, J3Text, type J3DiffLine } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* One small patch, as two files beside each other and as one list. */
defineProps<{ model: DocPageModel }>();

const patch: J3DiffLine[] = [
  { kind: "context", text: "const jobs = 24" },
  { kind: "remove", text: "const workers = 2" },
  { kind: "add", text: "const workers = 4" },
  { kind: "change", text: "queue.start({ jobs, workers })" },
];
const sides = [
  { label: "Base", lines: patch.slice(0, 2) },
  { label: "Patch", lines: [patch[0], ...patch.slice(2)] },
];
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-side-by-side>
      <J3Grid :min="255">
        <J3Stack v-for="{ label, lines } in sides" :key="label">
          <J3Text :text="label" />
          <J3DiffView language="js" :label="label" :lines="lines" />
        </J3Stack>
      </J3Grid>
    </template>
    <template #body-inline="{ section }">
      <J3DiffView language="js" label="Patch in one list" :lines="patch" />
      <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
    </template>
  </DocPageTemplate>
</template>
