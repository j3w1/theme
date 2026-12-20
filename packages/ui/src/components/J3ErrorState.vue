<script setup lang="ts">
import { computed, ref, useId, useSlots } from "vue";
import { useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import { ERROR_FALLBACK_TITLE, errorStateDefaults, stateTone, type J3ErrorStateProps, type J3StateSlots } from "../metadata/states";

export type { J3ErrorStateProps } from "../metadata/states";

const props = withDefaults(defineProps<J3ErrorStateProps>(), errorStateDefaults);
const emit = defineEmits<{ close: []; retry: [] }>();
defineSlots<J3StateSlots>();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const tone = computed(() => stateTone(props.state, errorStateDefaults.state));
const heading = computed(() => props.title || ERROR_FALLBACK_TITLE);
const detailsOpen = ref(false);
const detailsId = useId();
const hasActions = computed(() => Boolean(props.retry || slots.actions || props.details));
</script>

<template>
  <div
    v-if="inline"
    class="j3-error-state j3-error-state--inline"
    role="alert"
    data-j3-cmp="J3ErrorState"
    :data-j3-selectable="String(selectable)"
  >
    <J3Icon name="warning" :size="14" class="j3-error-state-icon" />
    <span class="j3-error-state-title">{{ heading }}</span>
    <span v-if="retry" class="j3-error-state-sep" aria-hidden="true">·</span>
    <J3Button v-if="retry" variant="tertiary" class="j3-error-state-quiet-retry" @click="emit('retry')">Retry</J3Button>
    <slot name="actions" />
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
        <template v-if="slots.default"><slot /></template>
        <span v-else-if="message" class="j3-error-state-message">{{ message }}</span>
        <div v-if="hasActions" class="j3-error-state-actions">
          <J3Button v-if="retry" variant="primary" class="j3-error-state-retry" @click="emit('retry')">Retry</J3Button>
          <slot name="actions" />
          <J3Button
            v-if="details"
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
    <pre v-if="details" :id="detailsId" :hidden="!detailsOpen" class="j3-error-state-details">{{ details }}</pre>
  </div>
</template>
