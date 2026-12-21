<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, useAttrs, useId, useSlots, useTemplateRef, warn, watch } from "vue";
import { useSelectable } from "../config";
import {
  dialogDefaults,
  type J3DialogEvents,
  type J3DialogMethods,
  type J3DialogProps,
  type J3DialogSlots,
} from "../metadata/dialog";
import { useDrag, useModalDialog } from "../primitives/modal";
import J3Button from "./J3Button.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

export type {
  J3DialogEvents,
  J3DialogMethods,
  J3DialogProps,
  J3DialogSlots,
  J3DialogWidth,
} from "../metadata/dialog";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<J3DialogProps>(), dialogDefaults);
const emit = defineEmits<J3DialogEvents>();
defineSlots<J3DialogSlots>();

const attrs = useAttrs();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const specimen = inject<boolean>("j3-specimen", false);
const titleId = useId();
const surface = useTemplateRef<HTMLElement>("surface");

const resolvedTitle = computed(() => props.title?.trim() ?? "");
function readTrimmedAttr(k1: string, k2: string): string | undefined {
  const raw = attrs[k1] ?? attrs[k2];
  return typeof raw === "string" && raw.trim() ? raw.trim() : undefined;
}
const explicitAriaLabelledby = computed(() => readTrimmedAttr("aria-labelledby", "ariaLabelledby"));
const resolvedLabel = computed(() => props.label?.trim() || readTrimmedAttr("aria-label", "ariaLabel"));
const labelTick = ref(0);
let labelObserver: MutationObserver | null = null;

function labelRoot(): Document | null {
  const root = surface.value?.getRootNode();
  return (root && "getElementById" in root ? root : typeof document !== "undefined" ? document : null) as Document | null;
}

function stopLabelObserver(): void {
  labelObserver?.disconnect();
  labelObserver = null;
}

function syncLabelObserver(): void {
  stopLabelObserver();
  const root = explicitAriaLabelledby.value && typeof MutationObserver === "function" ? labelRoot() : null;
  if (!root) return;
  labelObserver = new MutationObserver(() => { labelTick.value++; });
  labelObserver.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["id", "aria-label", "alt"], characterData: true });
}

const activeAriaLabelledby = computed(() => {
  void labelTick.value;
  const ids = explicitAriaLabelledby.value;
  if (ids) {
    const lookup = labelRoot();
    if (
      !lookup ||
      ids.split(/\s+/).some((id) => {
        const el = id ? lookup.getElementById(id) : null;
        return Boolean(el && (el.textContent?.trim() || el.getAttribute("aria-label")?.trim() || el.getAttribute("alt")?.trim()));
      })
    ) {
      return ids;
    }
  }
  return resolvedTitle.value ? titleId : undefined;
});
const accessibleLabel = computed(() => (activeAriaLabelledby.value ? undefined : resolvedLabel.value || "Dialog"));
const widthClass = computed(() => (props.width === "md" || props.width === "lg" ? `j3-dialog--${props.width}` : "j3-dialog--sm"));
const rootAttrs = computed(() => {
  const {
    class: _cls,
    "aria-label": _ariaLabel,
    ariaLabel: _ariaLabelCamel,
    "aria-labelledby": _ariaLabelledby,
    ariaLabelledby: _ariaLabelledbyCamel,
    ...rest
  } = attrs;
  return rest;
});

onMounted(() => {
  if (!activeAriaLabelledby.value && !resolvedLabel.value) {
    warn("J3Dialog: a dialog needs an accessible name. Set title or label, or pass aria-label or aria-labelledby.");
  }
});

