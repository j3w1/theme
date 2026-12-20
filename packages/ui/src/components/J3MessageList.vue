<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { selectionKey, useJ3Config, useSelectable } from "../config";
import {
  messageListDefaults,
  type J3MessageId,
  type J3MessageItem,
  type J3MessageListEvents,
  type J3MessageListProps,
  type J3MessageListSlots,
  type J3MessagePosition,
} from "../metadata/messages";
import { useMessageAnchorMemory } from "../primitives/memory";
import {
  MESSAGE_DAY_ESTIMATE,
  MESSAGE_LIST_ITEM_KEY,
  MESSAGE_ROW_ESTIMATE,
  MESSAGE_UNREAD_ESTIMATE,
  MESSAGE_WINDOW_THRESHOLD,
  buildMessageRowKeys,
  buildRowOffsets,
  computeMessageWindow,
  findFirstRowEndingAfter,
  unreadText,
} from "../primitives/messages";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3MessageBubble from "./J3MessageBubble.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Skeleton from "./J3Skeleton.vue";

export type {
  J3MessageId,
  J3MessageItem,
  J3MessageListEvents,
  J3MessageListProps,
  J3MessageListSlots,
} from "../metadata/messages";

const props = withDefaults(defineProps<J3MessageListProps>(), messageListDefaults);
const emit = defineEmits<J3MessageListEvents>();
defineSlots<J3MessageListSlots>();
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);
provide(selectionKey, selectable);
provide(MESSAGE_LIST_ITEM_KEY, true);

const scrollArea = useTemplateRef<{ view: HTMLDivElement | null; restored?: boolean; hush?: () => void }>("scrollArea");
const logRef = useTemplateRef<HTMLDivElement>("logRef");
const itemsRef = useTemplateRef<HTMLDivElement>("itemsRef");
const carriedDayRef = useTemplateRef<HTMLDivElement>("carriedDayRef");
const latestBtn = useTemplateRef<HTMLButtonElement>("latestBtn");

const below = ref(false);
const scrollTopRef = ref(0);
const viewportHeightRef = ref<number | null>(null);
const carriedHeightRef = ref(24);
const measureVersion = ref(0);
const measuredHeights = new Map<string, number>();

type RowPart = "day" | "unread" | "slot";
interface RowParts {
  day?: HTMLElement;
  unread?: HTMLElement;
  slot?: HTMLElement;
}
interface ViewportAnchor {
  rowKey: string;
  index: number;
  offsetInRow: number;
}

const rowElements = new Map<string, RowParts>();
const elementToRowKey = new WeakMap<Element, string>();
const observedElements = new Set<Element>();
const rowRefCallbacks = new Map<string, (el: Element | ComponentPublicInstance | null) => void>();

let resizeObserver: ResizeObserver | null = null;
let viewportEl: HTMLDivElement | null = null;
let contentEl: Element | null = null;
let lastHeight = 0;
let restoreFocusFromLatest = false;
let currentAnchor: ViewportAnchor | null = null;
let restoringAnchor = false;
let restoreSeq = 0;
let programmaticScrollTop: number | null = null;

// Focused internal row key kept pinned in the rendered set while scrolling a windowed thread (a4.5).
const focusedRowKey = ref<string | null>(null);

// Polite announcement text for newly appended tail messages while windowed (a2.4, a4.4).
const latestAnnouncement = ref("");

const anchorMemory = useMessageAnchorMemory(
  () => props.scrollKey ?? "",
  () =>
    currentAnchor && viewportEl?.isConnected
      ? {
          rowKey: currentAnchor.rowKey,
          index: currentAnchor.index,
          offsetInRow: currentAnchor.offsetInRow,
          below: below.value,
          top: viewportEl.scrollTop,
        }
      : undefined,
);

function itemsOffsetTop(): number {
  return itemsRef.value?.offsetTop ?? 0;
}

function sameGroup(a: J3MessageItem | undefined, b: J3MessageItem | undefined): boolean {
  return Boolean(
    a &&
      b &&
      !a.system &&
      !b.system &&
      a.sender === b.sender &&
      Boolean(a.own) === Boolean(b.own) &&
      a.day === b.day &&
      b.id !== props.unread,
  );
}

interface MessageRow {
  item: J3MessageItem;
  rowKey: string;
  selectionId: J3MessageId;
  index: number;
  position: J3MessagePosition;
  grouped: boolean;
  showDay: boolean;
  showUnread: boolean;
  activeDay: string | undefined;
}

