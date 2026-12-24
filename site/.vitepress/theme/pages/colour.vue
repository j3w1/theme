<script setup lang="ts">
import { computed, ref } from "vue";
import { withBase } from "vitepress";
import { J3Button, J3Cluster, J3Icon, J3Status } from "@j3w1/ui";
import { J3Callout } from "@j3w1/ui/docs";
import type { DocPageModel, DocPageTable } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";
import { data as colour } from "./colour.data";

/* The tone ramps with a swatch to pick, the surfaces, each text role's measured contrast, and status and notes in
   use. */
defineProps<{ model: DocPageModel }>();

type StatusState = "ok" | "working" | "waiting" | "failed" | "idle";
type NoteKind = "note" | "tip" | "warning" | "danger";

const picked = ref("red-300");
const swatch = computed(() => Object.values(colour.ramps).flat().find(({ name }) => name === picked.value));

/* The text names each role and its token; the measured contrast comes from the tokens. */
const withContrast = ({ label, columns, rows }: DocPageTable) => ({
  label,
  columns: [...columns, "Canvas", "Own bubble"],
  rows: rows.map(([role, token]) => [role, token, colour.contrast[token].canvas, colour.contrast[token].own]),
});
</script>

<template>
  <DocPageTemplate :model="model" related="none" reading>
    <template #body-ramps="{ section }">
      <div class="docs-ramps" role="radiogroup" :aria-label="section.title">
        <div v-for="[hue, use] in section.tables[0].rows" :key="hue" class="docs-ramp">
          <span>{{ hue }}</span>
          <div>
            <label v-for="step in colour.ramps[hue]" :key="step.name" :style="{ background: `var(--${step.name})` }">
              <input v-model="picked" type="radio" name="docs-ramp-step" :value="step.name" :aria-label="step.name">
            </label>
          </div>
          <small>{{ use }}</small>
        </div>
        <div v-if="swatch" class="docs-swatch">
          <code><i class="docs-swatch-dot" :style="{ background: `var(--${swatch.name})` }" />--{{ swatch.name }}</code>
          <code>{{ swatch.hex }}</code>
          <small>{{ swatch.ratio }}:1 on black</small>
        </div>
      </div>
    </template>

    <template #body-surfaces="{ section }">
      <div class="docs-surfaces">
        <div
          v-for="[name, token] in section.tables[0].rows"
          :key="token"
          :style="{ background: `var(--color-v5-${token})` }"
        >
          <strong>{{ name }}</strong><small>{{ colour.hex[token] }}</small>
        </div>
      </div>
    </template>

    <template #body-contrast="{ section }">
      <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
      <DocTable
        v-for="table in section.tables"
        :key="table.label"
        v-bind="withContrast(table)"
        reading
        :numeric="['Canvas', 'Own bubble']"
      >
        <template #cell="{ column, value, row }">
          <template v-if="column === 'Role'">
            <a v-if="row[1] === 'link'" :href="withBase('/type/#values')">{{ value }}</a>
            <span v-else :style="{ color: `var(--color-v5-${row[1]})` }">
              <J3Icon v-if="row[1] === 'danger'" name="close" :size="12" class="docs-role-icon" />{{ value }}
            </span>
          </template>
          <code v-else-if="column === 'Token'">
            <i class="docs-swatch-dot" :style="{ background: `var(--color-v5-${value})` }" />--{{ value }}
          </code>
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
    </template>

    <template #section-red-for-interaction>
      <J3Cluster>
        <J3Button>Cancel</J3Button>
        <J3Button variant="primary">Save</J3Button>
        <J3Status state="failed" label="Failed" />
      </J3Cluster>
    </template>

    <template #body-statuses="{ section }">
      <J3Cluster>
        <J3Status v-for="[state] in section.tables[0].rows" :key="state" :state="state as StatusState" />
      </J3Cluster>
    </template>

    <template #body-meaning="{ section }">
      <div class="docs-notes">
        <J3Callout
          v-for="[kind, title, text] in section.tables[0].rows"
          :key="kind"
          :kind="kind as NoteKind"
          :title="title"
          :text="text"
        />
      </div>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-ramps {
  display: grid;
  gap: var(--v5-size-space-8);
}

.docs-ramp {
  display: grid;
  grid-template-columns: 7ch minmax(0, 1fr) 12ch;
  align-items: center;
  gap: var(--v5-size-space-12);
  font-size: var(--v5-type-font-ui);
}

.docs-ramps small {
  line-height: 1.5;
}

.docs-ramp > span {
  text-transform: capitalize;
}

.docs-ramp > div {
  display: flex;
  gap: var(--v5-size-space-2);
}

/* One step is always picked, so the steps are radio inputs that lie unseen over their colour. */
.docs-ramp label {
  position: relative;
  flex: 1;
  height: 28px;
  min-width: 0;
  border-radius: 2px;
}

.docs-ramp input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

/* A faint edge, so the darkest steps still show on black. */
.docs-ramp label::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--color-v5-line);
  opacity: 0.28;
}

.docs-ramp label:is(:hover, :has(:checked))::after {
  box-shadow: inset 0 0 0 1px var(--color-v5-heading);
  opacity: 1;
}

.docs-ramp label:has(:focus-visible) {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: 2px;
}

.docs-swatch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-12);
  margin-top: var(--v5-size-space-4);
}

.docs-swatch-dot {
  display: inline-block;
  width: 0.78em;
  height: 0.78em;
  margin-inline-end: 0.45em;
  border-radius: 2px;
}

.docs-surfaces {
  display: flex;
  flex-wrap: wrap;
}

.docs-surfaces > div {
  display: grid;
  flex: 1 0 116px;
  align-content: end;
  min-height: 80px;
  padding: var(--v5-size-space-12);
  color: var(--color-v5-text);
  font: 400 var(--v5-type-font-ui) / 1.5 var(--v5-type-mono);
}

.docs-role-icon {
  margin-inline-end: 3px;
  vertical-align: -0.12em;
}

.docs-notes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: var(--v5-size-space-8);
}

@media (max-width: 760px) {
  .docs-ramp {
    grid-template-columns: 6ch minmax(0, 1fr);
    gap: var(--v5-size-space-8);
  }

  .docs-ramp > small {
    display: none;
  }

  .docs-surfaces > div {
    flex-basis: 33%;
    min-height: 60px;
    padding: var(--v5-size-space-8);
  }
}

/* On phones each ramp stands under its name, and a long one wraps into aligned rows. */
@media (max-width: 600px) {
  .docs-ramp {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--v5-size-space-4);
  }

  .docs-ramp > div {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(24px, 1fr));
  }
}

@media (forced-colors: active) {
  .docs-ramp label {
    forced-color-adjust: none;
  }

  .docs-ramp label:has(:checked) {
    outline: 2px solid Highlight;
  }
}
</style>
