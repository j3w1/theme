<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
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

const DEFAULT_HINT = "Drag a task or use ← and → to move it.";

const props = withDefaults(defineProps<J3BoardProps>(), boardDefaults);
const emit = defineEmits<J3BoardEvents>();
defineSlots<J3BoardSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const fieldsetDisabled = useFieldsetDisabled();
const isDisabled = computed(() => Boolean(props.disabled || fieldsetDisabled.value));
const boardLabel = computed(() => props.label || "Work board");

const root = ref<HTMLDivElement | null>(null);
const localColumns = ref(cloneBoardColumns(props.columns));
const hint = ref("");
const dropTarget = ref(-1);
const isCoarse = ref(false);

watch(
  () => props.columns,
  (next) => {
    localColumns.value = cloneBoardColumns(next);
  },
  { deep: true },
);

function effectivelyDisabled(element?: EventTarget | null): boolean {
  if (isDisabled.value) return true;
  if (root.value?.closest("fieldset:disabled")) return true;
  if (element instanceof HTMLElement && element.matches(":disabled")) return true;
  return false;
}

function moveTask(fromIndex: number, taskIndex: number, toIndex: number, trigger?: EventTarget | null): void {
  const source = localColumns.value[fromIndex];
  const dest = localColumns.value[toIndex];
  if (!source || !dest || fromIndex === toIndex || effectivelyDisabled(trigger)) return;
  if (taskIndex < 0 || taskIndex >= source.items.length) return;
  if (isBoardColumnAtLimit(dest)) {
    hint.value = `${dest.label} is at its limit.`;
    return;
  }
  const [item] = source.items.splice(taskIndex, 1);
  if (!item) return;
  dest.items.push(item);
  hint.value = `${item.label} moved to ${dest.label}.`;
  const snapshot: J3BoardColumn[] = localColumns.value.map((col) => ({ ...col, items: [...col.items] }));
  emit("move", { item, from: fromIndex, to: toIndex });
  emit("update:columns", snapshot);
  void nextTick(() => {
    const tasks = root.value?.querySelectorAll<HTMLElement>("[data-task]");
    if (!tasks) return;
    for (const node of tasks) {
      if (node.dataset.task === item.id) {
        node.focus();
        break;
      }
    }
  });
}

// One pointer transaction at a time, matching v1.38 drag.js (Escape / pointercancel / lostpointercapture cancel cleanly).
type EndDrag = (event: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void;
const activeDrags = new Map<number, EndDrag>();

function cancelDrags(): void {
  for (const end of [...activeDrags.values()]) end(null, "cancel");
}

function onWindowKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || !activeDrags.size) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  cancelDrags();
}

function onTaskPointerDown(event: PointerEvent, colIndex: number, taskIndex: number): void {
  if (effectivelyDisabled(event.currentTarget)) return;
  if (event.button !== 0 || activeDrags.has(event.pointerId)) return;
  const node = event.currentTarget as HTMLElement | null;
  if (!node || !root.value) return;
  const pointerId = event.pointerId;
  const boxes = [...root.value.querySelectorAll<HTMLElement>(".j3-board-column")].map((col) =>
    col.getBoundingClientRect(),
  );
  if (typeof node.setPointerCapture === "function") {
    try {
      node.setPointerCapture(pointerId);
    } catch {
      // Ignore synthetic pointer events that cannot be captured.
    }
  }

  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    dropTarget.value = boxes.findIndex(
      (rect) => ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom,
    );
  };

  const end: EndDrag = (ev, reason) => {
    if (!activeDrags.has(pointerId) || (ev && ev.pointerId !== pointerId)) return;
    activeDrags.delete(pointerId);
    node.removeEventListener("pointermove", onMove);
    node.removeEventListener("pointerup", onEnd);
    node.removeEventListener("pointercancel", onEnd);
    node.removeEventListener("lostpointercapture", onEnd);
    if (!activeDrags.size) window.removeEventListener("keydown", onWindowKeydown, true);
    if (typeof node.hasPointerCapture === "function" && node.hasPointerCapture(pointerId)) {
      node.releasePointerCapture(pointerId);
    }
    const result = reason ?? (ev?.type === "pointerup" ? "commit" : ev?.type === "pointercancel" ? "cancel" : "lost");
    const destIndex = dropTarget.value;
    dropTarget.value = -1;
    if (result === "commit" && destIndex >= 0) {
      moveTask(colIndex, taskIndex, destIndex, node);
    }
  };

  const onEnd = (ev: PointerEvent) => end(ev);

  activeDrags.set(pointerId, end);
  node.addEventListener("pointermove", onMove);
  node.addEventListener("pointerup", onEnd);
  node.addEventListener("pointercancel", onEnd);
  node.addEventListener("lostpointercapture", onEnd);
  window.addEventListener("keydown", onWindowKeydown, true);
}

