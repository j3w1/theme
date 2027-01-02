<script setup lang="ts">
import { computed, ref, useId, useSlots } from "vue";
import { useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import {
  bannerDefaults,
  messageIcon,
  messageRole,
  messageTone,
  type J3BannerProps,
  type J3MessageEvents,
  type J3MessageSlots,
} from "../metadata/messages";

export type { J3BannerProps, J3MessageEvents, J3MessageSlots, J3MessageState, J3MessageTone } from "../metadata/messages";

const props = withDefaults(defineProps<J3BannerProps>(), bannerDefaults);
const emit = defineEmits<J3MessageEvents>();
defineSlots<J3MessageSlots>();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const tone = computed(() => messageTone(props.state, bannerDefaults.state));
const role = computed(() => messageRole(tone.value));
const iconName = computed(() => messageIcon(tone.value));
// Private inline details disclosure (same pattern as C3-03); removal trigger = C2-10 (J3Disclosure).
const detailsOpen = ref(false);
const detailsId = useId();
</script>

<template>
  <div
    :class="['j3-banner', `j3-banner--${tone}`, { 'j3-banner--inline': inline, 'j3-banner--overlay': overlay }]"
    :role="role"
    data-j3-cmp="J3Banner"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-banner-copy">
      <strong class="j3-banner-title">
        <span class="j3-banner-glyph" aria-hidden="true">
          <J3Icon :name="iconName" :size="14" :selectable="selectable" />
        </span>
        <template v-if="title">{{ title }}</template>
      </strong>
      <template v-if="slots.default"><slot /></template>
      <span v-else-if="message" class="j3-banner-message">{{ message }}</span>
      <div v-if="details" :class="['j3-banner-details', { 'j3-banner-details--open': detailsOpen }]">
        <button
          type="button"
          class="j3-banner-details-toggle"
          :aria-expanded="detailsOpen"
          :aria-controls="detailsId"
          @click="detailsOpen = !detailsOpen"
        >
          <span class="j3-banner-details-label">Details</span>
          <span class="j3-banner-details-chev" aria-hidden="true">›</span>
        </button>
        <div :id="detailsId" :hidden="!detailsOpen" class="j3-banner-details-body">
          <code class="j3-banner-details-code">{{ details }}</code>
        </div>
      </div>
      <J3Button v-if="retry" class="j3-banner-retry" :selectable="selectable" @click="emit('retry')">Retry</J3Button>
    </div>
    <slot name="actions" />
    <J3Button
      v-if="closable"
      variant="tertiary"
      icon="close"
      aria-label="Dismiss"
      class="j3-banner-close"
      :selectable="selectable"
      @click="emit('close')"
    />
  </div>
</template>
