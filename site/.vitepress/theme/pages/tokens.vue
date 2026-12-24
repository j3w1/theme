<script setup lang="ts">
import { computed, defineAsyncComponent, hydrateOnInteraction, ref } from "vue";
import {
  J3Cluster, J3Code, J3EmptyState, J3ScrollArea, J3SearchField, J3Segmented, J3Select,
} from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import { matchesAll, searchWords } from "../search";
import { data as tokens } from "./tokens.data";

/* Every token with a filter. */
defineProps<{ model: DocPageModel }>();

/* One observer for all rows. It answers after the page has started, so the first rows do not add to that work. */
let watcher: IntersectionObserver | undefined;
const starts = new WeakMap<Element, () => void>();
function whenSeen(row: Element, start: () => void) {
  if (typeof IntersectionObserver !== "function") return start();
  watcher ??= new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) starts.get(target)?.();
  });
  starts.set(row, start);
  watcher.observe(row);
}

// All rows are in the page. A row starts when it comes into view or takes the focus.
const TokenRow = defineAsyncComponent({
  loader: () => import("../components/TokenRow.vue"),
  hydrate(hydrate, forEachElement) {
    let started = false;
    const unwatch = () => forEachElement((row) => { watcher?.unobserve(row); });
    const start = () => {
      if (started) return;
      started = true;
      unwatch();
      hydrate();
    };
    forEachElement((row) => { whenSeen(row, start); });
    const stop = hydrateOnInteraction("focusin")(start, forEachElement);
    return () => {
      unwatch();
      stop?.();
    };
  },
});

const source = ref("Bundle");
const query = ref("");
const group = ref("All");
const all = computed(() => (source.value === "Bundle" ? tokens.bundle : tokens.reference));
const groups = computed(() => ["All", ...new Set(all.value.map((token) => token.group))]);
const shown = computed(() => {
  const words = searchWords(query.value);
  return all.value.filter((token) =>
    (group.value === "All" || token.group === group.value)
    && matchesAll(`${token.name} ${token.value} ${token.group}`, words));
});

// Both lists share their column widths, so switching between them moves nothing.
const everyToken = [...tokens.bundle, ...tokens.reference];
const widest = (key: "name" | "group") => Math.max(...everyToken.map((token) => token[key].length));
const columns = { "--docs-names": `${widest("name") + 2}ch`, "--docs-groups": `${widest("group")}ch` };

const example = ".page-title { color: var(--color-v5-heading); font-size: var(--v5-type-font-h1); }";
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #section-all-tokens>
      <J3Segmented v-model="source" class="docs-start" label="Token source" :items="['Bundle', 'Design reference']" @update:model-value="group = 'All'" />
      <J3Cluster align="end" class="docs-token-tools">
        <J3SearchField v-model="query" label="Filter tokens" placeholder="Name or value" :count="shown.length" />
        <J3Select v-model="group" label="Group" :options="groups" />
      </J3Cluster>
      <J3ScrollArea both class="docs-tokens" :style="columns" label="Filtered tokens">
        <div v-if="shown.length" role="table" aria-label="Tokens">
          <div role="row" class="docs-token is-head">
            <span role="columnheader">Token</span><span role="columnheader">Group</span><span role="columnheader">Value</span>
          </div>
          <TokenRow v-for="token in shown" :key="token.name" :token="token" :query="query" />
        </div>
        <J3EmptyState v-else title="No matching tokens" message="Clear the group or shorten the query." />
      </J3ScrollArea>
    </template>
    <template #section-use-a-token>
      <J3Code lang="css" label="CSS" :text="example" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-start {
  justify-self: start;
}

/* The 24 px select centres on the 34 px search field. */
.docs-token-tools > :last-child {
  margin-block: 5px;
}

.docs-tokens {
  height: 370px;
}
</style>

<!-- Not scoped: the rows are drawn by TokenRow. -->
<style>
.docs-token {
  display: grid;
  grid-template-columns: var(--docs-names) var(--docs-groups) minmax(18ch, 1fr) 24px;
  align-items: center;
  column-gap: var(--v5-size-space-8);
  min-width: calc(var(--docs-names) + var(--docs-groups) + 18ch + 72px);
  padding: var(--v5-size-space-4) var(--v5-size-space-12);
}

.docs-token:nth-of-type(odd):not(.is-head) {
  background: var(--color-v5-zebra);
}

.docs-token.is-head {
  position: sticky;
  z-index: 2;
  top: 0;
  border-bottom: 1px solid var(--color-v5-structure);
  background: var(--color-v5-canvas);
  color: var(--color-v5-subtle);
  font-size: var(--v5-type-font-caption);
  line-height: 1rem;
}

/* The hairline between two headings, down to the header line, as in every kit table. */
.docs-token.is-head > :not(:first-child) {
  position: relative;
}

.docs-token.is-head > :not(:first-child)::before {
  content: "";
  position: absolute;
  inset: calc(25% - var(--v5-size-space-4)) auto calc(-1 * var(--v5-size-space-4)) calc(var(--v5-size-space-8) / -2);
  width: 1px;
  background: var(--color-v5-header-separator);
}

/* The name stays in view while the list scrolls sideways. */
.docs-token > :first-child {
  position: sticky;
  z-index: 1;
  left: 0;
  background: inherit;
}

.docs-token:not(.is-head, :nth-of-type(odd)) > :first-child {
  background: var(--color-v5-canvas);
}

.docs-token:not(.is-head) > :last-child {
  display: grid;
  min-height: 32px;
}

.docs-token-name {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-v5-bright);
  font: inherit;
  text-decoration: underline 1px var(--color-v5-control);
  text-underline-offset: 3px;
}

.docs-token-name:hover {
  color: var(--color-v5-heading);
}

.docs-token-name > code {
  color: inherit;
}

.docs-token-value {
  overflow-wrap: anywhere;
}

.docs-token-value > i {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-inline-end: 1ch;
  border: 1px solid var(--color-v5-line);
  vertical-align: middle;
}

.docs-token-card {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: var(--v5-size-space-4) var(--v5-size-space-8);
  margin: 0;
  font-size: var(--v5-type-font-ui);
}

.docs-token-card dt {
  color: var(--color-v5-rose);
}

.docs-token-card dd {
  margin: 0;
  overflow-wrap: anywhere;
}

/* On phones a row is two lines: the name and group, then the value. */
@media (max-width: 800px) {
  .docs-token.is-head {
    display: none;
  }

  .docs-token {
    grid-template-columns: minmax(0, 1fr) auto 24px;
    gap: var(--v5-size-space-4) var(--v5-size-space-8);
    min-width: 0;
    padding: var(--v5-size-space-8);
  }

  .docs-token > :first-child {
    position: static;
    overflow-wrap: anywhere;
  }

  .docs-token-value {
    grid-area: 2 / 1 / auto / 3;
  }

  .docs-token > :last-child {
    grid-area: 1 / 3 / span 2 / auto;
  }
}
</style>
