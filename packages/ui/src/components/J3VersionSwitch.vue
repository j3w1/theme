<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import {
  normalizeVersionOption,
  versionSwitchDefaults,
  type J3VersionOptionObject,
  type J3VersionSwitchEvents,
  type J3VersionSwitchProps,
  type J3VersionSwitchSlots,
} from "../metadata/version-switch";
import { J3Menu, toDocsMenuItem, type J3MenuItem } from "../primitives/docs-menu";

defineOptions({ name: "J3VersionSwitch" });

export type {
  J3VersionOption,
  J3VersionOptionObject,
  J3VersionSwitchEvents,
  J3VersionSwitchProps,
  J3VersionSwitchSlots,
} from "../metadata/version-switch";

const props = withDefaults(defineProps<J3VersionSwitchProps>(), versionSwitchDefaults);
const emit = defineEmits<J3VersionSwitchEvents>();
defineSlots<J3VersionSwitchSlots>();

const resolvedSelectable = useSelectable("chrome", () => props.selectable);

const normalized = computed(() =>
  (props.options ?? []).map((entry, index) => {
    const option = normalizeVersionOption(entry);
    const key = `${index}:${option.id ?? option.label}`;
    return {
      key,
      option,
      menuItem: toDocsMenuItem({
        ...option,
        id: key,
      }),
    };
  }),
);

const menuItems = computed(() => normalized.value.map((entry) => entry.menuItem));

const optionByKey = computed(() => {
  const map = new Map<string, J3VersionOptionObject>();
  for (const entry of normalized.value) {
    map.set(entry.key, entry.option);
  }
  return map;
});

function lookupOption(item: J3MenuItem): J3VersionOptionObject {
  const key = item.value != null ? String(item.value) : "";
  return optionByKey.value.get(key) ?? normalizeVersionOption({ label: item.label, value: item.value, href: item.href, disabled: item.disabled, checked: item.checked });
}

function onSelect(item: J3MenuItem): void {
  emit("select", lookupOption(item));
}

function onUpdateOpen(open: boolean): void {
  emit("update:open", open);
}
</script>

<template>
  <J3Menu
    class="j3-version-switch"
    data-j3-cmp="J3VersionSwitch"
    :label="label"
    :items="menuItems"
    :open="open"
    :disabled="disabled"
    :selectable="resolvedSelectable"
    @select="onSelect"
    @update:open="onUpdateOpen"
  >
    <template v-if="$slots.option" #item="{ item, disabled: itemDisabled }">
      <slot name="option" :option="lookupOption(item)" :disabled="itemDisabled" />
    </template>
  </J3Menu>
</template>
