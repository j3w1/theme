<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { PROSE_ELEMENTS, proseDefaults, type J3ProseProps } from "../metadata/prose";
import { parseMarkdown } from "../primitives/markdown";
import { renderMarkdown } from "../primitives/prose-render";

export type { J3ProseElement, J3ProseProps } from "../metadata/prose";

const props = withDefaults(defineProps<J3ProseProps>(), proseDefaults);
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
const tag = computed(() => (PROSE_ELEMENTS.includes(props.as) ? props.as : proseDefaults.as));
// null renders the default slot; any Markdown, even empty, renders the tree.
const tree = computed(() => (props.markdown == null ? null : parseMarkdown(props.markdown)));
const Markdown = () => renderMarkdown(tree.value ?? [], props.selectable);
</script>

<template>
  <component
    :is="tag"
    :class="['j3-prose', { 'j3-prose--compact': compact }]"
    data-j3-cmp="J3Prose"
    :data-j3-selectable="String(selectable)"
  >
    <Markdown v-if="tree" />
    <slot v-else />
  </component>
</template>
