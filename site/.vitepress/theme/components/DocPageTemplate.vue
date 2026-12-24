<script setup lang="ts">
import type { DocPageModel } from "../types";

defineProps<{
  model: DocPageModel;
}>();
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
      <p v-for="(paragraph, idx) in section.paragraphs" :key="idx">{{ paragraph }}</p>
      <ul v-if="section.bullets.length">
        <li v-for="(bullet, idx) in section.bullets" :key="idx">{{ bullet }}</li>
      </ul>
      <ul v-if="section.links.length">
        <li v-for="link in section.links" :key="link.id">
          <a :href="link.href">{{ link.label }}</a>
        </li>
      </ul>
      <slot :name="`section-${section.id}`" :section="section" />
    </section>

    <section v-if="model.related.length" id="related" class="docs-section" tabindex="-1">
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
