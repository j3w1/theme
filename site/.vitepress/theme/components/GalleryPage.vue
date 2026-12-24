<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";
import { useRouter } from "vitepress";
import { J3Link, J3Select } from "@j3w1/ui";
import { examplePropsFor, resolveGalleryExample } from "../examples";
import type { GalleryPageModel } from "../types";
import GallerySection from "./GallerySection.vue";

/* An example gallery page: a picker for all of them, then one live section for each component of the group. The
   trade operations page is one combined scene, and the graph page has a second view at #crown. */
const props = defineProps<{ model: GalleryPageModel; crown: boolean }>();

const GraphCrown = defineAsyncComponent(() => import("./GraphCrown.vue"));
const TradeOperationsScene = defineAsyncComponent(() => import("./TradeOperationsScene.vue"));

const router = useRouter();
const options = computed(() => props.model.groups.map(({ id, label }) => ({ id, label })));
const samples = computed(() => props.model.sections.flatMap(({ id, component }) => (component ? [{ id, component }] : [])));

function openGroup(id: string) {
  const group = props.model.groups.find((entry) => entry.id === id);
  if (group && id !== props.model.id) void router.go(group.href);
}
</script>

<template>
  <div class="docs-page-body docs-gallery-body">
    <div class="docs-gallery-nav">
      <J3Select label="Overview group" :model-value="model.id" :options="options" @update:model-value="openGroup" />
    </div>
    <section v-if="model.id === 'gallery-graph'" id="crown" :class="['docs-section', { 'docs-gallery-second-view': !crown }]" tabindex="-1">
      <GraphCrown v-if="crown" />
      <div v-else><J3Link href="#crown" label="Open compact crown layout at full width" /></div>
    </section>
    <TradeOperationsScene v-if="model.id === 'gallery-trade-operations'" :sections="model.sections" />
    <GallerySection v-for="sample in samples" :id="sample.id" :key="sample.id" :title="sample.component" :parts="[sample.component]">
      <component :is="resolveGalleryExample(sample.component)" v-bind="examplePropsFor(sample.component)" />
    </GallerySection>
  </div>
</template>
