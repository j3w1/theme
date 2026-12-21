<script setup lang="ts">
import { computed, onMounted, ref, useSlots, useTemplateRef, watch } from "vue";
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

function setOpen(next: boolean): void {
  if (triggerDisabled.value && next) return;
  const current = isOpen.value;
  if (props.open === undefined) internalOpen.value = next;
  if (next !== current) emit("update:open", next);
}

watch(triggerDisabled, (off) => {
  if (!off) return;
  const wasOpen = props.open !== undefined ? props.open : internalOpen.value;
  internalOpen.value = false;
  if (wasOpen) emit("update:open", false);
});

onMounted(() => {
  watch(isOpen, (open, _, onCleanup) => {
    if (!open) return;
    const host = root.value;
    if (!host) return;
    const doc = host.ownerDocument;
    const onOutside = (event: PointerEvent) => {
      if (!event.composedPath().includes(host)) setOpen(false);
    };
    doc.addEventListener("pointerdown", onOutside, true);
    onCleanup(() => doc.removeEventListener("pointerdown", onOutside, true));
  }, { immediate: true, flush: "post" });
});

function onMainClick(event: MouseEvent): void {
  if (props.disabled || props.loading) return;
  if (isOpen.value) setOpen(false);
  emit("click", event);
}

function onTriggerClick(): void {
  if (triggerDisabled.value) return;
  setOpen(!isOpen.value);
}

function onTriggerKeydown(event: KeyboardEvent): void {
  if (triggerDisabled.value) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    setOpen(true);
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || !isOpen.value) return;
  event.preventDefault();
  event.stopPropagation();
  setOpen(false);
  trigger.value?.focus();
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
    :data-variant="variant"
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
      <template v-if="!iconOnly" #default>{{ label }}</template>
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
      @keydown="onTriggerKeydown"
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
