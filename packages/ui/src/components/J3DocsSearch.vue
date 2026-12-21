<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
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

const root = ref<HTMLElement | null>(null);
const ownOpen = ref(Boolean(props.open));
const isOpen = computed(() => (props.open !== undefined ? Boolean(props.open) : ownOpen.value));
let restoreToTriggerOnClose = false;

watch(
  () => props.open,
  (next) => {
    if (next !== undefined) ownOpen.value = Boolean(next);
  },
);

function focusTrigger(): void {
  root.value?.querySelector<HTMLButtonElement>("button.j3-docs-search-trigger")?.focus();
}

function setOpen(next: boolean): void {
  const wasOpen = isOpen.value;
  ownOpen.value = next;
  emit("update:open", next);
  if (wasOpen && !next && restoreToTriggerOnClose) {
    restoreToTriggerOnClose = false;
    void nextTick(focusTrigger);
  }
}

function onGlobalKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing) return;
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
  if (event.key.toLowerCase() !== "k") return;
  event.preventDefault();
  if (isOpen.value) {
    setOpen(false);
    return;
  }
  const active = typeof document !== "undefined" ? document.activeElement : null;
  restoreToTriggerOnClose = !active || active === document.body || active === document.documentElement;
  setOpen(true);
}

onMounted(() => {
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", onGlobalKeydown);
  }
});

onBeforeUnmount(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("keydown", onGlobalKeydown);
  }
});

function onSelect(item: J3CommandPaletteItem): void {
  emit("select", item);
}
</script>

<template>
  <div
    ref="root"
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
