<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { withBase } from "vitepress";
import { J3Code, J3ErrorState, J3Select, J3Skeleton, J3Tabs } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";
import MarkedText from "../components/MarkedText.vue";
import { data, type Contract } from "./use-with-agents.data";

/* What a coding agent reads: a contract to inspect, the prompt to copy and the generated files to preview. */
defineProps<{ model: DocPageModel }>();

const LINES = 40;
const files = new Map<string, Promise<string>>();
/** The site's own generated file, asked for once. A failed request can be tried again. */
function read(file: string) {
  const known = files.get(file);
  if (known) return known;
  const asked = fetch(withBase(`/${file}`)).then((response) => {
    if (!response.ok) throw new Error(`${file} could not be read (${response.status}).`);
    return response.text();
  });
  files.set(file, asked);
  asked.catch(() => files.delete(file));
  return asked;
}

const name = ref(data.first.name);
const contract = ref<Contract>(data.first);
const contractError = ref("");
async function inspect() {
  const wanted = name.value;
  contractError.value = "";
  if (wanted === contract.value.name) return;
  try {
    const { components } = JSON.parse(await read("components.json")) as { components: Contract[] };
    const found = components.find((component) => component.name === wanted);
    if (found && wanted === name.value) contract.value = found;
  } catch (error) {
    if (wanted === name.value) contractError.value = (error as Error).message;
  }
}
watch(name, inspect);

const file = ref("llms.txt");
const preview = ref("");
const previewError = ref("");
async function show() {
  const wanted = file.value;
  preview.value = previewError.value = "";
  try {
    const lines = (await read(wanted)).split("\n");
    if (wanted === file.value) preview.value = lines.slice(0, LINES).join("\n");
  } catch (error) {
    if (wanted === file.value) previewError.value = (error as Error).message;
  }
}
onMounted(show);
watch(file, show);
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #body-entry-points="{ section }">
      <DocTable v-bind="section.tables[0]" />
      <J3Select v-model="name" searchable label="Inspect a contract" :options="data.names" class="docs-contract" />
      <J3ErrorState v-if="contractError" title="Contract unavailable" :message="contractError" retry @retry="inspect" />
      <J3Code v-else lang="json" :label="contract.name" :text="JSON.stringify(contract, null, 2)" />
    </template>

    <template #body-agents-rule="{ section }">
      <J3Code lang="text" label="Example project rule" :text="section.paragraphs[0]" />
    </template>

    <template #body-prompt="{ section }">
      <p>{{ section.paragraphs[0] }}</p>
      <J3Code lang="text" label="prompt · build this screen with j3w1/theme" :text="section.bullets.join('\n')" />
    </template>

    <template #body-agent-files="{ section }">
      <p><MarkedText :text="section.paragraphs[0]" /></p>
      <ul class="docs-files">
        <li v-for="bullet in section.bullets" :key="bullet">
          <a class="j3-prose-link" :href="withBase(`/${bullet.split('`')[1]}`)"><code><span class="j3-prose-ink">/{{ bullet.split("`")[1] }}</span></code></a>{{ bullet.split("`")[2] }}
        </li>
      </ul>
      <J3Tabs v-model="file" label="Agent file" :items="['llms.txt', 'llms-full.txt', 'components.json']" />
      <J3ErrorState v-if="previewError" title="File unavailable" :message="previewError" retry @retry="show" />
      <J3Code v-else-if="preview" :lang="file.endsWith('.json') ? 'json' : 'md'" :label="`${file} · first ${LINES} lines`" :text="preview" />
      <J3Skeleton v-else :lines="6" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
/* The page template indents every list by 3ch. */
.docs-section > ul.docs-files {
  padding-inline-start: 2ch;
}

/* As in v1.38, a file name keeps the room of inline code when it is a link. */
.docs-files a > code {
  padding-inline: 0.3em;
}

.docs-contract {
  justify-self: start;
  width: min(320px, 100%);
}
</style>
