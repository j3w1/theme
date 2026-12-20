<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { pageDefaults, pageHeight, type J3PageProps, type J3PageSlots } from "../metadata/page";
import J3PageHeader from "./J3PageHeader.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

export type { J3PageProps } from "../metadata/page";

const props = withDefaults(defineProps<J3PageProps>(), pageDefaults);
const slots = defineSlots<J3PageSlots>();
const selectable = useSelectable("content", () => props.selectable);
// A height scrolls the content in a J3ScrollArea named by the title. Its viewport is a tab stop named only by the title,
// so a page with a height needs a title, also when a header slot draws the visible heading; aria-label and
// aria-labelledby on the page name the main landmark, not the viewport.
const height = computed(() => pageHeight(props.height));
</script>

<template>
  <main
    :class="['j3-page', { 'j3-page--compact': compact }]"
    data-j3-cmp="J3Page"
    :data-j3-selectable="String(selectable)"
  >
    <slot name="header">
      <J3PageHeader v-if="title || slots.actions" :title="title" :description="description" :count="count" :level="1">
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </J3PageHeader>
    </slot>
    <J3ScrollArea v-if="height" :label="title" :style="{ height }"><slot /></J3ScrollArea>
    <slot v-else />
    <footer v-if="slots.footer" class="j3-page-footer"><slot name="footer" /></footer>
  </main>
</template>
