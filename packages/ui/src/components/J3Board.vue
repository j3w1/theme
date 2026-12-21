<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRaw, warn, watch } from "vue";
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
  entryKey: string;
  rawTask: J3BoardTask;
  id: string | undefined;
  label: string;
  fromColIndex: number;
  fromItemIndex: number;
  destColIndex: number;
  destItemIndex: number;
}

interface PrevPoolEntry {
  key: string;
  rawTask: J3BoardTask;
  id: string | undefined;
  label: string;
}

const DEFAULT_HINT = "Drag a task or use ← and → to move it.";

const props = withDefaults(defineProps<J3BoardProps>(), boardDefaults);
const emit = defineEmits<J3BoardEvents>();
defineSlots<J3BoardSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const fieldsetDisabled = useFieldsetDisabled();
const isDisabled = computed(() => Boolean(props.disabled || fieldsetDisabled.value));
const boardLabel = computed(() => props.label || "Work board");

let nextEntrySeq = 0;

function nextEntryKey(): string {
  return `j3b-${++nextEntrySeq}`;
}

function rawTaskOf(task: J3BoardTask): J3BoardTask {
  return task && typeof task === "object" ? toRaw(task) : task;
}

function hasNonEmptyId(
  value: { id?: string | undefined } | J3BoardTask | null | undefined,
): value is { id: string } {
  return Boolean(value && typeof value === "object" && typeof value.id === "string" && value.id.length > 0);
}

function sameIdAndLabel(
  a: { id: string | undefined; label: string } | J3BoardTask | null | undefined,
  b: { id: string | undefined; label: string } | J3BoardTask | null | undefined,
): boolean {
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  return a.id === b.id && a.label === b.label;
}

function enumerableOwnKeys(obj: object): Array<string | symbol> {
  return Reflect.ownKeys(obj).filter((key) => Object.prototype.propertyIsEnumerable.call(obj, key));
}

function tasksShallowEqual(
  a: J3BoardTask | null | undefined,
  b: J3BoardTask | null | undefined,
): boolean {
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (a === b) return true;
  if (a.id !== b.id || a.label !== b.label) return false;
  const keysA = enumerableOwnKeys(a);
  const keysB = enumerableOwnKeys(b);
  if (keysA.length !== keysB.length) return false;
  const recA = a as unknown as Record<PropertyKey, unknown>;
  const recB = b as unknown as Record<PropertyKey, unknown>;
  return keysA.every(
    (key) => Object.prototype.propertyIsEnumerable.call(b, key) && Object.is(recA[key], recB[key]),
  );
}

