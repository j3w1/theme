<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, ref, useId, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  navRailDefaults,
  type J3NavRailEvents,
  type J3NavRailItem,
  type J3NavRailMarkKind,
  type J3NavRailMethods,
  type J3NavRailOrderScope,
  type J3NavRailProps,
  type J3NavRailResolvedMode,
  type J3NavRailSlots,
  type J3NavRailValue,
} from "../metadata/nav-rail";
import { routeLink } from "../primitives/route-link";
import { readStorage, writeStorage } from "../primitives/storage";
import J3Icon from "./J3Icon.vue";

export type {
  J3NavRailEvents,
  J3NavRailItem,
  J3NavRailMarkKind,
  J3NavRailMethods,
  J3NavRailMode,
  J3NavRailOrderScope,
  J3NavRailProps,
  J3NavRailResolvedMode,
  J3NavRailSlots,
  J3NavRailValue,
  J3RouteLocation,
  J3StorageInput,
  J3StorageLike,
} from "../metadata/nav-rail";

interface ResolvedMark {
  kind: J3NavRailMarkKind;
  count: number;
  tip: string;
}

const WORKING_DOTS = [
  [3, 2.1],
  [7, 2.1],
  [7, 5.35],
  [7, 8.65],
  [7, 11.9],
  [3, 11.9],
  [3, 8.65],
  [3, 5.35],
] as const;

const GRIP_DOTS = [
  [3, 2.5],
  [7, 2.5],
  [3, 7],
  [7, 7],
  [3, 11.5],
  [7, 11.5],
] as const;

const props = withDefaults(defineProps<J3NavRailProps>(), navRailDefaults);
const emit = defineEmits<J3NavRailEvents>();
const slots = defineSlots<J3NavRailSlots>();

const selectable = useSelectable("chrome", () => props.selectable);
const navEl = useTemplateRef<HTMLElement>("navEl");
const stripEl = useTemplateRef<HTMLElement>("stripEl");
const sheetEl = useTemplateRef<HTMLElement>("sheetEl");
const menuEl = useTemplateRef<HTMLElement>("menuEl");
const instance = getCurrentInstance();
const reorderHintId = useId();
const reorderTitleId = useId();

const own = ref<J3NavRailValue>();
const ownRailOrder = ref<J3NavRailValue[] | null>(null);
const ownBottomOrder = ref<J3NavRailValue[] | null>(null);
const ownReorderOpen = ref(false);
const liveMessage = ref("");
const draggingId = ref<J3NavRailValue | null>(null);
const dropIndicator = ref<{ id: J3NavRailValue; edge: "before" | "after" } | null>(null);
const sheetDraggingId = ref<J3NavRailValue | null>(null);
const sheetDropIndicator = ref<{ id: J3NavRailValue; edge: "before" | "after" } | null>(null);
const keyboardGrabId = ref<J3NavRailValue | null>(null);
const keyboardGrabOrigin = ref<J3NavRailValue[] | null>(null);
const frozenMarks = ref<Map<J3NavRailValue, ResolvedMark | null> | null>(null);
const contextMenu = ref<{ itemId: J3NavRailValue; x: number; y: number } | null>(null);
const propTick = ref(0);

onBeforeUpdate(() => {
  propTick.value += 1;
});

function isBound(camel: string, kebab?: string): boolean {
  const raw = instance?.vnode.props;
  return !!raw && (camel in raw || (kebab !== undefined && kebab in raw));
}

const current = computed<J3NavRailValue | undefined>(() => {
  void propTick.value;
  return isBound("modelValue", "model-value") ? props.modelValue : own.value;
});

const viewportWidth = ref(1440);
const stripWidth = ref(0);
const canScrollStart = ref(false);
const canScrollEnd = ref(false);

let resizeObserver: ResizeObserver | null = null;
let suppressNextClick = false;
let suppressClickTimer: ReturnType<typeof setTimeout> | undefined;
let endRailDrag: ((reason: "commit" | "cancel" | "lost") => void) | undefined;
let endSheetDrag: ((reason: "commit" | "cancel" | "lost") => void) | undefined;
let cancelBottomHold: (() => void) | undefined;
let reorderOpener: HTMLElement | null = null;

function readViewportWidth(): void {
  if (typeof window !== "undefined") {
    viewportWidth.value = window.innerWidth;
  }
}

const resolvedMode = computed<J3NavRailResolvedMode>(() => {
  if (props.mode && props.mode !== "auto") {
    return props.mode;
  }
  const w = viewportWidth.value;
  if (w >= 1280) return "wide";
  if (w >= 900) return "tablet";
  if (w >= 600) return "fold";
  return "bottom";
});

const currentScope = computed<J3NavRailOrderScope>(() => (resolvedMode.value === "bottom" ? "bottom" : "rail"));

const isReorderOpen = computed<boolean>(() => {
  void propTick.value;
  if (!props.reorderable) return false;
  return isBound("reorderOpen", "reorder-open") ? Boolean(props.reorderOpen) : ownReorderOpen.value;
});

const railWidth = computed(() => {
  if (resolvedMode.value === "wide") return 76;
  if (resolvedMode.value === "tablet") return 68;
  if (resolvedMode.value === "fold") return 60;
  return 0;
});

const iconSize = computed(() => {
  if (resolvedMode.value === "wide") return 22;
  if (resolvedMode.value === "fold") return 19;
  return 20;
});

const rawPrimaryItems = computed(() => props.items ?? []);
const utilityList = computed(() => props.utilityItems ?? []);

function reconcileOrder(source: readonly J3NavRailItem[], saved: readonly J3NavRailValue[] | null): J3NavRailItem[] {
  if (!saved || saved.length === 0) {
    return [...source];
  }
  const byId = new Map<J3NavRailValue, J3NavRailItem>();
  const lockedSlots = new Map<number, J3NavRailItem>();
  const lockedIds = new Set<J3NavRailValue>();
  source.forEach((item, idx) => {
    byId.set(item.id, item);
    if (item.locked) {
      lockedSlots.set(idx, item);
      lockedIds.add(item.id);
    }
  });
  const movable: J3NavRailItem[] = [];
  const seen = new Set<J3NavRailValue>(lockedIds);
  for (const id of saved) {
    const found = byId.get(id);
    if (found && !seen.has(id)) {
      movable.push(found);
      seen.add(id);
    }
  }
  for (const item of source) {
    if (!seen.has(item.id)) {
      movable.push(item);
      seen.add(item.id);
    }
  }
  const result: J3NavRailItem[] = [];
  let movableIdx = 0;
  for (let i = 0; i < source.length; i += 1) {
    const locked = lockedSlots.get(i);
    if (locked) {
      result.push(locked);
    } else if (movableIdx < movable.length) {
      result.push(movable[movableIdx]!);
      movableIdx += 1;
    }
  }
  return result;
}

const activeOrderIds = computed<readonly J3NavRailValue[] | null>(() => {
  void propTick.value;
  if (currentScope.value === "bottom") {
    if (isBound("bottomOrder", "bottom-order") && Array.isArray(props.bottomOrder)) {
      return props.bottomOrder;
    }
    return ownBottomOrder.value;
  }
  if (isBound("order") && Array.isArray(props.order)) {
    return props.order;
  }
  return ownRailOrder.value;
});

