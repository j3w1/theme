<script setup lang="ts">
import { computed } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { resolveStatus, STATUS_GLYPHS, statusDefaults, type J3StatusProps } from "../metadata/display";

export type { J3StatusGlyph, J3StatusProps, J3StatusState, J3StatusTone, J3StatusVariant } from "../metadata/display";

const props = withDefaults(defineProps<J3StatusProps>(), statusDefaults);
defineSlots<{ default?(): unknown; glyph?(): unknown }>();
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);
const status = computed(() => resolveStatus(props));
const glyph = computed(() => STATUS_GLYPHS[status.value.glyph]);
const counted = computed(() => props.count != null && Number.isFinite(props.count));
const number = computed(() => counted.value ? new Intl.NumberFormat(config.value.locale).format(props.count!) : "");
const plural = computed(() => counted.value && new Intl.PluralRules("en").select(props.count!) === "one" ? "item" : "items");
</script>

<template>
  <span
    :class="['j3-status', 'j3-status--' + status.tone, 'j3-status--' + status.variant, { 'j3-status--live': live, 'j3-status--sm': size === 'sm' }]"
    data-j3-cmp="J3Status"
    :data-j3-selectable="String(selectable)"
  >
    <slot name="glyph">
      <i v-if="status.presence" :class="['j3-status-presence', 'j3-status-presence--' + status.state]" aria-hidden="true" />
      <svg v-else class="j3-status-glyph" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true" focusable="false">
        <path :d="glyph.d" :fill-rule="glyph.evenodd ? 'evenodd' : undefined" />
      </svg>
    </slot>
    <slot>{{ label ?? status.word }}</slot>
    <b v-if="counted" class="j3-status-count">{{ " " + number }}<span class="j3-status-count-unit">{{ " " + plural }}</span></b>
  </span>
</template>
