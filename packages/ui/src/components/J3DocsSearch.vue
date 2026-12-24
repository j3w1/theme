<script lang="ts">
export type {
  J3DocsSearchEvents,
  J3DocsSearchProps,
  J3DocsSearchSlots,
} from "../metadata/docs-search";

// Shared registry of mounted J3DocsSearch instances so global Ctrl+K / Cmd+K
// routes cleanly to an already-open instance rather than opening a second one.
interface DocsSearchController {
  isOpen: () => boolean;
  openedOrder: () => number;
  containsFocus: (active: Element | null) => boolean;
  openFromShortcut: () => void;
  closeFromShortcut: () => void;
}

const activeSearchInstances = new Set<DocsSearchController>();
let shortcutListenerBound = false;
let openSequence = 0;

function handleGlobalSearchShortcut(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing) return;
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
  if (event.key.toLowerCase() !== "k") return;
  if (!activeSearchInstances.size) return;

  const active = typeof document !== "undefined" ? document.activeElement : null;
  let focusedOpen: DocsSearchController | null = null;
  let latestOpen: DocsSearchController | null = null;
  let focusedInstance: DocsSearchController | null = null;
  let firstInstance: DocsSearchController | null = null;
  for (const inst of activeSearchInstances) {
    if (!firstInstance) firstInstance = inst;
    const focused = inst.containsFocus(active);
    if (!focusedInstance && focused) focusedInstance = inst;
    if (inst.isOpen()) {
      if (!focusedOpen && focused) focusedOpen = inst;
      if (!latestOpen || inst.openedOrder() >= latestOpen.openedOrder()) latestOpen = inst;
    }
  }

  event.preventDefault();
  const targetOpen = focusedOpen ?? latestOpen;
  if (targetOpen) {
    targetOpen.closeFromShortcut();
  } else {
    (focusedInstance ?? firstInstance)?.openFromShortcut();
  }
}

function registerSearchInstance(controller: DocsSearchController): void {
  activeSearchInstances.add(controller);
  if (!shortcutListenerBound && typeof window !== "undefined") {
    window.addEventListener("keydown", handleGlobalSearchShortcut);
    shortcutListenerBound = true;
  }
}

function unregisterSearchInstance(controller: DocsSearchController): void {
  activeSearchInstances.delete(controller);
  if (shortcutListenerBound && !activeSearchInstances.size && typeof window !== "undefined") {
    window.removeEventListener("keydown", handleGlobalSearchShortcut);
    shortcutListenerBound = false;
  }
}
</script>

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

const props = withDefaults(defineProps<J3DocsSearchProps>(), docsSearchDefaults);
const emit = defineEmits<J3DocsSearchEvents>();
defineSlots<J3DocsSearchSlots>();

const resolvedSelectable = useSelectable("chrome", () => props.selectable);
const resolvedTitle = computed(() => props.title?.trim() || "Search docs");

const root = ref<HTMLElement | null>(null);
const ownOpen = ref(Boolean(props.open));
const isOpen = computed(() => (props.open !== undefined ? Boolean(props.open) : ownOpen.value));
let restoreToTriggerOnClose = false;
let openedOrder = isOpen.value ? ++openSequence : 0;

watch(
  () => props.open,
  (next) => {
    if (next !== undefined) ownOpen.value = Boolean(next);
  },
);

function focusTrigger(): void {
  const active = typeof document !== "undefined" ? document.activeElement : null;
  // Preserve focus when the caller (for example an @select handler) has already moved focus to a target outside this component.
  if (active && active !== document.body && active !== document.documentElement && !root.value?.contains(active)) {
    return;
  }
  root.value?.querySelector<HTMLButtonElement>("button.j3-docs-search-trigger")?.focus();
}

// Bind trigger fallback strictly to the committed false -> true opening's actual focus origin
// (so a declined open request never leaks stale focus state), and restore after J3CommandPalette
// finishes closing its modal dialog on a committed true -> false transition.
watch(
  isOpen,
  (next, prev) => {
    if (!prev && next) {
      openedOrder = ++openSequence;
      const active = typeof document !== "undefined" ? document.activeElement : null;
      restoreToTriggerOnClose = !active || active === document.body || active === document.documentElement;
    } else if (prev && !next) {
      openedOrder = 0;
    }
  },
  { flush: "sync" },
);

watch(
  isOpen,
  (next, prev) => {
    if (prev && !next && restoreToTriggerOnClose) {
      restoreToTriggerOnClose = false;
      void nextTick(focusTrigger);
    }
  },
  { flush: "post" },
);

function setOpen(next: boolean): void {
  ownOpen.value = next;
  emit("update:open", next);
}

const controller: DocsSearchController = {
  isOpen: () => isOpen.value,
  openedOrder: () => openedOrder,
  containsFocus: (active) => Boolean(active && root.value?.contains(active)),
  openFromShortcut: () => {
    setOpen(true);
  },
  closeFromShortcut: () => {
    setOpen(false);
  },
};

onMounted(() => {
  if (isOpen.value) {
    const active = typeof document !== "undefined" ? document.activeElement : null;
    restoreToTriggerOnClose = !active || active === document.body || active === document.documentElement;
  }
  registerSearchInstance(controller);
});

onBeforeUnmount(() => {
  unregisterSearchInstance(controller);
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
      <J3Kbd variant="quiet" class="j3-docs-search-kbd" aria-hidden="true">Ctrl K</J3Kbd>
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
