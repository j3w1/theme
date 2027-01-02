<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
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
import { trapModalTab } from "../primitives/modal";
import J3Button from "./J3Button.vue";
import J3Cluster from "./J3Cluster.vue";
import J3IconButton from "./J3IconButton.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Text from "./J3Text.vue";

export type {
  J3DockPanelEvents,
  J3DockPanelMethods,
  J3DockPanelMode,
  J3DockPanelProps,
  J3DockPanelResolvedMode,
  J3DockPanelSide,
  J3DockPanelSlots,
} from "../metadata/dock-panel";

const props = withDefaults(defineProps<J3DockPanelProps>(), dockPanelDefaults);
const emit = defineEmits<J3DockPanelEvents>();
const slots = defineSlots<J3DockPanelSlots>();

const selectable = useSelectable("content", () => props.selectable);
const panelRef = useTemplateRef<HTMLElement>("panelRef");
const viewportWidth = ref(1440);
let opener: HTMLElement | null = null;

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
  if (typeof props.width === "number" && Number.isFinite(props.width) && props.width > 0) {
    const cap = resolvedSide.value === "left" ? 320 : 540;
    return { inlineSize: `${Math.min(props.width, cap)}px` };
  }
  if (typeof props.width === "string" && props.width.trim() !== "") {
    return { inlineSize: props.width };
  }
  return { inlineSize: resolvedSide.value === "left" ? "260px" : "400px" };
});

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

watch(
  () => props.open,
  async (now, prev) => {
    if (typeof document === "undefined") return;
    if (now && !prev) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      await nextTick();
      panelRef.value?.focus({ preventScroll: true });
    } else if (!now && prev && opener?.isConnected) {
      const target = opener;
      opener = null;
      await nextTick();
      target.focus({ preventScroll: true });
    }
  },
);

onMounted(() => {
  readViewportWidth();
  if (typeof window !== "undefined") {
    window.addEventListener("resize", readViewportWidth, { passive: true });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", onKeydown);
  }
});

onBeforeUnmount(() => {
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
    ]"
    :style="panelStyle"
    :role="isOverlayMode ? 'dialog' : 'complementary'"
    :aria-modal="isOverlayMode ? 'true' : undefined"
    :aria-label="resolvedTitle"
    data-j3-cmp="J3DockPanel"
    v-bind="panelDataAttrs"
    :data-j3-selectable="String(selectable)"
  >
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

    <div class="j3-dock-panel-body">
      <J3ScrollArea :label="resolvedTitle" :scroll-key="scrollKey">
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
