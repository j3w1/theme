<script setup lang="ts">
import { provide } from "vue";
import { useSelectable } from "../config";
import { buttonGroupKey } from "../primitives/button-row";
import { vJ3Scroll } from "../scroll";
import { groupDefaults, type J3ButtonGroupProps } from "../metadata/toggle-button";

export type { J3ButtonGroupProps } from "../metadata/toggle-button";

const props = withDefaults(defineProps<J3ButtonGroupProps>(), groupDefaults);
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("chrome", () => props.selectable);
provide(buttonGroupKey, true);

// Native Tab can leave a partially visible member clipped. Reveal its whole inset ring on keyboard focus.
function revealMember(event: FocusEvent) {
  const row = event.currentTarget as HTMLElement;
  const member = event.target as HTMLElement;
  if (row.scrollWidth > row.clientWidth && member.matches("button:focus-visible")) {
    member.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}
</script>

<template>
  <!-- v1.38 layout.js keeps independent Tab stops. J3Button detects this row itself (A18 B1). -->
  <div v-j3-scroll class="j3-button-group" data-j3-cmp="J3ButtonGroup" role="group" :aria-label="label" :data-j3-selectable="String(selectable)"
    @focusin="revealMember">
    <slot />
  </div>
</template>
