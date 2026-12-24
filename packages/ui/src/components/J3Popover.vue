<script setup lang="ts">
import { computed, customRef, h, inject, onDeactivated, onMounted, provide, ref, useSlots, useTemplateRef, warn, watch } from "vue";
import { useSelectable } from "../config";
import { buttonGroupKey } from "../primitives/button-row";
import { returnFocus } from "../primitives/interaction";
import { headOf, isFramedTrigger, popupAnchorKey, popupOwnScrollKey, usePopup } from "../primitives/popup";
import J3Badge from "./J3Badge.vue";
import J3Button from "./J3Button.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import { popoverDefaults, type J3PopoverEvents, type J3PopoverProps, type J3PopoverSlots } from "../metadata/popover";

export type { J3PopoverProps } from "../metadata/popover";

const props = withDefaults(defineProps<J3PopoverProps>(), popoverDefaults);
const emit = defineEmits<J3PopoverEvents>();
// The docs' specimen mode, as in J3Dialog: an open panel is drawn in place, under its trigger. It is never in the top
// layer, takes no focus and has no sheet or scrim, so the popup script does not run.
const specimen = inject<boolean>("j3-specimen", false);
defineSlots<J3PopoverSlots>();
const selectable = useSelectable("content", () => props.selectable);
// A popover in a J3ButtonGroup is not a joined-row member: its trigger's chevron stays directly inside
// .j3-button-label, beside the label text, where the state selectors match, and buttons in its panel
// are not grouped (#430 review a5).
provide(buttonGroupKey, false);
const trigger = useTemplateRef<HTMLElement>("trigger");
const panel = useTemplateRef<HTMLElement>("panel");

// Unset open leaves the state here; a bound open (v-model:open) owns it.
const own = ref(false);
const isOpen = computed(() => !props.disabled && (props.open ?? own.value));
function set(value: boolean) {
  if (value === isOpen.value || (value && props.disabled)) return;
  own.value = value;
  emit("update:open", value);
}
// A list popup scrolls its rows itself; a popover inside its panel or trigger scrolls as usual.
const ownScroll = inject(popupOwnScrollKey, false);
provide(popupOwnScrollKey, false);
const resolveAnchor = inject(popupAnchorKey, null);
const anchorOverride = resolveAnchor
  ? customRef<HTMLElement | null>(() => ({ get: () => resolveAnchor(trigger.value), set: () => {} }))
  : undefined;
const { id, anchor } = usePopup(specimen ? ref(false) : isOpen, trigger, panel, () => set(false), true, anchorOverride);
// A framed trigger shares its border with the panel here too, as it does when usePopup places the panel.
if (specimen) watch(panel, el => {
  const head = anchorOverride?.value ?? headOf(trigger.value);
  head?.toggleAttribute("data-j3-join", !!el && isFramedTrigger(head));
}, { flush: "post" });
// Disabling closes it for good: an uncontrolled popover stays closed when re-enabled, and a bound open hears
// that it closed.
watch(() => props.disabled, (disabled, was) => {
  if (!disabled || was || !(props.open ?? own.value)) return;
  own.value = false;
  emit("update:open", false);
});
// A kept-alive popover leaves the top layer when its page is hidden, so it closes rather than come back
// half open.
onDeactivated(() => set(false));
const slots = useSlots();
onMounted(() => {
  if (!slots.trigger && !props.label) warn("J3Popover: the default trigger needs a label to have an accessible name. Set label, or pass a trigger slot.");
});
const toggle = () => set(!isOpen.value);
const hasCount = computed(() => props.count !== undefined && props.count !== null && props.count !== "");
// Functional trigger avoids a template v-if comment in SSR markup when count is unset.
const chevron = h("svg", {
  class: "j3-popover-chevron",
  width: 8,
  height: 5,
  viewBox: "0 0 8 5",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 1.5,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  "aria-hidden": "true",
}, [h("path", { d: "M.75 .75 4 4.25 7.25 .75" })]);
const DefaultTrigger = () => h(
  J3Button,
  { icon: props.icon, disabled: props.disabled, "aria-expanded": String(isOpen.value), "aria-controls": id, onClick: toggle },
  // An icon is drawn before the label in place of the chevron (v1.38).
  { default: () => [props.label, ...(hasCount.value ? [h(J3Badge, { label: props.count })] : []), ...(props.icon ? [] : [chevron])] },
);
// The panel's own close returns focus to the trigger, as Escape does; an outside press leaves focus where it went.
function close() {
  set(false);
  returnFocus(anchor.value);
}

// Vue's DOM types predate the popover attribute.
const manual: Record<string, string> = { popover: "manual" };
// The sheet's scrim, which usePopup finds by its marker and shows just under the panel.
const scrim: Record<string, string> = { ...manual, "data-j3-scrim": "" };
</script>

<template>
  <div :class="['j3-popover', specimen && isOpen && 'j3-popover--inline']" data-j3-cmp="J3Popover">
    <div ref="trigger" class="j3-popover-trigger">
      <slot name="trigger" :toggle="toggle" :open="isOpen">
        <DefaultTrigger />
      </slot>
    </div>
    <Transition name="j3-popover">
      <div
        v-if="isOpen"
        :id="id"
        ref="panel"
        v-bind="specimen ? { 'data-side': 'below' } : manual"
        class="j3-popover-panel"
        role="group"
        :aria-label="label"
        tabindex="-1"
        :data-j3-selectable="String(selectable)"
      >
        <slot v-if="ownScroll" :close="close" />
        <J3ScrollArea v-else :label="label || 'Details'"><slot :close="close" /></J3ScrollArea>
        <div v-if="!specimen" v-bind="scrim" class="j3-popover-scrim" aria-hidden="true" />
      </div>
    </Transition>
  </div>
</template>
