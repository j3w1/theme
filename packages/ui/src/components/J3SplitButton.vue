<script setup lang="ts">
import { computed, defineComponent, provide, ref, useSlots, useTemplateRef, watch } from "vue";
import J3Button from "./J3Button.vue";
import J3Menu from "./J3Menu.vue";
import { useJ3Config, useSelectable } from "../config";
import { popupPlacementAnchorKey } from "../primitives/popup";
import type { J3ButtonVariant } from "../metadata/button";
import type { J3MenuEntry, J3MenuItem } from "../metadata/menu";
import {
  splitButtonDefaults,
  type J3SplitButtonEvents,
  type J3SplitButtonOption,
  type J3SplitButtonProps,
  type J3SplitButtonSlots,
} from "../metadata/split-button";

export type {
  J3SplitButtonEvents,
  J3SplitButtonOption,
  J3SplitButtonOptionObject,
  J3SplitButtonProps,
  J3SplitButtonSlots,
  J3SplitButtonVariant,
} from "../metadata/split-button";

const OPTION_SOURCE = Symbol("j3-split-option");
type MappedMenuItem = J3MenuItem & { [OPTION_SOURCE]: J3SplitButtonOption };

const props = withDefaults(defineProps<J3SplitButtonProps>(), splitButtonDefaults);
const emit = defineEmits<J3SplitButtonEvents>();
defineSlots<J3SplitButtonSlots>();

const slots = useSlots();
const config = useJ3Config();
const selectable = useSelectable("chrome", () => props.selectable);
const root = useTemplateRef<HTMLElement>("root");
// Internal hook (A130): anchor J3Menu's desktop panel to the framed split-button root (join, left edge, at least root width)
// while keeping focus return on the menu trigger button. Scoped around J3Menu only so popups in the main half (#icon slot)
// keep their own opener geometry and framing.
const MenuPlacementScope = defineComponent({
  setup(_, { slots: inner }) {
    provide(popupPlacementAnchorKey, () => root.value);
    return () => inner.default?.();
  },
});

const internalOpen = ref(false);
const triggerDisabled = computed(() => Boolean(props.disabled || props.loading));
const isOpen = computed(() => !triggerDisabled.value && (props.open !== undefined ? props.open : internalOpen.value));
const mainVariant = computed<J3ButtonVariant>(() => (props.variant === "outline" ? "secondary" : props.variant));
const resolvedIcon = computed(() => props.icon || (props.iconOnly && !slots.icon ? "play" : undefined));
// Up to 16 Latin characters fit the 290 px container of #495 beside another action at the default text size, so only a
// longer label gives up its full width to its neighbours. Wider scripts, such as Chinese, can still overflow below that.
const isLong = computed(() => !props.iconOnly && (props.label?.length ?? 0) > 16);
const mainAriaLabel = computed(() => props.label || "Run action");

const rootDataAttrs = computed<Record<string, string>>(() => ({
  "data-variant": props.variant,
  ...(isLong.value ? { "data-j3-long": "" } : {}),
}));

function toMenuEntry(option: J3SplitButtonOption): J3MenuEntry {
  if (option === "-") return { divider: true };
  if (typeof option === "string") {
    const item: MappedMenuItem = { label: option, value: option, [OPTION_SOURCE]: option };
    return item;
  }
  if (option.divider === true) return { divider: true };
  const label = option.label
    ?? option.title
    ?? option.name
    ?? (option.value !== undefined ? String(option.value)
      : option.id !== undefined ? String(option.id)
        : option.key !== undefined ? String(option.key)
          : "");
  const value = option.value ?? option.id ?? option.key ?? label;
  const rawKeys = option.keys ?? (option.keycap ? option.keycap.trim().split(/\s+/).filter(Boolean) : undefined);
  const keys = rawKeys && rawKeys.length > 0 ? rawKeys : undefined;
  const item: MappedMenuItem = {
    label,
    value,
    disabled: option.disabled,
    danger: option.danger,
    icon: option.icon,
    keys,
    [OPTION_SOURCE]: option,
  };
  return item;
}

const menuItems = computed<J3MenuEntry[]>(() => (props.options ?? []).map(toMenuEntry));

function setOpen(next: boolean): void {
  if (triggerDisabled.value && next) return;
  const current = isOpen.value;
  if (props.open === undefined) internalOpen.value = next;
  if (next !== current) emit("update:open", next);
}

watch(
  [triggerDisabled, () => props.open],
  ([off, controlledOpen]) => {
    if (!off) return;
    const wasOpen = controlledOpen !== undefined ? controlledOpen : internalOpen.value;
    internalOpen.value = false;
    if (wasOpen) emit("update:open", false);
  },
  { immediate: true },
);

function onMainClick(event: MouseEvent): void {
  if (props.disabled || props.loading) return;
  if (isOpen.value) setOpen(false);
  emit("click", event);
}

function onMenuSelect(item: J3MenuItem): void {
  const source = (item as Partial<MappedMenuItem>)[OPTION_SOURCE];
  emit("select", source !== undefined ? source : item.label);
}
</script>

<!-- The main half has two default slots, not a v-if inside one, which would leave a comment in server markup. -->
<template>
  <div
    ref="root"
    :class="[
      'j3-split-button',
      {
        'j3-split-button--outline': variant === 'outline',
        'j3-split-button--open': isOpen,
        'j3-split-button--disabled': disabled,
      },
    ]"
    data-j3-cmp="J3SplitButton"
    v-bind="rootDataAttrs"
    :data-j3-selectable="String(selectable)"
    :data-j3-motion="config.motion === 'reduce' ? 'reduce' : undefined"
  >
    <J3Button
      class="j3-split-button-main"
      :variant="mainVariant"
      :icon="resolvedIcon"
      :disabled="disabled"
      :loading="loading"
      :selectable="selectable"
      :aria-label="mainAriaLabel"
      @click="onMainClick"
    >
      <template v-if="$slots.icon" #icon><slot name="icon" /></template>
      <template v-if="label && !iconOnly" #default><span class="j3-button-text">{{ label }}</span></template>
      <template v-else-if="!iconOnly" #default>{{ label }}</template>
    </J3Button>
    <MenuPlacementScope>
      <J3Menu
        class="j3-split-button-menu"
        label="More actions"
        :items="menuItems"
        :open="isOpen"
        :disabled="triggerDisabled"
        :selectable="selectable"
        @update:open="setOpen"
        @select="onMenuSelect"
      >
        <template #default="{ toggle, open: menuOpen, controls }">
          <J3Button
            class="j3-split-button-trigger"
            variant="secondary"
            :disabled="triggerDisabled"
            :selectable="selectable"
            aria-label="More actions"
            aria-haspopup="menu"
            :aria-expanded="menuOpen ? 'true' : 'false'"
            :aria-controls="controls"
            @click="toggle"
          >
            <span class="j3-split-button-chevron-wrap" aria-hidden="true">
              <svg
                class="j3-split-button-chevron"
                width="8"
                height="5"
                viewBox="0 0 8 5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                focusable="false"
              >
                <path d="M.75 .75 4 4.25 7.25 .75" />
              </svg>
            </span>
          </J3Button>
        </template>
      </J3Menu>
    </MenuPlacementScope>
  </div>
</template>
