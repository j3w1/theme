<script setup lang="ts">
import { computed, getCurrentInstance, provide, ref, useAttrs, type Component } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  toolbarDefaults,
  type J3ToolbarEvents,
  type J3ToolbarItem,
  type J3ToolbarOption,
  type J3ToolbarProps,
  type J3ToolbarSlots,
} from "../metadata/toolbar";
import { buttonGroupKey } from "../primitives/button-row";
import { optionDisabled, optionText, optionValue, useChoiceFocus } from "../primitives/options";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";

export type {
  J3ToolbarEvents,
  J3ToolbarItem,
  J3ToolbarOption,
  J3ToolbarProps,
  J3ToolbarSlots,
} from "../metadata/toolbar";

defineOptions({ name: "J3Toolbar", inheritAttrs: false });
const props = withDefaults(defineProps<J3ToolbarProps>(), toolbarDefaults);
const emit = defineEmits<J3ToolbarEvents>();
defineSlots<J3ToolbarSlots>();

const selectable = useSelectable("chrome", () => props.selectable);
const config = useJ3Config();
const attrs = useAttrs();
const appContext = getCurrentInstance()?.appContext;
// Wrap each J3Button's content in .j3-button-label so busy items keep their exact width (0 px shift).
provide(buttonGroupKey, true);

const root = ref<HTMLElement>();

const items = computed(() => props.items ?? []);
const asOption = (item: J3ToolbarItem): J3ToolbarOption | undefined =>
  typeof item === "object" && item !== null ? item : undefined;
const isOff = (item: J3ToolbarItem): boolean => Boolean(props.disabled || optionDisabled(item));
const isBusy = (item: J3ToolbarItem): boolean => Boolean(!isOff(item) && asOption(item)?.loading);
const isActive = (item: J3ToolbarItem): boolean => optionValue(item) === props.modelValue;
const iconOf = (item: J3ToolbarItem): string | undefined => asOption(item)?.icon;
const platformOf = (item: J3ToolbarItem): string | undefined => asOption(item)?.platform;
const ariaLabelOf = (item: J3ToolbarItem): string | undefined => asOption(item)?.ariaLabel;
const countOf = (item: J3ToolbarItem): number | undefined => {
  const count = asOption(item)?.count;
  return count != null ? count : undefined;
};

// Resolve J3PlatformMark dynamically from app registration so single-import J3Toolbar bundles stay free of brand artwork.
const platformMarkComponent = computed<Component | null>(() => {
  const registered = appContext?.components?.J3PlatformMark;
  return (registered as Component | undefined) ?? null;
});

function formatCount(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  return new Intl.NumberFormat(config.value.locale, { maximumFractionDigits: 15 })
    .format(value || 0)
    .replace(/^-(?=0(?:\.0+)?$)/, "")
    .replace(/^-/, "\u2212");
}

const rootAttrs = computed(() => {
  const { "aria-label": _ariaLabel, "aria-labelledby": _ariaLabelledby, ...rest } = attrs;
  void _ariaLabel;
  void _ariaLabelledby;
  return rest;
});

const toolbarAriaLabelledby = computed(() =>
  typeof attrs["aria-labelledby"] === "string" && attrs["aria-labelledby"] ? attrs["aria-labelledby"] : undefined,
);

const toolbarAriaLabel = computed(() => {
  if (toolbarAriaLabelledby.value) return undefined;
  return props.label || (typeof attrs["aria-label"] === "string" && attrs["aria-label"] ? attrs["aria-label"] : undefined);
});

function choose(item: J3ToolbarItem): void {
  if (isOff(item) || isBusy(item)) return;
  emit("update:modelValue", optionValue(item));
  emit("select", item);
}

// v1.38 navigation.js: toolbar arrows, Home and End move focus only; Enter / Space / click activate.
const noop = () => undefined;
const { focused, stop, onKeydown } = useChoiceFocus(root, items, isOff, () => props.modelValue, noop);

function itemAttrs(item: J3ToolbarItem): Record<string, unknown> {
  return {
    tabindex: item === stop.value ? 0 : -1,
    "aria-pressed": isActive(item) ? "true" : "false",
    "aria-label": ariaLabelOf(item),
    onFocus: () => {
      focused.value = optionValue(item);
    },
    onBlur: () => {
      focused.value = undefined;
    },
    onKeydown: (event: KeyboardEvent) => {
      onKeydown(event, item);
    },
  };
}
</script>

<template>
  <div
    ref="root"
    v-bind="rootAttrs"
    class="j3-toolbar"
    data-j3-cmp="J3Toolbar"
    role="toolbar"
    :aria-label="toolbarAriaLabel"
    :aria-labelledby="toolbarAriaLabelledby"
    :data-j3-selectable="String(selectable)"
  >
    <J3Button
      v-for="item in items"
      :key="optionValue(item)"
      v-bind="itemAttrs(item)"
      variant="tertiary"
      class="j3-toolbar-item"
      :disabled="isOff(item)"
      :loading="isBusy(item)"
      @click="choose(item)"
    ><slot name="item" :item="item" :active="isActive(item)"><component :is="platformMarkComponent" v-if="platformOf(item) && platformMarkComponent" :platform="platformOf(item)" /><J3Icon v-else-if="platformOf(item)" :name="platformOf(item)!" :size="16" brand /><J3Icon v-if="iconOf(item)" :name="iconOf(item)!" :size="14" />{{ optionText(item) }}</slot><small v-if="countOf(item) !== undefined" class="j3-toolbar-count">{{ formatCount(countOf(item)!) }}</small></J3Button>
  </div>
</template>
