<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import ArrowLinks from "./ArrowLinks.vue";
import DocTable from "./DocTable.vue";
import MarkedText from "./MarkedText.vue";

/* A page's own component fills these slots: `body-<section id>` draws a section's text, lists, tables and links its
   own way, `section-<section id>` adds live content under them, and `intro` stands above the first heading. */
withDefaults(defineProps<{
  model: DocPageModel;
  /** Draw the related pages as a titled section, as a plain row of links, or not at all. */
  related?: "section" | "links" | "none";
  /** A page of running text: more room above each paragraph. */
  reading?: boolean;
}>(), { related: "section" });
</script>

<template>
  <div :class="['docs-page-body', { 'is-reading': reading }]">
    <slot name="intro" />
    <section
      v-for="section in model.sections"
      :id="section.id"
      :key="section.id"
      class="docs-section"
      tabindex="-1"
    >
      <h2>{{ section.title }}</h2>
      <slot :name="`body-${section.id}`" :section="section">
        <p v-for="(paragraph, idx) in section.paragraphs" :key="idx"><MarkedText :text="paragraph" /></p>
        <ul v-if="section.bullets.length">
          <li v-for="(bullet, idx) in section.bullets" :key="idx"><MarkedText :text="bullet" /></li>
        </ul>
        <DocTable v-for="table in section.tables" :key="table.label" v-bind="table" :reading="reading" />
        <div v-if="section.links.some((link) => link.icon)" class="docs-icon-links">
          <a v-for="link in section.links" :key="link.id" :href="link.href">
            <J3Icon v-if="link.icon" :name="link.icon" />{{ link.label }}<J3Icon name="arrow" />
          </a>
        </div>
        <ul v-else-if="section.links.length">
          <li v-for="link in section.links" :key="link.id">
            <a :href="link.href">{{ link.label }}</a>
          </li>
        </ul>
      </slot>
      <slot :name="`section-${section.id}`" :section="section" />
    </section>

    <ArrowLinks v-if="related === 'links' && model.related.length" class="docs-next-links" :links="model.related" />
    <section v-else-if="related === 'section' && model.related.length" id="related" class="docs-section" tabindex="-1">
      <h2>Related</h2>
      <div class="docs-related-list">
        <a
          v-for="item in model.related"
          :key="item.id"
          :href="item.href"
        >{{ item.label }}</a>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* A page's own component draws part of these sections, so the rules reach its content too. */
/* The page's own text only: a kit component keeps its look when it stands directly in a section. */
.docs-section > :deep(:is(ul, ol):where(:not([data-j3-cmp]))) {
  padding-inline-start: 3ch;
}

.docs-section > :deep(small:where(:not([data-j3-cmp]))) {
  line-height: 1.5;
}

.is-reading > .docs-section > :deep(p:where(:not([data-j3-cmp]))) {
  margin-top: var(--v5-size-space-10);
}

.docs-page-body > .docs-next-links {
  margin-block: 18px;
  font-size: 0.75rem;
  line-height: 1.6;
}

/* v1.38 moves these rows closer only on a touch screen, not in every narrow window. */
@media (pointer: fine) {
  .docs-page-body > .docs-next-links {
    row-gap: var(--v5-size-space-12);
  }
}
</style>
