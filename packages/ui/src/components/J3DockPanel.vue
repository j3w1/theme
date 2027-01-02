<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  dockPanelDefaults,
  type J3DockPanelEvents,
  type J3DockPanelMethods,
  type J3DockPanelProps,
  type J3DockPanelResolvedMode,
  type J3DockPanelSide,
  type J3DockPanelSlots,
} from "../metadata/dock-panel";
import { optionValue } from "../primitives/options";
import { trapModalTab } from "../primitives/modal";
import { readStorage, writeStorage } from "../primitives/storage";
import J3Button from "./J3Button.vue";
import J3Cluster from "./J3Cluster.vue";
import J3IconButton from "./J3IconButton.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Tabs from "./J3Tabs.vue";
import J3Text from "./J3Text.vue";

export type {
  J3DockPanelEvents,
  J3DockPanelMethods,
  J3DockPanelMode,
  J3DockPanelProps,
  J3DockPanelResolvedMode,
  J3DockPanelSide,
  J3DockPanelSlots,
  J3StorageInput,
  J3StorageLike,
  J3TabsItem,
} from "../metadata/dock-panel";

const props = withDefaults(defineProps<J3DockPanelProps>(), dockPanelDefaults);
const emit = defineEmits<J3DockPanelEvents>();
const slots = defineSlots<J3DockPanelSlots>();

const selectable = useSelectable("content", () => props.selectable);
const panelRef = useTemplateRef<HTMLElement>("panelRef");
const scrollAreaRef = useTemplateRef<InstanceType<typeof J3ScrollArea>>("scrollAreaRef");
const instance = getCurrentInstance();

const viewportWidth = ref(1440);
const dragging = ref(false);
const resizedWidth = ref<number | null>(null);
const ownTab = ref<string | number | undefined>(undefined);
const propTick = ref(0);
let opener: HTMLElement | null = null;
let endResize: ((reason: "commit" | "cancel" | "lost") => void) | undefined;

onBeforeUpdate(() => {
  propTick.value += 1;
});

function isTabBound(): boolean {
  const raw = instance?.vnode.props;
  return !!raw && ("activeTab" in raw || "active-tab" in raw);
}

function readViewportWidth(): void {
  if (typeof window !== "undefined") {
    viewportWidth.value = window.innerWidth;
  }
}

const resolvedSide = computed<J3DockPanelSide>(() => (props.side === "left" ? "left" : "right"));
const resolvedTitle = computed(() => props.title || "Details");

const resolvedMode = computed<J3DockPanelResolvedMode>(() => {
  if (props.mode && props.mode !== "auto") {
    return props.mode;
  }
  const w = viewportWidth.value;
  if (resolvedSide.value === "left") {
    return w >= 1024 ? "docked" : "fullscreen";
  }
  if (w >= 1024) return "docked";
  if (w >= 600) return "content-fill";
  return "fullscreen";
});

const isOverlayMode = computed(() => resolvedMode.value !== "docked");
const showResizer = computed(() => resolvedMode.value === "docked" && props.resizable);
const showPager = computed(() => Boolean((props.itemTotal != null && props.itemTotal > 1) || props.canPrev || props.canNext));
const hasTabs = computed(() => Boolean(props.tabs && props.tabs.length > 0));

const effectiveMaxWidth = computed(() => {
  if (typeof props.maxWidth === "number" && Number.isFinite(props.maxWidth) && props.maxWidth > 0) {
    return Math.round(props.maxWidth);
  }
  return resolvedSide.value === "left" ? 320 : 540;
});

const effectiveMinWidth = computed(() => {
  const raw = typeof props.minWidth === "number" && Number.isFinite(props.minWidth) && props.minWidth > 0 ? Math.round(props.minWidth) : 260;
  return Math.min(raw, effectiveMaxWidth.value);
});

function clampWidth(value: number): number {
  return Math.round(Math.max(effectiveMinWidth.value, Math.min(effectiveMaxWidth.value, value)));
}

const defaultNumericWidth = computed(() => {
  if (typeof props.width === "number" && Number.isFinite(props.width) && props.width > 0) {
    return Math.min(props.width, effectiveMaxWidth.value);
  }
  return resolvedSide.value === "left" ? 260 : 400;
});

const currentNumericWidth = computed(() => {
  if (resizedWidth.value !== null) {
    return clampWidth(resizedWidth.value);
  }
  return defaultNumericWidth.value;
});

const resolvedActiveTab = computed<string | number | undefined>(() => {
  void propTick.value;
  if (isTabBound() && props.activeTab !== undefined) {
    return props.activeTab;
  }
  if (ownTab.value !== undefined) {
    return ownTab.value;
  }
  const first = props.tabs?.[0];
  return first !== undefined ? optionValue(first) : undefined;
});

const panelDataAttrs = computed(() => ({
  "data-j3-side": resolvedSide.value,
  "data-j3-mode": resolvedMode.value,
}));

