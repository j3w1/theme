<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, useSlots, watch } from "vue";
import { useSelectable } from "../config";
import type { J3StatusState } from "../metadata/display";
import type {
  J3ListEvents,
  J3ListProps,
  J3ListRowProps,
  J3ListSlots,
} from "../metadata/lists";
import { listItemKey, listItemLabel, useDrag } from "../primitives/drag";
import J3Button from "./J3Button.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ListRow from "./J3ListRow.vue";

defineOptions({ name: "J3List", inheritAttrs: false });

export type { J3ListEvents, J3ListProps, J3ListReorderPayload, J3ListSlots } from "../metadata/lists";

const props = withDefaults(defineProps<J3ListProps>(), {
  items: undefined,
  empty: undefined,
  sortable: false,
  selectable: undefined,
});
const emit = defineEmits<J3ListEvents>();
defineSlots<J3ListSlots>();

const attrs = useAttrs();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);

// Densify incoming arrays so sparse holes (e.g. [, a]) are skipped cleanly during SSR and mount.
const denseItems = computed<unknown[]>(() => {
  const raw = props.items;
  if (!Array.isArray(raw)) return [];
  const out: unknown[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    if (i in raw) out.push(raw[i]);
  }
  return out;
});

const listRef = ref<HTMLElement | null>(null);
const capture = useDrag();
const target = ref(-1);
const grabbedIndex = ref(-1);
const announcement = ref("");
let announceSeq = 0;
let activePointerId: number | null = null;

interface KeyboardGrabState {
  originIndex: number;
  targetIndex: number;
  snapshot: unknown[];
  label: string;
}

let keyboardGrab: KeyboardGrabState | null = null;
let stopDragWatch: (() => void) | null = null;
let stopGrabWatch: (() => void) | null = null;

function isSafeRootAttr(key: string): boolean {
  switch (key) {
    case "id":
    case "class":
    case "style":
    case "role":
    case "title":
    case "tabindex":
    case "tabIndex":
    case "dir":
    case "lang":
    case "hidden":
    case "inert":
    case "part":
    case "slot":
    case "translate":
      return true;
    default:
      if (key.startsWith("data-")) {
        return key !== "data-j3-cmp" && key !== "data-j3-selectable";
      }
      if (key.startsWith("aria-")) return true;
      return /^on[A-Z]/.test(key) && key !== "onSelect" && key !== "onReorder" && !key.includes(":");
  }
}

function getRootAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (isSafeRootAttr(key)) {
      out[key] = value;
    }
  }
  out.class = out.class ? ["j3-list", out.class] : "j3-list";
  return out;
}

function announce(message: string): void {
  const seq = ++announceSeq;
  if (announcement.value === message) {
    announcement.value = "";
    void nextTick(() => {
      if (announceSeq === seq) announcement.value = message;
    });
  } else {
    announcement.value = message;
  }
}

function sameArrayElements(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if ((i in a) !== (i in b) || !Object.is(a[i], b[i])) return false;
  }
  return true;
}

function stableIdOrKey(item: unknown): string | undefined {
  if (item === null || typeof item !== "object") return undefined;
  const record = item as Record<string, unknown>;
  if (typeof record.id === "string" || (typeof record.id === "number" && Number.isFinite(record.id))) {
    return `id:${typeof record.id}:${record.id}`;
  }
  if (typeof record.key === "string" || (typeof record.key === "number" && Number.isFinite(record.key))) {
    return `key:${typeof record.key}:${record.key}`;
  }
  return undefined;
}

function itemDisplayName(item: unknown, index: number): string {
  return listItemLabel(item) || `item ${index + 1}`;
}

function reorder(from: number, to: number): boolean {
  const current = denseItems.value;
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    from < 0 ||
    from >= current.length ||
    to < 0 ||
    to >= current.length
  ) {
    return false;
  }
  const next = current.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  emit("update:items", next);
  emit("reorder", { from, to, items: next });
  return true;
}

function restoreFocusAfterMove(prevOrder: readonly unknown[], from: number, to: number): void {
  const movedItem = prevOrder[from];
  const movedStableKey = stableIdOrKey(movedItem);
  const isPrimitive = movedItem === null || typeof movedItem !== "object";
  const movedLabel = listItemLabel(movedItem);
  void nextTick(() => {
    const current = denseItems.value;
    if (to < 0 || to >= current.length) return;
    if (sameArrayElements(current, prevOrder)) return;
    const atTarget = current[to];
    const targetStableKey = stableIdOrKey(atTarget);
    const matchesMoved =
      movedStableKey !== undefined
        ? Object.is(atTarget, movedItem) || (targetStableKey !== undefined && targetStableKey === movedStableKey)
        : isPrimitive
          ? Object.is(atTarget, movedItem) || listItemLabel(atTarget) === movedLabel
          : Object.is(atTarget, movedItem);
    if (!matchesMoved) return;
    const grip = listRef.value?.querySelectorAll<HTMLElement>(":scope > .j3-sort-row > .j3-sort-grip")[to];
    grip?.focus({ preventScroll: true });
  });
}

