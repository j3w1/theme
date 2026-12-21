<script setup lang="ts">
import { computed, inject, onMounted, useAttrs, useId, useSlots, useTemplateRef, warn } from "vue";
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
const hasTitle = computed(() => Boolean(resolvedTitle.value));
const explicitAriaLabel = computed(() => {
  const raw = attrs["aria-label"] ?? attrs["ariaLabel"];
  return typeof raw === "string" && raw.trim() ? raw.trim() : undefined;
});
const explicitAriaLabelledby = computed(() => {
  const raw = attrs["aria-labelledby"] ?? attrs["ariaLabelledby"];
  return typeof raw === "string" && raw.trim() ? raw.trim() : undefined;
});
const resolvedLabel = computed(() => props.label?.trim() || explicitAriaLabel.value);
const accessibleLabel = computed(() =>
  explicitAriaLabelledby.value || hasTitle.value ? undefined : resolvedLabel.value || "Dialog",
);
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
  if (!hasTitle.value && !resolvedLabel.value && !explicitAriaLabelledby.value) {
    warn("J3Dialog: a dialog needs an accessible name. Set title or label, or pass aria-label or aria-labelledby.");
  }
});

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
  const bottom = !left && typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 600px)").matches;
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
    :aria-labelledby="explicitAriaLabelledby ?? (hasTitle ? titleId : undefined)"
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
    @submit="onSubmit"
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
        <h3 v-if="hasTitle" :id="titleId" class="j3-dialog-title">{{ resolvedTitle }}</h3>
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
