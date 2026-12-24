<script setup lang="ts">
import { computed, ref } from "vue";
import {
  J3Code, J3DiffView, J3List, J3MessageList, J3Panel, J3Prose, J3Status, J3Tabs, J3Terminal,
  type J3DiffLine, type J3MessageItem, type J3TerminalLine,
} from "@j3w1/ui";
import type { DocPageModel } from "../types";
import ArrowLinks from "./ArrowLinks.vue";
import DocPageTemplate from "./DocPageTemplate.vue";
import MarkedText from "./MarkedText.vue";

/* One app theme: its install command and steps, then a sample of what the app shows, in the theme's colours. */
const props = defineProps<{ model: DocPageModel }>();

const app = props.model.id.slice("app-".length);
const SAMPLES: Record<string, string> = {
  telegram: "chat", chatgpt: "reply", orca: "workspace", obsidian: "note", "claude-code": "diff", codex: "code", warp: "block",
};
const sample = SAMPLES[app] ?? "terminal";

const code = "const jobs = 24\nconst workers = 4\nconst batches = Math.ceil(jobs / workers)";
const transcript: J3TerminalLine[] = [
  { cmd: "cd packages/ui" },
  { cmd: "pnpm build" },
  { level: "info", text: "Reading the theme palette" },
  { level: "ok", text: "Built the component bundle" },
  { level: "warning", text: "One preview is out of date" },
  { cmd: "pnpm test" },
  { level: "error", text: "Missing an accessible name on a close button" },
  "  Dialog.vue · close control",
  { cmd: "pnpm test --filter dialog" },
  { level: "ok", text: "The close button has a name" },
];
const messages: J3MessageItem[] = [
  { id: 1, own: true, text: "How many workers are ready?", time: "14:20", state: "sent" },
  { id: 2, sender: "Lin", text: "Four workers can start the batch.", time: "14:21" },
];
const patch: J3DiffLine[] = [
  { kind: "context", text: "const jobs = 24" },
  { kind: "remove", text: "const workers = 2" },
  { kind: "add", text: "const workers = 4" },
  { kind: "change", text: "queue.start({ jobs, workers })" },
];
const orders = [
  { id: "R14", label: "Red labels", count: 18, state: "review" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued" },
  { id: "R16", label: "Shelf markers", count: 42, state: "ok" },
];
const tab = ref("Queue");
// As v1.38: a code block, terminal or panel stands without a frame around the sample; the other samples have one.
const framed = computed(() => ["chat", "note", "diff"].includes(sample) || (sample === "workspace" && tab.value === "Queue"));
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-install="{ section }">
      <p>{{ section.paragraphs[0] }}</p>
      <J3Code lang="sh" label="sh · in the theme repository" :text="section.paragraphs[1].replaceAll('`', '')" />
      <ul>
        <li v-for="step in section.bullets" :key="step"><MarkedText :text="step" /></li>
      </ul>
      <p>{{ section.paragraphs[2] }}</p>
      <ArrowLinks :links="section.links" />
    </template>

    <template #section-preview>
      <div :class="['docs-theme-sample', { 'is-framed': framed }]">
        <template v-if="sample === 'chat' || sample === 'reply'">
          <J3MessageList :messages="messages" label="Sample conversation" :height="220" />
          <J3Code v-if="sample === 'reply'" lang="js" label="js" :text="code" />
        </template>
        <template v-else-if="sample === 'workspace'">
          <J3Tabs v-model="tab" label="Workspace" :items="['Queue', 'Code', 'Terminal']" />
          <J3List v-if="tab === 'Queue'" :items="orders" />
          <J3Code v-else-if="tab === 'Code'" lang="js" label="jobs.js" :text="code" />
          <J3Terminal v-else label="Workspace terminal" :lines="transcript" />
        </template>
        <J3Prose v-else-if="sample === 'note'">
          <h3>Dispatch checklist</h3>
          <p>Confirm the destination and print the receipt before collection.</p>
          <J3Code lang="js" label="js" :text="code" />
        </J3Prose>
        <template v-else-if="sample === 'diff'">
          <J3Status state="review" label="Reviewing jobs.js" />
          <J3DiffView label="jobs.js" language="js" :lines="patch" />
        </template>
        <template v-else-if="sample === 'code'">
          <J3Code lang="js" label="jobs.js" :text="code" />
          <J3Terminal label="Test run" :lines="transcript.slice(5)" />
        </template>
        <J3Panel v-else-if="sample === 'block'" title="Build"><J3Terminal label="Build output" :lines="transcript.slice(1, 6)" /></J3Panel>
        <J3Terminal v-else :label="`${model.title} sample`" :lines="transcript" />
      </div>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-theme-sample {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
}

.docs-theme-sample.is-framed {
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}
</style>
