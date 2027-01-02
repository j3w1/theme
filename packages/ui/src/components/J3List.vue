<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRaw, useAttrs, useSlots, watch } from "vue";
import { useOrderHold } from "../composables";
import { useSelectable } from "../config";
import type { J3StatusState } from "../metadata/display";
import type {
  J3ListEvents,
  J3ListProps,
  J3ListRowProps,
  J3ListSlots,
} from "../metadata/lists";
import { createListKeyResolver, listItemLabel, useDrag } from "../primitives/drag";
import { useMultiSelect, type J3MultiSelectKey } from "../primitives/multi-select";
import J3SelectionBar from "../primitives/J3SelectionBar.vue";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ListRow from "./J3ListRow.vue";

defineOptions({ name: "J3List", inheritAttrs: false });

export type { J3ListEvents, J3ListProps, J3ListReorderPayload, J3ListSlots } from "../metadata/lists";

const props = withDefaults(defineProps<J3ListProps>(), {
  items: undefined,
  empty: undefined,
  sortable: false,
  multiSelect: false,
  selected: undefined,
  itemKey: undefined,
  holdOrder: false,
  initialLimit: undefined,
  limitStep: undefined,
  selectable: undefined,
});
const emit = defineEmits<J3ListEvents>();
defineSlots<J3ListSlots>();

const attrs = useAttrs();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);

interface ListEntry {
  item: unknown;
  sourceIndex: number;
  baseKey: string;
  hasExplicitKey: boolean;
  renderKey: string;
}

const keyResolver = createListKeyResolver();

// Densify incoming arrays so sparse holes (e.g. [, a]) are skipped cleanly during SSR and mount
// while preserving each entry's original sourceIndex and stable collision-free render identity.
const denseEntries = computed<ListEntry[]>(() => {
  const raw = props.items;
  if (!Array.isArray(raw)) return [];
  const items: unknown[] = [];
  const sourceIndices: number[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    if (i in raw) {
      items.push(raw[i]);
      sourceIndices.push(i);
    }
  }
  const resolved = keyResolver.resolve(items);
  return items.map((item, idx) => ({
    item,
    sourceIndex: sourceIndices[idx],
    baseKey: resolved[idx].baseKey,
    hasExplicitKey: resolved[idx].hasExplicitKey,
    renderKey: resolved[idx].renderKey,
  }));
});

const listRef = ref<HTMLElement | null>(null);
const capture = useDrag();
const target = ref(-1);
const grabbedIndex = ref(-1);
const pointerDragging = ref(false);
const pointerHeld = ref(false);
const announcement = ref("");
let announceSeq = 0;
let activePointerId: number | null = null;
let stopScrollWatch: (() => void) | null = null;

function orderHoldEntryKey(entry: ListEntry): string {
  return entry.hasExplicitKey ? entry.baseKey : entry.renderKey;
}

const orderHold = useOrderHold(() => denseEntries.value, {
  key: orderHoldEntryKey,
  held: () => Boolean(props.holdOrder && (pointerDragging.value || grabbedIndex.value >= 0 || pointerHeld.value)),
});

const displayEntries = computed<readonly ListEntry[]>(() =>
  props.holdOrder ? orderHold.items.value : denseEntries.value,
);

const extraShown = ref(0);
watch(
  () => props.initialLimit,
  () => {
    extraShown.value = 0;
  },
);

const initialCap = computed<number | null>(() => {
  const limit = props.initialLimit;
  if (limit === undefined || !Number.isFinite(limit) || limit <= 0) return null;
  return Math.floor(limit);
});

const visibleEntries = computed<readonly ListEntry[]>(() => {
  const entries = displayEntries.value;
  if (initialCap.value === null) return entries;
  return entries.slice(0, initialCap.value + extraShown.value);
});

const hiddenCount = computed(() => Math.max(0, displayEntries.value.length - visibleEntries.value.length));

const nextRevealCount = computed(() => {
  if (hiddenCount.value <= 0) return 0;
  const step = props.limitStep;
  if (step === undefined || !Number.isFinite(step) || step <= 0) return hiddenCount.value;
  return Math.min(hiddenCount.value, Math.floor(step));
});

