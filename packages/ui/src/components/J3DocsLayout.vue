<script setup lang="ts">
import { computed, inject, provide } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import { docsLayoutDefaults, type J3DocsLayoutProps, type J3DocsLayoutSlots } from "../metadata/docs-kit";
import J3Prose from "./J3Prose.vue";

defineOptions({ name: "J3DocsLayout" });

export type { J3DocsLayoutProps, J3DocsLayoutSlots } from "../metadata/docs-kit";

const props = withDefaults(defineProps<J3DocsLayoutProps>(), docsLayoutDefaults);
defineSlots<J3DocsLayoutSlots>();

const parentConfig = useJ3Config();
const parentSelection = inject(selectionKey, null);
const scopedSelection = computed<J3Selectable | undefined>(() => props.selectable ?? parentSelection?.value);
provide(selectionKey, scopedSelection);
provide(
  J3_CONFIG_KEY,
  computed(() =>
    props.selectable === undefined
      ? parentConfig.value
      : resolveConfig(parentConfig.value, { selectable: props.selectable }),
  ),
);
const resolvedSelectable = useSelectable("content", () => props.selectable);
</script>

<template>
  <div
    :class="['j3-docs-layout', { 'j3-docs-layout--wide': wide }]"
    data-j3-cmp="J3DocsLayout"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <aside class="j3-docs-layout-nav">
      <slot name="navigation">Contents</slot>
    </aside>
    <slot>
      <J3Prose as="div" class="j3-docs-layout-content" :selectable="scopedSelection">Guide content</J3Prose>
    </slot>
    <slot name="outline">
      <span class="j3-docs-layout-outline">On this page</span>
    </slot>
  </div>
</template>
