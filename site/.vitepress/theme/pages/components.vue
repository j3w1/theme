<script setup lang="ts">
import { computed, ref } from "vue";
import { withBase } from "vitepress";
import { J3EmptyState, J3Icon, J3Match, J3SearchField } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import { matchesAll, searchWords } from "../search";
import { data as tree } from "./components.data";

/* Every component in the order of the sidebar, with a filter, then the example galleries. */
const { model } = defineProps<{ model: DocPageModel }>();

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
              <strong><J3Match :text="component.name" :query="query" /></strong>
              <span><J3Match :text="component.purpose" :query="query" /></span>
            </a>
          </div>
        </template>
        <a v-if="group.name === 'Finance' && !query" class="docs-overview-extra" :href="withBase('/finance-patterns/')">Finance patterns</a>
      </section>
    </template>

    <section id="live-specimens" class="docs-section" tabindex="-1">
      <h2>{{ section("live-specimens")?.title }}</h2>
      <p v-for="paragraph in section('live-specimens')?.paragraphs" :key="paragraph">{{ paragraph }}</p>
      <div class="docs-specimens">
        <a v-for="link in section('live-specimens')?.links" :key="link.id" class="docs-specimen" :href="link.href">
          <J3Icon v-if="link.icon" :name="link.icon" />{{ link.label }}<J3Icon name="arrow" />
        </a>
      </div>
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
  gap: var(--v5-size-space-6);
  color: var(--color-v5-rose);
}

.docs-overview h2 > small {
  color: var(--color-v5-subtle);
  font-size: var(--v5-type-font-caption);
  font-weight: 400;
}

.docs-overview-caption,
.docs-overview-kits {
  color: var(--color-v5-subtle);
  font: 700 0.625rem / 14px var(--v5-type-mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.docs-overview-caption {
  margin: 4px 0 -8px;
}

.docs-overview-kits {
  margin: 28px 0 6px;
  padding: 12px 0 4px;
  border-top: 1px solid var(--color-v5-track);
  font-size: var(--v5-type-font-caption);
  line-height: 16px;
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
  padding: 8px 12px;
  border: 1px solid var(--color-v5-line);
  color: var(--color-v5-rose);
  text-decoration: none;
}

.docs-overview-grid strong {
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 24px;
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
  justify-self: start;
  font-size: var(--v5-type-font-panel);
}

.docs-specimens {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 0 var(--v5-size-space-24);
}

.docs-specimen {
  display: flex;
  align-items: center;
  gap: var(--v5-size-link-icon-gap);
  padding: 7px var(--v5-size-space-4);
  border-bottom: 1px solid var(--color-v5-line);
  color: var(--color-v5-link);
  font-size: 12px;
  line-height: 1.6;
  text-decoration: none;
}

.docs-specimen > svg {
  width: 1em;
  height: 1em;
}

.docs-specimen:hover {
  color: var(--color-v5-heading);
}

.docs-specimen:focus-visible {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: -1px;
}
</style>
