<script setup lang="ts">
import { computed, inject, onErrorCaptured, ref, ssrContextKey, useId } from "vue";
import { useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import {
  ERROR_FALLBACK_TITLE,
  errorStateDefaults,
  stateTone,
  type J3ErrorStateEvents,
  type J3ErrorStateMethods,
  type J3ErrorStateProps,
  type J3StateSlots,
} from "../metadata/states";

export type { J3ErrorStateEvents, J3ErrorStateMethods, J3ErrorStateProps } from "../metadata/states";

const props = withDefaults(defineProps<J3ErrorStateProps>(), errorStateDefaults);
const emit = defineEmits<J3ErrorStateEvents>();
defineSlots<J3StateSlots>();
const selectable = useSelectable("content", () => props.selectable);
const isServer = typeof window === "undefined" || inject(ssrContextKey, undefined) !== undefined;
const tone = computed(() => stateTone(props.state, errorStateDefaults.state));
const detailsOpen = ref(false);
const detailsId = useId();

const hasCapturedError = ref(false);
const capturedError = ref<unknown>(null);
const resetKey = ref(0);

const capturedMessage = computed(() => {
  if (!hasCapturedError.value) return undefined;
  const err = capturedError.value;
  return err instanceof Error ? err.message : String(err);
});

const capturedDetails = computed(() => {
  if (!hasCapturedError.value) return undefined;
  const err = capturedError.value;
  return err instanceof Error && err.stack ? err.stack : undefined;
});

const heading = computed(() => props.title || ERROR_FALLBACK_TITLE);
const inlineFallbackHeading = computed(() => props.title || capturedMessage.value || props.message || ERROR_FALLBACK_TITLE);
const resolvedMessage = computed(() => (hasCapturedError.value ? (capturedMessage.value || props.message) : props.message));
const resolvedDetails = computed(() => (props.details !== undefined ? props.details : capturedDetails.value));
const showRetry = computed(() => props.retry || (props.boundary && hasCapturedError.value));

const reset = () => {
  hasCapturedError.value = false;
  capturedError.value = null;
  detailsOpen.value = false;
  resetKey.value += 1;
};

defineExpose<J3ErrorStateMethods>({ reset });

onErrorCaptured((err) => {
  if (isServer) return true;
  capturedError.value = err;
  hasCapturedError.value = true;
  emit("error", err);
  return false;
});

const onRetry = () => {
  if (hasCapturedError.value) reset();
  emit("retry");
};
</script>

<template>
  <template v-if="boundary && !hasCapturedError" :key="resetKey">
    <slot />
  </template>
  <div
    v-else-if="inline && !hasCapturedError"
    class="j3-error-state j3-error-state--inline"
    role="alert"
    data-j3-cmp="J3ErrorState"
    :data-j3-selectable="String(selectable)"
  >
    <J3Icon name="warning" :size="14" class="j3-error-state-icon" />
    <span class="j3-error-state-title">
      <template v-if="title">{{ title }}</template>
      <template v-else-if="!hasCapturedError && $slots.default" :key="resetKey"><slot /></template>
      <template v-else>{{ inlineFallbackHeading }}</template>
    </span>
    <span v-if="showRetry" class="j3-error-state-sep" aria-hidden="true">·</span>
    <J3Button v-if="showRetry" variant="tertiary" class="j3-error-state-quiet-retry" @click="onRetry">Retry</J3Button>
    <slot name="actions" />
    <J3Button
      v-if="closable"
      variant="tertiary"
      icon="close"
      aria-label="Dismiss"
      class="j3-error-state-close"
      @click="emit('close')"
    />
  </div>
  <div
    v-else
    :class="['j3-error-state', `j3-error-state--${tone}`]"
    role="alert"
    data-j3-cmp="J3ErrorState"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-error-state-top">
      <J3Icon name="warning" :size="16" class="j3-error-state-icon" />
      <div class="j3-error-state-copy">
        <strong class="j3-error-state-title">{{ heading }}</strong>
        <template v-if="!hasCapturedError && $slots.default" :key="resetKey"><slot /></template>
        <span v-else-if="resolvedMessage" class="j3-error-state-message">{{ resolvedMessage }}</span>
        <div v-if="showRetry || resolvedDetails || Boolean($slots.actions)" class="j3-error-state-actions">
          <J3Button v-if="showRetry" variant="primary" class="j3-error-state-retry" @click="onRetry">Retry</J3Button>
          <slot name="actions" />
          <J3Button
            v-if="resolvedDetails"
            variant="tertiary"
            class="j3-error-state-toggle"
            :aria-expanded="detailsOpen"
            :aria-controls="detailsId"
            @click="detailsOpen = !detailsOpen"
          >
            <i class="j3-error-state-triangle" aria-hidden="true" />{{ detailsOpen ? "Hide details" : "Show details" }}
          </J3Button>
        </div>
      </div>
      <J3Button
        v-if="closable"
        variant="tertiary"
        icon="close"
        aria-label="Dismiss"
        class="j3-error-state-close"
        @click="emit('close')"
      />
    </div>
    <pre v-if="resolvedDetails" :id="detailsId" :hidden="!detailsOpen" class="j3-error-state-details">{{ resolvedDetails }}</pre>
  </div>
</template>