function revealMore(): void {
  const step = nextRevealCount.value;
  if (step <= 0) return;
  const prevCount = visibleEntries.value.length;
  const moreBtn = listRef.value?.querySelector<HTMLElement>(":scope > .j3-list-more-wrap > .j3-list-more") ?? null;
  const wasFocused = Boolean(moreBtn && typeof document !== "undefined" && document.activeElement === moreBtn);
  extraShown.value += step;
  const nextCount = Math.min(displayEntries.value.length, prevCount + step);
  announce(`Showing ${nextCount} of ${displayEntries.value.length} items.`);
  if (wasFocused && nextCount >= displayEntries.value.length) {
    void nextTick(() => {
      const listEl = listRef.value;
      if (!listEl) return;
      const rows = listEl.querySelectorAll<HTMLElement>(":scope > .j3-sort-row, :scope > .j3-list-ms-rows > .j3-list-ms-row, :scope > .j3-list-row");
      const firstNew = rows[prevCount];
      if (!firstNew) return;
      const focusTarget = firstNew.matches("button, a[href], [tabindex]")
        ? firstNew
        : firstNew.querySelector<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex='-1'])");
      focusTarget?.focus({ preventScroll: true });
    });
  }
}

function findScrollAncestor(el: HTMLElement | null): HTMLElement | null {
  let cur = el?.parentElement ?? null;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    if (cur.classList.contains("j3-scroll-area-viewport")) return cur;
    const style = typeof getComputedStyle === "function" ? getComputedStyle(cur) : null;
    if (style && /(auto|scroll)/.test(`${style.overflowY} ${style.overflowX}`)) return cur;
    cur = cur.parentElement;
  }
  return null;
}

function bindHoldScroll(): void {
  stopScrollWatch?.();
  stopScrollWatch = null;
  if (!props.holdOrder || typeof window === "undefined") return;
  const el = listRef.value;
  if (!el) return;
  const onScroll = () => orderHold.touch(250);
  const targets: EventTarget[] = [el];
  const ancestor = findScrollAncestor(el);
  if (ancestor) targets.push(ancestor);
  for (const t of targets) t.addEventListener("scroll", onScroll, { passive: true });
  stopScrollWatch = () => {
    for (const t of targets) t.removeEventListener("scroll", onScroll);
  };
}

function onListPointerDown(): void {
  if (!props.holdOrder) return;
  pointerHeld.value = true;
}

function onListPointerRelease(): void {
  pointerHeld.value = false;
}

onMounted(() => {
  bindHoldScroll();
  if (typeof window !== "undefined") {
    window.addEventListener("pointerup", onListPointerRelease, { passive: true });
    window.addEventListener("pointercancel", onListPointerRelease, { passive: true });
  }
});

watch(() => props.holdOrder, () => {
  bindHoldScroll();
  if (!props.holdOrder) pointerHeld.value = false;
});

interface KeyboardGrabState {
  originIndex: number;
  targetIndex: number;
  snapshot: ListEntry[];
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

function rawIdentity(item: unknown): unknown {
  return item !== null && typeof item === "object" ? toRaw(item) : item;
}

function sameShallowItem(a: unknown, b: unknown): boolean {
  const ra = rawIdentity(a);
  const rb = rawIdentity(b);
  if (Object.is(ra, rb)) return true;
  if (ra === null || rb === null || typeof ra !== "object" || typeof rb !== "object") return false;
  const recA = ra as Record<string, unknown>;
  const recB = rb as Record<string, unknown>;
  const keysA = Object.keys(recA);
  const keysB = Object.keys(recB);
  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    if (!Object.prototype.hasOwnProperty.call(recB, k)) return false;
    if (!Object.is(recA[k], recB[k])) return false;
  }
  return true;
}

function sameIdentityHint(a: ListEntry, b: ListEntry): boolean {
  if (a.hasExplicitKey !== b.hasExplicitKey) return false;
  if (a.hasExplicitKey && a.baseKey !== b.baseKey) return false;
  return listItemLabel(a.item) === listItemLabel(b.item);
}

