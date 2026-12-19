<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { useSelectable } from "../config";
import { SPLITTER, splitterClamp, splitterDefaults, splitterKey, type J3SplitterEvents, type J3SplitterProps, type J3SplitterSlots } from "../metadata/splitter";

export type { J3SplitterProps } from "../metadata/splitter";

const props = withDefaults(defineProps<J3SplitterProps>(), splitterDefaults);
const emit = defineEmits<J3SplitterEvents>();
defineSlots<J3SplitterSlots>();
// The panes hold content, so their text copies like any page text unless the app says otherwise.
const selectable = useSelectable("content", () => props.selectable);
const root = ref<HTMLElement>();
const dragging = ref(false);
const style = computed(() => ({ "--_j3-splitter-ratio": props.modelValue + "%" }));

function set(value: number) {
  emit("update:modelValue", splitterClamp(value, props.min, props.max));
}

function key(event: KeyboardEvent) {
  const next = splitterKey(event.key, props);
  if (next === undefined) return;
  event.preventDefault();
  set(next);
}

// One drag at a time, as v1.38 useDrag runs one per pointer: the divider captures the pointer, so moves outside it still
// count; Escape or a cancelled pointer puts the divider back where the drag began; a lost capture keeps the last
// position. A second pointer pressed during a drag is ignored (v1.38 would start a second drag on the same divider).
let end: ((reason: "commit" | "cancel" | "lost") => void) | undefined;

function press(event: PointerEvent) {
  if (event.button !== 0 || end) return;
  const node = event.currentTarget as HTMLElement;
  const id = event.pointerId;
  const before = props.modelValue;
  node.setPointerCapture?.(id);
  dragging.value = true;
  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== id || !root.value) return;
    const box = root.value.getBoundingClientRect();
    if (box.width > 0) set((ev.clientX - box.left) * 100 / box.width);
  };
  const up = (ev: PointerEvent) => { if (ev.pointerId === id) end?.("commit"); };
  const cancel = (ev: PointerEvent) => { if (ev.pointerId === id) end?.("cancel"); };
  const lost = (ev: PointerEvent) => { if (ev.pointerId === id) end?.("lost"); };
  const escape = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    end?.("cancel");
  };
  end = reason => {
    end = undefined;
    dragging.value = false;
    node.removeEventListener("pointermove", move);
    node.removeEventListener("pointerup", up);
    node.removeEventListener("pointercancel", cancel);
    node.removeEventListener("lostpointercapture", lost);
    window.removeEventListener("keydown", escape, true);
    if (node.hasPointerCapture?.(id)) node.releasePointerCapture(id);
    if (reason === "cancel") set(before);
  };
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", up);
  node.addEventListener("pointercancel", cancel);
  node.addEventListener("lostpointercapture", lost);
  window.addEventListener("keydown", escape, true);
}

onBeforeUnmount(() => end?.("lost"));
</script>

<template>
  <div
    ref="root"
    :class="['j3-splitter', { 'j3-splitter--stack': stack }]"
    data-j3-cmp="J3Splitter"
    :data-j3-selectable="String(selectable)"
    :style="style"
  >
    <div class="j3-splitter-pane"><slot name="first" /></div>
    <div
      :class="['j3-splitter-handle', { 'j3-splitter-handle--dragging': dragging }]"
      role="separator"
      tabindex="0"
      :aria-label="label || SPLITTER.label"
      aria-orientation="vertical"
      :aria-valuenow="modelValue"
      :aria-valuemin="min"
      :aria-valuemax="max"
      @pointerdown="press"
      @keydown="key"
    />
    <div class="j3-splitter-pane"><slot name="second" /></div>
  </div>
</template>
