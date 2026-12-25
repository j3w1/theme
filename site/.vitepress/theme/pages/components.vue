<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { withBase } from "vitepress";
import { J3EmptyState, J3Icon, J3Match, J3SearchField, J3Segmented } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import { matchesAll, searchWords } from "../search";
import { data } from "./components.data";
import ComponentReference from "../components/ComponentReference.vue";
import LateBlock from "../components/LateBlock.vue";
import { vTrimIcons } from "../trim-icons";

/* Every component in the order of the sidebar, with a filter, then the example galleries, any
   component's API, the kit's tokens and the rules every component follows. */
const { model } = defineProps<{ model: DocPageModel }>();
const { tree } = data;

const ICONS: Record<string, string> = {
  Layout: "layers", "Text and content": "file", Actions: "button", Forms: "text", Navigation: "map",
  "Data display": "usage", Charts: "pulse", Feedback: "warning", Overlays: "dialog", Finance: "wallet",
  "Documents and media": "image", Messaging: "chat", "Docs kit": "file", "Developer tools": "code",
};

const query = ref("");
const count = (group: (typeof tree)[number]) => group.subgroups.reduce((sum, { components }) => sum + components.length, 0);
const shown = computed(() => {
  const words = searchWords(query.value);
  return tree.map((group) => ({
    ...group,
    subgroups: group.subgroups
      .map((subgroup) => ({
        ...subgroup,
        components: subgroup.components.filter(({ name, purpose }) => matchesAll(`${name} ${purpose} ${group.name} ${subgroup.name}`, words)),
      }))
      .filter(({ components }) => components.length),
  })).filter(({ subgroups }) => subgroups.length);
});
const total = computed(() => shown.value.reduce((sum, group) => sum + count(group), 0));
const firstKit = computed(() => shown.value.find(({ kit }) => kit)?.id);
const names = tree.flatMap(({ subgroups }) => subgroups.flatMap(({ components }) => components.map(({ name }) => name))).sort();
const TOKEN_GROUPS = ["color", "size", "type", "motion", "state"];
const tokenGroup = ref("color");
const tokens = computed(() => data.tokens.filter(({ group }) => group === tokenGroup.value));
/* The icons beside the gallery links only decorate a word. They are drawn once the page runs, into room of the same
   size, so the page's HTML stays light (A422). */
const drawn = ref(false);
onMounted(() => { drawn.value = true; });
const section = (id: string) => model.sections.find((entry) => entry.id === id);
</script>