function onTaskKeydown(event: KeyboardEvent, colIndex: number, taskIndex: number): void {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  event.preventDefault();
  moveTask(colIndex, taskIndex, colIndex + (event.key === "ArrowRight" ? 1 : -1), event.currentTarget);
}

let pointerMedia: MediaQueryList | null = null;
function syncCoarse(): void {
  isCoarse.value = Boolean(pointerMedia?.matches);
}

onMounted(() => {
  pointerMedia = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(pointer: coarse)")
    : null;
  syncCoarse();
  pointerMedia?.addEventListener?.("change", syncCoarse);
});

onBeforeUnmount(() => {
  for (const end of [...activeDrags.values()]) end(null, "lost");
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
              :state="isBoardColumnAtLimit(column) ? 'warning' : 'idle'"
              :label="formatBoardCount(column.items.length, column.limit)"
            />
          </div>
          <div
            v-for="(item, taskIndex) in column.items"
            :key="item.id"
            class="j3-board-entry"
          >
            <J3Button
              variant="tertiary"
              class="j3-board-task"
              :data-task="item.id"
              :disabled="isDisabled"
              @pointerdown="onTaskPointerDown($event, colIndex, taskIndex)"
              @keydown="onTaskKeydown($event, colIndex, taskIndex)"
            >
              <span class="j3-board-task-body">
                <small class="j3-board-task-id">{{ item.id }}</small>
                <span class="j3-board-task-label">{{ item.label }}</span>
              </span>
            </J3Button>
            <div class="j3-board-moves">
              <J3Button
                variant="tertiary"
                class="j3-board-move"
                :disabled="colIndex === 0 || isDisabled"
                :aria-label="`Move ${item.label} to previous column`"
                @click="moveTask(colIndex, taskIndex, colIndex - 1, $event.currentTarget)"
              >
                ←
              </J3Button>
              <J3Button
                variant="tertiary"
                class="j3-board-move"
                :disabled="colIndex === localColumns.length - 1 || isDisabled"
                :aria-label="`Move ${item.label} to next column`"
                @click="moveTask(colIndex, taskIndex, colIndex + 1, $event.currentTarget)"
              >
                →
              </J3Button>
            </div>
          </div>
          <small v-if="!column.items.length" class="j3-board-empty">No tasks</small>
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
            :state="isBoardColumnAtLimit(column) ? 'warning' : 'idle'"
            :label="formatBoardCount(column.items.length, column.limit)"
          />
        </div>
        <div
          v-for="(item, taskIndex) in column.items"
          :key="item.id"
          class="j3-board-entry"
        >
          <J3Button
            variant="tertiary"
            class="j3-board-task"
            :data-task="item.id"
            :disabled="isDisabled"
            @pointerdown="onTaskPointerDown($event, colIndex, taskIndex)"
            @keydown="onTaskKeydown($event, colIndex, taskIndex)"
          >
            <span class="j3-board-task-body">
              <small class="j3-board-task-id">{{ item.id }}</small>
              <span class="j3-board-task-label">{{ item.label }}</span>
            </span>
          </J3Button>
          <div class="j3-board-moves">
            <J3Button
              variant="tertiary"
              class="j3-board-move"
              :disabled="colIndex === 0 || isDisabled"
              :aria-label="`Move ${item.label} to previous column`"
              @click="moveTask(colIndex, taskIndex, colIndex - 1, $event.currentTarget)"
            >
              ←
            </J3Button>
            <J3Button
              variant="tertiary"
              class="j3-board-move"
              :disabled="colIndex === localColumns.length - 1 || isDisabled"
              :aria-label="`Move ${item.label} to next column`"
              @click="moveTask(colIndex, taskIndex, colIndex + 1, $event.currentTarget)"
            >
              →
            </J3Button>
          </div>
        </div>
        <small v-if="!column.items.length" class="j3-board-empty">No tasks</small>
      </section>
    </div>

    <small class="j3-board-hint" role="status">{{ hint || DEFAULT_HINT }}</small>
  </div>
</template>
