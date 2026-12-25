<script setup lang="ts">
import { computed, ref, useId, useSlots, watch } from "vue";
import { useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import J3Status from "./J3Status.vue";
import { emptyStateDefaults, stateRole, stateTone, type J3EmptyStateProps, type J3StateSlots } from "../metadata/states";

export type { J3EmptyStateProps } from "../metadata/states";

const props = withDefaults(defineProps<J3EmptyStateProps>(), emptyStateDefaults);
const emit = defineEmits<{ close: []; retry: [] }>();
defineSlots<J3StateSlots>();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const resolvedState = computed(() => props.state || emptyStateDefaults.state);
const tone = computed(() => stateTone(props.state, emptyStateDefaults.state));
const role = computed(() => props.inline ? stateRole(tone.value) : "status");
// Private inline details disclosure per lead ruling msg_1ad6f1070ecf; will be swapped for J3Disclosure when C2-10 lands.
const detailsOpen = ref(false);
const detailsId = useId();

const iconHolder = ref<HTMLElement | null>(null);
// Tight-crop the 32 px action-card icon viewBox to its ink bounds plus half a 1.5 px stroke on every mount (v1.38 parts.js:14-19).
const cropIcon = (el: HTMLElement) => {
  const svg = el.querySelector("svg");
  if (!svg || typeof svg.getBBox !== "function") return;
  const b = svg.getBBox();
  if (!b.height) return;
  const pad = 0.75 * Math.max(b.width, b.height) / (32 - 1.5);
  svg.setAttribute("viewBox", [b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad].join(" "));
};
watch(iconHolder, (el) => {
  if (el) cropIcon(el);
}, { flush: "post" });
</script>

<template>
  <div
    v-if="!inline"
    class="j3-empty-state j3-empty-state--card"
    role="status"
    data-j3-cmp="J3EmptyState"
    :data-j3-selectable="String(selectable)"
  >
    <span ref="iconHolder" class="j3-empty-state-icon" aria-hidden="true">
      <J3Icon name="file" :size="32" />
    </span>
    <div class="j3-empty-state-text">
      <strong class="j3-empty-state-title">{{ title }}</strong>
      <small v-if="slots.default || message" class="j3-empty-state-message">
        <slot>{{ message }}</slot>
      </small>
    </div>
    <div v-if="slots.actions" class="j3-empty-state-actions">
      <slot name="actions" />
    </div>
  </div>
  <div
    v-else
    :class="['j3-empty-state', 'j3-empty-state--inline', `j3-empty-state--${tone}`]"
    :role="role"
    data-j3-cmp="J3EmptyState"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-empty-state-copy">
      <strong class="j3-empty-state-title">
        <J3Status :state="resolvedState" :label="title || undefined" :selectable="selectable" />
      </strong>
      <template v-if="slots.default"><slot /></template>
      <span v-else-if="message" class="j3-empty-state-message">{{ message }}</span>
      <div v-if="details" :class="['j3-empty-state-details', { 'j3-empty-state-details--open': detailsOpen }]">
        <button
          type="button"
          class="j3-empty-state-details-toggle"
          :aria-expanded="detailsOpen"
          :aria-controls="detailsId"
          @click="detailsOpen = !detailsOpen"
        >
          <span class="j3-empty-state-details-label">Details</span>
          <span class="j3-empty-state-details-chev" aria-hidden="true">›</span>
        </button>
        <div :id="detailsId" :hidden="!detailsOpen" class="j3-empty-state-details-body">
          <code class="j3-empty-state-details-code">{{ details }}</code>
        </div>
      </div>
      <J3Button v-if="retry" class="j3-empty-state-retry" @click="emit('retry')">Retry</J3Button>
    </div>
    <slot name="actions" />
    <J3Button
      v-if="closable"
      variant="tertiary"
      icon="close"
      aria-label="Dismiss"
      class="j3-empty-state-close"
      @click="emit('close')"
    />
  </div>
</template>
