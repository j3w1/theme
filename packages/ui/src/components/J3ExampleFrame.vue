<script lang="ts">
import { computed as moduleComputed, defineComponent, provide } from "vue";
import { CODE_HIGHLIGHT_ACTIVE_KEY } from "../primitives/code-registry";

export type {
  J3ExampleFrameEvents,
  J3ExampleFrameProps,
  J3ExampleFrameSlots,
} from "../metadata/example-frame";

// Scopes deferred syntax highlighting to the collapsible source panel so a J3Code in the default live example still highlights at once.
const SourceHighlightGate = defineComponent({
  name: "J3ExampleFrameHighlightGate",
  props: { active: { type: Boolean, required: true } },
  setup(gateProps, { slots }) {
    provide(CODE_HIGHLIGHT_ACTIVE_KEY, moduleComputed(() => gateProps.active));
    return () => slots.default?.();
  },
});
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from "vue";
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

const props = withDefaults(defineProps<J3ExampleFrameProps>(), exampleFrameDefaults);
const emit = defineEmits<J3ExampleFrameEvents>();
defineSlots<J3ExampleFrameSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const sourceId = useId();
const shown = ref(Boolean(props.expanded));
const highlightActive = ref(shown.value);
const barEl = ref<HTMLDivElement | null>(null);
const panelEl = ref<HTMLDivElement | null>(null);
const linkEl = ref<HTMLAnchorElement | null>(null);
let collapsedDialogObserver: MutationObserver | null = null;

function stopCollapsedDialogObserver(): void {
  collapsedDialogObserver?.disconnect();
  collapsedDialogObserver = null;
}

function focusOwnToggle(): void {
  barEl.value?.querySelector<HTMLButtonElement>(":scope > .j3-example-frame-toggle")?.focus();
}

function closePanelDialogs(panel: HTMLElement): boolean {
  let closedModal = false;
  for (const dialog of panel.querySelectorAll("dialog")) {
    if (dialog.open || dialog.hasAttribute("open")) {
      closedModal = true;
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
        dialog.dispatchEvent(new Event("close"));
      }
    }
  }
  return closedModal;
}

function watchCollapsedDialogs(panel: HTMLElement): void {
  stopCollapsedDialogObserver();
  if (typeof MutationObserver === "undefined") return;
  collapsedDialogObserver = new MutationObserver(() => {
    if (shown.value) {
      stopCollapsedDialogObserver();
      return;
    }
    if (closePanelDialogs(panel)) {
      focusOwnToggle();
      void nextTick(() => {
        if (!shown.value) focusOwnToggle();
      });
    }
  });
  collapsedDialogObserver.observe(panel, {
    attributes: true,
    attributeFilter: ["open"],
    subtree: true,
  });
}

onBeforeUnmount(() => {
  stopCollapsedDialogObserver();
});

watch(
  () => props.expanded,
  (value) => {
    shown.value = Boolean(value);
  },
);

watch(
  shown,
  (next, prev) => {
    if (next) {
      highlightActive.value = true;
      stopCollapsedDialogObserver();
      return;
    }
    if (!prev) return;
    const panel = panelEl.value;
    if (!panel) return;
    const active = typeof document !== "undefined" ? document.activeElement : null;
    const hadFocus = Boolean(active instanceof Node && panel.contains(active));
    const closedModal = closePanelDialogs(panel);
    watchCollapsedDialogs(panel);
    const finalizeCollapse = (): void => {
      if (shown.value) return;
      const closedLate = closePanelDialogs(panel);
      if (hadFocus || closedModal || closedLate) {
        focusOwnToggle();
        if (closedLate) {
          void nextTick(() => {
            if (!shown.value) focusOwnToggle();
          });
        }
      }
    };
    void nextTick(() => {
      finalizeCollapse();
      void nextTick(finalizeCollapse);
    });
  },
  { flush: "pre" },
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
    <div ref="barEl" class="j3-example-frame-bar">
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
      ref="panelEl"
      v-show="shown"
      class="j3-example-frame-code"
    >
      <SourceHighlightGate :active="highlightActive">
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
      </SourceHighlightGate>
    </div>
  </div>
</template>