const rows = computed<MessageRow[]>(() => {
  const list = props.messages ?? [];
  const rowKeys = buildMessageRowKeys(list);
  let currentDay: string | undefined;
  return list.map((item, index) => {
    const prev = sameGroup(list[index - 1], item);
    const next = sameGroup(item, list[index + 1]);
    const position: J3MessagePosition = prev ? (next ? "middle" : "last") : next ? "first" : "single";
    const showDay = Boolean(item.day && list[index - 1]?.day !== item.day);
    if (item.day) currentDay = item.day;
    return {
      item,
      rowKey: rowKeys[index],
      selectionId: item.id ?? index,
      index,
      position,
      grouped: prev,
      showDay,
      showUnread: item.id != null && item.id === props.unread,
      activeDay: currentDay,
    };
  });
});

// Analyst A57: windowing activates strictly above 200 messages; <= 200 renders every row natively.
const isWindowed = computed(() => rows.value.length > MESSAGE_WINDOW_THRESHOLD);

const effectiveViewportHeight = computed(() => {
  const measured = viewportHeightRef.value;
  if (measured && measured > 0) return measured;
  return props.height && props.height > 0 ? props.height : 360;
});

function estimatedRowHeight(row: MessageRow): number {
  return (
    MESSAGE_ROW_ESTIMATE +
    (row.showDay ? MESSAGE_DAY_ESTIMATE : 0) +
    (row.showUnread ? MESSAGE_UNREAD_ESTIMATE : 0)
  );
}

function computePrefixOffsets(list: readonly MessageRow[]): Float64Array {
  const heights = new Array<number>(list.length);
  for (let i = 0; i < list.length; i += 1) {
    const row = list[i];
    heights[i] = measuredHeights.get(row.rowKey) ?? estimatedRowHeight(row);
  }
  return buildRowOffsets(heights);
}

const rowOffsets = computed(() => {
  // Depend on measureVersion so measured height updates recompute prefix sums.
  void measureVersion.value;
  const list = rows.value;
  if (!isWindowed.value) return new Float64Array(0);
  return computePrefixOffsets(list);
});

const windowState = computed(() => {
  if (!isWindowed.value) {
    return { start: 0, end: rows.value.length, topSpacer: 0, bottomSpacer: 0, totalHeight: 0, firstVisible: 0 };
  }
  return computeMessageWindow(rowOffsets.value, rows.value.length, scrollTopRef.value, effectiveViewportHeight.value);
});

function isRowPinned(row: MessageRow): boolean {
  if (!isWindowed.value || !focusedRowKey.value || row.rowKey !== focusedRowKey.value) return false;
  const { start, end } = windowState.value;
  return row.index < start || row.index >= end;
}

const renderedRows = computed<MessageRow[]>(() => {
  if (!isWindowed.value) return rows.value;
  const list = rows.value;
  const { start, end } = windowState.value;
  const slice = list.slice(start, end);
  const fKey = focusedRowKey.value;
  if (!fKey) return slice;
  const fIdx = list.findIndex(r => r.rowKey === fKey);
  if (fIdx < 0 || (fIdx >= start && fIdx < end)) return slice;
  return fIdx < start ? [list[fIdx], ...slice] : [...slice, list[fIdx]];
});

// In windowed mode, if the sticky day pill for the first visible row has scrolled above the rendered window
// (and no rendered row at or before firstVisible draws a day pill), render a carried sticky day pill.
const carriedDay = computed<string | null>(() => {
  if (!isWindowed.value) return null;
  const { start, end, firstVisible } = windowState.value;
  if (start <= 0 || start >= end) return null;
  const firstRow = rows.value[Math.min(firstVisible, rows.value.length - 1)];
  if (!firstRow?.activeDay) return null;
  const limit = Math.min(firstVisible, end - 1);
  for (let i = start; i <= limit; i += 1) {
    if (rows.value[i]?.showDay) return null;
  }
  return firstRow.activeDay;
});

function observeElement(el: Element | null | undefined): void {
  if (!el || !resizeObserver || observedElements.has(el)) return;
  resizeObserver.observe(el);
  observedElements.add(el);
}

function unobserveElement(el: Element | null | undefined): void {
  if (!el || !observedElements.has(el)) return;
  resizeObserver?.unobserve(el);
  observedElements.delete(el);
}