const panelStyle = computed(() => {
  if (resolvedMode.value === "fullscreen") {
    return {};
  }
  if (resolvedMode.value === "content-fill") {
    const offset = Number.isFinite(props.railOffset) && props.railOffset > 0 ? props.railOffset : 0;
    return { "--j3-dock-panel-rail-offset": `${offset}px` };
  }
  if (resizedWidth.value !== null) {
    return { inlineSize: `${clampWidth(resizedWidth.value)}px` };
  }
  if (typeof props.width === "number" && Number.isFinite(props.width) && props.width > 0) {
    return { inlineSize: `${Math.min(props.width, effectiveMaxWidth.value)}px` };
  }
  if (typeof props.width === "string" && props.width.trim() !== "") {
    return { inlineSize: props.width };
  }
  return { inlineSize: `${defaultNumericWidth.value}px` };
});

function hydrateWidthFromStorage(): void {
  const raw = readStorage(props.storage, props.storageKey);
  if (!raw) return;
  const parsed = Number(raw);
  if (Number.isFinite(parsed) && parsed > 0) {
    resizedWidth.value = clampWidth(parsed);
  }
}

function setResizedWidth(next: number, persist: boolean): void {
  const clamped = clampWidth(next);
  resizedWidth.value = clamped;
  emit("update:width", clamped);
  if (persist) {
    writeStorage(props.storage, props.storageKey, String(clamped));
  }
}

function resetWidth(): void {
  resizedWidth.value = null;
  writeStorage(props.storage, props.storageKey, null);
  emit("update:width", defaultNumericWidth.value);
}

function startResize(event: PointerEvent): void {
  if (!showResizer.value || event.button !== 0 || endResize) return;
  const node = event.currentTarget as HTMLElement | null;
  if (!node) return;
  event.preventDefault();

  const pointerId = event.pointerId;
  const startX = event.clientX;
  const measured = panelRef.value?.getBoundingClientRect().width;
  const startWidth = measured && measured > 0 ? measured : currentNumericWidth.value;
  const prevResized = resizedWidth.value;

  try {
    node.setPointerCapture?.(pointerId);
  } catch {
    // Ignore capture errors in synthetic test environments.
  }
  dragging.value = true;

  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    const delta = resolvedSide.value === "right" ? startX - ev.clientX : ev.clientX - startX;
    setResizedWidth(startWidth + delta, false);
  };

  const onUp = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endResize?.("commit");
  };

  const onCancel = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endResize?.("cancel");
  };

  const onLost = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endResize?.("lost");
  };

  const onEscape = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    endResize?.("cancel");
  };

  endResize = (reason) => {
    endResize = undefined;
    dragging.value = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    node.removeEventListener("lostpointercapture", onLost);
    window.removeEventListener("keydown", onEscape, true);
    if (node.hasPointerCapture?.(pointerId)) {
      try {
        node.releasePointerCapture(pointerId);
      } catch {
        // Ignore release errors.
      }
    }
    if (reason === "cancel") {
      resizedWidth.value = prevResized;
      emit("update:width", prevResized ?? defaultNumericWidth.value);
    } else if (resizedWidth.value !== null) {
      writeStorage(props.storage, props.storageKey, String(clampWidth(resizedWidth.value)));
    }
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  node.addEventListener("lostpointercapture", onLost);
  window.addEventListener("keydown", onEscape, true);
}

function onResizeKey(event: KeyboardEvent): void {
  if (!showResizer.value) return;
  const step = 24;
  const widenKey = resolvedSide.value === "right" ? "ArrowLeft" : "ArrowRight";
  const narrowKey = resolvedSide.value === "right" ? "ArrowRight" : "ArrowLeft";
  if (event.key === widenKey) {
    event.preventDefault();
    setResizedWidth(currentNumericWidth.value + step, true);
  } else if (event.key === narrowKey) {
    event.preventDefault();
    setResizedWidth(currentNumericWidth.value - step, true);
  } else if (event.key === "Home" || event.key === "Enter") {
    event.preventDefault();
    resetWidth();
  } else if (event.key === "End") {
    event.preventDefault();
    setResizedWidth(effectiveMaxWidth.value, true);
  }
}

function onTabChange(value: string | number): void {
  if (!isTabBound()) {
    ownTab.value = value;
  }
  emit("update:activeTab", value);
}

function openPanel(): void {
  emit("update:open", true);
}

function closePanel(): void {
  emit("update:open", false);
}

function onKeydown(event: KeyboardEvent): void {
  if (!props.open || event.defaultPrevented || event.isComposing) return;
  if (typeof document !== "undefined" && (document.querySelector("dialog[open]") || document.querySelector(":popover-open"))) return;
  if (event.key === "Tab" && isOverlayMode.value && panelRef.value) {
    trapModalTab(event, panelRef.value);
    return;
  }
  if (props.persistent || event.key !== "Escape") return;
  if (panelRef.value?.querySelector('[aria-expanded="true"][aria-haspopup]')) return;
  event.preventDefault();
  event.stopPropagation();
  closePanel();
}

