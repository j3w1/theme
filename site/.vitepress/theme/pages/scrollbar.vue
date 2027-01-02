<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { J3Code, J3Grid, J3Icon, J3ListRow, J3ScrollArea, J3Segmented, J3Stack } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";

/* The scrollbar's four looks held side by side, then live areas to scroll, and its timings. */
const props = defineProps<{ model: DocPageModel }>();
const page = computed(() => ({
  ...props.model,
  related: props.model.related.map((link) => ({ ...link, label: `Scrolling inside ${link.label}` })),
}));

const direction = ref("Vertical");
const position = ref(0);
const log = useTemplateRef("log");
const steps = ["Read manifest", "Resolve dependencies", "Compile templates", "Check component types", "Build stylesheet",
  "Compare tokens", "Render examples", "Write preview"];

function measure() {
  const view = log.value?.view;
  if (view) position.value = Math.round(direction.value === "Vertical" ? view.scrollTop : view.scrollLeft);
}

const example = `<J3ScrollArea label="Build log" style="height: 208px">
  <div v-for="line in lines" :key="line.id">{{ line.message }}</div>
</J3ScrollArea>`;
const css = (rows: readonly (readonly string[])[]) =>
  `.example { ${rows.map(([name, value]) => `${name}: ${value};`).join(" ")} }`;
</script>

<template>
  <DocPageTemplate :model="page" class="docs-scrollbar" related="links">
    <template #intro>
      <p class="docs-intro">{{ model.sections[0].paragraphs[0] }}</p>
    </template>
    <template #body-frozen-states="{ section }">
      <p>{{ section.paragraphs[1] }}</p>
      <h3>J3ScrollArea states (indicator &amp; expanded side by side)</h3>
      <!-- Drawn, not live: a real scrollbar leaves these states as soon as the pointer does. -->
      <J3Grid :min="140" :gap="12">
        <J3Stack v-for="state in ['Rest', 'Indicator', 'Expanded', 'Pressed / drag']" :key="state">
          <small class="docs-state-label">{{ state }}</small>
          <div class="docs-held" role="img" :aria-label="`Scrollbar state: ${state}`">
            <div v-for="n in 7" :key="n" class="docs-log-row">Row {{ n }}</div>
            <div v-if="state !== 'Rest'" :class="['docs-held-gutter', { 'is-expanded': state !== 'Indicator' }]">
              <span v-for="end in 2" :key="end" class="docs-held-arrow">
                <svg viewBox="0 0 11 9" width="11" height="9">
                  <path d="M.8 7.7 5.5 1l4.7 6.7Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" />
                </svg>
              </span>
              <i />
            </div>
          </div>
        </J3Stack>
      </J3Grid>
      <p>{{ section.paragraphs[2] }}</p>
    </template>

    <template #body-live-areas="{ section }">
      <!-- On touch J3Segmented adds a scroll rail around itself, so a box of the page's own takes the place. -->
      <div class="docs-direction">
        <J3Segmented v-model="direction" label="Direction" :items="['Vertical', 'Horizontal']" @update:model-value="position = 0" />
      </div>
      <h3>
        {{ direction === "Vertical" ? "1. Vertical pane" : "2. Horizontal strip" }}
        <small>({{ section.tables[0].rows[direction === "Vertical" ? 0 : 1][1] }})</small>
      </h3>
      <J3ScrollArea
        ref="log"
        :key="direction"
        :class="['docs-log', { 'is-horizontal': direction === 'Horizontal' }]"
        label="Build log"
        :horizontal="direction === 'Horizontal'"
        @scroll.capture="measure"
      >
        <div v-for="n in direction === 'Vertical' ? 32 : 4" :key="n" class="docs-log-row">
          <small>{{ String(n).padStart(2, "0") }}</small><J3Icon name="check" :size="14" class="docs-log-icon" />{{ steps[(n - 1) % steps.length] }}
          <span v-if="direction === 'Horizontal'"> · {{ steps.join(" → ") }} · Completed</span>
        </div>
      </J3ScrollArea>
      <div class="docs-log-position">
        <J3Icon name="scroll" :size="14" class="docs-log-icon" /> {{ position }} px · Focus the log and use the arrow keys, or drag the thumb.
      </div>
      <h3>2. Horizontal strip ({{ section.tables[0].rows[1][1] }})</h3>
      <J3ScrollArea horizontal label="Long command" class="docs-strip">
        <div class="docs-log-row">{{ steps.join(" → ") }} → Release prepared</div>
      </J3ScrollArea>
      <h3>3. Small / rounded ({{ section.tables[0].rows[2][1] }})</h3>
      <J3ScrollArea label="Recent jobs" class="docs-compact">
        <J3ListRow v-for="n in 8" :key="n" :title="`Job ${n}`" />
      </J3ScrollArea>
    </template>

    <template #body-state-table="{ section }">
      <DocTable v-bind="section.tables[0]" class="docs-state-table" stacked>
        <template #cell="{ column, value }">
          <code v-if="column === 'State'" class="docs-state-name">{{ value }}</code>
          <span v-else-if="column === 'Value'" class="docs-state-value">{{ value }}</span>
          <template v-else>{{ value }}</template>
        </template>
      </DocTable>
      <p>{{ section.paragraphs[0] }}</p>
      <DocTable v-bind="section.tables[1]" />
    </template>

    <template #section-v-j3-scroll>
      <J3Code lang="vue" :text="example" label="vue · vertical log" />
    </template>

    <template #body-css="{ section }">
      <J3Code lang="css" :text="css(section.tables[0].rows)" label="Resolved values · CSS" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