function setRowPartRef(rowKey: string, part: RowPart, el: Element | ComponentPublicInstance | null): void {
  const htmlEl = el instanceof HTMLElement ? el : null;
  const existing = rowElements.get(rowKey);
  const prevEl = existing?.[part];
  if (prevEl && prevEl !== htmlEl) {
    unobserveElement(prevEl);
    elementToRowKey.delete(prevEl);
    if (existing) {
      delete existing[part];
      if (!existing.day && !existing.unread && !existing.slot) {
        rowElements.delete(rowKey);
      }
    }
  }
  if (htmlEl) {
    const entry = rowElements.get(rowKey) ?? {};
    entry[part] = htmlEl;
    rowElements.set(rowKey, entry);
    elementToRowKey.set(htmlEl, rowKey);
    observeElement(htmlEl);
  } else {
    rowRefCallbacks.delete(`${part}:${rowKey}`);
  }
}

function rowPartRef(rowKey: string, part: RowPart): (el: Element | ComponentPublicInstance | null) => void {
  const cbKey = `${part}:${rowKey}`;
  let cb = rowRefCallbacks.get(cbKey);
  if (!cb) {
    cb = (el: Element | ComponentPublicInstance | null) => setRowPartRef(rowKey, part, el);
    rowRefCallbacks.set(cbKey, cb);
  }
  return cb;
}

watch(carriedDayRef, (next, prev) => {
  if (prev && prev !== next) unobserveElement(prev);
  if (next) observeElement(next);
});

function outerHeight(el: HTMLElement, fallbackHeight = 0): number {
  const rect = el.getBoundingClientRect().height;
  const h = rect > 0 ? rect : el.offsetHeight > 0 ? el.offsetHeight : fallbackHeight;
  if (!(h > 0)) return 0;
  const style = getComputedStyle(el);
  return h + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
}

function setProgrammaticScrollTop(nextTop: number): void {
  if (!viewportEl) return;
  const prevTop = viewportEl.scrollTop;
  const target = Math.max(0, nextTop);
  if (Math.abs(target - prevTop) >= 0.5) {
    scrollArea.value?.hush?.();
  }
  viewportEl.scrollTop = target;
  programmaticScrollTop = Math.abs(viewportEl.scrollTop - prevTop) >= 0.5 ? viewportEl.scrollTop : null;
  scrollTopRef.value = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
}

function syncMountedRowHeights(targetKeys?: Iterable<string>, entryHeights?: Map<Element, number>): boolean {
  if (carriedDayRef.value) {
    const ch = outerHeight(carriedDayRef.value, entryHeights?.get(carriedDayRef.value) ?? 0);
    if (ch > 0 && Math.abs(ch - carriedHeightRef.value) >= 0.5) carriedHeightRef.value = ch;
  }
  const list = rows.value;
  const rowByKey = new Map<string, MessageRow>();
  for (let i = 0; i < list.length; i += 1) {
    rowByKey.set(list[i].rowKey, list[i]);
  }
  const keys = targetKeys ? Array.from(new Set(targetKeys)) : Array.from(rowElements.keys());
  let changed = false;
  for (const rowKey of keys) {
    const row = rowByKey.get(rowKey);
    if (!row || isRowPinned(row)) continue;
    const parts = rowElements.get(rowKey);
    if (!parts) continue;
    let sum = 0;
    if (parts.day) sum += outerHeight(parts.day, entryHeights?.get(parts.day) ?? 0);
    if (parts.unread) sum += outerHeight(parts.unread, entryHeights?.get(parts.unread) ?? 0);
    if (parts.slot) sum += outerHeight(parts.slot, entryHeights?.get(parts.slot) ?? 0);
    if (!(sum > 0)) continue;
    const prev = measuredHeights.get(rowKey) ?? estimatedRowHeight(row);
    if (Math.abs(sum - prev) >= 0.5) {
      measuredHeights.set(rowKey, sum);
      changed = true;
    }
  }
  if (changed) measureVersion.value += 1;
  return changed;
}