const primaryItems = computed<J3NavRailItem[]>(() => reconcileOrder(rawPrimaryItems.value, activeOrderIds.value));
const allItems = computed(() => [...primaryItems.value, ...utilityList.value]);
const primaryIdSet = computed(() => new Set(primaryItems.value.map((item) => item.id)));
const hasSearch = computed(() => resolvedMode.value !== "bottom" && (props.searchShortcut ?? "").trim().length > 0);
const hasOverflow = computed(() => canScrollStart.value || canScrollEnd.value);
const bottomNavDataAttrs = { "data-j3-mode": "bottom", "data-j3-nav-height": "52" };
const startCueDataAttrs = { "data-j3-rail-cue": "start" };
const endCueDataAttrs = { "data-j3-rail-cue": "end" };
const railNavDataAttrs = computed(() => ({
  "data-j3-mode": resolvedMode.value,
  "data-j3-nav-width": String(railWidth.value),
}));

const visibleBottomSlots = computed(() => {
  const count = allItems.value.length;
  if (count <= 0) return 1;
  const available = stripWidth.value > 0 ? stripWidth.value : viewportWidth.value;
  const fit = Math.max(4, Math.floor(available / 68));
  return Math.min(count, fit);
});

const showPhoneDivider = computed(() => resolvedMode.value === "bottom" && primaryItems.value.length > visibleBottomSlots.value);

const defaultPrimaryIds = computed(() => rawPrimaryItems.value.map((item) => item.id));
const isCustomOrder = computed(() => {
  const cur = primaryItems.value.map((item) => item.id);
  const def = defaultPrimaryIds.value;
  return cur.length === def.length && cur.some((id, idx) => id !== def[idx]);
});

function computeMark(item: J3NavRailItem): ResolvedMark | null {
  if (typeof item.failed === "number" && item.failed > 0) {
    return {
      kind: "failed",
      count: item.failed,
      tip: item.markTooltip || item.badgeTooltip || `${item.failed} failed`,
    };
  }
  const needs =
    typeof item.needsYou === "number" && item.needsYou > 0
      ? item.needsYou
      : typeof item.badge === "number" && item.badge > 0
        ? item.badge
        : 0;
  if (needs > 0) {
    return {
      kind: "needs-you",
      count: needs,
      tip: item.markTooltip || item.badgeTooltip || `${needs} waiting`,
    };
  }
  if (item.working === true || (typeof item.working === "number" && item.working > 0)) {
    const count = typeof item.working === "number" ? item.working : 1;
    return {
      kind: "working",
      count,
      tip: item.markTooltip || item.badgeTooltip || (typeof item.working === "number" ? `${item.working} working` : "Working"),
    };
  }
  return null;
}

function resolveMark(item: J3NavRailItem): ResolvedMark | null {
  if (frozenMarks.value && frozenMarks.value.has(item.id)) {
    return frozenMarks.value.get(item.id) ?? null;
  }
  return computeMark(item);
}

function freezeMarks(): void {
  const map = new Map<J3NavRailValue, ResolvedMark | null>();
  for (const item of allItems.value) {
    map.set(item.id, computeMark(item));
  }
  frozenMarks.value = map;
}

function unfreezeMarks(): void {
  frozenMarks.value = null;
}

function markTip(item: J3NavRailItem): string | undefined {
  return resolveMark(item)?.tip;
}

function itemAriaLabel(item: J3NavRailItem): string {
  const tip = markTip(item);
  return tip ? `${item.label} · ${tip}` : item.label;
}

function isActive(item: J3NavRailItem): boolean {
  return current.value !== undefined && current.value === item.id;
}

function isPrimaryItem(item: J3NavRailItem): boolean {
  return primaryIdSet.value.has(item.id);
}

function resolveLink(item: J3NavRailItem) {
  if (item.disabled) return null;
  return routeLink(item.to, item.href);
}

function scopeStorageKey(scope: J3NavRailOrderScope): string {
  return `${props.storageKey}:${scope}`;
}