function clearKeyboardGrab(message?: string): void {
  stopGrabWatch?.();
  stopGrabWatch = null;
  keyboardGrab = null;
  grabbedIndex.value = -1;
  if (activePointerId === null) {
    target.value = -1;
  }
  if (message) announce(message);
}

watch(
  () => props.sortable,
  (isSortable) => {
    if (!isSortable) {
      capture.cancel();
      clearKeyboardGrab();
    }
  },
);

onBeforeUnmount(() => {
  stopDragWatch?.();
  stopDragWatch = null;
  stopGrabWatch?.();
  stopGrabWatch = null;
});

function startDrag(event: PointerEvent, index: number): void {
  if (event.button !== 0 || activePointerId !== null) return;
  if (keyboardGrab !== null) clearKeyboardGrab();
  const grip = event.currentTarget as HTMLElement | null;
  const listEl = grip?.closest(".j3-list");
  if (!listEl) return;
  const startSnapshot = denseItems.value.slice();
  if (index < 0 || index >= startSnapshot.length) return;
  const label = itemDisplayName(startSnapshot[index], index);
  let cancelled = false;
  const checkCancelled = (): boolean => {
    if (!cancelled && !sameArrayElements(denseItems.value, startSnapshot)) {
      cancelled = true;
      target.value = -1;
      capture.cancel();
    }
    return cancelled;
  };
  const pointerId = event.pointerId;
  const started = capture(event, {
    move: (ev) => {
      if (checkCancelled()) return;
      const rows = Array.from(listEl.querySelectorAll<HTMLElement>(":scope > .j3-sort-row"));
      if (!rows.length) {
        target.value = -1;
        return;
      }
      const next = rows.findIndex((row) => ev.clientY < row.getBoundingClientRect().bottom);
      target.value = next < 0 ? rows.length - 1 : next;
    },
    commit: () => {
      if (checkCancelled()) return;
      const to = target.value;
      if (reorder(index, to)) {
        announce(`Moved ${label} to position ${to + 1} of ${startSnapshot.length}.`);
      }
    },
    restore: () => {
      announce(`Cancelled moving ${label}.`);
    },
    finish: () => {
      stopDragWatch?.();
      stopDragWatch = null;
      if (activePointerId === pointerId) activePointerId = null;
      target.value = -1;
    },
  });
  if (started) {
    activePointerId = pointerId;
    target.value = index;
    stopDragWatch?.();
    stopDragWatch = watch(
      () => denseItems.value.slice(),
      () => {
        checkCancelled();
      },
      { flush: "sync" },
    );
  }
}

function onGripKeydown(event: KeyboardEvent, index: number): void {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key === "Escape") {
    if (keyboardGrab !== null) {
      event.preventDefault();
      event.stopPropagation();
      const { label } = keyboardGrab;
      clearKeyboardGrab(`Cancelled moving ${label}.`);
    }
    return;
  }

  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    if (activePointerId !== null) return;
    if (keyboardGrab === null) {
      const snapshot = denseItems.value.slice();
      if (index < 0 || index >= snapshot.length) return;
      const label = itemDisplayName(snapshot[index], index);
      keyboardGrab = { originIndex: index, targetIndex: index, snapshot, label };
      grabbedIndex.value = index;
      target.value = index;
      stopGrabWatch?.();
      stopGrabWatch = watch(
        () => denseItems.value.slice(),
        () => {
          if (keyboardGrab && !sameArrayElements(denseItems.value, keyboardGrab.snapshot)) {
            const grabLabel = keyboardGrab.label;
            clearKeyboardGrab(`Cancelled moving ${grabLabel}.`);
          }
        },
        { flush: "sync" },
      );
      announce(
        `Grabbed ${label}, position ${index + 1} of ${snapshot.length}. Use ArrowUp and ArrowDown to move, Space or Enter to drop, Escape to cancel.`,
      );
      return;
    }

    const { originIndex, targetIndex, snapshot, label } = keyboardGrab;
    const mutated = !sameArrayElements(denseItems.value, snapshot);
    clearKeyboardGrab();
    if (mutated) {
      announce(`Cancelled moving ${label}.`);
      return;
    }
    if (originIndex === targetIndex) {
      announce(`Dropped ${label} at position ${originIndex + 1} of ${snapshot.length}.`);
      return;
    }
    if (reorder(originIndex, targetIndex)) {
      announce(`Dropped ${label} at position ${targetIndex + 1} of ${snapshot.length}.`);
      restoreFocusAfterMove(snapshot, originIndex, targetIndex);
    }
    return;
  }

  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  if (activePointerId !== null) return;
  const delta = event.key === "ArrowUp" ? -1 : 1;

  if (keyboardGrab !== null) {
    if (!sameArrayElements(denseItems.value, keyboardGrab.snapshot)) {
      const grabLabel = keyboardGrab.label;
      clearKeyboardGrab(`Cancelled moving ${grabLabel}.`);
      return;
    }
    const next = keyboardGrab.targetIndex + delta;
    if (next < 0 || next >= keyboardGrab.snapshot.length) {
      announce(`${keyboardGrab.label} is at position ${keyboardGrab.targetIndex + 1} of ${keyboardGrab.snapshot.length}.`);
      return;
    }
    keyboardGrab.targetIndex = next;
    target.value = next;
    announce(
      `${keyboardGrab.label}, target position ${next + 1} of ${keyboardGrab.snapshot.length}. Press Space or Enter to drop, Escape to cancel.`,
    );
    return;
  }

  const prevOrder = denseItems.value.slice();
  const to = index + delta;
  if (to < 0 || to >= prevOrder.length) return;
  const label = itemDisplayName(prevOrder[index], index);
  if (reorder(index, to)) {
    announce(`Moved ${label} to position ${to + 1} of ${prevOrder.length}.`);
    restoreFocusAfterMove(prevOrder, index, to);
  }
}

