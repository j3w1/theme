<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { withBase } from "vitepress";
import { J3Button, J3Cluster, J3Code, J3CopyButton, J3Kbd, J3Link, J3Segmented, J3Switch, J3TextField } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import { splitMarks } from "../../../lib/marks.mjs";
import ArrowLinks from "../components/ArrowLinks.vue";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";
import MarkedText from "../components/MarkedText.vue";
import { data as type } from "./type.data";

/* A reading sample over the type scale, values inside a sentence, both font stacks, and a row of controls to tab
   through. */
const props = defineProps<{ model: DocPageModel }>();

/* The text's table names the tokens; the page shows their values, each role drawn at its own size. The size comes from
   the value shown: the tokens fall a hair short of whole pixels, which changes how the letters are drawn. */
const sizeOf = ([, size, leading, weight]: readonly string[]) => ({
  fontSize: `${Number.parseFloat(type[size]) / 16}rem`,
  lineHeight: `var(--v5-type-${leading})`,
  fontWeight: weight,
});

const STACKS = ["Interface", "Messages"];
const stack = ref("Interface");
const families = computed(() => props.model.sections.find(({ id }) => id === "families")?.tables[0].rows ?? []);
const inStack = computed(() => families.value.filter(([name, role]) =>
  stack.value === "Messages"
    ? role !== "UI and code" && role !== "Terminal" && name !== "monospace"
    : role !== "Messages" && role !== "Emoji" && name !== "sans-serif"));
const css = computed(() =>
  `font-family: ${inStack.value.map(([name]) => (name.includes(" ") ? `"${name}"` : name)).join(",\n  ")};`);
const faceOf = (name: string) =>
  (name.endsWith("serif") || name === "monospace" ? "var(--v5-type-mono)" : `"${name}", var(--v5-type-mono)`);

/* The fonts that come with the system, not with the theme, are marked when this device lacks them. */
const missing = ref<string[]>([]);
onMounted(async () => {
  for (const [name, , platform] of families.value) {
    if (platform === "Any" && name !== "Source Han Sans SC") continue;
    try {
      await new FontFace("LocalSample", `local("${name}")`).load();
    } catch {
      missing.value.push(name);
    }
  }
});

const query = ref("Receipt");
const proofread = ref(true);
const weight = ref("Regular");
function reset() {
  query.value = "Receipt";
  proofread.value = true;
  weight.value = "Regular";
}
</script>

