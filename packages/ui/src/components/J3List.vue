<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useSlots, watch } from "vue";
import { useSelectable } from "../config";
import type { J3StatusState } from "../metadata/display";
import {
  listDefaults,
  type J3ListEvents,
  type J3ListProps,
  type J3ListRowProps,
  type J3ListSlots,
} from "../metadata/lists";
import { listItemKey, listItemLabel, useDrag } from "../primitives/row";
import J3Button from "./J3Button.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ListRow from "./J3ListRow.vue";

export type { J3ListEvents, J3ListProps, J3ListReorderPayload, J3ListSlots } from "../metadata/lists";

const props = withDefaults(defineProps<J3ListProps>(), listDefaults);
const emit = defineEmits<J3ListEvents>();
defineSlots<J3ListSlots>();

const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const listItems = computed(() => props.items ?? []);
const listRef = ref<HTMLElement | null>(null);
const capture = useDrag();
const target = ref(-1);
let activePointerId: number | null = null;

function reorder(from: number, to: number): void {
  const current = listItems.value;
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    from < 0 ||
    from >= current.length ||
    to < 0 ||
    to >= current.length
  ) {
    return;
  }
  const next = current.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  emit("update:items", next);
  emit("reorder", { from, to, items: next });
}

function sameArrayElements(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if ((i in a) !== (i in b) || !Object.is(a[i], b[i])) return false;
  }
  return true;
}

function stableIdOrKey(item: unknown): string | number | undefined {
  if (item === null || typeof item !== "object") return undefined;
  const record = item as Record<string, unknown>;
  if (typeof record.id === "string" || typeof record.id === "number") return record.id;
  if (typeof record.key === "string" || typeof record.key === "number") return record.key;
  return undefined;
}

let stopDragWatch: (() => void) | null = null;
onBeforeUnmount(() => {
  stopDragWatch?.();
  stopDragWatch = null;
});

function startDrag(event: PointerEvent, index: number): void {
  if (event.button !== 0 || activePointerId !== null) return;
  const grip = event.currentTarget as HTMLElement | null;
  const listEl = grip?.closest(".j3-list");
  if (!listEl) return;
  const startSnapshot = listItems.value.slice();
  if (index < 0 || index >= startSnapshot.length) return;
  let cancelled = false;
  const checkCancelled = (): boolean => {
    if (!cancelled && !sameArrayElements(listItems.value, startSnapshot)) {
      cancelled = true;
      target.value = -1;
    }
    return cancelled;
  };
  const pointerId = event.pointerId;
  const started = capture(event, {
    move: (ev) => {
      if (checkCancelled()) return;
      const rows = Array.from(listEl.children);
      if (!rows.length) {
        target.value = -1;
        return;
      }
      const next = rows.findIndex((row) => ev.clientY < row.getBoundingClientRect().bottom);
      target.value = next < 0 ? rows.length - 1 : next;
    },
    commit: () => {
      if (checkCancelled()) return;
      reorder(index, target.value);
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
      () => listItems.value.slice(),
      () => {
        checkCancelled();
      },
      { flush: "sync" },
    );
  }
}

function onGripKeydown(event: KeyboardEvent, index: number): void {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  const to = index + (event.key === "ArrowUp" ? -1 : 1);
  const prevOrder = listItems.value.slice();
  if (to < 0 || to >= prevOrder.length) return;
  const movedItem = prevOrder[index];
  const movedStableKey = stableIdOrKey(movedItem);
  const isPrimitive = movedItem === null || typeof movedItem !== "object";
  const movedLabel = listItemLabel(movedItem);
  reorder(index, to);
  void nextTick(() => {
    const current = listItems.value;
    if (to >= current.length) return;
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

function gripAttrs(item: unknown, index: number): Record<string, unknown> {
  return {
    "aria-label": `Move ${listItemLabel(item)}`,
    onPointerdown: (event: PointerEvent) => startDrag(event, index),
    onKeydown: (event: KeyboardEvent) => onGripKeydown(event, index),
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
    class="j3-list"
    data-j3-cmp="J3List"
    :data-j3-selectable="String(selectable)"
  >
    <slot v-if="slots.default" />
    <template v-else-if="listItems.length">
      <template v-if="sortable">
        <div
          v-for="(item, index) in listItems"
          :key="listItemKey(item, index)"
          :class="['j3-sort-row', { 'j3-sort-row--target': index === target }]"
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
        <template v-for="(item, index) in listItems" :key="listItemKey(item, index)">
          <slot name="item" :item="item" :index="index">
            <J3ListRow v-bind="rowPropsOf(item)" @select="emit('select', item)" />
          </slot>
        </template>
      </template>
    </template>
    <slot v-else name="empty">
      <J3EmptyState :title="empty || 'No items'" :selectable="props.selectable" />
    </slot>
  </div>
</template>
