<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useSelectable } from "../config";
import { resolveStatus, STATUS_GLYPHS, statusDefaults, type J3StatusProps } from "../metadata/display";
import { numberText } from "../primitives/number";

export type { J3StatusGlyph, J3StatusProps, J3StatusState, J3StatusTone, J3StatusVariant } from "../metadata/display";

const props = withDefaults(defineProps<J3StatusProps>(), statusDefaults);
defineSlots<{ default?(): unknown; glyph?(): unknown }>();
const WORKING_DOTS = [[3.2, 1.4], [6.8, 1.4], [6.8, 3.8], [6.8, 6.2], [6.8, 8.6], [3.2, 8.6], [3.2, 6.2], [3.2, 3.8]] as const;
const selectable = useSelectable("content", () => props.selectable);
const status = computed(() => resolveStatus(props));
const glyph = computed(() => STATUS_GLYPHS[status.value.glyph]);
const counted = computed(() => props.count != null && Number.isFinite(props.count));
const number = computed(() => counted.value ? numberText(props.count) : "");
const workingSvg = ref<SVGSVGElement | null>(null);

// Lock all working dot spinners to document.timeline t=0 so every working mark ticks on one shared clock.
const syncWorkingClock = (): void => {
  const svg = workingSvg.value;
  if (!svg || typeof svg.getAnimations !== "function") return;
  for (const anim of svg.getAnimations({ subtree: true })) {
    if ((anim as CSSAnimation).animationName === "j3-status-working") {
      anim.startTime = 0;
    }
  }
};

onMounted(syncWorkingClock);
watch(() => status.value.glyph, (next) => {
  if (next === "working") syncWorkingClock();
}, { flush: "post" });
</script>

<template>
  <span
    :class="['j3-status', 'j3-status--' + status.tone, 'j3-status--' + status.variant, { 'j3-status--live': live, 'j3-status--sm': size === 'sm' }]"
    data-j3-cmp="J3Status"
    :data-j3-selectable="String(selectable)"
  >
    <slot name="glyph">
      <i v-if="status.presence" :class="['j3-status-presence', 'j3-status-presence--' + status.state]" aria-hidden="true" />
      <svg v-else-if="status.glyph === 'working'" ref="workingSvg" class="j3-status-glyph j3-status-glyph--working" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true" focusable="false">
        <circle v-for="([cx, cy], i) in WORKING_DOTS" :key="i" class="j3-status-dot" :cx="cx" :cy="cy" r=".95" />
      </svg>
      <svg v-else class="j3-status-glyph" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true" focusable="false">
        <path :d="glyph.d" :fill-rule="glyph.evenodd ? 'evenodd' : undefined" />
      </svg>
    </slot>
    <slot>{{ label ?? status.word }}</slot>
    <b v-if="counted" class="j3-status-count">{{ " " + number }}</b>
  </span>
</template>
