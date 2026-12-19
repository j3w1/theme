<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import { scrollTrack } from "../metadata/scroll-area";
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
const key = useAreaKey(() => (height.value ? props.scrollKey ?? "" : ""), () => memory.reread());
const memory = useScrollMemory(key, body);

// As J3ScrollArea's viewport (v1.38's area()): the content is one tab stop only while it overflows, by the same
// track check its bar uses. It is measured again when the content or a direct child changes size, and on any change
// anywhere inside it (elements, inline children or bare text), so text that grows or shrinks in place counts too.
const overflows = ref(false);
function measure() {
  const el = body.value;
  overflows.value = !!el && !!(scrollTrack({ size: el.clientHeight, total: el.scrollHeight, offset: 0 }, false)
    || scrollTrack({ size: el.clientWidth, total: el.scrollWidth, offset: 0 }, true));
}
watch(body, (el, _, clean) => {
  measure();
  if (!el) return;
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
  sizes?.observe(el, { box: "border-box" });
  for (const child of el.children) sizes?.observe(child, { box: "border-box" });
  const changes = typeof MutationObserver === "function"
    ? new MutationObserver(records => {
      // Only direct children that arrive need a size observer; removed ones stop being observed.
      for (const record of records) {
        if (record.target !== el) continue;
        for (const node of record.addedNodes) if (node instanceof Element) sizes?.observe(node, { box: "border-box" });
        for (const node of record.removedNodes) if (node instanceof Element) sizes?.unobserve(node);
      }
      measure();
    })
    : null;
  changes?.observe(el, { childList: true, subtree: true, characterData: true });
  clean(() => { sizes?.disconnect(); changes?.disconnect(); });
}, { flush: "post" });
</script>

<template>
  <section
    :class="['j3-panel', { 'j3-panel--compact': compact }]"
    data-j3-cmp="J3Panel"
    :data-j3-selectable="String(selectable)"
  >
    <slot name="header">
      <J3PageHeader v-if="title || slots.actions" :title="title" :description="description" :level="2">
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
      :tabindex="overflows ? 0 : undefined"
      :style="{ height }"
    ><slot /></div>
    <slot v-else />
    <footer v-if="slots.footer" class="j3-panel-footer"><slot name="footer" /></footer>
  </section>
</template>