watch(resolvedActiveTab, () => {
  const view = scrollAreaRef.value?.view;
  if (view) {
    view.scrollTop = 0;
  }
});

watch(
  () => props.open,
  async (now, prev) => {
    if (typeof document === "undefined") return;
    if (now && !prev) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      await nextTick();
      panelRef.value?.focus({ preventScroll: true });
    } else if (!now && prev) {
      endResize?.("lost");
      if (opener?.isConnected) {
        const target = opener;
        opener = null;
        await nextTick();
        target.focus({ preventScroll: true });
      }
    }
  },
);

onMounted(() => {
  readViewportWidth();
  hydrateWidthFromStorage();
  if (typeof window !== "undefined") {
    window.addEventListener("resize", readViewportWidth, { passive: true });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", onKeydown);
  }
});

onBeforeUnmount(() => {
  endResize?.("lost");
  if (typeof window !== "undefined") {
    window.removeEventListener("resize", readViewportWidth);
  }
  if (typeof document !== "undefined") {
    document.removeEventListener("keydown", onKeydown);
  }
});

defineExpose<J3DockPanelMethods>({ open: openPanel, close: closePanel });
</script>

<template>
  <aside
    v-show="open"
    :hidden="!open || undefined"
    ref="panelRef"
    tabindex="-1"
    class="j3-dock-panel"
    :class="[
      resolvedSide === 'left' ? 'j3-dock-panel--left' : 'j3-dock-panel--right',
      `j3-dock-panel--${resolvedMode}`,
      { 'j3-dock-panel--resizing': dragging },
    ]"
    :style="panelStyle"
    :role="isOverlayMode ? 'dialog' : 'complementary'"
    :aria-modal="isOverlayMode ? 'true' : undefined"
    :aria-label="resolvedTitle"
    data-j3-cmp="J3DockPanel"
    v-bind="panelDataAttrs"
    :data-j3-selectable="String(selectable)"
  >
    <div
      v-if="showResizer"
      class="j3-dock-panel-resizer"
      :class="{ 'j3-dock-panel-resizer--dragging': dragging }"
      role="separator"
      tabindex="0"
      aria-orientation="vertical"
      :aria-label="resizeLabel"
      :aria-valuenow="Math.round(currentNumericWidth)"
      :aria-valuemin="effectiveMinWidth"
      :aria-valuemax="effectiveMaxWidth"
      title="Drag to resize · Double-click to reset"
      data-j3-dock-resizer="true"
      @pointerdown="startResize"
      @dblclick="resetWidth"
      @keydown="onResizeKey"
    />

    <header class="j3-dock-panel-head">
      <J3Cluster justify="space-between" :gap="8" class="j3-dock-panel-head-row">
        <div class="j3-dock-panel-head-lead">
          <J3Button
            v-if="isOverlayMode"
            variant="tertiary"
            icon="back"
            class="j3-dock-panel-back"
            @click="closePanel"
          >{{ backLabel }}</J3Button>
          <J3Text kind="h2" class="j3-dock-panel-title">{{ resolvedTitle }}</J3Text>
          <slot name="title-extra" />
        </div>
        <div class="j3-dock-panel-head-actions">
          <div v-if="showPager" class="j3-dock-panel-pager" data-j3-dock-pager="true">
            <J3IconButton
              icon="back"
              variant="tertiary"
              :label="prevLabel"
              :disabled="!canPrev"
              data-j3-dock-prev="true"
              @click="emit('prev')"
            />
            <span
              v-if="itemIndex != null && itemTotal != null && itemTotal > 0 && itemIndex >= 0"
              class="j3-dock-panel-pos"
              data-j3-dock-pos="true"
            >{{ itemIndex + 1 }} / {{ itemTotal }}</span>
            <J3IconButton
              icon="forward"
              variant="tertiary"
              :label="nextLabel"
              :disabled="!canNext"
              data-j3-dock-next="true"
              @click="emit('next')"
            />
          </div>
          <slot name="header-actions" :close="closePanel" />
          <J3IconButton
            v-if="!isOverlayMode"
            icon="close"
            variant="tertiary"
            :label="closeLabel"
            class="j3-dock-panel-close"
            @click="closePanel"
          />
        </div>
      </J3Cluster>
    </header>

    <div v-if="hasTabs" class="j3-dock-panel-tabs" data-j3-dock-tabs="true">
      <J3Tabs
        :label="tabsLabel"
        :items="tabs"
        :model-value="resolvedActiveTab"
        @update:model-value="onTabChange"
      />
    </div>

    <div class="j3-dock-panel-body">
      <J3ScrollArea ref="scrollAreaRef" :label="resolvedTitle" :scroll-key="scrollKey">
        <div class="j3-dock-panel-content">
          <slot />
        </div>
      </J3ScrollArea>
    </div>

    <footer v-if="slots.footer" class="j3-dock-panel-foot">
      <slot name="footer" :close="closePanel" />
    </footer>
  </aside>
</template>