function measureVisibleRows(targetKeys?: Iterable<string>, entryHeights?: Map<Element, number>): void {
  if (!viewportEl) return;
  const list = rows.value;
  if (!list.length) return;

  const anchorIdxBefore =
    below.value && currentAnchor ? list.findIndex(r => r.rowKey === currentAnchor!.rowKey) : -1;
  const anchorOffset = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
  const oldPrefix = isWindowed.value || anchorIdxBefore >= 0 ? computePrefixOffsets(list) : null;

  const changed = syncMountedRowHeights(targetKeys, entryHeights);
  if (!changed || !isWindowed.value || restoringAnchor) return;

  if (below.value && oldPrefix) {
    const newPrefix = computePrefixOffsets(list);
    let aboveDelta = 0;
    if (anchorIdxBefore >= 0) {
      aboveDelta = newPrefix[anchorIdxBefore] - oldPrefix[anchorIdxBefore];
    } else {
      const idx = findFirstRowEndingAfter(oldPrefix, list.length, anchorOffset);
      aboveDelta = newPrefix[idx] - oldPrefix[idx];
    }
    if (aboveDelta !== 0) {
      setProgrammaticScrollTop(viewportEl.scrollTop + aboveDelta);
    }
  } else if (!below.value) {
    void nextTick(() => {
      if (!below.value && viewportEl) {
        const maxScroll = Math.max(0, viewportEl.scrollHeight - viewportEl.clientHeight);
        if (maxScroll !== viewportEl.scrollTop) scrollArea.value?.hush?.();
        viewportEl.scrollTop = viewportEl.scrollHeight;
        programmaticScrollTop = viewportEl.scrollTop;
        scrollTopRef.value = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
      }
    });
  }
}

function saveAnchorMemory(): void {
  if (!props.scrollKey || !viewportEl || !currentAnchor) return;
  anchorMemory.save({
    rowKey: currentAnchor.rowKey,
    index: currentAnchor.index,
    offsetInRow: currentAnchor.offsetInRow,
    below: below.value,
    top: viewportEl.scrollTop,
  });
}

function captureAnchor(): void {
  if (!viewportEl) return;
  const list = rows.value;
  const contentTop = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
  scrollTopRef.value = contentTop;
  if (!list.length) {
    currentAnchor = null;
    return;
  }
  if (!isWindowed.value) {
    syncMountedRowHeights();
  }
  const prefix = isWindowed.value ? rowOffsets.value : computePrefixOffsets(list);
  const idx = Math.min(Math.max(0, findFirstRowEndingAfter(prefix, list.length, contentTop)), list.length - 1);
  const offsetInRow = Math.max(0, contentTop - prefix[idx]);
  currentAnchor = {
    rowKey: list[idx].rowKey,
    index: idx,
    offsetInRow,
  };
  saveAnchorMemory();
}

function restoreAnchor(anchor: ViewportAnchor, passesLeft = 3): void {
  const list = rows.value;
  if (!list.length) {
    restoringAnchor = false;
    return;
  }
  let targetIdx = list.findIndex(r => r.rowKey === anchor.rowKey);
  if (targetIdx < 0) {
    targetIdx = Math.min(Math.max(0, anchor.index), list.length - 1);
  }
  const resolvedAnchor: ViewportAnchor = {
    rowKey: list[targetIdx].rowKey,
    index: targetIdx,
    offsetInRow: anchor.offsetInRow,
  };
  currentAnchor = resolvedAnchor;
  restoringAnchor = true;
  const seq = ++restoreSeq;

  const prefix = computePrefixOffsets(list);
  const targetContentTop = prefix[targetIdx] + resolvedAnchor.offsetInRow;
  scrollTopRef.value = targetContentTop;

  const applyPass = (remaining: number) => {
    void nextTick(() => {
      if (seq !== restoreSeq || !viewportEl) {
        if (seq === restoreSeq) restoringAnchor = false;
        return;
      }
      const latestList = rows.value;
      if (!latestList.length) {
        restoringAnchor = false;
        return;
      }
      const idx = latestList.findIndex(r => r.rowKey === resolvedAnchor.rowKey);
      const safeIdx = idx >= 0 ? idx : Math.min(Math.max(0, resolvedAnchor.index), latestList.length - 1);
      const changed = syncMountedRowHeights();
      const refinedPrefix = computePrefixOffsets(latestList);
      const refinedContentTop = refinedPrefix[safeIdx] + resolvedAnchor.offsetInRow;
      const desiredScrollTop = Math.max(0, itemsOffsetTop() + refinedContentTop);
      const prevTop = viewportEl.scrollTop;
      setProgrammaticScrollTop(desiredScrollTop);
      scrollTopRef.value = refinedContentTop;
      currentAnchor = {
        rowKey: latestList[safeIdx].rowKey,
        index: safeIdx,
        offsetInRow: resolvedAnchor.offsetInRow,
      };
      const clampedOrMoved =
        changed ||
        Math.abs(viewportEl.scrollTop - desiredScrollTop) >= 1 ||
        Math.abs(viewportEl.scrollTop - prevTop) >= 1;
      if (remaining > 0 && clampedOrMoved) {
        applyPass(remaining - 1);
      } else {
        restoringAnchor = false;
        saveAnchorMemory();
      }
    });
  };
  applyPass(passesLeft);
}

