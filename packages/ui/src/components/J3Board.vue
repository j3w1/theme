<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRaw, watch } from "vue";
import { useSelectable } from "../config";
import { useFieldsetDisabled } from "../primitives/field";
import J3Button from "./J3Button.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Status from "./J3Status.vue";
import {
  boardDefaults,
  cloneBoardColumns,
  formatBoardCount,
  isBoardColumnAtLimit,
  type J3BoardColumn,
  type J3BoardEvents,
  type J3BoardProps,
  type J3BoardSlots,
  type J3BoardTask,
} from "../metadata/board";

defineOptions({ name: "J3Board" });

export type {
  J3BoardColumn,
  J3BoardEvents,
  J3BoardMovePayload,
  J3BoardProps,
  J3BoardSlots,
  J3BoardTask,
} from "../metadata/board";

interface InternalBoardEntry {
  key: string;
  task: J3BoardTask;
}

interface InternalBoardColumn {
  label: string;
  limit?: number | null;
  entries: InternalBoardEntry[];
  raw: J3BoardColumn;
}

interface PendingMove {
  destColIndex: number;
  destItemIndex: number;
  id: string | undefined;
  label: string;
  entryKey: string;
}

const DEFAULT_HINT = "Drag a task or use ← and → to move it.";

const props = withDefaults(defineProps<J3BoardProps>(), boardDefaults);
const emit = defineEmits<J3BoardEvents>();
defineSlots<J3BoardSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const fieldsetDisabled = useFieldsetDisabled();
const isDisabled = computed(() => Boolean(props.disabled || fieldsetDisabled.value));
const boardLabel = computed(() => props.label || "Work board");

const entryIds = new WeakMap<J3BoardTask, string>();
let nextEntrySeq = 0;

function nextUniqueKey(base: string, usedKeys: Set<string>): string {
  if (!usedKeys.has(base)) {
    usedKeys.add(base);
    return base;
  }
  let occ = 1;
  while (usedKeys.has(`${base}-${occ}`)) {
    occ += 1;
  }
  const key = `${base}-${occ}`;
  usedKeys.add(key);
  return key;
}

function toInternalColumns(
  columns: readonly J3BoardColumn[] | undefined,
  pending: PendingMove | null = null,
): InternalBoardColumn[] {
  const cloned = cloneBoardColumns(columns);
  const usedKeys = new Set<string>();
  let reservedCol = -1;
  let reservedItem = -1;

  if (pending) {
    const destCol = cloned[pending.destColIndex];
    const destTask = destCol?.items[pending.destItemIndex];
    if (
      destTask
      && typeof destTask === "object"
      && destTask.id === pending.id
      && destTask.label === pending.label
    ) {
      reservedCol = pending.destColIndex;
      reservedItem = pending.destItemIndex;
      usedKeys.add(pending.entryKey);
      const rawDestTask = toRaw(destTask);
      if (!entryIds.has(rawDestTask)) {
        entryIds.set(rawDestTask, pending.entryKey);
      }
    }
  }

  return cloned.map((col, colIndex) => {
    const raw = columns?.[colIndex] ?? col;
    const entries = col.items.map((task, itemIndex) => {
      const rawTask = task && typeof task === "object" ? toRaw(task) : task;
      if (colIndex === reservedCol && itemIndex === reservedItem && pending) {
        return { key: pending.entryKey, task: rawTask };
      }
      if (rawTask && typeof rawTask === "object") {
        let base = entryIds.get(rawTask);
        if (!base) {
          base = `j3b-${++nextEntrySeq}`;
          entryIds.set(rawTask, base);
        }
        return { key: nextUniqueKey(base, usedKeys), task: rawTask };
      }
      return { key: nextUniqueKey(`j3b-${++nextEntrySeq}`, usedKeys), task: rawTask };
    });
    return { label: col.label, limit: col.limit, entries, raw };
  });
}

function columnToPublic(col: InternalBoardColumn): J3BoardColumn {
  return {
    ...toRaw(col.raw),
    label: col.label,
    limit: col.limit,
    items: col.entries.map((entry) => toRaw(entry.task)),
  };
}

function isColumnAtLimit(col: InternalBoardColumn): boolean {
  return isBoardColumnAtLimit(columnToPublic(col));
}

const root = ref<HTMLDivElement | null>(null);
const localColumns = ref<InternalBoardColumn[]>(toInternalColumns(props.columns));
const hint = ref("");
const dropTarget = ref(-1);
const isCoarse = ref(false);