function parseStoredOrder(raw: string | null): J3NavRailValue[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter((entry): entry is J3NavRailValue => typeof entry === "string" || typeof entry === "number");
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

function hydrateOrderFromStorage(): void {
  const legacy = parseStoredOrder(readStorage(props.storage, props.storageKey));
  const railStored = parseStoredOrder(readStorage(props.storage, scopeStorageKey("rail")));
  const bottomStored = parseStoredOrder(readStorage(props.storage, scopeStorageKey("bottom")));
  if (railStored) {
    ownRailOrder.value = railStored;
  } else if (legacy) {
    ownRailOrder.value = legacy;
  }
  if (bottomStored) {
    ownBottomOrder.value = bottomStored;
  } else if (legacy) {
    ownBottomOrder.value = legacy;
  }
}

function arraysEqual(a: readonly J3NavRailValue[], b: readonly J3NavRailValue[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function firstMovableIndex(list: readonly J3NavRailItem[]): number {
  return list.findIndex((entry) => !entry.locked);
}

function lastMovableIndex(list: readonly J3NavRailItem[]): number {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (!list[i]!.locked) return i;
  }
  return -1;
}

function canMoveItem(item: J3NavRailItem, dir: -1 | 1): boolean {
  if (item.locked) return false;
  const list = primaryItems.value;
  const idx = list.findIndex((entry) => entry.id === item.id);
  if (idx < 0) return false;
  if (dir === -1) return idx > firstMovableIndex(list);
  return idx < lastMovableIndex(list);
}

function canPinItem(item: J3NavRailItem): boolean {
  return canMoveItem(item, -1);
}

function buildMovedOrder(list: readonly J3NavRailItem[], fromIndex: number, toIndex: number): J3NavRailValue[] {
  const lockedPositions = new Map<number, J3NavRailValue>();
  const movableIds: J3NavRailValue[] = [];
  let fromMovable = -1;
  list.forEach((entry, idx) => {
    if (entry.locked) {
      lockedPositions.set(idx, entry.id);
    } else {
      if (idx === fromIndex) fromMovable = movableIds.length;
      movableIds.push(entry.id);
    }
  });
  if (fromMovable < 0) return list.map((entry) => entry.id);
  let targetMovable = 0;
  for (let i = 0; i < toIndex; i += 1) {
    if (!list[i]?.locked) targetMovable += 1;
  }
  targetMovable = Math.max(0, Math.min(movableIds.length - 1, targetMovable));
  const [moved] = movableIds.splice(fromMovable, 1);
  movableIds.splice(targetMovable, 0, moved!);
  const out: J3NavRailValue[] = [];
  let m = 0;
  for (let i = 0; i < list.length; i += 1) {
    const lockedId = lockedPositions.get(i);
    if (lockedId !== undefined) {
      out.push(lockedId);
    } else {
      out.push(movableIds[m]!);
      m += 1;
    }
  }
  return out;
}

function getScopeOrderSnapshot(scope: J3NavRailOrderScope): J3NavRailValue[] | null {
  return scope === "bottom" ? ownBottomOrder.value : ownRailOrder.value;
}

function setScopeOwnOrder(scope: J3NavRailOrderScope, nextIds: J3NavRailValue[] | null): void {
  if (scope === "bottom") {
    ownBottomOrder.value = nextIds;
  } else {
    ownRailOrder.value = nextIds;
  }
}

function applyOrder(nextIds: J3NavRailValue[], persist: boolean, scope: J3NavRailOrderScope = currentScope.value): boolean {
  const prevSnapshot = getScopeOrderSnapshot(scope);
  const controlled = scope === "bottom" ? isBound("bottomOrder", "bottom-order") : isBound("order");
  if (!controlled) {
    setScopeOwnOrder(scope, nextIds);
  }
  if (persist) {
    const isDefault = arraysEqual(nextIds, defaultPrimaryIds.value);
    const result = writeStorage(props.storage, scopeStorageKey(scope), isDefault ? null : JSON.stringify(nextIds));
    if (!result.ok) {
      if (!controlled) {
        setScopeOwnOrder(scope, prevSnapshot);
      }
      emit("reorder-error", result.error, scope);
      return false;
    }
  }
  if (scope === "bottom") {
    emit("update:bottomOrder", nextIds);
  } else {
    emit("update:order", nextIds);
  }
  if (persist) {
    emit("reorder", nextIds, scope);
  }
  return true;
}

function announce(message: string): void {
  liveMessage.value = "";
  nextTick(() => {
    liveMessage.value = message;
  });
}

function formatPositionNote(label: string, position: number, total: number, verb = "Moved"): string {
  if (showPhoneDivider.value) {
    const zone = position <= visibleBottomSlots.value ? "shown first" : "scroll right";
    return `${verb} ${label} to position ${position} of ${total}, ${zone}.`;
  }
  return `${verb} ${label} to position ${position} of ${total}.`;
}

function focusItemById(id: J3NavRailValue): void {
  const root = navEl.value;
  if (!root) return;
  const key = String(id);
  const buttons = root.querySelectorAll<HTMLElement>("[data-j3-rail-item]");
  for (const button of buttons) {
    if (button.dataset.j3RailItem === key) {
      button.focus();
      break;
    }
  }
}

function focusSheetControl(id: J3NavRailValue, attr: string): void {
  const dialog = sheetEl.value;
  if (!dialog) return;
  const key = String(id);
  const target = dialog.querySelector<HTMLElement>(`[${attr}="${CSS.escape(key)}"]`);
  if (target && !target.hasAttribute("disabled")) {
    target.focus();
    return;
  }
  const fallback = dialog.querySelector<HTMLElement>(`[data-j3-rail-grip="${CSS.escape(key)}"]`);
  fallback?.focus();
}

function moveItemByIndex(fromIndex: number, toIndex: number, focusTarget?: { kind: "rail" } | { kind: "sheet"; attr: string }): void {
  const list = primaryItems.value;
  if (fromIndex < 0 || fromIndex >= list.length) return;
  const item = list[fromIndex]!;
  if (item.locked) return;
  const minIdx = firstMovableIndex(list);
  const maxIdx = lastMovableIndex(list);
  const clamped = Math.max(minIdx, Math.min(maxIdx, toIndex));
  if (clamped === fromIndex) {
    announce(clamped === minIdx ? `${item.label} is already first.` : `${item.label} is already last.`);
    return;
  }
  const ids = buildMovedOrder(list, fromIndex, clamped);
  const ok = applyOrder(ids, true);
  if (!ok) return;
  const nextPos = ids.indexOf(item.id) + 1;
  announce(formatPositionNote(item.label, nextPos, ids.length));
  nextTick(() => {
    if (focusTarget?.kind === "sheet") {
      focusSheetControl(item.id, focusTarget.attr);
    } else if (focusTarget?.kind === "rail") {
      focusItemById(item.id);
    }
    updateScrollMetrics();
  });
}

function moveItemRelative(item: J3NavRailItem, delta: -1 | 1, focusAttr?: string): void {
  const idx = primaryItems.value.findIndex((entry) => entry.id === item.id);
  if (idx < 0) return;
  moveItemByIndex(idx, idx + delta, focusAttr ? { kind: "sheet", attr: focusAttr } : { kind: "rail" });
}

function pinItemFirst(item: J3NavRailItem, focusAttr?: string): void {
  const idx = primaryItems.value.findIndex((entry) => entry.id === item.id);
  if (idx < 0) return;
  moveItemByIndex(idx, firstMovableIndex(primaryItems.value), focusAttr ? { kind: "sheet", attr: focusAttr } : { kind: "rail" });
}

function resetOrder(scope: J3NavRailOrderScope = currentScope.value): void {
  const def = defaultPrimaryIds.value;
  const ok = applyOrder(def, true, scope);
  if (ok) {
    announce("Button order reset.");
    nextTick(updateScrollMetrics);
  }
}

function openReorder(focusItemId?: J3NavRailValue): void {
  if (!props.reorderable) return;
  closeContextMenu(false);
  if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
    reorderOpener = document.activeElement;
  }
  if (!isBound("reorderOpen", "reorder-open")) {
    ownReorderOpen.value = true;
  }
  emit("update:reorderOpen", true);
  if (resolvedMode.value === "bottom" && stripEl.value) {
    stripEl.value.scrollLeft = 0;
    updateScrollMetrics();
  }
  nextTick(() => {
    if (focusItemId !== undefined) {
      focusSheetControl(focusItemId, "data-j3-rail-grip");
    } else {
      sheetEl.value?.focus({ preventScroll: true });
    }
  });
}

function closeReorder(): void {
  endSheetDrag?.("cancel");
  keyboardGrabId.value = null;
  keyboardGrabOrigin.value = null;
  unfreezeMarks();
  if (!isBound("reorderOpen", "reorder-open")) {
    ownReorderOpen.value = false;
  }
  emit("update:reorderOpen", false);
  const opener = reorderOpener;
  reorderOpener = null;
  if (opener?.isConnected) {
    nextTick(() => opener.focus({ preventScroll: true }));
  }
}

function onSheetKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    if (keyboardGrabId.value !== null) {
      event.preventDefault();
      event.stopPropagation();
      if (keyboardGrabOrigin.value) {
        applyOrder(keyboardGrabOrigin.value, false);
      }
      const id = keyboardGrabId.value;
      keyboardGrabId.value = null;
      keyboardGrabOrigin.value = null;
      unfreezeMarks();
      announce("Reorder cancelled.");
      nextTick(() => focusSheetControl(id, "data-j3-rail-grip"));
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    closeReorder();
  }
}

function onGripKeydown(item: J3NavRailItem, event: KeyboardEvent): void {
  if (item.locked) return;
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    const list = primaryItems.value;
    const idx = list.findIndex((entry) => entry.id === item.id);
    if (keyboardGrabId.value === item.id) {
      const ids = list.map((entry) => entry.id);
      const origin = keyboardGrabOrigin.value;
      keyboardGrabId.value = null;
      keyboardGrabOrigin.value = null;
      unfreezeMarks();
      if (origin && !arraysEqual(ids, origin)) {
        applyOrder(ids, true);
      }
      announce(`${item.label} placed at position ${idx + 1} of ${list.length}.`);
    } else {
      keyboardGrabId.value = item.id;
      keyboardGrabOrigin.value = list.map((entry) => entry.id);
      freezeMarks();
      announce(`Picked up ${item.label}, position ${idx + 1} of ${list.length}. Use arrow keys to move, Enter to drop, Escape to cancel.`);
    }
    return;
  }
  if (keyboardGrabId.value !== item.id) return;
  const list = primaryItems.value;
  const idx = list.findIndex((entry) => entry.id === item.id);
  const minIdx = firstMovableIndex(list);
  const maxIdx = lastMovableIndex(list);
  let target = idx;
  if (event.key === "ArrowUp") target = Math.max(minIdx, idx - 1);
  else if (event.key === "ArrowDown") target = Math.min(maxIdx, idx + 1);
  else if (event.key === "Home") target = minIdx;
  else if (event.key === "End") target = maxIdx;
  else return;
  event.preventDefault();
  if (target === idx) return;
  const ids = buildMovedOrder(list, idx, target);
  applyOrder(ids, false);
  const nextPos = ids.indexOf(item.id) + 1;
  announce(formatPositionNote(item.label, nextPos, ids.length, "Moved"));
  nextTick(() => focusSheetControl(item.id, "data-j3-rail-grip"));
}

