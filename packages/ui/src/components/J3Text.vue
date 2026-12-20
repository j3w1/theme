<script setup lang="ts">
import { computed } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { textDefaults, textOf, textTag, textTone, type J3TextProps } from "../metadata/text";

export type { J3TextKind, J3TextProps, J3TextTone } from "../metadata/text";

const props = withDefaults(defineProps<J3TextProps>(), textDefaults);
defineSlots<{ default?(): unknown }>();
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);
const tag = computed(() => textTag(props.kind));
const tone = computed(() => textTone(props.tone));
</script>

<template>
  <component
    :is="tag"
    :class="['j3-text', `j3-text--${tone}`, { 'j3-text--truncate': truncate }]"
    :lang="lang"
    data-j3-cmp="J3Text"
    :data-j3-selectable="String(selectable)"
  ><slot>{{ textOf(text, config.locale) }}</slot></component>
</template>
