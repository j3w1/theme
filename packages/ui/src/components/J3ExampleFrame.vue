<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import { useSelectable } from "../config";
import {
  exampleFrameDefaults,
  resolvePlaygroundHref,
  type J3ExampleFrameEvents,
  type J3ExampleFrameProps,
  type J3ExampleFrameSlots,
} from "../metadata/example-frame";
import J3Button from "./J3Button.vue";
import J3Code from "./J3Code.vue";
import J3Icon from "./J3Icon.vue";

defineOptions({ name: "J3ExampleFrame" });

export type {
  J3ExampleFrameEvents,
  J3ExampleFrameProps,
  J3ExampleFrameSlots,
} from "../metadata/example-frame";

const props = withDefaults(defineProps<J3ExampleFrameProps>(), exampleFrameDefaults);
const emit = defineEmits<J3ExampleFrameEvents>();
defineSlots<J3ExampleFrameSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const sourceId = useId();
const shown = ref(Boolean(props.expanded));
const linkEl = ref<HTMLAnchorElement | null>(null);

watch(
  () => props.expanded,
  (value) => {
    shown.value = Boolean(value);
  },
);

// Tight-crop the Playground arrow SVG viewBox to its ink bounds + half 1.8 stroke (v1.38 parts.js).
function cropArrow(el: HTMLElement): void {
  const svg = el.querySelector(".j3-example-frame-arrow svg");
  if (!svg || typeof (svg as SVGSVGElement).getBBox !== "function") return;
  const box = (svg as SVGSVGElement).getBBox();
  if (!box.width || !box.height) return;
  const pad = 0.9;
  svg.setAttribute("viewBox", `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`);
  svg.setAttribute("preserveAspectRatio", "xMinYMid meet");
}

watch(
  linkEl,
  (el) => {
    if (el) cropArrow(el);
  },
  { flush: "post" },
);

const playgroundHref = computed(() => resolvePlaygroundHref(props.playground));

function onToggle(): void {
  shown.value = !shown.value;
  emit("toggle", shown.value);
}
</script>

<template>
  <div
    class="j3-example-frame"
    data-j3-cmp="J3ExampleFrame"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <slot><span>Live example</span></slot>
    <div class="j3-example-frame-bar">
      <J3Button
        class="j3-example-frame-toggle"
        variant="tertiary"
        icon="code"
        :selectable="false"
        :aria-expanded="String(shown)"
        :aria-controls="sourceId"
        @click="onToggle"
      ><span class="j3-example-frame-toggle-label">{{ shown ? "Hide code" : "Show code" }}</span></J3Button>
      <a
        v-if="playgroundHref"
        ref="linkEl"
        class="j3-example-frame-link"
        :href="playgroundHref"
      >Open in Playground<J3Icon name="arrow" class="j3-example-frame-arrow" /></a>
    </div>
    <div
      :id="sourceId"
      v-show="shown"
      class="j3-example-frame-code"
    >
      <slot name="source">
        <J3Code
          :lang="props.lang"
          :text="props.code"
          :tabs="props.tabs"
          :label="props.label"
          :line-numbers="props.lineNumbers"
          :highlights="props.highlights"
          :copyable="props.copyable"
          :wrap="props.wrap"
          :selectable="resolvedSelectable"
        />
      </slot>
    </div>
  </div>
</template>
