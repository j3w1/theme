<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import { panelDefaults, panelHeight, type J3PanelProps, type J3SurfaceSlots } from "../metadata/surface";
import { useScrollMemory } from "../primitives/memory";
import { useAreaKey } from "../primitives/scroll-keys";
import { vJ3Scroll } from "../scroll";
import J3PageHeader from "./J3PageHeader.vue";

export type { J3PanelProps } from "../metadata/surface";

const props = withDefaults(defineProps<J3PanelProps>(), panelDefaults);
const slots = defineSlots<J3SurfaceSlots>();
const selectable = useSelectable("content", () => props.selectable);
const height = computed(() => panelHeight(props.height));
const body = useTemplateRef<HTMLDivElement>("body");
// As v1.38's area(p.title, …): the scrolling content is named by the title unless label names it.
const name = computed(() => props.label || props.title || undefined);

// Only content with a fixed height scrolls, and only a scrollKey makes it remember its position (A8),
// through the same keys and history memory as J3ScrollArea.
const key = useAreaKey(() => (height.value ? props.scrollKey ?? "" : ""), () => memory.reread(), undefined, () => memory.close());
const memory = useScrollMemory(key, body, undefined, undefined, () => props.refreshing);
</script>

<template>
  <section
    :class="['j3-panel', { 'j3-panel--compact': compact }]"
    data-j3-cmp="J3Panel"
    :data-j3-selectable="String(selectable)"
  >
    <slot name="header">
      <J3PageHeader v-if="title || slots.actions" :title="title" :description="description" :count="count" :level="2">
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </J3PageHeader>
    </slot>
    <div
      v-if="height"
      ref="body"
      v-j3-scroll
      class="j3-panel-body"
      :role="name ? 'region' : undefined"
      :aria-label="name"
      :style="{ height }"
    ><slot /></div>
    <slot v-else />
    <footer v-if="slots.footer" class="j3-panel-footer"><slot name="footer" /></footer>
  </section>
</template>