<template>
  <DocPageTemplate :model="model" related="none" reading>
    <template #body-reading="{ section }">
      <div class="docs-type-sample">
        <h3>Check the delivery address</h3>
        <p>
          Read the street and unit number aloud. Ask the sender to confirm the <strong>postal code</strong> before you
          print the label.
        </p>
        <p lang="zh">请核对收件地址，确认后再打印标签。</p>
        <small>Order R14 · Arequipa</small>
      </div>
      <DocTable
        v-for="table in section.tables"
        :key="table.label"
        v-bind="table"
        reading
        :numeric="['Size', 'Leading', 'Weight']"
      >
        <template #cell="{ column, value, row, index }">
          <span
            v-if="column === 'Role'"
            :class="['docs-type-role', { 'is-heading': index < 4, 'is-caption': index === table.rows.length - 1 }]"
            :style="sizeOf(row)"
          >{{ value }}</span>
          <template v-else>{{ type[value] ?? value }}</template>
        </template>
      </DocTable>
      <ul>
        <li v-for="bullet in section.bullets" :key="bullet">{{ bullet }}</li>
      </ul>
    </template>

    <template #body-values="{ section }">
      <p v-for="paragraph in section.paragraphs" :key="paragraph">
        <template v-for="(part, index) in splitMarks(paragraph)" :key="index">
          <a v-if="part.text === 'link'" :href="withBase('/colour/')">{{ part.text }}</a>
          <J3Kbd v-else-if="part.text === 'Enter'">{{ part.text }}</J3Kbd>
          <code v-else-if="part.text.startsWith('--')"><i class="docs-swatch-dot" />{{ part.text }}</code>
          <code v-else-if="part.tag === 'code'">{{ part.text }}</code>
          <template v-else>{{ part.text }}</template>
        </template>
      </p>
      <div class="docs-link-row">
        <J3Link class="docs-row-link" href="https://github.com/j3w1/theme/releases" label="GitHub releases" />
        <ArrowLinks :links="[{ label: 'Open in Playground', href: withBase('/playground/?c=j3code') }]" />
      </div>
    </template>

    <template #body-families="{ section }">
      <J3Segmented v-model="stack" class="docs-stack-pick" label="Font stack" :items="STACKS" />
      <DocTable
        v-for="table in section.tables"
        :key="table.label"
        :label="table.label"
        :columns="table.columns"
        :rows="inStack"
        :column-set="table.rows"
        reading
      >
        <template #cell="{ column, value }">
          <template v-if="column === 'Family'">
            <span :style="{ fontFamily: faceOf(value) }">{{ value }}</span>
            <span v-if="missing.includes(value)" class="docs-fallback" role="img" aria-label="Fallback">○</span>
          </template>
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
      <small v-if="inStack.some(([name]) => missing.includes(name))">
        ○ The local face is unavailable. The sample uses the fallback.
      </small>
      <div class="docs-stack-code"><J3Code lang="css" :label="`CSS · ${stack}`" :text="css" /></div>
    </template>

    <template #body-focus="{ section }">
      <p v-for="paragraph in section.paragraphs" :key="paragraph"><MarkedText :text="paragraph" /></p>
      <!-- A cluster, so the copy button counts as part of the row and takes its ink. -->
      <J3Cluster align="end" class="docs-focus-sample">
        <div class="docs-focus-field"><J3TextField v-model="query" label="Label" /></div>
        <J3Switch v-model="proofread" label="Proofread" />
        <J3Segmented v-model="weight" label="Weight" :items="['Regular', 'Bold']" />
        <J3Button @click="reset">Reset</J3Button>
        <J3CopyButton class="docs-focus-copy" :text="query" label="Copy label" />
        <J3Link class="docs-focus-link" :href="withBase('/colour/')" label="Colour" />
      </J3Cluster>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-type-sample {
  display: grid;
  gap: var(--v5-size-space-8);
  padding: var(--v5-size-space-16);
  background: var(--color-v5-raised);
}

.docs-type-sample > :is(h3, p) {
  margin: 0;
}

.docs-type-sample > small {
  line-height: 1.5;
}

.docs-type-role {
  display: block;
}

.docs-stack-code {
  margin-block: 14px;
}

.is-heading {
  color: var(--color-v5-rose);
}

.is-caption {
  color: var(--color-v5-subtle);
}

.docs-swatch-dot {
  display: inline-block;
  width: 0.78em;
  height: 0.78em;
  margin-inline-end: 0.45em;
  border-radius: 2px;
  background: var(--color-v5-link);
}

.docs-link-row,
.docs-focus-sample {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-12) var(--v5-size-space-16);
}

/* As ArrowLinks does on a touch screen. */
@media (pointer: coarse) {
  .docs-link-row {
    gap: var(--v5-size-space-8);
  }
}

/* The same text as the arrow link beside it. */
.docs-row-link {
  font: 400 var(--v5-type-font-ui) / 1.5 var(--v5-type-mono);
}

.docs-stack-pick {
  justify-self: start;
}

.docs-fallback {
  padding-inline-start: var(--v5-size-space-4);
  color: var(--color-v5-hint);
}

.docs-focus-sample {
  align-items: flex-end;
  padding: var(--v5-size-space-16);
  background: var(--color-v5-raised);
}

/* Every control centres in a row 34 px high under the field's label. */
.docs-focus-sample > * {
  margin-block: 5px;
}

.docs-focus-sample > .docs-focus-copy {
  margin-block: 1px;
}

.docs-focus-sample > .docs-focus-link {
  margin-block: var(--v5-size-space-8);
}

.docs-focus-sample > .docs-focus-field {
  max-width: 145px;
  margin-top: 0;
}

/* A427 (html:5049-5050): the label of a control in a level row stands above a 34 px slot. */
.docs-focus-field :deep(label) {
  margin-bottom: 5px;
}
</style>