function focusAfterLatestDisappears(): void {
  const view = scrollArea.value?.view;
  if (view && view.isConnected && view.tabIndex >= 0) {
    view.focus({ preventScroll: true });
    return;
  }
  const log = logRef.value;
  if (log && log.isConnected) {
    log.focus({ preventScroll: true });
  }
}

function scrollToEnd(emitEvent: boolean): void {
  if (emitEvent && latestBtn.value && typeof document !== "undefined" && document.activeElement === latestBtn.value) {
    restoreFocusFromLatest = true;
  }
  restoreSeq += 1;
  restoringAnchor = false;
  const view = scrollArea.value?.view;
  if (view) {
    const maxScroll = Math.max(0, view.scrollHeight - view.clientHeight);
    const target = isWindowed.value ? Math.max(view.scrollHeight, windowState.value.totalHeight) : view.scrollHeight;
    if (!emitEvent && maxScroll !== view.scrollTop) scrollArea.value?.hush?.();
    view.scrollTop = target;
    programmaticScrollTop = view.scrollTop;
    scrollTopRef.value = Math.max(0, (isWindowed.value ? target : view.scrollTop) - itemsOffsetTop());
    below.value = false;
  }
  if (emitEvent) emit("latest");
  if (showJumpButton.value) {
    restoreFocusFromLatest = false;
  }
  if (isWindowed.value) {
    void nextTick(() => {
      measureVisibleRows();
      if (!below.value && viewportEl) {
        const maxScroll = Math.max(0, viewportEl.scrollHeight - viewportEl.clientHeight);
        if (!emitEvent && maxScroll !== viewportEl.scrollTop) scrollArea.value?.hush?.();
        viewportEl.scrollTop = viewportEl.scrollHeight;
        programmaticScrollTop = viewportEl.scrollTop;
        scrollTopRef.value = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
        captureAnchor();
      }
    });
  } else if (view) {
    captureAnchor();
  }
}

function onViewportScroll(): void {
  if (!viewportEl) return;
  if (programmaticScrollTop !== null && Math.abs(viewportEl.scrollTop - programmaticScrollTop) < 1) {
    programmaticScrollTop = null;
    return;
  }
  programmaticScrollTop = null;
  restoreSeq += 1;
  restoringAnchor = false;
  below.value = viewportEl.scrollHeight - viewportEl.scrollTop - viewportEl.clientHeight > 40;
  if (viewportEl.clientHeight > 0) viewportHeightRef.value = viewportEl.clientHeight;
  captureAnchor();
}

function onRowFocusIn(rowKey: string): void {
  focusedRowKey.value = rowKey;
}

function onItemsFocusOut(event: FocusEvent): void {
  const nextTarget = event.relatedTarget as Node | null;
  if (nextTarget && itemsRef.value?.contains(nextTarget)) return;
  queueMicrotask(() => {
    if (typeof document === "undefined") return;
    const active = document.activeElement;
    if (!active || !itemsRef.value?.contains(active)) {
      focusedRowKey.value = null;
    }
  });
}

function restoreInitialScroll(): void {
  if (!viewportEl) return;
  if (isWindowed.value && props.scrollKey && anchorMemory.hasStored.value && anchorMemory.state.value) {
    const saved = anchorMemory.state.value;
    if (!saved.below) {
      scrollToEnd(false);
    } else {
      below.value = true;
      restoreAnchor({ rowKey: saved.rowKey, index: saved.index, offsetInRow: saved.offsetInRow }, 4);
    }
    return;
  }
  if (scrollArea.value?.restored) {
    programmaticScrollTop = null;
    onViewportScroll();
  } else {
    scrollToEnd(false);
  }
}