watch(
  [explicitAriaLabelledby, () => props.open],
  () => {
    labelTick.value++;
    syncLabelObserver();
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(stopLabelObserver);

function openDialog(): void {
  if (!props.open) emit("update:open", true);
}

function close(): void {
  if (props.open) emit("update:open", false);
}

const {
  bodyUnderflow,
  isBusyNow,
  requestDismiss,
  onSubmit,
  onClose,
  onPointerDown,
  onClick,
  onCancel,
  onKeydown,
  onBodyScroll,
} = useModalDialog({
  open: () => props.open,
  persistent: () => props.persistent,
  busy: () => props.busy,
  specimen,
  surface,
  emitClose: close,
});

function dismissClose(): void {
  requestDismiss("close");
}

const capture = useDrag();

function onHeaderPointerDown(event: PointerEvent): void {
  const el = surface.value;
  if (
    specimen ||
    !el ||
    props.persistent ||
    isBusyNow() ||
    !el.classList.contains("j3-drawer") ||
    (event.target as Element | null)?.closest("button, a, input")
  ) {
    return;
  }
  const left = el.classList.contains("j3-drawer--start");
  const bottom = !left && typeof window !== "undefined" && Boolean(window.matchMedia?.("(max-width: 600px)").matches);
  const axis = bottom ? "clientY" : "clientX";
  const sign = left ? -1 : 1;
  const start = event[axis];
  const extent = bottom ? el.offsetHeight : el.offsetWidth;
  let travel = 0;
  capture(event, {
    move: (ev) => {
      travel = Math.min(extent, Math.max(0, sign * (ev[axis] - start)));
      el.style.translate = bottom ? `0 ${travel}px` : `${sign * travel}px 0`;
    },
    commit: () => {
      if (travel > Math.min(100, extent * 0.35)) requestDismiss("swipe");
    },
    finish: () => {
      el.style.removeProperty("translate");
    },
  });
}

defineExpose<J3DialogMethods>({ open: openDialog, close });
</script>

<template>
  <component
    :is="specimen ? 'section' : 'dialog'"
    ref="surface"
    data-j3-cmp="J3Dialog"
    v-bind="rootAttrs"
    :role="specimen ? undefined : 'dialog'"
    :aria-labelledby="activeAriaLabelledby"
    :aria-label="accessibleLabel"
    :aria-modal="specimen ? undefined : 'true'"
    :class="[
      'j3-dialog',
      widthClass,
      attrs.class,
      {
        'j3-dialog--inline': specimen,
        'j3-dialog--fullscreen-mobile': fullscreenMobile,
      },
    ]"
    :data-j3-selectable="String(selectable)"
    @submit.capture="onSubmit"
    @close="onClose"
    @pointerdown="onPointerDown"
    @click="onClick"
    @cancel="onCancel"
    @keydown="onKeydown"
  >
    <div
      v-if="open"
      class="j3-dialog-content"
      :aria-busy="busy ? 'true' : undefined"
      @scroll.capture="onBodyScroll"
    >
      <header
        :class="['j3-dialog-header', { 'j3-dialog-header--actions': Boolean(slots['header-actions']) }]"
        @pointerdown="onHeaderPointerDown"
      >
        <h3 v-if="resolvedTitle" :id="titleId" class="j3-dialog-title">{{ resolvedTitle }}</h3>
        <span v-else class="j3-dialog-title" aria-hidden="true" />
        <div v-if="slots['header-actions']" class="j3-dialog-header-actions">
          <slot name="header-actions" :close="dismissClose" />
        </div>
        <J3Button
          class="j3-dialog-close"
          variant="tertiary"
          icon="close"
          aria-label="Close dialog"
          @click="dismissClose"
        />
      </header>
      <J3ScrollArea
        :class="['j3-dialog-body', { 'j3-dialog-body--underflow': bodyUnderflow }]"
        :label="resolvedTitle || resolvedLabel || 'Dialog'"
        :selectable="selectable"
      >
        <slot />
      </J3ScrollArea>
      <footer v-if="slots.footer" class="j3-dialog-footer">
        <slot name="footer" :close="dismissClose" />
      </footer>
    </div>
    <span
      v-if="!specimen"
      class="j3-dialog-sr"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >{{ open && busy ? "Working" : "" }}</span>
  </component>
</template>
