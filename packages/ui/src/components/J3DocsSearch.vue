<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useSelectable } from "../config";
import type { J3CommandPaletteItem } from "../metadata/command-palette";
import {
  docsSearchDefaults,
  type J3DocsSearchEvents,
  type J3DocsSearchProps,
  type J3DocsSearchSlots,
} from "../metadata/docs-search";
import J3Button from "./J3Button.vue";
import J3CommandPalette from "./J3CommandPalette.vue";
import J3Kbd from "./J3Kbd.vue";

defineOptions({ name: "J3DocsSearch" });

export type {
  J3DocsSearchEvents,
  J3DocsSearchProps,
  J3DocsSearchSlots,
} from "../metadata/docs-search";

const props = withDefaults(defineProps<J3DocsSearchProps>(), docsSearchDefaults);
const emit = defineEmits<J3DocsSearchEvents>();
defineSlots<J3DocsSearchSlots>();

const resolvedSelectable = useSelectable("chrome", () => props.selectable);
const resolvedTitle = computed(() => props.title || "Search docs");

const ownOpen = ref(Boolean(props.open));
const isOpen = computed(() => (props.open !== undefined ? Boolean(props.open) : ownOpen.value));

watch(
  () => props.open,
  (next) => {
    if (next !== undefined) ownOpen.value = Boolean(next);
  },
);

function setOpen(next: boolean): void {
  ownOpen.value = next;
  emit("update:open", next);
}

function onSelect(item: J3CommandPaletteItem): void {
  emit("select", item);
}
</script>

<template>
  <div
    class="j3-docs-search"
    data-j3-cmp="J3DocsSearch"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <J3Button
      variant="secondary"
      icon="search"
      :aria-label="resolvedTitle"
      :selectable="resolvedSelectable"
      class="j3-docs-search-trigger"
      @click="setOpen(true)"
    >
      <span class="j3-docs-search-label">Search</span>
      <J3Kbd variant="quiet" class="j3-docs-search-kbd">Ctrl K</J3Kbd>
    </J3Button>
    <J3CommandPalette
      :open="isOpen"
      :title="resolvedTitle"
      :items="items"
      :selectable="resolvedSelectable"
      @update:open="setOpen"
      @select="onSelect"
    >
      <template v-if="$slots.item" #item="slotProps">
        <slot name="item" v-bind="slotProps" />
      </template>
    </J3CommandPalette>
  </div>
</template>
