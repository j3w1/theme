<script setup lang="ts">
import { computed, onMounted, ref, useSlots } from "vue";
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

const iconHolder = ref<HTMLElement | null>(null);
// Tight-crop the 32 px action-card icon viewBox to its ink bounds plus half a 1.5 px stroke (v1.38 parts.js:14-19).
onMounted(() => {
  const svg = iconHolder.value?.querySelector("svg");
  if (!svg || typeof svg.getBBox !== "function") return;
  const b = svg.getBBox();
  if (!b.height) return;
  const pad = 0.75 * Math.max(b.width, b.height) / (32 - 1.5);
  svg.setAttribute("viewBox", [b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad].join(" "));
});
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
        <J3Status :state="resolvedState" :label="title || undefined" />
      </strong>
      <template v-if="slots.default"><slot /></template>
      <span v-else-if="message" class="j3-empty-state-message">{{ message }}</span>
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