<template>
  <div class="docs-page-body docs-overview">
    <section id="overview" tabindex="-1" aria-label="Overview">
      <J3SearchField v-model="query" class="docs-overview-filter" label="Filter components" placeholder="Search by name or task" :count="total" />
    </section>
    <J3EmptyState v-if="!total" title="No matching components" message="Try a shorter name or a task such as copy." />

    <template v-for="group in shown" :key="group.id">
      <div v-if="group.id === firstKit" class="docs-overview-kits">Kits</div>
      <section :id="group.id" class="docs-section" tabindex="-1">
        <h2><J3Icon :name="ICONS[group.name]" :size="12" /> {{ group.name }} <small>{{ count(group) }}</small></h2>
        <template v-for="subgroup in group.subgroups" :key="subgroup.name">
          <div class="docs-overview-caption">{{ subgroup.name }}</div>
          <div class="docs-overview-grid">
            <a v-for="component in subgroup.components" :key="component.name" class="docs-overview-card" :href="withBase(component.path)">
              <strong v-if="query"><J3Match :text="component.name" :query="query" /></strong>
              <strong v-else>{{ component.name }}</strong>
              <span v-if="query"><J3Match :text="component.purpose" :query="query" /></span>
              <span v-else>{{ component.purpose }}</span>
            </a>
          </div>
        </template>
        <!-- Not a paragraph: on a phone the kit sets a paragraph's link as running text, and this one stands alone. -->
        <div v-if="group.name === 'Finance' && !query" class="docs-overview-extra"><a class="j3-prose-link" :href="withBase('/finance-patterns/')"><span class="j3-prose-ink">Finance patterns</span></a></div>
      </section>
    </template>

    <section id="live-specimens" class="docs-section" tabindex="-1">
      <h2>{{ section("live-specimens")?.title }}</h2>
      <p v-for="paragraph in section('live-specimens')?.paragraphs" :key="paragraph">{{ paragraph }}</p>
      <div class="docs-specimens" :data-docs-late="drawn ? undefined : ''">
        <a v-for="link in section('live-specimens')?.links" :key="link.id" v-trim-icons class="docs-specimen" :href="link.href">
          <template v-if="link.icon"><J3Icon v-if="drawn" :name="link.icon" /><i v-else /></template>{{ link.label }}<J3Icon v-if="drawn" name="arrow" /><i v-else />
        </a>
      </div>
    </section>

    <section id="all-apis" class="docs-section" tabindex="-1">
      <h2>{{ section("all-apis")?.title }}</h2>
      <p v-for="paragraph in section('all-apis')?.paragraphs" :key="paragraph">{{ paragraph }}</p>
      <ComponentReference :names="names" :first="data.first" :interfaces="data.interfaces" />
    </section>

    <section id="theme-tokens" class="docs-section" tabindex="-1">
      <h2>{{ section("theme-tokens")?.title }}</h2>
      <!-- 36 px for the group control, 22 px for the header row, then the rows. -->
      <LateBlock class="docs-overview-tokens-block" :height="36 + 22 + 44 * tokens.length" text="Every token and its value is in the" label="Token reference" :href="withBase('/tokens/')">
        <J3Segmented v-model="tokenGroup" class="docs-overview-tokens-pick" label="Token group" :items="TOKEN_GROUPS" />
        <div role="table" :aria-label="`Theme tokens: ${tokenGroup}`" class="docs-overview-tokens">
          <div role="row" class="is-head"><span role="columnheader">Token</span><span role="columnheader">Value</span></div>
          <div v-for="token in tokens" :key="token.name" role="row">
            <span role="cell"><i v-if="token.ratio" :style="{ background: `var(${token.name})` }" /><code>{{ token.name }}</code></span>
            <span role="cell">{{ token.value }}</span>
          </div>
        </div>
      </LateBlock>
    </section>

    <section id="interaction-rules" class="docs-section" tabindex="-1">
      <h2>{{ section("interaction-rules")?.title }}</h2>
      <dl class="docs-overview-rules">
        <div v-for="[name, text] in section('interaction-rules')?.tables[0].rows" :key="name"><dt>{{ name }}</dt><dd>{{ text }}</dd></div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
#overview {
  margin-bottom: 22px;
}

.docs-overview-filter {
  width: min(320px, 100%);
}

.docs-overview h2 {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-8);
  color: var(--color-v5-rose);
}

/* What follows the groups is headed like any other page. */
.docs-overview :is(#all-apis, #theme-tokens, #interaction-rules) > h2 {
  color: var(--color-v5-heading);
}

.docs-overview h2 > small {
  color: var(--color-v5-subtle);
  font-size: var(--v5-type-font-caption);
  font-weight: 400;
  line-height: 1rem;
}

.docs-overview-caption,
.docs-overview-kits {
  color: var(--color-v5-subtle);
  font: 700 0.625rem / 0.875rem var(--v5-type-mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.docs-overview-caption {
  margin: var(--v5-size-space-4) 0 calc(-1 * var(--v5-size-space-8));
}

.docs-overview-kits {
  margin: 28px 0 var(--v5-size-space-6);
  padding: var(--v5-size-space-12) 0 var(--v5-size-space-4);
  border-top: 1px solid var(--color-v5-track);
  font-size: var(--v5-type-font-caption);
  line-height: 1rem;
  letter-spacing: 0.08em;
}

.docs-overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 226px), 1fr));
  gap: var(--v5-size-space-8);
  padding-inline-start: var(--v5-size-space-8);
}

.docs-overview-card {
  display: grid;
  align-content: start;
  gap: var(--v5-size-space-4);
  min-height: 56px;
  padding: var(--v5-size-space-8) var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
  color: var(--color-v5-rose);
  text-decoration: none;
}

