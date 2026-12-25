<script setup lang="ts">
import { useSelectable } from "../config";
import { kbdDefaults, type J3KbdProps } from "../metadata/display";

export type { J3KbdProps, J3KbdVariant } from "../metadata/display";

const props = withDefaults(defineProps<J3KbdProps>(), kbdDefaults);
defineSlots<{ default?(): unknown }>();
// A key cap is chrome: copying a sentence skips it unless the app opts in.
const selectable = useSelectable("chrome", () => props.selectable);
</script>

<template>
  <kbd
    :class="['j3-kbd', { 'j3-kbd--lit': variant === 'lit', 'j3-kbd--pressed': pressed }]"
    data-j3-cmp="J3Kbd"
    :data-j3-selectable="String(selectable)"
  ><slot /></kbd>
</template>