function findEntryByKey(entryKey: string): { colIndex: number; taskIndex: number; entry: InternalBoardEntry } | null {
  for (let colIndex = 0; colIndex < localColumns.value.length; colIndex += 1) {
    const entries = localColumns.value[colIndex].entries;
    for (let taskIndex = 0; taskIndex < entries.length; taskIndex += 1) {
      if (entries[taskIndex].key === entryKey) {
        return { colIndex, taskIndex, entry: entries[taskIndex] };
      }
    }
  }
  return null;
}

// One pointer transaction at a time, matching v1.38 drag.js (Escape / pointercancel / lostpointercapture cancel cleanly).
type EndDrag = (event: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void;
interface ActiveDrag {
  pointerId: number;
  entryKey: string;
  node: HTMLElement;
  isAttached: () => boolean;
  end: EndDrag;
}
let activeDrag: ActiveDrag | null = null;
let pendingMove: PendingMove | null = null;

function cancelDrag(): void {
  activeDrag?.end(null, "cancel");
}

watch(
  () => props.columns,
  (next) => {
    const pending = pendingMove;
    pendingMove = null;
    localColumns.value = toInternalColumns(next, pending);
    if (!activeDrag) return;
    if (!findEntryByKey(activeDrag.entryKey) || !activeDrag.isAttached()) {
      cancelDrag();
      return;
    }
    const drag = activeDrag;
    void nextTick(() => {
      if (activeDrag === drag && (!findEntryByKey(drag.entryKey) || !drag.isAttached())) {
        cancelDrag();
      }
    });
  },
  { deep: true },
);

function effectivelyDisabled(element?: EventTarget | null): boolean {
  if (isDisabled.value) return true;
  if (root.value?.closest("fieldset:disabled")) return true;
  if (element instanceof HTMLElement && element.matches(":disabled")) return true;
  return false;
}

function moveEntry(entryKey: string, toIndex: number, trigger?: EventTarget | null): void {
  const located = findEntryByKey(entryKey);
  if (!located) return;
  const { colIndex: fromIndex, taskIndex } = located;
  const source = localColumns.value[fromIndex];
  const dest = localColumns.value[toIndex];
  if (!source || !dest || fromIndex === toIndex || effectivelyDisabled(trigger)) return;
  if (taskIndex < 0 || taskIndex >= source.entries.length) return;
  if (isColumnAtLimit(dest)) {
    hint.value = `${dest.label} is at its limit.`;
    return;
  }
  const [moved] = source.entries.splice(taskIndex, 1);
  if (!moved) return;
  dest.entries.push(moved);
  const movedTask = toRaw(moved.task);
  const currentPending: PendingMove = {
    destColIndex: toIndex,
    destItemIndex: dest.entries.length - 1,
    id: movedTask.id,
    label: movedTask.label,
    entryKey: moved.key,
  };
  pendingMove = currentPending;
  hint.value = `${movedTask.label} moved to ${dest.label}.`;
  const snapshot: J3BoardColumn[] = localColumns.value.map(columnToPublic);
  emit("move", { item: movedTask, from: fromIndex, to: toIndex });
  emit("update:columns", snapshot);
  void nextTick(() => {
    if (pendingMove === currentPending) {
      pendingMove = null;
    }
    const tasks = root.value?.querySelectorAll<HTMLElement>("[data-j3-board-entry]");
    if (!tasks) return;
    for (const node of tasks) {
      if (node.dataset.j3BoardEntry === moved.key) {
        node.focus();
        break;
      }
    }
  });
}

function hitTestColumn(clientX: number, clientY: number): number {
  const cols = root.value?.querySelectorAll<HTMLElement>(".j3-board-column");
  if (!cols) return -1;
  for (let i = 0; i < cols.length; i += 1) {
    const rect = cols[i].getBoundingClientRect();
    if (
      rect.width > 0
      && rect.height > 0
      && clientX >= rect.left
      && clientX <= rect.right
      && clientY >= rect.top
      && clientY <= rect.bottom
    ) {
      return i;
    }
  }
  return -1;
}

function onWindowKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || !activeDrag) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  cancelDrag();
}

