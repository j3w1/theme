<script setup lang="ts">
import { computed, inject, onUnmounted, ref, ssrContextKey, useId, useSlots, watch } from "vue";
import { useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import J3LoadingIndicator from "./J3LoadingIndicator.vue";
import J3Progress from "./J3Progress.vue";
import {
  messageIcon,
  messageRole,
  messageTone,
  toastDefaults,
  type J3MessageEvents,
  type J3MessageSlots,
  type J3ToastProps,
} from "../metadata/messages";

export type { J3MessageEvents, J3MessageSlots, J3MessageState, J3MessageTone, J3ToastProps } from "../metadata/messages";

const props = withDefaults(defineProps<J3ToastProps>(), toastDefaults);
const emit = defineEmits<J3MessageEvents>();
defineSlots<J3MessageSlots>();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const isServer = typeof window === "undefined" || inject(ssrContextKey, undefined) !== undefined;
const hasProgress = computed(() => typeof props.progress === "number" && Number.isFinite(props.progress));
const clampedProgress = computed(() => (hasProgress.value ? Math.min(100, Math.max(0, props.progress!)) : undefined));
const isBusy = computed(() => props.state === "busy" || hasProgress.value);
const tone = computed(() => (isBusy.value ? "info" : messageTone(props.state, toastDefaults.state)));
const role = computed(() => (isBusy.value ? "status" : messageRole(tone.value)));
const iconName = computed(() => messageIcon(tone.value));
const busyLabel = computed(() => props.title || props.message || "");
const busyText = computed(() => {
  if (!hasProgress.value) return busyLabel.value;
  return busyLabel.value ? `${busyLabel.value} (${clampedProgress.value}%)` : `(${clampedProgress.value}%)`;
});
const busyAriaLabel = computed(() => (isBusy.value && !busyText.value ? "Loading" : undefined));
// Private inline details disclosure (same pattern as C3-03); removal trigger = C2-10 (J3Disclosure).
const detailsOpen = ref(false);
const detailsId = useId();

const MAX_TIMEOUT_MS = 2_147_483_647;
let timerId: ReturnType<typeof setTimeout> | undefined;
const clearDismissTimer = () => {
  if (timerId !== undefined) {
    clearTimeout(timerId);
    timerId = undefined;
  }
};

const scheduleDismiss = (remainingMs: number) => {
  if (remainingMs <= MAX_TIMEOUT_MS) {
    timerId = setTimeout(() => {
      timerId = undefined;
      emit("close");
    }, remainingMs);
    return;
  }
  timerId = setTimeout(() => {
    timerId = undefined;
    scheduleDismiss(remainingMs - MAX_TIMEOUT_MS);
  }, MAX_TIMEOUT_MS);
};

const handleClose = () => {
  clearDismissTimer();
  emit("close");
};

watch(
  () => [props.duration, props.message, props.title, props.state] as const,
  ([duration]) => {
    clearDismissTimer();
    if (!isServer && typeof duration === "number" && Number.isFinite(duration) && duration > 0) {
      scheduleDismiss(duration);
    }
  },
  { immediate: true },
);

onUnmounted(clearDismissTimer);
</script>

<template>
  <div
    :class="['j3-toast', `j3-toast--${tone}`, { 'j3-toast--busy': isBusy, 'j3-toast--inline': inline }]"
    :role="role"
    :aria-label="busyAriaLabel"
    :data-floating="floating ? '' : undefined"
    data-j3-cmp="J3Toast"
    :data-j3-selectable="String(selectable)"
  >
    <template v-if="isBusy">
      <J3LoadingIndicator label="" aria-hidden="true" :selectable="selectable" />
      <span v-if="busyText" class="j3-toast-busy-text">{{ busyText }}</span>
      <J3Progress
        v-if="hasProgress"
        :value="clampedProgress"
        :label="busyLabel || 'Progress'"
        :selectable="selectable"
      />
    </template>
    <template v-else>
      <div class="j3-toast-copy">
        <strong class="j3-toast-title">
          <span class="j3-toast-glyph" aria-hidden="true">
            <J3Icon :name="iconName" :size="14" :selectable="selectable" />
          </span>
          <template v-if="title">{{ title }}</template>
        </strong>
        <template v-if="slots.default"><slot /></template>
        <span v-else-if="message" class="j3-toast-message">{{ message }}</span>
        <div v-if="details" :class="['j3-toast-details', { 'j3-toast-details--open': detailsOpen }]">
          <button
            type="button"
            class="j3-toast-details-toggle"
            :aria-expanded="detailsOpen"
            :aria-controls="detailsId"
            @click="detailsOpen = !detailsOpen"
          >
            <span class="j3-toast-details-label">Details</span>
            <span class="j3-toast-details-chev" aria-hidden="true">›</span>
          </button>
          <div :id="detailsId" :hidden="!detailsOpen" class="j3-toast-details-body">
            <code class="j3-toast-details-code">{{ details }}</code>
          </div>
        </div>
      </div>
      <J3Button
        v-if="retry"
        variant="tertiary"
        class="j3-toast-retry"
        :selectable="selectable"
        @click="emit('retry')"
      >Retry</J3Button>
    </template>
    <slot name="actions" />
    <J3Button
      v-if="closable"
      variant="tertiary"
      icon="close"
      aria-label="Dismiss"
      class="j3-toast-close"
      :selectable="selectable"
      @click="handleClose"
    />
  </div>
</template>