function onGripPointerDown(item: J3NavRailItem, event: PointerEvent): void {
  if (!props.reorderable || item.locked || endSheetDrag) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (primaryItems.value.length < 2) return;
  const node = event.currentTarget as HTMLElement | null;
  if (!node) return;

  const pointerId = event.pointerId;
  const startY = event.clientY;
  const originIds = primaryItems.value.map((entry) => entry.id);
  let active = false;

  const engage = () => {
    if (active) return;
    active = true;
    sheetDraggingId.value = item.id;
    freezeMarks();
    try {
      node.setPointerCapture?.(pointerId);
    } catch {
      // Ignore capture errors in synthetic test environments.
    }
    window.addEventListener("keydown", onEscape, true);
  };

  const reorderForPointer = (ev: PointerEvent) => {
    const dialog = sheetEl.value;
    if (!dialog) return;
    const rows = Array.from(dialog.querySelectorAll<HTMLElement>("[data-j3-rail-sheet-row]"));
    if (rows.length < 2) return;
    let targetIndex = rows.length - 1;
    let edge: "before" | "after" = "after";
    let indicatorId: J3NavRailValue = primaryItems.value[rows.length - 1]!.id;
    for (let i = 0; i < rows.length; i += 1) {
      const rect = rows[i]!.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (ev.clientY < mid) {
        targetIndex = i;
        edge = "before";
        indicatorId = primaryItems.value[i]!.id;
        break;
      }
    }
    sheetDropIndicator.value = { id: indicatorId, edge };
    const list = primaryItems.value;
    const curIndex = list.findIndex((entry) => entry.id === item.id);
    const minIdx = firstMovableIndex(list);
    const maxIdx = lastMovableIndex(list);
    const clamped = Math.max(minIdx, Math.min(maxIdx, targetIndex));
    if (curIndex >= 0 && curIndex !== clamped) {
      const nextIds = buildMovedOrder(list, curIndex, clamped);
      applyOrder(nextIds, false);
    }
  };

  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    if (!active) {
      if (Math.abs(ev.clientY - startY) < 3) return;
      engage();
    }
    ev.preventDefault();
    reorderForPointer(ev);
  };

  const onUp = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endSheetDrag?.("commit");
  };
  const onCancel = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endSheetDrag?.("cancel");
  };
  const onLost = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endSheetDrag?.("lost");
  };
  const onEscape = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    endSheetDrag?.("cancel");
  };

  endSheetDrag = (reason) => {
    endSheetDrag = undefined;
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
    const wasActive = active;
    active = false;
    sheetDraggingId.value = null;
    sheetDropIndicator.value = null;
    unfreezeMarks();
    if (!wasActive) return;

    const finalIds = primaryItems.value.map((entry) => entry.id);
    if (reason === "cancel") {
      if (!arraysEqual(finalIds, originIds)) {
        applyOrder(originIds, false);
      }
      announce("Reorder cancelled.");
      return;
    }
    if (!arraysEqual(finalIds, originIds)) {
      const ok = applyOrder(finalIds, true);
      if (ok) {
        const pos = finalIds.indexOf(item.id) + 1;
        announce(formatPositionNote(item.label, pos, finalIds.length, "Placed"));
        nextTick(updateScrollMetrics);
      }
    }
  };

  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  node.addEventListener("lostpointercapture", onLost);
}

function onItemKeydown(item: J3NavRailItem, event: KeyboardEvent): void {
  if (!props.reorderable || item.locked || !event.altKey || event.ctrlKey || event.metaKey || !isPrimaryItem(item)) return;
  const index = primaryItems.value.findIndex((entry) => entry.id === item.id);
  if (index < 0) return;
  if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    event.preventDefault();
    moveItemByIndex(index, index - 1, { kind: "rail" });
  } else if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    event.preventDefault();
    moveItemByIndex(index, index + 1, { kind: "rail" });
  } else if (event.key === "Home") {
    event.preventDefault();
    moveItemByIndex(index, firstMovableIndex(primaryItems.value), { kind: "rail" });
  } else if (event.key === "End") {
    event.preventDefault();
    moveItemByIndex(index, lastMovableIndex(primaryItems.value), { kind: "rail" });
  }
}

function onRailContextMenu(item: J3NavRailItem, event: MouseEvent): void {
  if (!props.reorderable || resolvedMode.value === "bottom" || !isPrimaryItem(item)) return;
  event.preventDefault();
  const maxX = typeof window !== "undefined" ? Math.max(8, window.innerWidth - 200) : event.clientX;
  const maxY = typeof window !== "undefined" ? Math.max(8, window.innerHeight - 200) : event.clientY;
  contextMenu.value = {
    itemId: item.id,
    x: Math.min(Math.max(8, event.clientX), maxX),
    y: Math.min(Math.max(8, event.clientY), maxY),
  };
  nextTick(() => {
    const firstEnabled = menuEl.value?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)');
    firstEnabled?.focus();
  });
}

function closeContextMenu(restoreFocus = true): void {
  const active = contextMenu.value;
  if (!active) return;
  contextMenu.value = null;
  if (restoreFocus) {
    nextTick(() => focusItemById(active.itemId));
  }
}

function onContextMenuKeydown(event: KeyboardEvent): void {
  const menu = menuEl.value;
  if (!menu) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeContextMenu(true);
    return;
  }
  const items = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)'));
  if (items.length === 0) return;
  const curIdx = items.indexOf(document.activeElement as HTMLElement);
  if (event.key === "ArrowDown") {
    event.preventDefault();
    items[(curIdx + 1) % items.length]?.focus();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    items[(curIdx - 1 + items.length) % items.length]?.focus();
  } else if (event.key === "Home") {
    event.preventDefault();
    items[0]?.focus();
  } else if (event.key === "End") {
    event.preventDefault();
    items[items.length - 1]?.focus();
  }
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!contextMenu.value) return;
  if (menuEl.value && event.target instanceof Node && menuEl.value.contains(event.target)) return;
  closeContextMenu(false);
}

const contextMenuItem = computed<J3NavRailItem | null>(() => {
  if (!contextMenu.value) return null;
  return primaryItems.value.find((entry) => entry.id === contextMenu.value!.itemId) ?? null;
});

function onBottomPointerDown(item: J3NavRailItem, event: PointerEvent): void {
  if (!props.reorderable || !isPrimaryItem(item) || event.pointerType !== "touch") return;
  cancelBottomHold?.();
  const pointerId = event.pointerId;
  const startX = event.clientX;
  const startY = event.clientY;
  const timer = setTimeout(() => {
    cancelBottomHold?.();
    suppressNextClick = true;
    clearTimeout(suppressClickTimer);
    suppressClickTimer = setTimeout(() => {
      suppressNextClick = false;
    }, 300);
    openReorder(item.id);
  }, 350);

  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) {
      cancelBottomHold?.();
    }
  };
  const onEnd = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) cancelBottomHold?.();
  };
  cancelBottomHold = () => {
    cancelBottomHold = undefined;
    clearTimeout(timer);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onEnd);
    window.removeEventListener("pointercancel", onEnd);
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerup", onEnd);
  window.addEventListener("pointercancel", onEnd);
}