h3 > small {
  color: var(--color-v5-text);
  font-size: inherit;
  font-weight: 400;
}

.docs-scrollbar {
  gap: var(--v5-size-space-24);
}

.docs-intro {
  max-width: var(--measure);
  margin: calc(-1 * var(--v5-size-space-16)) 0 0;
}

/* On touch the page head leaves 20 px instead of 32 px, so 4 px less keeps the text 16 px under it. */
@media (pointer: coarse) {
  .docs-intro {
    margin-top: calc(-1 * var(--v5-size-space-4));
  }
}

.docs-scrollbar :deep(.docs-section > h3) {
  margin-top: var(--v5-size-space-12);
}

.docs-state-label {
  font-size: 0.6875rem;
  line-height: 1rem;
}

/* v1.38 leaves 30 px above this row; the page gap already gives 24. */
.docs-scrollbar > :deep(.docs-next-links) {
  margin-top: var(--v5-size-space-6);
  line-height: 1.125rem;
}

/* The direction control stands beside its heading. */
.docs-scrollbar :deep(#live-areas) {
  grid-template-columns: minmax(0, 1fr) auto;
}

.docs-scrollbar :deep(#live-areas > *) {
  grid-column: 1 / -1;
  min-width: 0;
}

.docs-scrollbar :deep(#live-areas > h2) {
  grid-column: 1;
  justify-self: start;
}

.docs-scrollbar :deep(#live-areas > .docs-direction) {
  grid-area: 1 / 2;
  align-self: center;
  margin-top: calc(-1 * var(--v5-size-space-12));
}

.docs-state-table.docs-table-fit :deep(td) {
  font-size: var(--v5-type-font-ui);
}

.docs-state-name {
  display: block;
  width: fit-content;
  padding: 0.1em 0.3em;
  line-height: 1.125rem;
}

.docs-state-value {
  color: var(--color-v5-muted);
}

@media (max-width: 700px) {
  .docs-state-table.docs-table-fit :deep(td:first-child) {
    padding-block: 0;
  }
}

@media (min-width: 701px) {
  .docs-state-table.docs-table-fit :deep(td) {
    padding-block: 15px;
  }
}

.docs-log-row {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-12);
  height: 26px;
  padding-inline: 14px;
  font-size: 0.75rem;
  line-height: 18px;
}

.docs-log-row > .docs-log-icon {
  color: var(--color-v5-green);
}

.docs-log-row > small {
  color: var(--color-v5-muted);
  font-size: 0.6875rem;
  line-height: 1rem;
}

.docs-held {
  position: relative;
  height: 176px;
  overflow: hidden;
  border: 1px solid var(--color-v5-line);
}

.docs-held-gutter {
  position: absolute;
  inset: 0 0 0 auto;
  width: var(--v5-size-gutter);
  color: var(--color-v5-line);
}

.docs-held-gutter > i {
  position: absolute;
  top: var(--v5-size-space-16);
  left: 50%;
  width: var(--v5-size-space-2);
  height: 43.2px;
  border-radius: 999px;
  background: var(--color-v5-line);
  translate: -50%;
}

/* Built like the arrows of J3ScrollArea, so both ends are drawn on the same pixels. */
.docs-held-arrow {
  position: absolute;
  display: grid;
  place-items: center;
  width: var(--v5-size-gutter);
  height: 9px;
  opacity: 0;
}

.docs-held-arrow + .docs-held-arrow {
  bottom: 0;
  transform: rotate(180deg);
}

.docs-held-gutter.is-expanded {
  color: var(--color-v5-edge);
}

.docs-held-gutter.is-expanded > i {
  width: var(--v5-size-space-4);
  background: var(--color-v5-edge);
}

.docs-held-gutter.is-expanded > .docs-held-arrow {
  opacity: 1;
}

.docs-log {
  height: 208px;
  border: 1px solid var(--color-v5-line);
}

.docs-log.is-horizontal {
  height: 124px;
}

.docs-log-position {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-8);
  padding: var(--v5-size-space-6) var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
  border-top: 0;
  color: var(--color-v5-muted);
  font-size: 0.75rem;
  line-height: 18px;
}

.docs-log-position > .docs-log-icon {
  color: var(--color-v5-accent);
}

.docs-strip {
  height: 48px;
}

.docs-compact {
  height: 108px;
  border: 1px solid var(--color-v5-line);
}
</style>