function reconcileColumns(
  prevColumns: readonly InternalBoardColumn[],
  nextRawColumns: readonly J3BoardColumn[] | undefined,
  pending: PendingMove | null = null,
): InternalBoardColumn[] {
  const nextCols = cloneBoardColumns(nextRawColumns);
  const prevPools: PrevPoolEntry[][] = prevColumns.map((col) =>
    col.entries
      .filter((entry) => !pending || entry.key !== pending.entryKey)
      .map((entry) => {
        const rawTask = rawTaskOf(entry.task);
        return {
          key: entry.key,
          rawTask,
          id: rawTask && typeof rawTask === "object" ? rawTask.id : undefined,
          label: rawTask && typeof rawTask === "object" ? rawTask.label : "",
        };
      }),
  );
  const nextRawTasks: J3BoardTask[][] = nextCols.map((col) => col.items.map(rawTaskOf));
  const assignedKeys: Array<Array<string | null>> = nextCols.map((col) =>
    new Array<string | null>(col.items.length).fill(null),
  );

  // Verify that a controlled update actually accepted a pending move (removed from fromCol and added to destCol).
  let activePending: PendingMove | null = null;
  let rawAccepted = false;
  let shallowAccepted = false;
  let idLabelAccepted = false;
  let idAccepted = false;

  if (pending && pending.destColIndex >= 0 && pending.destColIndex < nextCols.length) {
    const fromPool = prevPools[pending.fromColIndex] ?? [];
    const destPool = prevPools[pending.destColIndex] ?? [];
    const nextFromTasks = nextRawTasks[pending.fromColIndex] ?? [];
    const nextDestTasks = nextRawTasks[pending.destColIndex] ?? [];

    if (pending.rawTask && typeof pending.rawTask === "object") {
      const preFromRaw = fromPool.filter((entry) => entry.rawTask === pending.rawTask).length + 1;
      const nextFromRaw = nextFromTasks.filter((task) => task === pending.rawTask).length;
      const preDestRaw = destPool.filter((entry) => entry.rawTask === pending.rawTask).length;
      const nextDestRaw = nextDestTasks.filter((task) => task === pending.rawTask).length;
      rawAccepted = nextDestRaw > preDestRaw && nextFromRaw < preFromRaw;
    }

    const preFromShallow = fromPool.filter((entry) => tasksShallowEqual(entry.rawTask, pending.rawTask)).length + 1;
    const nextFromShallow = nextFromTasks.filter((task) => tasksShallowEqual(task, pending.rawTask)).length;
    const preDestShallow = destPool.filter((entry) => tasksShallowEqual(entry.rawTask, pending.rawTask)).length;
    const nextDestShallow = nextDestTasks.filter((task) => tasksShallowEqual(task, pending.rawTask)).length;
    shallowAccepted = nextDestShallow > preDestShallow && nextFromShallow < preFromShallow;

    const preFromIdLabel = fromPool.filter((entry) => sameIdAndLabel(entry, pending)).length + 1;
    const nextFromIdLabel = nextFromTasks.filter((task) => sameIdAndLabel(task, pending)).length;
    const preDestIdLabel = destPool.filter((entry) => sameIdAndLabel(entry, pending)).length;
    const nextDestIdLabel = nextDestTasks.filter((task) => sameIdAndLabel(task, pending)).length;
    idLabelAccepted = nextDestIdLabel > preDestIdLabel && nextFromIdLabel < preFromIdLabel;

    if (hasNonEmptyId(pending)) {
      const preFromId = fromPool.filter((entry) => entry.id === pending.id).length + 1;
      const nextFromId = nextFromTasks.filter((task) => hasNonEmptyId(task) && task.id === pending.id).length;
      const preDestId = destPool.filter((entry) => entry.id === pending.id).length;
      const nextDestId = nextDestTasks.filter((task) => hasNonEmptyId(task) && task.id === pending.id).length;
      idAccepted = nextDestId > preDestId && nextFromId < preFromId;
    }

    if (rawAccepted || shallowAccepted || idLabelAccepted || idAccepted) {
      activePending = pending;
    }
  }

  // If the pending move was rejected (or destCol no longer exists), return its entry to prevPools[fromColIndex]
  // at its original slot before matching so unchanged entries retain their exact keys without remounting.
  if (pending && !activePending && prevPools[pending.fromColIndex]) {
    const restorePool = prevPools[pending.fromColIndex];
    const restoreAt = Math.max(0, Math.min(pending.fromItemIndex, restorePool.length));
    restorePool.splice(restoreAt, 0, {
      key: pending.entryKey,
      rawTask: pending.rawTask,
      id: pending.id,
      label: pending.label,
    });
  }

  let pendingMatched = false;

  // Pass 1a: Match pending move by raw object identity in destCol first.
  if (activePending && rawAccepted && activePending.destColIndex >= 0 && activePending.destColIndex < nextCols.length) {
    const destCol = activePending.destColIndex;
    const destRawTasks = nextRawTasks[destCol];
    const destPool = prevPools[destCol] ?? [];
    const matchingSlots: number[] = [];
    for (let i = 0; i < destRawTasks.length; i += 1) {
      if (destRawTasks[i] === activePending.rawTask) {
        matchingSlots.push(i);
      }
    }
    if (matchingSlots.length > 0) {
      const prevSameRawCount = destPool.filter((entry) => entry.rawTask === activePending.rawTask).length;
      let targetSlot = -1;
      if (prevSameRawCount === 0) {
        targetSlot = matchingSlots[0];
      } else if (
        activePending.destItemIndex >= 0
        && activePending.destItemIndex < destRawTasks.length
        && destRawTasks[activePending.destItemIndex] === activePending.rawTask
      ) {
        targetSlot = activePending.destItemIndex;
      } else {
        targetSlot = matchingSlots[Math.min(prevSameRawCount, matchingSlots.length - 1)];
      }
      if (targetSlot >= 0) {
        assignedKeys[destCol][targetSlot] = activePending.entryKey;
        pendingMatched = true;
      }
    }
  }

  // Pass 1b: Same-column surviving raw object identity for unchanged columns & entries.
  for (let c = 0; c < nextCols.length; c += 1) {
    const pool = prevPools[c];
    if (!pool || pool.length === 0) continue;
    const rawTasks = nextRawTasks[c];
    for (let i = 0; i < rawTasks.length; i += 1) {
      if (assignedKeys[c][i] !== null) continue;
      const rawTask = rawTasks[i];
      if (!rawTask || typeof rawTask !== "object") continue;
      const matchIdx = pool.findIndex((entry) => entry.rawTask === rawTask);
      if (matchIdx >= 0) {
        const [matched] = pool.splice(matchIdx, 1);
        assignedKeys[c][i] = matched.key;
      }
    }
  }

  // Pass 1c: Cross-column surviving raw object identity.
  for (let c = 0; c < nextCols.length; c += 1) {
    const rawTasks = nextRawTasks[c];
    for (let i = 0; i < rawTasks.length; i += 1) {
      if (assignedKeys[c][i] !== null) continue;
      const rawTask = rawTasks[i];
      if (!rawTask || typeof rawTask !== "object") continue;
      for (let pc = 0; pc < prevPools.length; pc += 1) {
        if (pc === c) continue;
        const pool = prevPools[pc];
        const matchIdx = pool.findIndex((entry) => entry.rawTask === rawTask);
        if (matchIdx >= 0) {
          const [matched] = pool.splice(matchIdx, 1);
          assignedKeys[c][i] = matched.key;
          break;
        }
      }
    }
  }

  // Pass 2: Shallow-cloned controlled move fallback when pending was not matched by raw object identity.
  if (activePending && !pendingMatched && activePending.destColIndex >= 0 && activePending.destColIndex < nextCols.length) {
    const destCol = activePending.destColIndex;
    const destTasks = nextRawTasks[destCol];
    const destPool = prevPools[destCol] ?? [];

    // Sub-pass 2a: Exact shallow own-properties matching first.
    const pendingShallowSlots: number[] = [];
    for (let i = 0; i < destTasks.length; i += 1) {
      if (assignedKeys[destCol][i] === null && tasksShallowEqual(destTasks[i], activePending.rawTask)) {
        pendingShallowSlots.push(i);
      }
    }
    const shallowHoldSlot =
      pendingShallowSlots.length > 1 && pendingShallowSlots.includes(activePending.destItemIndex)
        ? activePending.destItemIndex
        : -1;

    for (let p = 0; p < destPool.length; ) {
      const prevEntry = destPool[p];
      if (!shallowAccepted && tasksShallowEqual(prevEntry.rawTask, activePending.rawTask)) {
        p += 1;
        continue;
      }
      let slotIdx = -1;
      for (let i = 0; i < destTasks.length; i += 1) {
        if (i === shallowHoldSlot) continue;
        if (assignedKeys[destCol][i] !== null) continue;
        if (tasksShallowEqual(destTasks[i], prevEntry.rawTask)) {
          slotIdx = i;
          break;
        }
      }
      if (slotIdx >= 0) {
        assignedKeys[destCol][slotIdx] = prevEntry.key;
        destPool.splice(p, 1);
      } else {
        p += 1;
      }
    }

    if (shallowAccepted) {
      let targetSlot = -1;
      if (
        activePending.destItemIndex >= 0
        && activePending.destItemIndex < destTasks.length
        && assignedKeys[destCol][activePending.destItemIndex] === null
        && tasksShallowEqual(destTasks[activePending.destItemIndex], activePending.rawTask)
      ) {
        targetSlot = activePending.destItemIndex;
      } else {
        for (let i = 0; i < destTasks.length; i += 1) {
          if (assignedKeys[destCol][i] === null && tasksShallowEqual(destTasks[i], activePending.rawTask)) {
            targetSlot = i;
            break;
          }
        }
      }
      if (targetSlot >= 0) {
        assignedKeys[destCol][targetSlot] = activePending.entryKey;
        pendingMatched = true;
      }
    }

    // Sub-pass 2b: Display-field (id, label) fallback only if pending was not matched by shallow own properties.
    if (!pendingMatched && idLabelAccepted) {
      const pendingMatchingSlots: number[] = [];
      for (let i = 0; i < destTasks.length; i += 1) {
        if (assignedKeys[destCol][i] === null && sameIdAndLabel(destTasks[i], activePending)) {
          pendingMatchingSlots.push(i);
        }
      }
      const holdSlot =
        pendingMatchingSlots.length > 1 && pendingMatchingSlots.includes(activePending.destItemIndex)
          ? activePending.destItemIndex
          : -1;

      for (let p = 0; p < destPool.length; ) {
        const prevEntry = destPool[p];
        let slotIdx = -1;
        for (let i = 0; i < destTasks.length; i += 1) {
          if (i === holdSlot) continue;
          if (assignedKeys[destCol][i] !== null) continue;
          if (sameIdAndLabel(destTasks[i], prevEntry)) {
            slotIdx = i;
            break;
          }
        }
        if (slotIdx >= 0) {
          assignedKeys[destCol][slotIdx] = prevEntry.key;
          destPool.splice(p, 1);
        } else {
          p += 1;
        }
      }

      let targetSlot = -1;
      if (
        activePending.destItemIndex >= 0
        && activePending.destItemIndex < destTasks.length
        && assignedKeys[destCol][activePending.destItemIndex] === null
        && sameIdAndLabel(destTasks[activePending.destItemIndex], activePending)
      ) {
        targetSlot = activePending.destItemIndex;
      } else {
        for (let i = 0; i < destTasks.length; i += 1) {
          if (assignedKeys[destCol][i] === null && sameIdAndLabel(destTasks[i], activePending)) {
            targetSlot = i;
            break;
          }
        }
      }
      if (targetSlot >= 0) {
        assignedKeys[destCol][targetSlot] = activePending.entryKey;
        pendingMatched = true;
      }
    }

    // Sub-pass 2c: Stable non-empty id fallback when label changed during an accepted move.
    if (!pendingMatched && idAccepted && hasNonEmptyId(activePending)) {
      for (let p = 0; p < destPool.length; ) {
        const prevEntry = destPool[p];
        let slotIdx = -1;
        for (let i = 0; i < destTasks.length; i += 1) {
          if (assignedKeys[destCol][i] !== null) continue;
          if (sameIdAndLabel(destTasks[i], prevEntry)) {
            slotIdx = i;
            break;
          }
        }
        if (slotIdx >= 0) {
          assignedKeys[destCol][slotIdx] = prevEntry.key;
          destPool.splice(p, 1);
        } else {
          p += 1;
        }
      }

      for (let p = 0; p < destPool.length; ) {
        const prevEntry = destPool[p];
        if (!hasNonEmptyId(prevEntry) || prevEntry.id === activePending.id) {
          p += 1;
          continue;
        }
        const poolCount = destPool.filter((entry) => entry.id === prevEntry.id).length;
        if (poolCount !== 1) {
          p += 1;
          continue;
        }
        const matchingSlots: number[] = [];
        for (let i = 0; i < destTasks.length; i += 1) {
          if (assignedKeys[destCol][i] === null && hasNonEmptyId(destTasks[i]) && destTasks[i].id === prevEntry.id) {
            matchingSlots.push(i);
          }
        }
        if (matchingSlots.length === 1) {
          assignedKeys[destCol][matchingSlots[0]] = prevEntry.key;
          destPool.splice(p, 1);
        } else {
          p += 1;
        }
      }

      const unassignedIdSlots: number[] = [];
      for (let i = 0; i < destTasks.length; i += 1) {
        if (assignedKeys[destCol][i] === null && hasNonEmptyId(destTasks[i]) && destTasks[i].id === activePending.id) {
          unassignedIdSlots.push(i);
        }
      }
      let targetSlot = -1;
      if (
        activePending.destItemIndex >= 0
        && activePending.destItemIndex < destTasks.length
        && assignedKeys[destCol][activePending.destItemIndex] === null
        && hasNonEmptyId(destTasks[activePending.destItemIndex])
        && destTasks[activePending.destItemIndex].id === activePending.id
      ) {
        targetSlot = activePending.destItemIndex;
      } else if (unassignedIdSlots.length === 1) {
        targetSlot = unassignedIdSlots[0];
      }
      if (targetSlot >= 0) {
        assignedKeys[destCol][targetSlot] = activePending.entryKey;
        pendingMatched = true;
      }
    }
  }

  // Safety fallback if an accepted pending move still found no free slot in destCol.
  if (activePending && !pendingMatched && prevPools[activePending.fromColIndex]) {
    const restorePool = prevPools[activePending.fromColIndex];
    const restoreAt = Math.max(0, Math.min(activePending.fromItemIndex, restorePool.length));
    restorePool.splice(restoreAt, 0, {
      key: activePending.entryKey,
      rawTask: activePending.rawTask,
      id: activePending.id,
      label: activePending.label,
    });
  }

  // Pass 3: Same-column cloned entry retention (shallow own-properties before display fields) + fresh keys.
  for (let c = 0; c < nextCols.length; c += 1) {
    const pool = prevPools[c];
    const rawTasks = nextRawTasks[c];
    if (pool && pool.length > 0) {
      for (let i = 0; i < rawTasks.length; i += 1) {
        if (assignedKeys[c][i] !== null) continue;
        const rawTask = rawTasks[i];
        let matchIdx = rawTask && typeof rawTask === "object"
          ? pool.findIndex((entry) => entry.rawTask === rawTask)
          : -1;
        if (matchIdx < 0) {
          matchIdx = pool.findIndex((entry) => tasksShallowEqual(rawTask, entry.rawTask));
        }
        if (matchIdx >= 0) {
          const [matched] = pool.splice(matchIdx, 1);
          assignedKeys[c][i] = matched.key;
        }
      }
    }
    for (let i = 0; i < rawTasks.length; i += 1) {
      if (assignedKeys[c][i] !== null) continue;
      const rawTask = rawTasks[i];
      if (pool && pool.length > 0) {
        const matchIdx = pool.findIndex((entry) => sameIdAndLabel(rawTask, entry));
        if (matchIdx >= 0) {
          const [matched] = pool.splice(matchIdx, 1);
          assignedKeys[c][i] = matched.key;
          continue;
        }
      }
      assignedKeys[c][i] = nextEntryKey();
    }
  }

  return nextCols.map((col, colIndex) => {
    const rawCol = nextRawColumns?.[colIndex];
    const raw = rawCol ? toRaw(rawCol) : col;
    const entries: InternalBoardEntry[] = col.items.map((_task, itemIndex) => ({
      key: assignedKeys[colIndex][itemIndex] ?? nextEntryKey(),
      task: nextRawTasks[colIndex][itemIndex],
    }));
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
const localColumns = ref<InternalBoardColumn[]>(reconcileColumns([], props.columns));
const hasAnnounced = ref(false);
const statusMessage = ref("");
let announceSeq = 0;
const dropTarget = ref(-1);
const isCoarse = ref(false);
const warnedDuplicateIds = new Set<string>();

function announceStatus(message: string): void {
  const seq = ++announceSeq;
  hasAnnounced.value = true;
  if (statusMessage.value === message) {
    statusMessage.value = "";
    void nextTick(() => {
      if (announceSeq === seq) {
        statusMessage.value = message;
      }
    });
  } else {
    statusMessage.value = message;
  }
}

function warnDuplicateTaskIds(columns: readonly InternalBoardColumn[]): void {
  const seen = new Set<string>();
  for (const col of columns) {
    for (const entry of col.entries) {
      const id = entry.task && typeof entry.task === "object" ? entry.task.id : undefined;
      if (typeof id !== "string" || id.length === 0) continue;
      if (seen.has(id)) {
        if (!warnedDuplicateIds.has(id)) {
          warnedDuplicateIds.add(id);
          warn(`J3Board: duplicate task id "${id}". Focus after a move follows the card by its id. Give every task a unique id (or keep the same object when you re-sort); two tasks with the same id can't be told apart.`);
        }
      } else {
        seen.add(id);
      }
    }
  }
}

warnDuplicateTaskIds(localColumns.value);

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
interface DragIdentity {
  entryKey: string;
  rawTask: J3BoardTask;
  taskId: string | undefined;
  taskLabel: string;
  sourceColIndex: number;
  sourceRawCol: J3BoardColumn;
  sourceColLabel: string;
  sourceColLimit: number | null | undefined;
}
interface ActiveDrag extends DragIdentity {
  pointerId: number;
  isAttached: () => boolean;
  end: EndDrag;
}
let activeDrag: ActiveDrag | null = null;
let pendingMove: PendingMove | null = null;

function resolveSurvivingDragEntryKey(drag: DragIdentity): string | null {
  const byKey = findEntryByKey(drag.entryKey);
  if (byKey) return byKey.entry.key;

  const rawMatches: InternalBoardEntry[] = [];
  for (const col of localColumns.value) {
    for (const entry of col.entries) {
      if (rawTaskOf(entry.task) === drag.rawTask) {
        rawMatches.push(entry);
      }
    }
  }
  if (rawMatches.length === 1) return rawMatches[0].key;

  if (typeof drag.taskId === "string" && drag.taskId.length > 0) {
    const idMatches: InternalBoardEntry[] = [];
    for (const col of localColumns.value) {
      for (const entry of col.entries) {
        const task = rawTaskOf(entry.task);
        if (hasNonEmptyId(task) && task.id === drag.taskId) {
          idMatches.push(entry);
        }
      }
    }
    if (idMatches.length === 1) return idMatches[0].key;
  }

  const shallowMatches: InternalBoardEntry[] = [];
  for (const col of localColumns.value) {
    for (const entry of col.entries) {
      if (tasksShallowEqual(rawTaskOf(entry.task), drag.rawTask)) {
        shallowMatches.push(entry);
      }
    }
  }
  if (shallowMatches.length === 1) return shallowMatches[0].key;

  return null;
}

function resolveSurvivingOriginColumnIndex(drag: DragIdentity): number {
  const rawColIndex = localColumns.value.findIndex((c) => toRaw(c.raw) === drag.sourceRawCol);
  if (rawColIndex >= 0) return rawColIndex;

  const labelLimitMatches: number[] = [];
  for (let i = 0; i < localColumns.value.length; i += 1) {
    const col = localColumns.value[i];
    if (col.label === drag.sourceColLabel && col.limit === drag.sourceColLimit) {
      labelLimitMatches.push(i);
    }
  }
  if (labelLimitMatches.length === 1) return labelLimitMatches[0];

  const labelMatches: number[] = [];
  for (let i = 0; i < localColumns.value.length; i += 1) {
    if (localColumns.value[i].label === drag.sourceColLabel) {
      labelMatches.push(i);
    }
  }
  if (labelMatches.length === 1) return labelMatches[0];

  return 0;
}

function cancelDrag(): void {
  activeDrag?.end(null, "cancel");
}

watch(
  () => props.columns,
  (next) => {
    const pending = pendingMove;
    pendingMove = null;
    if (activeDrag !== null) {
      cancelDrag();
    }
    localColumns.value = reconcileColumns(localColumns.value, next, pending);
    warnDuplicateTaskIds(localColumns.value);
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
    announceStatus(`${dest.label} is at its limit.`);
    return;
  }
  const [moved] = source.entries.splice(taskIndex, 1);
  if (!moved) return;
  dest.entries.push(moved);
  const movedTask = toRaw(moved.task);
  const currentPending: PendingMove = {
    entryKey: moved.key,
    rawTask: movedTask,
    id: movedTask.id,
    label: movedTask.label,
    fromColIndex: fromIndex,
    fromItemIndex: taskIndex,
    destColIndex: toIndex,
    destItemIndex: dest.entries.length - 1,
  };
  pendingMove = currentPending;
  announceStatus(`${movedTask.label} moved to ${dest.label}.`);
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
  const located = findEntryByKey(entryKey);
  if (!located || !localColumns.value[located.colIndex]) return;
  const sourceCol = localColumns.value[located.colIndex];
  const sourceColIndex = located.colIndex;
  const rawTask = rawTaskOf(located.entry.task);
  const taskId = rawTask && typeof rawTask === "object" ? rawTask.id : undefined;
  const taskLabel = rawTask && typeof rawTask === "object" ? rawTask.label : "";
  const sourceRawCol = toRaw(sourceCol.raw);
  const sourceColLabel = sourceCol.label;
  const sourceColLimit = sourceCol.limit;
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
    const dragSnapshot: DragIdentity = {
      entryKey: activeDrag.entryKey,
      rawTask: activeDrag.rawTask,
      taskId: activeDrag.taskId,
      taskLabel: activeDrag.taskLabel,
      sourceColIndex: activeDrag.sourceColIndex,
      sourceRawCol: activeDrag.sourceRawCol,
      sourceColLabel: activeDrag.sourceColLabel,
      sourceColLimit: activeDrag.sourceColLimit,
    };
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
    const result = reason === "lost"
      ? "lost"
      : !attached
        ? "cancel"
        : reason ?? (ev?.type === "pointerup" ? "commit" : ev?.type === "pointercancel" ? "cancel" : "lost");
    dropTarget.value = -1;
    if (result === "commit" && ev) {
      const destIndex = hitTestColumn(ev.clientX, ev.clientY);
      if (destIndex >= 0) {
        moveEntry(dragSnapshot.entryKey, destIndex, node);
      }
    } else if (result === "cancel") {
      announceStatus("Move cancelled.");
      void nextTick(() => {
        const survivingEntryKey = resolveSurvivingDragEntryKey(dragSnapshot);
        if (survivingEntryKey !== null) {
          const tasks = root.value?.querySelectorAll<HTMLElement>("[data-j3-board-entry]");
          if (tasks) {
            for (const taskNode of tasks) {
              if (taskNode.dataset.j3BoardEntry === survivingEntryKey) {
                taskNode.focus();
                return;
              }
            }
          }
        }
        const cols = root.value?.querySelectorAll<HTMLElement>("section.j3-board-column");
        if (cols && cols.length > 0) {
          const targetColIndex = resolveSurvivingOriginColumnIndex(dragSnapshot);
          (cols[targetColIndex] ?? cols[0])?.focus();
        }
      });
    }
  };

  const onEnd = (ev: PointerEvent) => end(ev);

  activeDrag = {
    pointerId,
    entryKey,
    rawTask,
    taskId,
    taskLabel,
    sourceColIndex,
    sourceRawCol,
    sourceColLabel,
    sourceColLimit,
    isAttached,
    end,
  };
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
          tabindex="-1"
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
        tabindex="-1"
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

    <small class="j3-board-hint" role="status">{{ hasAnnounced ? statusMessage : DEFAULT_HINT }}</small>
  </div>
</template>