function onRailPointerDown(item: J3NavRailItem, event: PointerEvent): void {
  if (!props.reorderable || item.locked || !isPrimaryItem(item) || endRailDrag) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (primaryItems.value.length < 2) return;

  const node = event.currentTarget as HTMLElement | null;
  if (!node) return;
  const pointerId = event.pointerId;
  const startY = event.clientY;
  const originIds = primaryItems.value.map((entry) => entry.id);
  let active = false;

  const engage = () => {
    if (active) return;
    active = true;
    draggingId.value = item.id;
    freezeMarks();
    closeContextMenu(false);
    try {
      node.setPointerCapture?.(pointerId);
    } catch {
      // Ignore capture errors in synthetic test environments.
    }
    window.addEventListener("keydown", onEscape, true);
  };

  const reorderForPointer = (ev: PointerEvent) => {
    const root = navEl.value;
    if (!root) return;
    const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-j3-rail-primary-item]"));
    if (rows.length < 2) return;
    let targetIndex = rows.length - 1;
    let edge: "before" | "after" = "after";
    let indicatorId: J3NavRailValue = primaryItems.value[rows.length - 1]!.id;
    for (let i = 0; i < rows.length; i += 1) {
      const rect = rows[i]!.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (ev.clientY < mid) {
        targetIndex = i;
        edge = "before";
        indicatorId = primaryItems.value[i]!.id;
        break;
      }
    }
    dropIndicator.value = { id: indicatorId, edge };
    const list = primaryItems.value;
    const curIndex = list.findIndex((entry) => entry.id === item.id);
    const minIdx = firstMovableIndex(list);
    const maxIdx = lastMovableIndex(list);
    const clamped = Math.max(minIdx, Math.min(maxIdx, targetIndex));
    if (curIndex >= 0 && curIndex !== clamped) {
      const nextIds = buildMovedOrder(list, curIndex, clamped);
      applyOrder(nextIds, false);
    }
  };

  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    if (!active) {
      if (Math.abs(ev.clientY - startY) < 5) return;
      engage();
    }
    ev.preventDefault();
    reorderForPointer(ev);
  };

  const onUp = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endRailDrag?.("commit");
  };
  const onCancel = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endRailDrag?.("cancel");
  };
  const onLostCapture = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endRailDrag?.("lost");
  };
  const onEscape = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    endRailDrag?.("cancel");
  };

  endRailDrag = (reason) => {
    endRailDrag = undefined;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    node.removeEventListener("lostpointercapture", onLostCapture);
    window.removeEventListener("keydown", onEscape, true);
    if (node.hasPointerCapture?.(pointerId)) {
      try {
        node.releasePointerCapture(pointerId);
      } catch {
        // Ignore release errors.
      }
    }
    const wasActive = active;
    active = false;
    draggingId.value = null;
    dropIndicator.value = null;
    unfreezeMarks();
    if (!wasActive) return;

    suppressNextClick = true;
    clearTimeout(suppressClickTimer);
    suppressClickTimer = setTimeout(() => {
      suppressNextClick = false;
    }, 0);

    const finalIds = primaryItems.value.map((entry) => entry.id);
    if (reason === "cancel") {
      if (!arraysEqual(finalIds, originIds)) {
        applyOrder(originIds, false);
      }
      announce("Reorder cancelled.");
      return;
    }
    if (!arraysEqual(finalIds, originIds)) {
      const ok = applyOrder(finalIds, true);
      if (ok) {
        const pos = finalIds.indexOf(item.id) + 1;
        announce(formatPositionNote(item.label, pos, finalIds.length, "Placed"));
      }
    }
  };

  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  node.addEventListener("lostpointercapture", onLostCapture);
}

function activate(item: J3NavRailItem, event: MouseEvent): void {
  if (suppressNextClick) {
    suppressNextClick = false;
    event.preventDefault();
    return;
  }
  if (item.disabled) {
    event.preventDefault();
    return;
  }
  const link = resolveLink(item);
  if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0 || link.target === "_blank")) {
    return;
  }
  link?.onClick?.(event);
  if (!isBound("modelValue", "model-value")) {
    own.value = item.id;
  }
  emit("update:modelValue", item.id);
  emit("select", item);
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function syncWorkingClocks(): void {
  const root = navEl.value;
  if (!root || typeof root.getAnimations !== "function") return;
  for (const anim of root.getAnimations({ subtree: true })) {
    if ((anim as CSSAnimation).animationName === "j3-nav-rail-working") {
      try {
        anim.startTime = 0;
      } catch {
        // Ignore timeline errors in non-browser environments.
      }
    }
  }
}

function updateScrollMetrics(): void {
  const el = stripEl.value;
  if (!el) {
    stripWidth.value = 0;
    canScrollStart.value = false;
    canScrollEnd.value = false;
    return;
  }
  stripWidth.value = el.clientWidth;
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  canScrollStart.value = el.scrollLeft > 2;
  canScrollEnd.value = maxScroll - el.scrollLeft > 2;
}

