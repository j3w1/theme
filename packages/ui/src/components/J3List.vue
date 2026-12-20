<script setup lang="ts">
import { computed, nextTick, ref, useSlots } from "vue";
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

function startDrag(event: PointerEvent, index: number): void {
  if (event.button !== 0 || activePointerId !== null) return;
  const grip = event.currentTarget as HTMLElement | null;
  const listEl = grip?.closest(".j3-list");
  if (!listEl) return;
  if (index < 0 || index >= listItems.value.length) return;
  const pointerId = event.pointerId;
  const started = capture(event, {
    move: (ev) => {
      const rows = Array.from(listEl.children);
      if (!rows.length) {
        target.value = -1;
        return;
      }
      const next = rows.findIndex((row) => ev.clientY < row.getBoundingClientRect().bottom);
      target.value = next < 0 ? rows.length - 1 : next;
    },
    commit: () => reorder(index, target.value),
    finish: () => {
      if (activePointerId === pointerId) activePointerId = null;
      target.value = -1;
    },
  });
  if (started) {
    activePointerId = pointerId;
    target.value = index;
  }
}

function onGripKeydown(event: KeyboardEvent, index: number): void {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  const to = index + (event.key === "ArrowUp" ? -1 : 1);
  const prevItems = listItems.value;
  if (to < 0 || to >= prevItems.length) return;
  const movedItem = prevItems[index];
  const movedLabel = listItemLabel(movedItem);
  reorder(index, to);
  void nextTick(() => {
    const current = listItems.value;
    if (current === prevItems || to >= current.length) return;
    const atTarget = current[to];
    if (atTarget !== movedItem && listItemLabel(atTarget) !== movedLabel) return;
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
    <!-- Empty-state delegation hook: wire <J3EmptyState :title="empty || 'No items'" /> once C3-03 (#243) lands on v5. -->
    <slot v-else name="empty">
      <div class="j3-list-empty" role="status">{{ empty || "No items" }}</div>
    </slot>
  </div>
</template>
