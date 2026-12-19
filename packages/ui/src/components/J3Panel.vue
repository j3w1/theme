<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import { panelDefaults, panelHeight, type J3PanelProps, type J3SurfaceSlots } from "../metadata/surface";
import { useScrollMemory } from "../primitives/memory";
import { useAreaKey } from "../primitives/scroll-keys";
import { vJ3Scroll } from "../scroll";

export type { J3PanelProps } from "../metadata/surface";

const props = withDefaults(defineProps<J3PanelProps>(), panelDefaults);
defineSlots<J3SurfaceSlots>();
const selectable = useSelectable("content", () => props.selectable);
const height = computed(() => panelHeight(props.height));
const body = useTemplateRef<HTMLDivElement>("body");

// Only content with a fixed height scrolls, and only a scrollKey makes it remember its position (A8),
// through the same keys and history memory as J3ScrollArea.
const key = useAreaKey(() => (height.value ? props.scrollKey ?? "" : ""), () => memory.reread());
const memory = useScrollMemory(key, body);
</script>

<template>
  <section
    :class="['j3-panel', { 'j3-panel--compact': compact }]"
    data-j3-cmp="J3Panel"
    :data-j3-selectable="String(selectable)"
  >
    <slot name="header" />
    <div
      v-if="height"
      ref="body"
      v-j3-scroll
      class="j3-panel-body"
      :role="label ? 'region' : undefined"
      :aria-label="label"
      :style="{ height }"
    ><slot /></div>
    <slot v-else />
    <footer v-if="$slots.footer" class="j3-panel-footer"><slot name="footer" /></footer>
  </section>
</template>