onMounted(() => {
  void nextTick(() => {
    const view = scrollArea.value?.view ?? null;
    viewportEl = view;
    if (view) {
      if (view.clientHeight > 0) viewportHeightRef.value = view.clientHeight;
      view.addEventListener("scroll", onViewportScroll, { passive: true });
      contentEl = view.firstElementChild;
      if (typeof window !== "undefined" && "ResizeObserver" in window) {
        lastHeight = view.scrollHeight;
        resizeObserver = new ResizeObserver((entries) => {
          let viewportResized = false;
          let contentResized = false;
          const affectedRowKeys = new Set<string>();
          const entryHeights = new Map<Element, number>();

          for (const entry of entries) {
            const rectH = entry.contentRect?.height ?? 0;
            if (rectH > 0) entryHeights.set(entry.target, rectH);
            if (entry.target === view) {
              viewportResized = true;
              const nextH = view.clientHeight > 0 ? view.clientHeight : rectH;
              if (nextH > 0) viewportHeightRef.value = nextH;
              continue;
            }
            if (entry.target === contentEl) {
              contentResized = true;
              continue;
            }
            const rk = elementToRowKey.get(entry.target);
            if (rk) affectedRowKeys.add(rk);
          }

          if (viewportResized && view.clientHeight > 0) {
            viewportHeightRef.value = view.clientHeight;
          }
          if (affectedRowKeys.size > 0) {
            measureVisibleRows(affectedRowKeys, entryHeights);
          } else if (contentResized && isWindowed.value) {
            measureVisibleRows(undefined, entryHeights);
          }
          if (contentResized || viewportResized) {
            const atLatest = lastHeight - view.scrollTop - view.clientHeight <= 40;
            lastHeight = view.scrollHeight;
            if (atLatest && !below.value && !restoringAnchor) scrollToEnd(false);
          }
        });
        observeElement(view);
        if (contentEl) observeElement(contentEl);
        if (carriedDayRef.value) observeElement(carriedDayRef.value);
        for (const parts of rowElements.values()) {
          if (parts.day) observeElement(parts.day);
          if (parts.unread) observeElement(parts.unread);
          if (parts.slot) observeElement(parts.slot);
        }
      }
      syncMountedRowHeights();
      restoreInitialScroll();
      if (isWindowed.value && !restoringAnchor) {
        void nextTick(() => measureVisibleRows());
      }
    }
  });
});

onBeforeUnmount(() => {
  saveAnchorMemory();
  resizeObserver?.disconnect();
  resizeObserver = null;
  observedElements.clear();
  rowElements.clear();
  rowRefCallbacks.clear();
  viewportEl?.removeEventListener("scroll", onViewportScroll);
  viewportEl = null;
  contentEl = null;
});

watch(
  () => props.height,
  () => {
    void nextTick(() => {
      if (!viewportEl) return;
      viewportHeightRef.value = viewportEl.clientHeight > 0 ? viewportEl.clientHeight : null;
      if (isWindowed.value) measureVisibleRows();
    });
  },
);

watch(
  () => props.scrollKey,
  (nextKey, prevKey) => {
    if (nextKey === prevKey || !viewportEl || !isWindowed.value) return;
    anchorMemory.read();
    restoreInitialScroll();
  },
);

watch(
  [() => windowState.value.start, () => windowState.value.end, isWindowed],
  () => {
    if (isWindowed.value && !restoringAnchor) void nextTick(() => measureVisibleRows());
  },
  { flush: "post" },
);

let previousRowKeys: string[] = rows.value.map(r => r.rowKey);
let previousItems = new WeakSet<J3MessageItem>(rows.value.map(r => r.item));
let wasWindowed = isWindowed.value;

