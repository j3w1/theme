<script setup lang="ts">
import { computed } from "vue";
import type { DocumentPage } from "../primitives/document-pages";
import J3Badge from "./J3Badge.vue";
import J3Match from "./J3Match.vue";

// One drawn page of J3DocumentViewer; the comparison draws a second one. The main one is what viewer-motion measures.
// Not exported.
const props = defineProps<{ page: DocumentPage; query: string; version?: string; main?: boolean }>();
const mark = computed<Record<string, unknown>>(() => (props.main ? { "data-j3-viewer-media": "" } : {}));
</script>

<template>
  <div class="j3-doc-viewer-sheet" v-bind="mark">
    <J3Badge v-if="version" :label="version" />
    <header v-if="page.header || page.ref" class="j3-doc-viewer-sheet-head">
      <strong v-if="page.header"><J3Match :text="page.header" :query="query" /></strong>
      <small v-if="page.ref"><J3Match :text="page.ref" :query="query" /></small>
    </header>
    <section v-for="(block, index) in page.blocks" :key="index" class="j3-doc-viewer-block">
      <h4 v-if="block.title"><J3Match :text="block.title" :query="query" /></h4>
      <p v-for="(line, at) in block.lines" :key="at"><J3Match :text="line" :query="query" /></p>
    </section>
    <footer v-if="page.footer" class="j3-doc-viewer-sheet-foot">{{ page.footer }}</footer>
  </div>
</template>
