<script setup lang="ts">
import { withBase } from "vitepress";

/* One heading, its live sample and the API links under it. `parts` are the components the sample shows. A section
   with a note belongs to the combined scene, whose samples draw their own frames. */
defineProps<{
  id: string;
  title: string;
  parts: readonly string[];
  note?: string;
}>();

const pageOf = (name: string) => withBase(`/components/${name.toLowerCase()}/`);
</script>

<template>
  <section :id="id" class="docs-section" tabindex="-1">
    <h2>{{ title }}</h2>
    <div>
      <div :class="['docs-gallery-live', { 'docs-gallery-live--scene': note, 'docs-tip-room': !note && parts[0] === 'J3Tooltip', 'docs-narrow-frame': !note && parts[0] === 'J3StackBar' }]"><slot /></div>
      <div class="docs-gallery-api">
        <small>API</small>
        <a v-for="part in parts" :key="part" class="docs-gallery-part" :href="`${pageOf(part)}#api`">{{ part }}</a>
        <a v-if="!note" class="docs-gallery-open" :href="pageOf(parts[0])" :aria-label="`Open the ${parts[0]} page`">Open page</a>
      </div>
    </div>
    <p v-if="note" class="docs-gallery-note">{{ note }}</p>
  </section>
</template>