watch(
  rows,
  (nextRows) => {
    const prevKeys = previousRowKeys;
    const prevKeySet = new Set(prevKeys);

    // a4.5: if the focused row's backing message is removed, move focus deterministically before unmount.
    if (focusedRowKey.value && !nextRows.some(r => r.rowKey === focusedRowKey.value)) {
      const focusedSlot = rowElements.get(focusedRowKey.value)?.slot;
      const active = typeof document !== "undefined" ? document.activeElement : null;
      const hadFocus = Boolean(active && focusedSlot && focusedSlot.contains(active));
      focusedRowKey.value = null;
      if (hadFocus) {
        focusAfterLatestDisappears();
        void nextTick(() => {
          if (typeof document !== "undefined" && document.activeElement === document.body) {
            focusAfterLatestDisappears();
          }
        });
      }
    }

    // a4.4: detect all newly appended tail messages across both array replacement and in-place mutations.
    const appended: MessageRow[] = [];
    if (prevKeys.length > 0 && nextRows.length > 0) {
      const nextIndexByKey = new Map<string, number>();
      for (let i = 0; i < nextRows.length; i += 1) {
        nextIndexByKey.set(nextRows[i].rowKey, i);
      }
      let lastAnchorIdx = -1;
      for (let i = prevKeys.length - 1; i >= 0; i -= 1) {
        const idx = nextIndexByKey.get(prevKeys[i]);
        if (idx !== undefined) {
          lastAnchorIdx = idx;
          break;
        }
      }
      if (lastAnchorIdx >= 0 && lastAnchorIdx < nextRows.length - 1) {
        for (let i = lastAnchorIdx + 1; i < nextRows.length; i += 1) {
          const row = nextRows[i];
          if (!prevKeySet.has(row.rowKey) && !previousItems.has(row.item)) {
            appended.push(row);
          }
        }
      }
    }

    const nowWindowed = nextRows.length > MESSAGE_WINDOW_THRESHOLD;
    if (appended.length > 0 && nowWindowed) {
      const spoken = appended
        .map(r => [r.item.sender, r.item.text].filter(Boolean).join(": "))
        .filter(Boolean)
        .join(". ");
      if (spoken) {
        if (!wasWindowed) {
          void nextTick(() => {
            latestAnnouncement.value = spoken;
          });
        } else if (spoken === latestAnnouncement.value) {
          latestAnnouncement.value = "";
          void nextTick(() => {
            latestAnnouncement.value = spoken;
          });
        } else {
          latestAnnouncement.value = spoken;
        }
      }
    }

    const lengthChanged = nextRows.length !== prevKeys.length;
    const thresholdCrossed = nowWindowed !== wasWindowed;
    previousRowKeys = nextRows.map(r => r.rowKey);
    previousItems = new WeakSet<J3MessageItem>(nextRows.map(r => r.item));
    wasWindowed = nowWindowed;

    // a4.1: preserve viewport anchor across prepends, insertions, deletions, and <=200 <-> >200 transitions while scrolled up.
    if (below.value && currentAnchor) {
      if (lengthChanged || thresholdCrossed || nextRows.some((r, i) => r.rowKey !== prevKeys[i])) {
        restoreAnchor(currentAnchor, 2);
      }
    } else if (!below.value && lengthChanged) {
      void nextTick(() => scrollToEnd(false));
    }
  },
  { flush: "sync" },
);

const unreadDividerText = computed(() => unreadText(props.unreadCount, config.value.locale));
const showJumpButton = computed(() => below.value || (props.unreadCount ?? 0) > 0);
const latestAriaLabel = computed(() =>
  "Jump to latest" + ((props.unreadCount ?? 0) > 0 ? ` · ${unreadDividerText.value}` : ""),
);

watch(
  showJumpButton,
  (visible, wasVisible) => {
    if (!wasVisible || visible) return;
    const btn = latestBtn.value;
    const wasFocused =
      restoreFocusFromLatest || Boolean(btn && typeof document !== "undefined" && document.activeElement === btn);
    restoreFocusFromLatest = false;
    if (!wasFocused) return;
    void nextTick(() => focusAfterLatestDisappears());
  },
  { flush: "sync" },
);

function isSelected(id: J3MessageId): boolean {
  return (props.selected ?? []).includes(id);
}

function toggleSelect(id: J3MessageId, checked: boolean): void {
  const current = props.selected ?? [];
  const next = checked
    ? [...current.filter(v => v !== id), id]
    : current.filter(v => v !== id);
  emit("update:selected", next);
}

function bubblePropsOf(item: J3MessageItem, position: J3MessagePosition) {
  return {
    text: item.text,
    own: item.own,
    sender: item.sender,
    senderNote: item.senderNote,
    senderColor: item.senderColor,
    time: item.time,
    state: item.state,
    image: item.image,
    images: item.images,
    media: item.media,
    alt: item.alt,
    translation: item.translation,
    lang: item.lang,
    position,
    group: item.group,
    reply: item.reply,
    quote: item.quote,
    reactions: item.reactions,
    file: item.file,
    size: item.size,
    error: item.error,
    link: item.link,
    forward: item.forward,
    system: item.system,
  };
}
</script>