function onGripBlur(index: number): void {
  if (keyboardGrab !== null && keyboardGrab.originIndex === index) {
    const { label } = keyboardGrab;
    clearKeyboardGrab(`Cancelled moving ${label}.`);
  }
}

function gripAttrs(item: unknown, index: number): Record<string, unknown> {
  return {
    "aria-label": `Move ${listItemLabel(item)}`,
    "aria-pressed": grabbedIndex.value === index ? "true" : undefined,
    onPointerdown: (event: PointerEvent) => startDrag(event, index),
    onKeydown: (event: KeyboardEvent) => onGripKeydown(event, index),
    onBlur: () => onGripBlur(index),
  };
}

function rowPropsOf(item: unknown): J3ListRowProps {
  const base: J3ListRowProps = { title: listItemLabel(item) };
  if (props.selectable !== undefined) base.selectable = props.selectable;
  if (item === null || typeof item !== "object") return base;
  const record = item as Record<string, unknown>;
  if (typeof record.meta === "string") base.meta = record.meta;
  if (typeof record.value === "string" || typeof record.value === "number") base.value = record.value;
  if (typeof record.state === "string") base.state = record.state as J3StatusState;
  if (typeof record.detail === "string") base.detail = record.detail;
  if (typeof record.time === "string") base.time = record.time;
  if (typeof record.count === "number") base.count = record.count;
  if (typeof record.unread === "boolean") base.unread = record.unread;
  if (typeof record.active === "boolean") base.active = record.active;
  if (typeof record.disabled === "boolean") base.disabled = record.disabled;
  if (typeof record.interactive === "boolean") base.interactive = record.interactive;
  if (typeof record.href === "string") base.href = record.href;
  return base;
}
</script>

<template>
  <div
    ref="listRef"
    v-bind="getRootAttrs()"
    data-j3-cmp="J3List"
    :data-j3-selectable="String(selectable)"
  >
    <slot v-if="slots.default" />
    <template v-else-if="denseItems.length">
      <template v-if="sortable">
        <div
          v-for="(item, index) in denseItems"
          :key="listItemKey(item, index)"
          :class="['j3-sort-row', { 'j3-sort-row--target': index === target, 'j3-sort-row--grabbed': index === grabbedIndex }]"
        >
          <J3Button
            class="j3-sort-grip"
            variant="tertiary"
            v-bind="gripAttrs(item, index)"
          >↕</J3Button>
          <slot name="item" :item="item" :index="index">
            <J3ListRow v-bind="rowPropsOf(item)" @select="emit('select', item)" />
          </slot>
        </div>
      </template>
      <template v-else>
        <template v-for="(item, index) in denseItems" :key="listItemKey(item, index)">
          <slot name="item" :item="item" :index="index">
            <J3ListRow v-bind="rowPropsOf(item)" @select="emit('select', item)" />
          </slot>
        </template>
      </template>
    </template>
    <slot v-else name="empty">
      <J3EmptyState :title="empty || 'No items'" :selectable="props.selectable" />
    </slot>
    <span v-if="sortable" class="j3-list-live" role="status" aria-live="polite" aria-atomic="true">{{ announcement }}</span>
  </div>
</template>
