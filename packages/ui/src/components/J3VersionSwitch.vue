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
import { J3Menu, resolveVersionHref, toDocsMenuItem, type J3MenuItem } from "../primitives/docs-menu";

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
const resolvedLabel = computed(() => props.label?.trim() || "Version");

const normalized = computed(() => {
  const seen = new Map<string, number>();
  return (props.options ?? []).map((entry) => {
    const raw = normalizeVersionOption(entry);
    const safeHref = resolveVersionHref(raw.href);
    const option: J3VersionOptionObject = safeHref === raw.href
      ? raw
      : { ...raw, href: safeHref };
    const base = option.id ?? option.label;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    // Prefix occurrence count before the base identifier so duplicate ids (e.g. "v5", "v5", "v5#1")
    // can never collide while keeping keys stable across unique-option reordering.
    const key = `${count}:${base}`;
    return {
      key,
      option,
      menuItem: toDocsMenuItem({
        ...option,
        id: key,
      }),
    };
  });
});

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
  const hit = optionByKey.value.get(key);
  if (hit) return hit;
  return normalizeVersionOption({
    label: item.label,
    value: item.value,
    href: resolveVersionHref(item.href),
    disabled: item.disabled,
    checked: item.checked,
  });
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
    :label="resolvedLabel"
    :items="menuItems"
    :open="open"
    :disabled="disabled"
    :selectable="resolvedSelectable"
    @select="onSelect"
    @update:open="onUpdateOpen"
  >
    <template #item="{ item, disabled: itemDisabled }">
      <slot v-if="$slots.option" name="option" :option="lookupOption(item)" :disabled="itemDisabled" />
      <template v-else>{{ lookupOption(item).label }}</template>
      <span v-if="lookupOption(item).checked" class="j3-version-switch-sr"> (current version)</span>
    </template>
  </J3Menu>
</template>
