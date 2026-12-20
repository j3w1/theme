<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from "vue";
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
const Markdown = () => renderMarkdown(tree.value ?? []);

// v1.38 library.js and rules.js keep link ink and vertical separators one device pixel wide,
// including after zoom or moving the window between displays. Keep the measurement local to prose.
const pixel = shallowRef<{ style?: Record<string, string> }>({});
let resolution: MediaQueryList | undefined;
function measurePixel() {
  const ratio = window.devicePixelRatio || 1;
  pixel.value = ratio === 1 ? {} : { style: { "--_j3-prose-pixel": `calc(var(--v5-size-hair) / ${ratio})` } };
  resolution = window.matchMedia?.(`(resolution: ${ratio}dppx)`);
  resolution?.addEventListener("change", measurePixel, { once: true });
}
onMounted(measurePixel);
onBeforeUnmount(() => resolution?.removeEventListener("change", measurePixel));
</script>

<template>
  <component
    :is="tag"
    :class="['j3-prose', { 'j3-prose--compact': compact }]"
    data-j3-cmp="J3Prose"
    :data-j3-selectable="String(selectable)"
    v-bind="pixel"
  >
    <Markdown v-if="tree" />
    <slot v-else />
  </component>
</template>