function onTaskPointerDown(event: PointerEvent, entryKey: string): void {
  if (effectivelyDisabled(event.currentTarget)) return;
  if (event.button !== 0 || activeDrag !== null) return;
  if (!findEntryByKey(entryKey)) return;
  const node = event.currentTarget as HTMLElement | null;
  if (!node || !root.value) return;
  const pointerId = event.pointerId;
  const doc = node.ownerDocument;
  const wasConnected = node.isConnected;
  const isAttached = () => Boolean(root.value?.contains(node)) && (!wasConnected || node.isConnected);
  if (typeof node.setPointerCapture === "function") {
    try {
      node.setPointerCapture(pointerId);
    } catch {
      // Ignore synthetic pointer events that cannot be captured.
    }
  }

  const onMove = (ev: PointerEvent) => {
    if (!activeDrag || activeDrag.pointerId !== ev.pointerId) return;
    if (!activeDrag.isAttached()) {
      cancelDrag();
      return;
    }
    dropTarget.value = hitTestColumn(ev.clientX, ev.clientY);
  };

  const end: EndDrag = (ev, reason) => {
    if (!activeDrag || activeDrag.pointerId !== pointerId || (ev && ev.pointerId !== pointerId)) return;
    const draggedKey = activeDrag.entryKey;
    const attached = activeDrag.isAttached();
    activeDrag = null;
    node.removeEventListener("pointermove", onMove);
    node.removeEventListener("pointerup", onEnd);
    node.removeEventListener("pointercancel", onEnd);
    node.removeEventListener("lostpointercapture", onEnd);
    doc.removeEventListener("pointerup", onEnd);
    doc.removeEventListener("pointercancel", onEnd);
    doc.removeEventListener("lostpointercapture", onEnd);
    window.removeEventListener("pointerup", onEnd);
    window.removeEventListener("pointercancel", onEnd);
    window.removeEventListener("lostpointercapture", onEnd);
    window.removeEventListener("keydown", onWindowKeydown, true);
    if (typeof node.hasPointerCapture === "function" && node.hasPointerCapture(pointerId)) {
      node.releasePointerCapture(pointerId);
    }
    const result = !attached
      ? "cancel"
      : reason ?? (ev?.type === "pointerup" ? "commit" : ev?.type === "pointercancel" ? "cancel" : "lost");
    dropTarget.value = -1;
    if (result === "commit" && ev) {
      const destIndex = hitTestColumn(ev.clientX, ev.clientY);
      if (destIndex >= 0) {
        moveEntry(draggedKey, destIndex, node);
      }
    }
  };

  const onEnd = (ev: PointerEvent) => end(ev);

  activeDrag = { pointerId, entryKey, node, isAttached, end };
  node.addEventListener("pointermove", onMove);
  node.addEventListener("pointerup", onEnd);
  node.addEventListener("pointercancel", onEnd);
  node.addEventListener("lostpointercapture", onEnd);
  doc.addEventListener("pointerup", onEnd);
  doc.addEventListener("pointercancel", onEnd);
  doc.addEventListener("lostpointercapture", onEnd);
  window.addEventListener("pointerup", onEnd);
  window.addEventListener("pointercancel", onEnd);
  window.addEventListener("lostpointercapture", onEnd);
  window.addEventListener("keydown", onWindowKeydown, true);
}

function onTaskKeydown(event: KeyboardEvent, entryKey: string): void {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  const located = findEntryByKey(entryKey);
  if (!located) return;
  event.preventDefault();
  moveEntry(entryKey, located.colIndex + (event.key === "ArrowRight" ? 1 : -1), event.currentTarget);
}

function taskButtonAttrs(entry: InternalBoardEntry): Record<string, unknown> {
  return {
    "data-task": entry.task.id,
    "data-j3-board-entry": entry.key,
    onPointerdown: (event: PointerEvent) => onTaskPointerDown(event, entry.key),
    onKeydown: (event: KeyboardEvent) => onTaskKeydown(event, entry.key),
  };
}

let pointerMedia: MediaQueryList | null = null;
function syncCoarse(): void {
  const next = Boolean(pointerMedia?.matches);
  if (isCoarse.value !== next && activeDrag) {
    cancelDrag();
  }
  isCoarse.value = next;
}

onMounted(() => {
  pointerMedia = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(pointer: coarse)")
    : null;
  syncCoarse();
  pointerMedia?.addEventListener?.("change", syncCoarse);
});

onBeforeUnmount(() => {
  activeDrag?.end(null, "lost");
  pointerMedia?.removeEventListener?.("change", syncCoarse);
});
</script>