.docs-overview-grid strong {
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.5rem;
}

.docs-overview-card > span {
  font-size: var(--v5-type-font-caption);
  line-height: 1.5;
}

.docs-overview-card:hover {
  border-color: var(--color-v5-active);
  background: var(--color-v5-hover);
}

.docs-overview-card:focus-visible {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: -1px;
}

.docs-overview-card:is(:hover, :focus-visible) strong {
  color: var(--color-v5-heading);
}

.docs-overview-extra {
  display: flex;
  font-size: 0.75rem;
  line-height: 1.5;
}

/* v1.38 sets the reference closer to the block above it. */
#all-apis {
  margin-top: -6px;
}

/* Smaller text on taller lines than in the sections above. */
#all-apis > p {
  font-size: 0.75rem;
  line-height: 1.375rem;
}

.docs-overview-tokens-block {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
}

.docs-overview-tokens-pick {
  justify-self: start;
}

/* The names take the width they need, and each value starts beside them. */
.docs-overview-tokens {
  display: grid;
  /* v1.38 sets the list this much closer to its neighbours. */
  margin-block: calc(-1 * var(--v5-size-space-2)) -5px;
  grid-template-columns: minmax(0, max-content) minmax(12ch, 1fr);
  font-size: var(--v5-type-font-ui);
}

.docs-overview-tokens > div {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  min-height: 44px;
}

.docs-overview-tokens > div:nth-of-type(odd):not(.is-head) {
  background: var(--color-v5-zebra);
}

.docs-overview-tokens > .is-head {
  min-height: 0;
  border-bottom: 1px solid var(--color-v5-structure);
  color: var(--color-v5-subtle);
  font-size: var(--v5-type-font-caption);
  line-height: 1rem;
}

.docs-overview-tokens > div > span {
  min-width: 0;
  padding: var(--v5-size-space-6) var(--v5-size-space-12);
}

/* The hairline between the two headings, down to the header line, as in every kit table. */
.docs-overview-tokens > .is-head > :last-child {
  position: relative;
}

.docs-overview-tokens > .is-head > :last-child::before {
  content: "";
  position: absolute;
  inset: 25% auto 0 0;
  width: 1px;
  background: var(--color-v5-header-separator);
}

.docs-overview-tokens [role="cell"] {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-8);
  overflow-wrap: anywhere;
}

.docs-overview-tokens [role="cell"]:first-child {
  padding-inline-start: 0;
}

.docs-overview-tokens code {
  min-width: 0;
}

.docs-overview-tokens i {
  flex: none;
  width: 14px;
  height: 14px;
  box-shadow: 0 0 0 1px var(--color-v5-line);
}

.docs-overview-rules {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.125rem;
}

.docs-overview-rules > div {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-8);
  padding: 7px 0;
  border-bottom: 1px solid var(--color-v5-line);
}

.docs-overview-rules dt {
  flex: none;
  min-width: 10ch;
  color: var(--color-v5-heading);
  font-weight: 700;
}

.docs-overview-rules dd {
  min-width: 0;
  margin: 0 0 0 auto;
  overflow-wrap: anywhere;
}

.docs-specimens {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 0 var(--v5-size-space-24);
}

/* A finger gets room between the rows (built html:6948). */
@media (pointer: coarse) {
  .docs-specimens {
    gap: var(--v5-size-space-8);
  }
}

.docs-specimen {
  display: flex;
  align-items: center;
  gap: var(--v5-size-link-icon-gap);
  padding: 7px var(--v5-size-space-4);
  border-bottom: 1px solid var(--color-v5-line);
  color: var(--color-v5-bright);
  font-size: 0.75rem;
  line-height: 1.6;
  text-decoration: none;
}

.docs-specimen > i {
  flex: none;
  width: var(--density-icon);
  height: var(--density-icon);
}

.docs-specimen:hover {
  color: var(--color-v5-heading);
}

.docs-specimen:focus-visible {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: -1px;
}
</style>