function sameEntrySnapshot(a: readonly ListEntry[], b: readonly ListEntry[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].sourceIndex !== b[i].sourceIndex ||
      a[i].baseKey !== b[i].baseKey ||
      a[i].renderKey !== b[i].renderKey ||
      !Object.is(rawIdentity(a[i].item), rawIdentity(b[i].item))
    ) {
      return false;
    }
  }
  return true;
}

function sameKeyOrderSnapshot(a: readonly ListEntry[], b: readonly ListEntry[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (orderHoldEntryKey(a[i]!) !== orderHoldEntryKey(b[i]!)) return false;
  }
  return true;
}

function sameDragSnapshot(a: readonly ListEntry[], b: readonly ListEntry[]): boolean {
  return props.holdOrder ? sameKeyOrderSnapshot(a, b) : sameEntrySnapshot(a, b);
}

function itemDisplayName(item: unknown, index: number): string {
  const label = listItemLabel(item);
  return label.trim() ? label : `item ${index + 1}`;
}

function revealElement(el: HTMLElement | null | undefined): void {
  if (el && typeof el.scrollIntoView === "function") {
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

function reorder(fromVisible: number, toVisible: number): boolean {
  const raw = props.items;
  const current = visibleEntries.value;
  if (
    !Array.isArray(raw) ||
    !Number.isInteger(fromVisible) ||
    !Number.isInteger(toVisible) ||
    fromVisible === toVisible ||
    fromVisible < 0 ||
    fromVisible >= current.length ||
    toVisible < 0 ||
    toVisible >= current.length
  ) {
    return false;
  }
  const from = current[fromVisible].sourceIndex;
  const to = current[toVisible].sourceIndex;
  const next = raw.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  emit("update:items", next);
  emit("reorder", { from, to, items: next });
  return true;
}

interface FocusContext {
  wasFocusedInList: boolean;
  wasFocusedOutside: boolean;
}

let focusRestoreSeq = 0;

function captureFocusContext(): FocusContext {
  const listEl = listRef.value;
  const active = typeof document !== "undefined" ? document.activeElement : null;
  const wasFocusedInList = Boolean(listEl && active && listEl.contains(active));
  const wasFocusedOutside =
    active !== null &&
    active !== document.body &&
    active !== document.documentElement &&
    !wasFocusedInList;
  return { wasFocusedInList, wasFocusedOutside };
}

function resolveMovedIndex(
  prevEntries: readonly ListEntry[],
  current: readonly ListEntry[],
  from: number,
  to: number,
): number {
  const movedEntry = prevEntries[from];
  if (!movedEntry || current.length === 0) return -1;
  if (sameEntrySnapshot(current, prevEntries)) return from < current.length ? from : -1;

  // 1. Same object reference: locate its exact new visible index (handles accepted moves, rejected
  //    moves with sibling mutations, and constrained drops).
  if (movedEntry.item !== null && typeof movedEntry.item === "object") {
    const rawMoved = toRaw(movedEntry.item);
    let prevCount = 0;
    for (let i = 0; i < prevEntries.length; i += 1) {
      if (Object.is(rawIdentity(prevEntries[i].item), rawMoved)) prevCount += 1;
    }
    if (prevCount === 1) {
      let matchIdx = -1;
      let matchCount = 0;
      for (let i = 0; i < current.length; i += 1) {
        if (Object.is(rawIdentity(current[i].item), rawMoved)) {
          matchIdx = i;
          matchCount += 1;
        }
      }
      if (matchCount === 1) return matchIdx;
    }
  }

  // 2. Cloned object with a unique explicit id/key: locate by explicit baseKey.
  if (movedEntry.hasExplicitKey) {
    let prevKeyCount = 0;
    for (let i = 0; i < prevEntries.length; i += 1) {
      if (prevEntries[i].baseKey === movedEntry.baseKey) prevKeyCount += 1;
    }
    if (prevKeyCount === 1) {
      let matchIdx = -1;
      let matchCount = 0;
      for (let i = 0; i < current.length; i += 1) {
        if (current[i].baseKey === movedEntry.baseKey) {
          matchIdx = i;
          matchCount += 1;
        }
      }
      if (matchCount === 1) return matchIdx;
    }
  }

  // 3. Cloned duplicate-keyed objects or primitives: compare the affected range against the
  //    expected reordered permutation vs the pre-move order.
  const expected = prevEntries.slice();
  const [spliced] = expected.splice(from, 1);
  expected.splice(to, 0, spliced);
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  if (lo >= 0 && hi < current.length) {
    let matchesPrev = true;
    let matchesExpected = true;
    for (let i = lo; i <= hi; i += 1) {
      if (!sameShallowItem(current[i].item, prevEntries[i].item)) matchesPrev = false;
      if (!sameShallowItem(current[i].item, expected[i].item)) matchesExpected = false;
    }
    if (matchesExpected && !matchesPrev) return to;
    if (matchesPrev) return from;

    let matchesPrevHint = true;
    let matchesExpectedHint = true;
    for (let i = lo; i <= hi; i += 1) {
      if (!sameIdentityHint(current[i], prevEntries[i])) matchesPrevHint = false;
      if (!sameIdentityHint(current[i], expected[i])) matchesExpectedHint = false;
    }
    if (matchesExpectedHint && !matchesPrevHint) return to;
    if (matchesPrevHint) return from;
  }

  return -1;
}

function restoreFocusAfterMove(
  prevEntries: readonly ListEntry[],
  from: number,
  to: number,
  focusCtx: FocusContext,
): void {
  const movedEntry = prevEntries[from];
  if (!movedEntry) return;
  const activeAfterEmit = typeof document !== "undefined" ? document.activeElement : null;
  const listElBeforeFlush = listRef.value;
  // If focus was in the list before emitting and already left synchronously during parent handlers
  // (e.g. parent focused a dialog/control or explicitly blurred), do not steal it back after flush.
  const leftDuringEmit =
    focusCtx.wasFocusedInList &&
    (!listElBeforeFlush || !activeAfterEmit || !listElBeforeFlush.contains(activeAfterEmit));
  const outsideAfterEmit =
    activeAfterEmit !== null &&
    activeAfterEmit !== document.body &&
    activeAfterEmit !== document.documentElement &&
    !(listElBeforeFlush && listElBeforeFlush.contains(activeAfterEmit));
  if (focusCtx.wasFocusedOutside || leftDuringEmit || outsideAfterEmit) return;

  const seq = ++focusRestoreSeq;
  void nextTick(() => {
    if (seq !== focusRestoreSeq) return;
    const listEl = listRef.value;
    if (!listEl) return;
    const activeAfter = typeof document !== "undefined" ? document.activeElement : null;
    const outsideFocused =
      activeAfter !== null &&
      activeAfter !== document.body &&
      activeAfter !== document.documentElement &&
      !listEl.contains(activeAfter);
    if (outsideFocused) return;
    const targetIdx = resolveMovedIndex(prevEntries, visibleEntries.value, from, to);
    if (targetIdx < 0) return;
    const grip = listEl.querySelectorAll<HTMLElement>(":scope > .j3-sort-row > .j3-sort-grip")[targetIdx];
    if (!grip) return;
    if (activeAfter !== grip) {
      grip.focus({ preventScroll: true });
    }
    revealElement(grip);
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
  focusRestoreSeq += 1;
  stopDragWatch?.();
  stopDragWatch = null;
  stopGrabWatch?.();
  stopGrabWatch = null;
  stopScrollWatch?.();
  stopScrollWatch = null;
  pointerHeld.value = false;
  pointerDragging.value = false;
  if (typeof window !== "undefined") {
    window.removeEventListener("pointerup", onListPointerRelease);
    window.removeEventListener("pointercancel", onListPointerRelease);
  }
  keyResolver.clear();
});

function startDrag(event: PointerEvent, index: number): void {
  if (event.button !== 0 || activePointerId !== null) return;
  if (keyboardGrab !== null) clearKeyboardGrab();
  const grip = event.currentTarget as HTMLElement | null;
  const listEl = grip?.closest(".j3-list");
  if (!listEl) return;
  const startSnapshot = visibleEntries.value.slice();
  if (index < 0 || index >= startSnapshot.length) return;
  const label = itemDisplayName(startSnapshot[index].item, index);
  let cancelled = false;
  const checkCancelled = (): boolean => {
    if (!cancelled && !sameDragSnapshot(visibleEntries.value, startSnapshot)) {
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
      pointerDragging.value = false;
      target.value = -1;
    },
  });
  if (started) {
    activePointerId = pointerId;
    pointerDragging.value = true;
    target.value = index;
    stopDragWatch?.();
    stopDragWatch = watch(
      () => visibleEntries.value,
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
      const { originIndex, label } = keyboardGrab;
      clearKeyboardGrab(`Cancelled moving ${label}.`);
      const originGrip =
        listRef.value?.querySelectorAll<HTMLElement>(":scope > .j3-sort-row > .j3-sort-grip")[originIndex] ??
        (event.currentTarget as HTMLElement | null);
      revealElement(originGrip);
    }
    return;
  }

  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    if (event.repeat || activePointerId !== null) return;
    if (keyboardGrab === null) {
      const snapshot = visibleEntries.value.slice();
      if (index < 0 || index >= snapshot.length) return;
      const label = itemDisplayName(snapshot[index].item, index);
      keyboardGrab = { originIndex: index, targetIndex: index, snapshot, label };
      grabbedIndex.value = index;
      target.value = index;
      stopGrabWatch?.();
      stopGrabWatch = watch(
        () => visibleEntries.value,
        () => {
          if (keyboardGrab && !sameDragSnapshot(visibleEntries.value, keyboardGrab.snapshot)) {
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
    const mutated = !sameDragSnapshot(visibleEntries.value, snapshot);
    clearKeyboardGrab();
    if (mutated) {
      announce(`Cancelled moving ${label}.`);
      return;
    }
    if (originIndex === targetIndex) {
      const originGrip =
        listRef.value?.querySelectorAll<HTMLElement>(":scope > .j3-sort-row > .j3-sort-grip")[originIndex] ??
        (event.currentTarget as HTMLElement | null);
      revealElement(originGrip);
      announce(`Dropped ${label} at position ${originIndex + 1} of ${snapshot.length}.`);
      return;
    }
    const focusCtx = captureFocusContext();
    if (reorder(originIndex, targetIndex)) {
      announce(`Dropped ${label} at position ${targetIndex + 1} of ${snapshot.length}.`);
      restoreFocusAfterMove(snapshot, originIndex, targetIndex, focusCtx);
    }
    return;
  }

  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  if (activePointerId !== null) return;
  const delta = event.key === "ArrowUp" ? -1 : 1;

  if (keyboardGrab !== null) {
    if (!sameDragSnapshot(visibleEntries.value, keyboardGrab.snapshot)) {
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
    const targetRow = listRef.value?.querySelectorAll<HTMLElement>(":scope > .j3-sort-row")[next];
    revealElement(targetRow);
    announce(
      `${keyboardGrab.label}, target position ${next + 1} of ${keyboardGrab.snapshot.length}. Press Space or Enter to drop, Escape to cancel.`,
    );
    return;
  }

  const prevEntries = visibleEntries.value.slice();
  const to = index + delta;
  if (to < 0 || to >= prevEntries.length) return;
  const label = itemDisplayName(prevEntries[index].item, index);
  const focusCtx = captureFocusContext();
  if (reorder(index, to)) {
    announce(`Moved ${label} to position ${to + 1} of ${prevEntries.length}.`);
    restoreFocusAfterMove(prevEntries, index, to, focusCtx);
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
    "aria-label": `Move ${itemDisplayName(item, index)}`,
    "aria-pressed": grabbedIndex.value === index ? "true" : undefined,
    onPointerdown: (event: PointerEvent) => startDrag(event, index),
    onKeydown: (event: KeyboardEvent) => onGripKeydown(event, index),
    onBlur: () => onGripBlur(index),
  };
}

function entrySelectionKey(item: unknown, index: number): J3MultiSelectKey {
  if (props.itemKey) return props.itemKey(item, index);
  if (item !== null && typeof item === "object") {
    const rec = item as Record<string, unknown>;
    if (typeof rec.id === "string" || typeof rec.id === "number") return rec.id;
    if (typeof rec.key === "string" || typeof rec.key === "number") return rec.key;
  }
  return index;
}

function isEntryDisabled(item: unknown): boolean {
  return Boolean(item !== null && typeof item === "object" && (item as Record<string, unknown>).disabled);
}

const entrySelectionKeys = computed<J3MultiSelectKey[]>(() =>
  visibleEntries.value.map((entry, idx) => entrySelectionKey(entry.item, idx)),
);

const disabledSelectionKeys = computed<ReadonlySet<J3MultiSelectKey>>(() => {
  const out = new Set<J3MultiSelectKey>();
  visibleEntries.value.forEach((entry, idx) => {
    if (isEntryDisabled(entry.item)) out.add(entrySelectionKeys.value[idx]!);
  });
  return out;
});

const ms = useMultiSelect<J3MultiSelectKey>({
  enabled: () => Boolean(props.multiSelect),
  keys: () => entrySelectionKeys.value,
  disabledKeys: () => disabledSelectionKeys.value,
  modelValue: () => props.selected,
  onChange: (next) => emit("update:selected", next),
});

function rowPropsOf(item: unknown, selectionKey?: J3MultiSelectKey): J3ListRowProps {
  const base: J3ListRowProps = { title: listItemLabel(item) };
  if (props.selectable !== undefined) base.selectable = props.selectable;
  if (item !== null && typeof item === "object") {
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
  }
  if (props.multiSelect && ms.selecting.value && selectionKey !== undefined) {
    base.active = ms.isSelected(selectionKey);
  }
  return base;
}

function onRowActivate(event: MouseEvent, item: unknown, key: J3MultiSelectKey): void {
  if (props.multiSelect) {
    if (ms.consumeLongPressClick(event, key)) return;
    if (ms.selecting.value) {
      event.preventDefault();
      ms.toggle(key, { shiftKey: event.shiftKey });
      return;
    }
  }
  emit("select", item);
}
</script>

<template>
  <div
    ref="listRef"
    v-bind="getRootAttrs()"
    :class="[{ 'j3-list--multi-select': multiSelect, 'j3-list--selecting': multiSelect && ms.selecting.value }]"
    data-j3-cmp="J3List"
    :data-j3-selectable="String(selectable)"
    :data-j3-order-held="holdOrder && orderHold.held.value ? 'true' : undefined"
    @keydown="ms.onContainerKeydown"
    @pointerdown.passive="onListPointerDown"
  >
    <J3SelectionBar
      v-if="multiSelect"
      :open="ms.selecting.value"
      :count-label="ms.countLabel.value"
      :announcement="ms.announcement.value"
      :all-selected="ms.allSelected.value"
      :some-selected="ms.someSelected.value"
      :empty="!ms.selectableKeys.value.length"
      :selectable="props.selectable"
      @toggle-all="ms.toggleAll"
      @done="ms.clear"
    >
      <slot v-if="slots.selectionActions" name="selectionActions" :selected="ms.selected.value" :clear="ms.clear" />
    </J3SelectionBar>
    <slot v-if="slots.default" />
    <template v-else-if="visibleEntries.length">
      <template v-if="sortable">
        <div
          v-for="(entry, index) in visibleEntries"
          :key="entry.renderKey"
          :class="[
            'j3-sort-row',
            {
              'j3-sort-row--target': index === target,
              'j3-sort-row--grabbed': index === grabbedIndex,
              'j3-list-ms-row': multiSelect,
              'j3-list-ms-row--selected': multiSelect && ms.isSelected(entrySelectionKeys[index]!),
            },
          ]"
          @click="multiSelect ? ms.onRowClick($event, entrySelectionKeys[index]!) : undefined"
          @keydown="multiSelect ? ms.onRowKeydown($event, entrySelectionKeys[index]!) : undefined"
          @pointerdown.passive="multiSelect ? ms.onRowPointerDown($event, entrySelectionKeys[index]!) : undefined"
          @pointermove.passive="multiSelect ? ms.onRowPointerMove($event) : undefined"
          @pointerup="multiSelect ? ms.cancelHold() : undefined"
          @pointercancel="multiSelect ? ms.cancelHold() : undefined"
          @pointerleave="multiSelect ? ms.cancelHold() : undefined"
          @contextmenu="multiSelect ? ms.onRowContextMenu($event) : undefined"
        >
          <J3Button
            class="j3-sort-grip"
            variant="tertiary"
            v-bind="gripAttrs(entry.item, index)"
          >↕</J3Button>
          <J3Checkbox
            v-if="multiSelect"
            class="j3-list-ms-check"
            :aria-label="`Select ${itemDisplayName(entry.item, index)}`"
            :model-value="ms.isSelected(entrySelectionKeys[index]!)"
            :disabled="isEntryDisabled(entry.item)"
            :selectable="props.selectable"
            v-bind="ms.checkboxAttrs(entrySelectionKeys[index]!)"
          />
          <slot name="item" :item="entry.item" :index="index">
            <J3ListRow
              v-if="multiSelect"
              v-bind="rowPropsOf(entry.item, entrySelectionKeys[index])"
              @activate="onRowActivate($event, entry.item, entrySelectionKeys[index]!)"
            />
            <J3ListRow
              v-else
              v-bind="rowPropsOf(entry.item)"
              @select="emit('select', entry.item)"
            />
          </slot>
        </div>
      </template>
      <div v-else-if="multiSelect" class="j3-list-ms-rows" role="list">
        <div
          v-for="(entry, index) in visibleEntries"
          :key="entry.renderKey"
          :class="['j3-list-ms-row', { 'j3-list-ms-row--selected': ms.isSelected(entrySelectionKeys[index]!) }]"
          role="listitem"
          @click="ms.onRowClick($event, entrySelectionKeys[index]!)"
          @keydown="ms.onRowKeydown($event, entrySelectionKeys[index]!)"
          @pointerdown.passive="ms.onRowPointerDown($event, entrySelectionKeys[index]!)"
          @pointermove.passive="ms.onRowPointerMove($event)"
          @pointerup="ms.cancelHold"
          @pointercancel="ms.cancelHold"
          @pointerleave="ms.cancelHold"
          @contextmenu="ms.onRowContextMenu"
        >
          <J3Checkbox
            class="j3-list-ms-check"
            :aria-label="`Select ${itemDisplayName(entry.item, index)}`"
            :model-value="ms.isSelected(entrySelectionKeys[index]!)"
            :disabled="isEntryDisabled(entry.item)"
            :selectable="props.selectable"
            v-bind="ms.checkboxAttrs(entrySelectionKeys[index]!)"
          />
          <slot name="item" :item="entry.item" :index="index">
            <J3ListRow
              v-bind="rowPropsOf(entry.item, entrySelectionKeys[index])"
              @activate="onRowActivate($event, entry.item, entrySelectionKeys[index]!)"
            />
          </slot>
        </div>
      </div>
      <template v-else>
        <template v-for="(entry, index) in visibleEntries" :key="entry.renderKey">
          <slot name="item" :item="entry.item" :index="index">
            <J3ListRow v-bind="rowPropsOf(entry.item)" @select="emit('select', entry.item)" />
          </slot>
        </template>
      </template>
      <div v-if="hiddenCount > 0" class="j3-list-more-wrap">
        <J3Button
          class="j3-list-more"
          variant="tertiary"
          :selectable="props.selectable"
          @click="revealMore"
        >Show {{ nextRevealCount }} more</J3Button>
      </div>
    </template>
    <slot v-else name="empty">
      <J3EmptyState :title="empty || 'No items'" :selectable="props.selectable" />
    </slot>
    <span v-if="sortable || initialCap !== null" class="j3-list-live" role="status" aria-live="polite" aria-atomic="true">{{ announcement }}</span>
  </div>
</template>
