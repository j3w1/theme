<script setup lang="ts">
import { computed, ref, useSlots, useTemplateRef, watch } from "vue";
import J3Button from "./J3Button.vue";
import { useJ3Config, useSelectable } from "../config";
import type { J3ButtonVariant } from "../metadata/button";
import {
  splitButtonDefaults,
  type J3SplitButtonEvents,
  type J3SplitButtonProps,
  type J3SplitButtonSlots,
} from "../metadata/split-button";

export type {
  J3SplitButtonEvents,
  J3SplitButtonOption,
  J3SplitButtonOptionObject,
  J3SplitButtonProps,
  J3SplitButtonSlots,
  J3SplitButtonVariant,
} from "../metadata/split-button";

const props = withDefaults(defineProps<J3SplitButtonProps>(), splitButtonDefaults);
const emit = defineEmits<J3SplitButtonEvents>();
defineSlots<J3SplitButtonSlots>();

const slots = useSlots();
const config = useJ3Config();
const selectable = useSelectable("chrome", () => props.selectable);
const root = useTemplateRef<HTMLElement>("root");
const trigger = useTemplateRef<InstanceType<typeof J3Button>>("trigger");

const internalOpen = ref(false);
const triggerDisabled = computed(() => Boolean(props.disabled || props.loading));
const isOpen = computed(() => !triggerDisabled.value && (props.open !== undefined ? props.open : internalOpen.value));
const mainVariant = computed<J3ButtonVariant>(() => (props.variant === "outline" ? "secondary" : props.variant));
const resolvedIcon = computed(() => props.icon || (props.iconOnly && !slots.icon ? "play" : undefined));
const mainAriaLabel = computed(() => props.label || "Run action");

const rootDataAttrs = computed<Record<string, string>>(() => ({ "data-variant": props.variant }));

function setOpen(next: boolean): void {
  if (triggerDisabled.value && next) return;
  const current = isOpen.value;
  if (props.open === undefined) internalOpen.value = next;
  if (next !== current) emit("update:open", next);
}

watch(
  [triggerDisabled, () => props.open],
  ([off, controlledOpen]) => {
    if (!off) return;
    const wasOpen = controlledOpen !== undefined ? controlledOpen : internalOpen.value;
    internalOpen.value = false;
    if (wasOpen) emit("update:open", false);
  },
  { immediate: true },
);

watch(
  [isOpen, root],
  ([open, host], _, onCleanup) => {
    if (!open || !host) return;
    const doc = host.ownerDocument;
    const onOutside = (event: Event) => {
      const path = typeof event.composedPath === "function" ? event.composedPath() : [];
      const inside = path.length > 0
        ? path.includes(host)
        : event.target instanceof Node && host.contains(event.target);
      if (!inside) setOpen(false);
    };
    doc.addEventListener("pointerdown", onOutside, true);
    doc.addEventListener("focusin", onOutside, true);
    onCleanup(() => {
      doc.removeEventListener("pointerdown", onOutside, true);
      doc.removeEventListener("focusin", onOutside, true);
    });
  },
  { immediate: true, flush: "post" },
);

function onMainClick(event: MouseEvent): void {
  if (props.disabled || props.loading) return;
  if (isOpen.value) setOpen(false);
  emit("click", event);
}

function onTriggerClick(): void {
  if (triggerDisabled.value) return;
  setOpen(!isOpen.value);
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && isOpen.value) {
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
    trigger.value?.focus();
    return;
  }
  if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !triggerDisabled.value) {
    const triggerEl = trigger.value?.$el as HTMLElement | null | undefined;
    const target = event.target as Node | null;
    if (triggerEl && target && triggerEl.contains(target)) {
      event.preventDefault();
      setOpen(true);
    }
  }
}
</script>

<template>
  <div
    ref="root"
    :class="[
      'j3-split-button',
      {
        'j3-split-button--outline': variant === 'outline',
        'j3-split-button--open': isOpen,
        'j3-split-button--disabled': disabled,
      },
    ]"
    data-j3-cmp="J3SplitButton"
    v-bind="rootDataAttrs"
    :data-j3-selectable="String(selectable)"
    :data-j3-motion="config.motion === 'reduce' ? 'reduce' : undefined"
    @keydown="onKeydown"
  >
    <J3Button
      class="j3-split-button-main"
      :variant="mainVariant"
      :icon="resolvedIcon"
      :disabled="disabled"
      :loading="loading"
      :selectable="selectable"
      :aria-label="mainAriaLabel"
      @click="onMainClick"
    >
      <template v-if="$slots.icon" #icon><slot name="icon" /></template>
      <template v-if="!iconOnly" #default><span class="j3-split-button-text">{{ label }}</span></template>
    </J3Button>
    <J3Button
      ref="trigger"
      class="j3-split-button-trigger"
      variant="secondary"
      :disabled="triggerDisabled"
      :selectable="selectable"
      aria-label="More actions"
      aria-haspopup="menu"
      :aria-expanded="isOpen ? 'true' : 'false'"
      @click="onTriggerClick"
    >
      <span class="j3-split-button-chevron-wrap" aria-hidden="true">
        <svg
          class="j3-split-button-chevron"
          width="8"
          height="5"
          viewBox="0 0 8 5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          focusable="false"
        >
          <path d="M.75 .75 4 4.25 7.25 .75" />
        </svg>
      </span>
    </J3Button>
  </div>
</template>