function scrollStrip(direction: -1 | 1): void {
  const el = stripEl.value;
  if (!el) return;
  const visible = Math.max(1, visibleBottomSlots.value);
  const cellW = el.clientWidth / visible;
  const step = Math.max(cellW, Math.round(cellW * Math.max(1, visible - 1)));
  el.scrollBy({
    left: direction * step,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}

async function scrollActiveIntoView(instant = false): Promise<void> {
  if (resolvedMode.value !== "bottom" || typeof document === "undefined") return;
  const align = () => {
    const el = stripEl.value;
    if (!el || current.value === undefined) return;
    const key = String(current.value);
    const tiles = el.querySelectorAll<HTMLElement>("[data-j3-rail-item]");
    for (const tile of tiles) {
      if (tile.dataset.j3RailItem === key) {
        tile.scrollIntoView({
          inline: "nearest",
          block: "nearest",
          behavior: instant || prefersReducedMotion() ? "auto" : "smooth",
        });
        break;
      }
    }
  };
  for (let pass = 0; pass < 3; pass += 1) {
    await nextTick();
    const prevSlots = visibleBottomSlots.value;
    const prevStart = canScrollStart.value;
    const prevEnd = canScrollEnd.value;
    updateScrollMetrics();
    if (
      visibleBottomSlots.value !== prevSlots ||
      canScrollStart.value !== prevStart ||
      canScrollEnd.value !== prevEnd
    ) {
      await nextTick();
    }
    const beforeAlignSlots = visibleBottomSlots.value;
    const beforeAlignStart = canScrollStart.value;
    const beforeAlignEnd = canScrollEnd.value;
    align();
    updateScrollMetrics();
    if (
      visibleBottomSlots.value === beforeAlignSlots &&
      canScrollStart.value === beforeAlignStart &&
      canScrollEnd.value === beforeAlignEnd
    ) {
      break;
    }
  }
}

function bindStripObserver(): void {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (resolvedMode.value === "bottom" && stripEl.value && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(updateScrollMetrics);
    resizeObserver.observe(stripEl.value);
  }
}

watch(
  () => [allItems.value.map((i) => `${i.id}:${i.failed ?? 0}:${i.needsYou ?? 0}:${i.badge ?? 0}:${i.working ?? 0}`).join(","), resolvedMode.value],
  () => {
    nextTick(() => {
      updateScrollMetrics();
      syncWorkingClocks();
    });
  },
  { flush: "post" },
);

watch(viewportWidth, () => {
  if (resolvedMode.value === "bottom") {
    scrollActiveIntoView(true);
  } else {
    nextTick(updateScrollMetrics);
  }
});

watch(resolvedMode, (mode) => {
  closeContextMenu(false);
  if (mode === "bottom") {
    nextTick(() => {
      bindStripObserver();
      scrollActiveIntoView(true);
    });
  } else {
    resizeObserver?.disconnect();
    resizeObserver = null;
  }
});

onMounted(() => {
  readViewportWidth();
  hydrateOrderFromStorage();
  if (typeof window !== "undefined") {
    window.addEventListener("resize", readViewportWidth, { passive: true });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("pointerdown", onDocumentPointerDown);
  }
  if (resolvedMode.value === "bottom") {
    bindStripObserver();
    scrollActiveIntoView(true);
  }
  nextTick(syncWorkingClocks);
});

onBeforeUnmount(() => {
  endRailDrag?.("lost");
  endSheetDrag?.("lost");
  cancelBottomHold?.();
  clearTimeout(suppressClickTimer);
  if (typeof window !== "undefined") {
    window.removeEventListener("resize", readViewportWidth);
  }
  if (typeof document !== "undefined") {
    document.removeEventListener("pointerdown", onDocumentPointerDown);
  }
  resizeObserver?.disconnect();
  resizeObserver = null;
});

defineExpose<J3NavRailMethods>({ openReorder, closeReorder, resetOrder });
</script>

<template>
  <nav
    v-if="resolvedMode === 'bottom'"
    ref="navEl"
    class="j3-nav-rail j3-nav-rail--bottom"
    :class="{ 'j3-nav-rail--overflow': hasOverflow, 'j3-nav-rail--reorderable': reorderable }"
    :style="{ '--j3-nav-rail-visible': String(visibleBottomSlots) }"
    data-j3-cmp="J3NavRail"
    v-bind="bottomNavDataAttrs"
    :data-j3-selectable="String(selectable)"
    :aria-label="label"
  >
    <div class="j3-nav-rail-bottom-bar">
      <button
        v-if="canScrollStart"
        type="button"
        class="j3-nav-rail-cue j3-nav-rail-cue--start"
        v-bind="startCueDataAttrs"
        aria-label="Scroll navigation left"
        @click="scrollStrip(-1)"
      >
        <J3Icon name="back" :size="14" class="j3-nav-rail-cue-icon" aria-hidden="true" />
      </button>

      <div
        ref="stripEl"
        class="j3-nav-rail-strip"
        @scroll.passive="updateScrollMetrics"
      >
        <div
          v-for="item in allItems"
          :key="item.id"
          class="j3-nav-rail-cell"
          :class="{
            'j3-nav-rail-cell--active': isActive(item),
          }"
          :data-j3-rail-primary-item="isPrimaryItem(item) ? String(item.id) : undefined"
        >
          <component
            :is="resolveLink(item) ? 'a' : 'button'"
            :type="resolveLink(item) ? undefined : 'button'"
            :href="resolveLink(item)?.href"
            :target="resolveLink(item)?.target"
            :rel="resolveLink(item)?.rel"
            :disabled="!resolveLink(item) && item.disabled ? true : undefined"
            :aria-disabled="item.disabled ? 'true' : undefined"
            class="j3-nav-rail-btn j3-nav-rail-btn--bottom"
            :class="{ 'j3-nav-rail-btn--active': isActive(item), 'j3-nav-rail-btn--disabled': item.disabled }"
            :data-j3-rail-item="String(item.id)"
            :aria-current="isActive(item) ? 'page' : undefined"
            :aria-label="itemAriaLabel(item)"
            :aria-describedby="reorderable && isPrimaryItem(item) && !item.locked ? reorderHintId : undefined"
            :title="markTip(item)"
            @click="activate(item, $event)"
            @keydown="onItemKeydown(item, $event)"
            @pointerdown="onBottomPointerDown(item, $event)"
          >
            <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
            <span v-else class="j3-nav-rail-inner">
              <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
              <span class="j3-nav-rail-label">{{ item.label }}</span>
            </span>
          </component>
          <template v-if="resolveMark(item)">
            <span
              v-if="resolveMark(item)!.kind === 'failed'"
              class="j3-nav-rail-badge j3-nav-rail-badge--failed"
              data-j3-rail-mark="failed"
              :title="resolveMark(item)!.tip"
              aria-hidden="true"
            >{{ resolveMark(item)!.count }}</span>
            <span
              v-else-if="resolveMark(item)!.kind === 'needs-you'"
              class="j3-nav-rail-badge j3-nav-rail-badge--needs-you"
              data-j3-rail-mark="needs-you"
              :title="resolveMark(item)!.tip"
              aria-hidden="true"
            >{{ resolveMark(item)!.count }}</span>
            <span
              v-else
              class="j3-nav-rail-working"
              data-j3-rail-mark="working"
              :title="resolveMark(item)!.tip"
              aria-hidden="true"
            >
              <svg class="j3-nav-rail-working-dots" viewBox="0 0 10 14" width="9" height="12" aria-hidden="true" focusable="false">
                <circle v-for="([cx, cy], idx) in WORKING_DOTS" :key="idx" class="j3-nav-rail-working-dot" :cx="cx" :cy="cy" r="1.35" />
              </svg>
            </span>
          </template>
        </div>
      </div>

      <button
        v-if="canScrollEnd"
        type="button"
        class="j3-nav-rail-cue j3-nav-rail-cue--end"
        v-bind="endCueDataAttrs"
        aria-label="More navigation items to the right"
        @click="scrollStrip(1)"
      >
        <J3Icon name="forward" :size="14" class="j3-nav-rail-cue-icon" aria-hidden="true" />
      </button>
    </div>

    <div
      v-if="isReorderOpen"
      ref="sheetEl"
      tabindex="-1"
      role="dialog"
      aria-modal="false"
      :aria-labelledby="reorderTitleId"
      class="j3-nav-rail-sheet j3-nav-rail-sheet--bottom"
      data-j3-rail-reorder-dialog="true"
      @keydown="onSheetKeydown"
    >
      <header class="j3-nav-rail-sheet-head">
        <button
          type="button"
          class="j3-nav-rail-sheet-action"
          data-j3-rail-reset="true"
          :disabled="!isCustomOrder"
          @click="resetOrder('bottom')"
        >Reset</button>
        <h2 :id="reorderTitleId" class="j3-nav-rail-sheet-title">{{ reorderLabel }}</h2>
        <button
          type="button"
          class="j3-nav-rail-sheet-action j3-nav-rail-sheet-action--done"
          data-j3-rail-done="true"
          @click="closeReorder"
        >Done</button>
      </header>
      <p class="j3-nav-rail-sheet-hint">Drag by the grip or use arrows. Changes show live.</p>
      <div class="j3-nav-rail-sheet-list" role="list">
        <template v-for="(item, idx) in primaryItems" :key="item.id">
          <div
            v-if="showPhoneDivider && idx === visibleBottomSlots"
            class="j3-nav-rail-sheet-divider"
            data-j3-rail-sheet-divider="true"
            role="separator"
          >
            <span>First {{ visibleBottomSlots }} · shown first</span>
            <span>Scroll right</span>
          </div>
          <div
            role="listitem"
            class="j3-nav-rail-sheet-row"
            :class="{
              'j3-nav-rail-sheet-row--dragging': sheetDraggingId === item.id || keyboardGrabId === item.id,
              'j3-nav-rail-sheet-row--drop-before': sheetDropIndicator?.id === item.id && sheetDropIndicator.edge === 'before',
              'j3-nav-rail-sheet-row--drop-after': sheetDropIndicator?.id === item.id && sheetDropIndicator.edge === 'after',
            }"
            :data-j3-rail-sheet-row="String(item.id)"
          >
            <button
              v-if="!item.locked"
              type="button"
              class="j3-nav-rail-grip"
              :data-j3-rail-grip="String(item.id)"
              aria-roledescription="reorder handle"
              :aria-label="`Reorder ${item.label}`"
              :aria-pressed="keyboardGrabId === item.id ? 'true' : 'false'"
              @pointerdown="onGripPointerDown(item, $event)"
              @keydown="onGripKeydown(item, $event)"
            >
              <svg viewBox="0 0 10 14" width="10" height="14" aria-hidden="true" focusable="false">
                <circle v-for="([cx, cy], gIdx) in GRIP_DOTS" :key="gIdx" :cx="cx" :cy="cy" r="1.2" fill="currentColor" />
              </svg>
            </button>
            <span v-else class="j3-nav-rail-grip j3-nav-rail-grip--locked" aria-hidden="true">
              <J3Icon name="lock" :size="14" />
            </span>
            <J3Icon :name="item.icon" :size="16" class="j3-nav-rail-sheet-icon" aria-hidden="true" />
            <span class="j3-nav-rail-sheet-label">{{ item.label }}</span>
            <span v-if="item.locked" class="j3-nav-rail-sheet-locked">Always first</span>
            <div v-else class="j3-nav-rail-sheet-controls">
              <button
                type="button"
                class="j3-nav-rail-sheet-btn"
                :data-j3-rail-pin="String(item.id)"
                :aria-label="`Pin ${item.label} first`"
                :title="`Pin ${item.label} first`"
                :disabled="!canPinItem(item)"
                @click="pinItemFirst(item, 'data-j3-rail-pin')"
              >
                <J3Icon name="pin" :size="14" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="j3-nav-rail-sheet-btn"
                :data-j3-rail-up="String(item.id)"
                :aria-label="`Move ${item.label} up`"
                :title="`Move ${item.label} up`"
                :disabled="!canMoveItem(item, -1)"
                @click="moveItemRelative(item, -1, 'data-j3-rail-up')"
              >
                <J3Icon name="up" :size="14" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="j3-nav-rail-sheet-btn"
                :data-j3-rail-down="String(item.id)"
                :aria-label="`Move ${item.label} down`"
                :title="`Move ${item.label} down`"
                :disabled="!canMoveItem(item, 1)"
                @click="moveItemRelative(item, 1, 'data-j3-rail-down')"
              >
                <J3Icon name="up" :size="14" class="j3-nav-rail-icon--down" aria-hidden="true" />
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>

    <span v-if="reorderable" :id="reorderHintId" class="j3-nav-rail-sr">Use Alt with arrow keys or open Button order to reorder</span>
    <span v-if="reorderable" class="j3-nav-rail-sr" role="status" aria-live="polite" aria-atomic="true">{{ liveMessage }}</span>
  </nav>

  <nav
    v-else
    ref="navEl"
    class="j3-nav-rail"
    :class="[`j3-nav-rail--${resolvedMode}`, { 'j3-nav-rail--reorderable': reorderable }]"
    :style="{ '--j3-nav-rail-w': `${railWidth}px` }"
    data-j3-cmp="J3NavRail"
    v-bind="railNavDataAttrs"
    :data-j3-selectable="String(selectable)"
    :aria-label="label"
  >
    <div v-if="hasSearch" class="j3-nav-rail-search">
      <button
        type="button"
        class="j3-nav-rail-btn j3-nav-rail-search-btn"
        data-j3-rail-search="true"
        :aria-label="`${searchLabel} (${searchShortcut})`"
        :title="`${searchLabel} (${searchShortcut})`"
        @click="emit('search')"
      >
        <span class="j3-nav-rail-inner">
          <J3Icon name="search" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
          <span class="j3-nav-rail-search-labels">
            <span class="j3-nav-rail-label j3-nav-rail-search-word">{{ searchLabel }}</span>
            <span class="j3-nav-rail-label j3-nav-rail-search-kbd" data-j3-rail-search-kbd="true" aria-hidden="true">{{ searchShortcut }}</span>
          </span>
        </span>
      </button>
    </div>

    <div class="j3-nav-rail-list">
      <div
        v-for="item in primaryItems"
        :key="item.id"
        class="j3-nav-rail-row"
        :class="{
          'j3-nav-rail-row--active': isActive(item),
          'j3-nav-rail-row--dragging': draggingId === item.id,
          'j3-nav-rail-row--drop-before': dropIndicator?.id === item.id && dropIndicator.edge === 'before',
          'j3-nav-rail-row--drop-after': dropIndicator?.id === item.id && dropIndicator.edge === 'after',
        }"
        :data-j3-rail-primary-item="String(item.id)"
      >
        <component
          :is="resolveLink(item) ? 'a' : 'button'"
          :type="resolveLink(item) ? undefined : 'button'"
          :href="resolveLink(item)?.href"
          :target="resolveLink(item)?.target"
          :rel="resolveLink(item)?.rel"
          :disabled="!resolveLink(item) && item.disabled ? true : undefined"
          :aria-disabled="item.disabled ? 'true' : undefined"
          class="j3-nav-rail-btn"
          :class="{ 'j3-nav-rail-btn--active': isActive(item), 'j3-nav-rail-btn--disabled': item.disabled }"
          :data-j3-rail-item="String(item.id)"
          :aria-current="isActive(item) ? 'page' : undefined"
          :aria-label="itemAriaLabel(item)"
          :aria-describedby="reorderable && !item.locked ? reorderHintId : undefined"
          :title="markTip(item)"
          @click="activate(item, $event)"
          @keydown="onItemKeydown(item, $event)"
          @pointerdown="onRailPointerDown(item, $event)"
          @contextmenu="onRailContextMenu(item, $event)"
        >
          <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
          <span v-else class="j3-nav-rail-inner">
            <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
            <span class="j3-nav-rail-label">{{ item.label }}</span>
          </span>
        </component>
        <template v-if="resolveMark(item)">
          <span
            v-if="resolveMark(item)!.kind === 'failed'"
            class="j3-nav-rail-badge j3-nav-rail-badge--failed"
            data-j3-rail-mark="failed"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >{{ resolveMark(item)!.count }}</span>
          <span
            v-else-if="resolveMark(item)!.kind === 'needs-you'"
            class="j3-nav-rail-badge j3-nav-rail-badge--needs-you"
            data-j3-rail-mark="needs-you"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >{{ resolveMark(item)!.count }}</span>
          <span
            v-else
            class="j3-nav-rail-working"
            data-j3-rail-mark="working"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >
            <svg class="j3-nav-rail-working-dots" viewBox="0 0 10 14" width="9" height="12" aria-hidden="true" focusable="false">
              <circle v-for="([cx, cy], idx) in WORKING_DOTS" :key="idx" class="j3-nav-rail-working-dot" :cx="cx" :cy="cy" r="1.35" />
            </svg>
          </span>
        </template>
      </div>
    </div>

    <div v-if="utilityList.length > 0" class="j3-nav-rail-utilities">
      <div
        v-for="item in utilityList"
        :key="item.id"
        class="j3-nav-rail-row j3-nav-rail-row--util"
        :class="{ 'j3-nav-rail-row--active': isActive(item) }"
      >
        <component
          :is="resolveLink(item) ? 'a' : 'button'"
          :type="resolveLink(item) ? undefined : 'button'"
          :href="resolveLink(item)?.href"
          :target="resolveLink(item)?.target"
          :rel="resolveLink(item)?.rel"
          :disabled="!resolveLink(item) && item.disabled ? true : undefined"
          :aria-disabled="item.disabled ? 'true' : undefined"
          class="j3-nav-rail-btn"
          :class="{ 'j3-nav-rail-btn--active': isActive(item), 'j3-nav-rail-btn--disabled': item.disabled }"
          :data-j3-rail-item="String(item.id)"
          :aria-current="isActive(item) ? 'page' : undefined"
          :aria-label="itemAriaLabel(item)"
          :title="markTip(item)"
          @click="activate(item, $event)"
        >
          <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
          <span v-else class="j3-nav-rail-inner">
            <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
            <span class="j3-nav-rail-label">{{ item.label }}</span>
          </span>
        </component>
        <template v-if="resolveMark(item)">
          <span
            v-if="resolveMark(item)!.kind === 'failed'"
            class="j3-nav-rail-badge j3-nav-rail-badge--failed"
            data-j3-rail-mark="failed"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >{{ resolveMark(item)!.count }}</span>
          <span
            v-else-if="resolveMark(item)!.kind === 'needs-you'"
            class="j3-nav-rail-badge j3-nav-rail-badge--needs-you"
            data-j3-rail-mark="needs-you"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >{{ resolveMark(item)!.count }}</span>
          <span
            v-else
            class="j3-nav-rail-working"
            data-j3-rail-mark="working"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >
            <svg class="j3-nav-rail-working-dots" viewBox="0 0 10 14" width="9" height="12" aria-hidden="true" focusable="false">
              <circle v-for="([cx, cy], idx) in WORKING_DOTS" :key="idx" class="j3-nav-rail-working-dot" :cx="cx" :cy="cy" r="1.35" />
            </svg>
          </span>
        </template>
      </div>
    </div>

    <div
      v-if="contextMenu && contextMenuItem"
      ref="menuEl"
      role="menu"
      :aria-label="`${contextMenuItem.label} actions`"
      class="j3-nav-rail-menu"
      data-j3-rail-context-menu="true"
      :style="{ insetInlineStart: `${contextMenu.x}px`, insetBlockStart: `${contextMenu.y}px` }"
      @keydown="onContextMenuKeydown"
    >
      <button
        type="button"
        role="menuitem"
        class="j3-nav-rail-menu-item"
        data-j3-rail-menu-action="up"
        :disabled="!canMoveItem(contextMenuItem, -1)"
        @click="moveItemRelative(contextMenuItem, -1); closeContextMenu(true)"
      >Move up</button>
      <button
        type="button"
        role="menuitem"
        class="j3-nav-rail-menu-item"
        data-j3-rail-menu-action="down"
        :disabled="!canMoveItem(contextMenuItem, 1)"
        @click="moveItemRelative(contextMenuItem, 1); closeContextMenu(true)"
      >Move down</button>
      <button
        type="button"
        role="menuitem"
        class="j3-nav-rail-menu-item"
        data-j3-rail-menu-action="pin"
        :disabled="!canPinItem(contextMenuItem)"
        @click="pinItemFirst(contextMenuItem); closeContextMenu(true)"
      >Pin first</button>
      <button
        type="button"
        role="menuitem"
        class="j3-nav-rail-menu-item"
        data-j3-rail-menu-action="reorder"
        @click="openReorder(contextMenuItem.id)"
      >Reorder buttons…</button>
      <button
        type="button"
        role="menuitem"
        class="j3-nav-rail-menu-item"
        data-j3-rail-menu-action="reset"
        :disabled="!isCustomOrder"
        @click="resetOrder('rail'); closeContextMenu(true)"
      >Reset order</button>
    </div>

    <div
      v-if="isReorderOpen"
      ref="sheetEl"
      tabindex="-1"
      role="dialog"
      aria-modal="false"
      :aria-labelledby="reorderTitleId"
      class="j3-nav-rail-sheet j3-nav-rail-sheet--rail"
      data-j3-rail-reorder-dialog="true"
      @keydown="onSheetKeydown"
    >
      <header class="j3-nav-rail-sheet-head">
        <button
          type="button"
          class="j3-nav-rail-sheet-action"
          data-j3-rail-reset="true"
          :disabled="!isCustomOrder"
          @click="resetOrder('rail')"
        >Reset</button>
        <h2 :id="reorderTitleId" class="j3-nav-rail-sheet-title">{{ reorderLabel }}</h2>
        <button
          type="button"
          class="j3-nav-rail-sheet-action j3-nav-rail-sheet-action--done"
          data-j3-rail-done="true"
          @click="closeReorder"
        >Done</button>
      </header>
      <p class="j3-nav-rail-sheet-hint">Drag by the grip or use arrows. Changes show live.</p>
      <div class="j3-nav-rail-sheet-list" role="list">
        <div
          v-for="item in primaryItems"
          :key="item.id"
          role="listitem"
          class="j3-nav-rail-sheet-row"
          :class="{
            'j3-nav-rail-sheet-row--dragging': sheetDraggingId === item.id || keyboardGrabId === item.id,
            'j3-nav-rail-sheet-row--drop-before': sheetDropIndicator?.id === item.id && sheetDropIndicator.edge === 'before',
            'j3-nav-rail-sheet-row--drop-after': sheetDropIndicator?.id === item.id && sheetDropIndicator.edge === 'after',
          }"
          :data-j3-rail-sheet-row="String(item.id)"
        >
          <button
            v-if="!item.locked"
            type="button"
            class="j3-nav-rail-grip"
            :data-j3-rail-grip="String(item.id)"
            aria-roledescription="reorder handle"
            :aria-label="`Reorder ${item.label}`"
            :aria-pressed="keyboardGrabId === item.id ? 'true' : 'false'"
            @pointerdown="onGripPointerDown(item, $event)"
            @keydown="onGripKeydown(item, $event)"
          >
            <svg viewBox="0 0 10 14" width="10" height="14" aria-hidden="true" focusable="false">
              <circle v-for="([cx, cy], gIdx) in GRIP_DOTS" :key="gIdx" :cx="cx" :cy="cy" r="1.2" fill="currentColor" />
            </svg>
          </button>
          <span v-else class="j3-nav-rail-grip j3-nav-rail-grip--locked" aria-hidden="true">
            <J3Icon name="lock" :size="14" />
          </span>
          <J3Icon :name="item.icon" :size="16" class="j3-nav-rail-sheet-icon" aria-hidden="true" />
          <span class="j3-nav-rail-sheet-label">{{ item.label }}</span>
          <span v-if="item.locked" class="j3-nav-rail-sheet-locked">Always first</span>
          <div v-else class="j3-nav-rail-sheet-controls">
            <button
              type="button"
              class="j3-nav-rail-sheet-btn"
              :data-j3-rail-pin="String(item.id)"
              :aria-label="`Pin ${item.label} first`"
              :title="`Pin ${item.label} first`"
              :disabled="!canPinItem(item)"
              @click="pinItemFirst(item, 'data-j3-rail-pin')"
            >
              <J3Icon name="pin" :size="14" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="j3-nav-rail-sheet-btn"
              :data-j3-rail-up="String(item.id)"
              :aria-label="`Move ${item.label} up`"
              :title="`Move ${item.label} up`"
              :disabled="!canMoveItem(item, -1)"
              @click="moveItemRelative(item, -1, 'data-j3-rail-up')"
            >
              <J3Icon name="up" :size="14" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="j3-nav-rail-sheet-btn"
              :data-j3-rail-down="String(item.id)"
              :aria-label="`Move ${item.label} down`"
              :title="`Move ${item.label} down`"
              :disabled="!canMoveItem(item, 1)"
              @click="moveItemRelative(item, 1, 'data-j3-rail-down')"
            >
              <J3Icon name="up" :size="14" class="j3-nav-rail-icon--down" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <span v-if="reorderable" :id="reorderHintId" class="j3-nav-rail-sr">Use Alt with arrow keys, drag, or right-click to reorder</span>
    <span v-if="reorderable" class="j3-nav-rail-sr" role="status" aria-live="polite" aria-atomic="true">{{ liveMessage }}</span>
  </nav>
</template>
