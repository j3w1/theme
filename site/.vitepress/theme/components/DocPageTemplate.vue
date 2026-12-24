<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import ArrowLinks from "./ArrowLinks.vue";
import DocTable from "./DocTable.vue";
import MarkedText from "./MarkedText.vue";

/* A page's own component fills these slots: `body-<section id>` draws a section's text, lists and tables its own
   way, and `section-<section id>` adds live content under them. */
withDefaults(defineProps<{
  model: DocPageModel;
  /** Draw the related pages as a titled section, as a plain row of links, or not at all. */
  related?: "section" | "links" | "none";
}>(), { related: "section" });
</script>

<template>
  <div class="docs-page-body">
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
        <DocTable v-for="table in section.tables" :key="table.label" v-bind="table" />
      </slot>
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
      <slot :name="`section-${section.id}`" :section="section" />
    </section>

    <ArrowLinks v-if="related === 'links' && model.related.length" :links="model.related" />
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
