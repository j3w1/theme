<script setup lang="ts">
import { computed, ref, useId, useSlots } from "vue";
import { useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Status from "./J3Status.vue";
import { stateRole, stateTone, waitStateDefaults, type J3StateSlots, type J3WaitStateProps } from "../metadata/states";

export type { J3WaitStateProps } from "../metadata/states";

const props = withDefaults(defineProps<J3WaitStateProps>(), waitStateDefaults);
const emit = defineEmits<{ close: []; retry: [] }>();
defineSlots<J3StateSlots>();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const resolvedState = computed(() => props.state || waitStateDefaults.state);
const tone = computed(() => stateTone(props.state, waitStateDefaults.state));
const role = computed(() => stateRole(tone.value));
// Private inline details disclosure per lead ruling msg_1ad6f1070ecf; will be swapped for J3Disclosure when C2-10 lands.
const detailsOpen = ref(false);
const detailsId = useId();
</script>

<template>
  <div
    :class="['j3-wait-state', `j3-wait-state--${tone}`, { 'j3-wait-state--inline': inline }]"
    :role="role"
    data-j3-cmp="J3WaitState"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-wait-state-copy">
      <strong class="j3-wait-state-title">
        <J3Status :state="resolvedState" :label="title || undefined" :selectable="selectable" />
      </strong>
      <template v-if="slots.default"><slot /></template>
      <span v-else-if="message" class="j3-wait-state-message">{{ message }}</span>
      <div v-if="details" :class="['j3-wait-state-details', { 'j3-wait-state-details--open': detailsOpen }]">
        <button
          type="button"
          class="j3-wait-state-details-toggle"
          :aria-expanded="detailsOpen"
          :aria-controls="detailsId"
          @click="detailsOpen = !detailsOpen"
        >
          <span class="j3-wait-state-details-label">Details</span>
          <span class="j3-wait-state-details-chev" aria-hidden="true">›</span>
        </button>
        <div :id="detailsId" :hidden="!detailsOpen" class="j3-wait-state-details-body">
          <code class="j3-wait-state-details-code">{{ details }}</code>
        </div>
      </div>
      <J3Button v-if="retry" class="j3-wait-state-retry" @click="emit('retry')">Retry</J3Button>
    </div>
    <slot name="actions" />
    <J3Button
      v-if="closable"
      variant="tertiary"
      icon="close"
      aria-label="Dismiss"
      class="j3-wait-state-close"
      @click="emit('close')"
    />
  </div>
</template>
