<script setup lang="ts">
import { withBase } from "vitepress";
import { J3Card, J3Code, J3Status } from "@j3w1/ui";
import { J3ApiTable, J3Callout, J3ExampleFrame, J3Pager, type J3ApiTableRow } from "@j3w1/ui/docs";
import type { DocPageModel, DocPageSection } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import MarkedText from "../components/MarkedText.vue";

/* The shell of a docs site, then one template per kind of page, each shown running above its source. */
const props = defineProps<{ model: DocPageModel }>();

const END = `</${"script"}>`;
const shell = `<script setup>
import { J3DocsLayout, J3DocsOutline } from '@j3w1/ui/docs'
const outline = [{ id: 'start', text: 'First shipment' }]
${END}
<template>
  <J3DocsLayout>
    <template #navigation>Portlight</template>
    <main><h2 id='start'>First shipment</h2></main>
    <template #outline><J3DocsOutline :items='outline' /></template>
  </J3DocsLayout>
</template>`;
const saved = '<J3Status state="ok" label="Saved" />';

const rows = (props.model.sections.find(({ id }) => id === "reference")!.tables[0].rows as readonly (readonly string[])[])
  .map(([name, type, description]): J3ApiTableRow => [name, type, description]);
const heading = (section: DocPageSection) => section.paragraphs[0].replaceAll("**", "");

const parts: Record<string, { from: string; core?: string; data?: string; markup: string }> = {
  "getting-started": {
    from: "J3ExampleFrame", core: "J3Prose, J3Status",
    markup: `<J3ExampleFrame code="${saved.replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")}">
      ${saved}
    </J3ExampleFrame>`,
  },
  guides: { from: "J3Callout", markup: '<J3Callout kind="tip" text="Pin the container for updates." />' },
  reference: {
    from: "J3ApiTable", data: `const rows = ${JSON.stringify(rows, null, 2)}\n`,
    markup: '<J3ApiTable name="Shipment" :rows="rows" />',
  },
  changelog: {
    from: "J3Pager",
    markup: `<J3Pager :previous="{ id: 'build-docs-guides', label: 'Tracking guide' }" />`,
  },
};
function source(section: DocPageSection) {
  const { from, core = "J3Prose", data = "", markup } = parts[section.id];
  return `<script setup>
import { ${from} } from '@j3w1/ui/docs'
import { ${core} } from '@j3w1/ui'
${data}${END}

<template>
  <J3Prose>
    <h2>${heading(section)}</h2>
    <p>${section.paragraphs[1]}</p>
    ${markup}
  </J3Prose>
</template>`;
}
</script>

<template>
  <DocPageTemplate :model="model" related="none" reading>
    <template #body-setup="{ section }">
      <p><MarkedText :text="section.paragraphs[0]" /></p>
      <J3Code class="docs-code" lang="vue" label="Layout.vue" :text="shell" />
      <p>{{ section.paragraphs[1] }}</p>
    </template>

    <template #body-getting-started="{ section }">
      <J3Card :title="heading(section)">
        <p class="docs-template-text">{{ section.paragraphs[1] }}</p>
        <J3ExampleFrame :code="saved"><J3Status state="ok" label="Saved" /></J3ExampleFrame>
      </J3Card>
      <J3Code class="docs-code" lang="vue" :label="`${section.title}.vue`" :text="source(section)" />
    </template>

    <template #body-guides="{ section }">
      <J3Card :title="heading(section)">
        <p class="docs-template-text">{{ section.paragraphs[1] }}</p>
        <J3Callout class="docs-template-tip" kind="tip" text="Pin the container for updates." />
      </J3Card>
      <J3Code class="docs-code" lang="vue" :label="`${section.title}.vue`" :text="source(section)" />
    </template>

    <template #body-reference="{ section }">
      <J3Card :title="heading(section)">
        <p class="docs-template-text">{{ section.paragraphs[1] }}</p>
        <J3ApiTable name="Shipment" :rows="rows" />
      </J3Card>
      <J3Code class="docs-code" lang="vue" :label="`${section.title}.vue`" :text="source(section)" />
    </template>

    <template #body-changelog="{ section }">
      <J3Card :title="heading(section)">
        <p class="docs-template-text">{{ section.paragraphs[1] }}</p>
        <J3Pager :previous="{ href: withBase('/build-docs/#guides'), label: 'Tracking guide' }" />
      </J3Card>
      <J3Code class="docs-code" lang="vue" :label="`${section.title}.vue`" :text="source(section)" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
/* v1.38 leaves this room around the code of a reading page. */
.docs-code {
  margin-block: 14px;
}

/* As in the sample, where J3Prose holds the tip. */
.docs-template-tip {
  max-width: var(--measure);
}

.docs-template-text {
  max-width: var(--measure);
  margin: var(--v5-size-space-10) 0;
  font-size: var(--v5-type-font-reading);
  line-height: var(--v5-type-leading-reading);
}
</style>