<template>
  <div
    ref="root"
    class="j3-board"
    role="group"
    :aria-label="boardLabel"
    data-j3-cmp="J3Board"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <J3ScrollArea
      v-if="isCoarse"
      :label="boardLabel"
      horizontal
      :selectable="resolvedSelectable"
      class="j3-board-scroll"
    >
      <div class="j3-board-columns">
        <section
          v-for="(column, colIndex) in localColumns"
          :key="`${column.label}-${colIndex}`"
          :class="['j3-board-column', { 'j3-board-column--target': dropTarget === colIndex }]"
        >
          <div class="j3-board-head">
            <strong class="j3-board-title">{{ column.label }}</strong>
            <J3Status
              :state="isColumnAtLimit(column) ? 'warning' : 'idle'"
              :label="formatBoardCount(column.entries.length, column.limit)"
              :selectable="resolvedSelectable"
            />
          </div>
          <div
            v-for="entry in column.entries"
            :key="entry.key"
            class="j3-board-entry"
          >
            <J3Button
              v-bind="taskButtonAttrs(entry)"
              variant="tertiary"
              class="j3-board-task"
              :selectable="resolvedSelectable"
              :disabled="isDisabled"
            >
              <span class="j3-board-task-body">
                <small class="j3-board-task-id">{{ entry.task.id }}</small>
                <span class="j3-board-task-label">{{ entry.task.label }}</span>
              </span>
            </J3Button>
            <div class="j3-board-moves">
              <J3Button
                variant="tertiary"
                class="j3-board-move"
                :selectable="resolvedSelectable"
                :disabled="colIndex === 0 || isDisabled"
                :aria-label="`Move ${entry.task.label} to previous column`"
                @click="moveEntry(entry.key, colIndex - 1, $event.currentTarget)"
              >
                ←
              </J3Button>
              <J3Button
                variant="tertiary"
                class="j3-board-move"
                :selectable="resolvedSelectable"
                :disabled="colIndex === localColumns.length - 1 || isDisabled"
                :aria-label="`Move ${entry.task.label} to next column`"
                @click="moveEntry(entry.key, colIndex + 1, $event.currentTarget)"
              >
                →
              </J3Button>
            </div>
          </div>
          <small v-if="!column.entries.length" class="j3-board-empty">No tasks</small>
        </section>
      </div>
    </J3ScrollArea>

    <div v-else class="j3-board-columns">
      <section
        v-for="(column, colIndex) in localColumns"
        :key="`${column.label}-${colIndex}`"
        :class="['j3-board-column', { 'j3-board-column--target': dropTarget === colIndex }]"
      >
        <div class="j3-board-head">
          <strong class="j3-board-title">{{ column.label }}</strong>
          <J3Status
            :state="isColumnAtLimit(column) ? 'warning' : 'idle'"
            :label="formatBoardCount(column.entries.length, column.limit)"
            :selectable="resolvedSelectable"
          />
        </div>
        <div
          v-for="entry in column.entries"
          :key="entry.key"
          class="j3-board-entry"
        >
          <J3Button
            v-bind="taskButtonAttrs(entry)"
            variant="tertiary"
            class="j3-board-task"
            :selectable="resolvedSelectable"
            :disabled="isDisabled"
          >
            <span class="j3-board-task-body">
              <small class="j3-board-task-id">{{ entry.task.id }}</small>
              <span class="j3-board-task-label">{{ entry.task.label }}</span>
            </span>
          </J3Button>
          <div class="j3-board-moves">
            <J3Button
              variant="tertiary"
              class="j3-board-move"
              :selectable="resolvedSelectable"
              :disabled="colIndex === 0 || isDisabled"
              :aria-label="`Move ${entry.task.label} to previous column`"
              @click="moveEntry(entry.key, colIndex - 1, $event.currentTarget)"
            >
              ←
            </J3Button>
            <J3Button
              variant="tertiary"
              class="j3-board-move"
              :selectable="resolvedSelectable"
              :disabled="colIndex === localColumns.length - 1 || isDisabled"
              :aria-label="`Move ${entry.task.label} to next column`"
              @click="moveEntry(entry.key, colIndex + 1, $event.currentTarget)"
            >
              →
            </J3Button>
          </div>
        </div>
        <small v-if="!column.entries.length" class="j3-board-empty">No tasks</small>
      </section>
    </div>

    <small class="j3-board-hint" role="status">{{ hint || DEFAULT_HINT }}</small>
  </div>
</template>