<template>
  <div
    :class="['j3-message-list', { 'j3-message-list--windowed': isWindowed }]"
    data-j3-cmp="J3MessageList"
    :data-j3-selectable="String(selectable)"
  >
    <J3ScrollArea
      ref="scrollArea"
      class="j3-message-list-thread"
      :label="label || 'Messages'"
      :scroll-key="isWindowed ? undefined : scrollKey"
      :selectable="selectable"
      :style="{ '--_j3-thread-limit': `${height}px` }"
    >
      <J3Skeleton v-if="loading" :lines="3" avatar />
      <J3Button
        v-else-if="hasMore"
        class="j3-message-list-older"
        variant="secondary"
        @click="emit('older')"
      >
        Load earlier
      </J3Button>

      <div
        ref="logRef"
        class="j3-message-list-log"
        role="log"
        aria-live="polite"
        :aria-label="label || 'Conversation'"
        tabindex="-1"
      >
        <div v-if="isWindowed" class="j3-message-list-sr" aria-live="polite" aria-atomic="true">
          {{ latestAnnouncement }}
        </div>

        <div v-if="!(messages?.length) && !loading" class="j3-message-list-empty">
          <slot name="empty">No messages</slot>
        </div>

        <div
          ref="itemsRef"
          class="j3-message-list-items"
          role="list"
          :aria-live="isWindowed ? 'off' : undefined"
          @focusout="onItemsFocusOut"
        >
          <div
            v-if="isWindowed"
            class="j3-message-list-spacer"
            aria-hidden="true"
            :style="{ height: `${Math.max(0, windowState.topSpacer - (carriedDay ? carriedHeightRef : 0))}px` }"
          />
          <div v-if="carriedDay" ref="carriedDayRef" class="j3-message-list-day j3-message-list-day--carried">
            <span>{{ carriedDay }}</span>
          </div>
          <template v-for="row in renderedRows" :key="row.rowKey">
            <div
              v-if="row.showDay && !isRowPinned(row)"
              :ref="rowPartRef(row.rowKey, 'day')"
              class="j3-message-list-day"
              v-bind="isWindowed ? { 'data-j3-row-day': row.index } : undefined"
            >
              <span>{{ row.item.day }}</span>
            </div>
            <div
              v-if="row.showUnread && !isRowPinned(row)"
              :ref="rowPartRef(row.rowKey, 'unread')"
              class="j3-message-list-day j3-message-list-day--unread"
              v-bind="isWindowed ? { 'data-j3-row-unread': row.index } : undefined"
            >
              <span>{{ unreadDividerText }}</span>
            </div>
            <div
              :ref="rowPartRef(row.rowKey, 'slot')"
              :class="[
                'j3-message-list-slot',
                {
                  'j3-message-list-slot--can-select': selection,
                  'j3-message-list-slot--grouped': row.grouped,
                  'j3-message-list-slot--pinned': isRowPinned(row),
                },
              ]"
              :style="isRowPinned(row) ? { top: `${rowOffsets[row.index] ?? 0}px` } : undefined"
              role="listitem"
              :aria-setsize="isWindowed ? rows.length : undefined"
              :aria-posinset="isWindowed ? row.index + 1 : undefined"
              v-bind="isWindowed ? { 'data-j3-row-index': row.index } : undefined"
              @focusin="onRowFocusIn(row.rowKey)"
            >
              <J3Checkbox
                v-if="selection"
                :model-value="isSelected(row.selectionId)"
                @update:model-value="toggleSelect(row.selectionId, $event)"
              >
                <em class="j3-message-list-sr">Select message {{ row.index + 1 }}</em>
              </J3Checkbox>
              <slot name="message" :message="row.item" :position="row.position">
                <J3MessageBubble
                  v-bind="bubblePropsOf(row.item, row.position)"
                  :selectable="selectable"
                  @retry="emit('retry', row.item)"
                  @zoom="emit('zoom', row.item, $event)"
                  @react="emit('react', row.item, $event)"
                  @forward="emit('forward', row.item)"
                  @quote="emit('quote', row.item, $event)"
                />
              </slot>
            </div>
          </template>
          <div
            v-if="isWindowed"
            class="j3-message-list-spacer"
            aria-hidden="true"
            :style="{ height: `${windowState.bottomSpacer}px` }"
          />
        </div>

        <div v-if="typing" class="j3-message-list-typing">
          <span class="j3-message-list-typing-dots" aria-hidden="true"><i /><i /><i /></span>
          <span class="j3-message-list-typing-name">{{ typing }} is typing</span>
        </div>
      </div>
    </J3ScrollArea>

    <div v-if="showJumpButton" class="j3-message-list-latest-wrap">
      <button
        ref="latestBtn"
        type="button"
        class="j3-message-list-latest"
        :aria-label="latestAriaLabel"
        @click="scrollToEnd(true)"
      >
        <svg
          width="14"
          height="14"
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.35"
          stroke-linejoin="round"
          stroke-linecap="round"
        >
          <path d="M4.5 6.2L8 9.8l3.5-3.6" />
        </svg>
      </button>
      <span v-if="(unreadCount ?? 0) > 0" class="j3-message-list-latest-count" aria-hidden="true">{{ unreadCount }}</span>
    </div>
  </div>
</template>
