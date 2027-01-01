<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  toRaw,
  useSlots,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { selectionKey, useSelectable } from "../config";
import {
  messageListDefaults,
  type J3MessageId,
  type J3MessageItem,
  type J3MessageListEvents,
  type J3MessageListProps,
  type J3MessageListSlots,
  type J3MessagePosition,
} from "../metadata/chat-messages";
import { useMessageAnchorMemory, type MessageScrollAnchor } from "../primitives/memory";
import { numberText } from "../primitives/number";
import { useAreaKey } from "../primitives/scroll-keys";
import {
  MESSAGE_DAY_ESTIMATE,
  MESSAGE_GROUP_GAP_DELTA,
  MESSAGE_LIST_ITEM_KEY,
  MESSAGE_LIST_ZOOM_BRIDGE,
  MESSAGE_MEDIA_SENDER_GAP,
  MESSAGE_MEDIA_SENDER_PADDING_TOP,
  MESSAGE_ROW_ESTIMATE,
  MESSAGE_SENDER_HEADER_ESTIMATE,
  MESSAGE_UNREAD_ESTIMATE,
  MESSAGE_WINDOW_THRESHOLD,
  buildMessageRowKeys,
  buildRowOffsets,
  computeMessageWindow,
  createZoomListenerTracker,
  findFirstRowEndingAfter,
  isMatchableRowKey,
  unreadText,
} from "../primitives/messages";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3MessageBubble from "./J3MessageBubble.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Skeleton from "./J3Skeleton.vue";
import { useMultiSelect } from "../primitives/multi-select";
import J3SelectionBar from "../primitives/J3SelectionBar.vue";

export type {
  J3MessageId,
  J3MessageItem,
  J3MessageListEvents,
  J3MessageListProps,
  J3MessageListSlots,
} from "../metadata/chat-messages";

const props = withDefaults(defineProps<J3MessageListProps>(), messageListDefaults);
const emit = defineEmits<J3MessageListEvents>();
defineSlots<J3MessageListSlots>();
const slots = useSlots();
const hasCustomMessageSlot = () => Boolean(slots.message);
const instance = getCurrentInstance();
const zoomTracker = createZoomListenerTracker();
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

interface MeasuredRow {
  total: number;
  slot: number;
  day: number;
  unread: number;
  showDay: boolean;
  showUnread: boolean;
  grouped: boolean;
  hasSenderHeader: boolean;
  /** Measured sender-header contribution (header + card gap); 0 = confirmed absent, null = never measured ungrouped (a12.3, a12.4, a14.2). */
  senderHeader: number | null;
  hasBuiltInBubble: boolean;
  hasMediaCardGap: boolean;
  isMediaOnlyCard: boolean;
}
const MESSAGE_BASE_SLOT_ESTIMATE =
  MESSAGE_ROW_ESTIMATE - MESSAGE_GROUP_GAP_DELTA - MESSAGE_SENDER_HEADER_ESTIMATE;
const measuredHeights = new Map<string, MeasuredRow>();
const dirtyRowKeys = new Set<string>();
let lastMeasuredDayHeight = MESSAGE_DAY_ESTIMATE;
let lastMeasuredUnreadHeight = MESSAGE_UNREAD_ESTIMATE;
let lastMeasuredSenderHeaderHeight = MESSAGE_SENDER_HEADER_ESTIMATE;
let lastMeasuredMediaOnlySenderHeaderHeight: number | null = null;
let pendingChromeAnchor: { rowKey: string; oldTop: number } | null = null;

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
let restoreEpoch = 0;
let restoreSeq = 0;
let programmaticScrollTop: number | null = null;
let pendingSavedAnchor: { key: string; anchor: MessageScrollAnchor } | null = null;
let savingAnchorMemory = false;
let handlingKeyChange = false;
let lastSeenRawScrollKey = props.scrollKey ?? "";
let keyChangedThisTurn = false;
let rowsChangedThisTurn = false;
let rowsChangedSeq = 0;
let pendingKeyReleaseScrollToEnd = false;

const rawScrollKey = () => props.scrollKey ?? "";

function invalidatePendingScroll(): number {
  restoreEpoch += 1;
  restoreSeq += 1;
  restoringAnchor = false;
  pendingChromeAnchor = null;
  pendingSavedAnchor = null;
  return restoreEpoch;
}

function reconcileScrollKeyChange(): boolean {
  const nextRaw = rawScrollKey();
  if (nextRaw === lastSeenRawScrollKey) return false;
  lastSeenRawScrollKey = nextRaw;
  const hadPending = pendingSavedAnchor !== null;
  const epoch = invalidatePendingScroll();
  keyChangedThisTurn = true;
  if (hadPending || rowsChangedThisTurn) {
    pendingKeyReleaseScrollToEnd = true;
    below.value = false;
    currentAnchor = null;
  } else if (nextRaw) {
    currentAnchor = null;
  }
  void nextTick(() => {
    if (epoch !== restoreEpoch || rawScrollKey() !== nextRaw) return;
    keyChangedThisTurn = false;
    const shouldScrollToEnd = pendingKeyReleaseScrollToEnd;
    pendingKeyReleaseScrollToEnd = false;
    if (!activeScrollKey()) {
      pendingSavedAnchor = null;
      handlingKeyChange = true;
      try {
        anchorMemory.read();
      } finally {
        handlingKeyChange = false;
      }
      if (shouldScrollToEnd && viewportEl && rows.value.length > 0 && !below.value && !restoringAnchor) {
        scrollToEnd(false);
      }
    }
  });
  return true;
}

// Focused internal row key kept pinned in the rendered set while scrolling a windowed thread (a4.5).
const focusedRowKey = ref<string | null>(null);

// Polite announcement text for newly appended tail messages while windowed (a2.4, a4.4, a6.5, a8.1).
const latestAnnouncement = ref("");
let announcementSeq = 0;

// Register anchor save before useAreaKey/useMessageAnchorMemory unmount hooks release the key (a6.4).
onBeforeUnmount(() => {
  saveAnchorMemory();
});

const activeScrollKey = useAreaKey(
  () => props.scrollKey ?? "",
  () => {
    reconcileScrollKeyChange();
    invalidatePendingScroll();
    keyChangedThisTurn = false;
    pendingKeyReleaseScrollToEnd = false;
    currentAnchor = null;
    handlingKeyChange = true;
    try {
      anchorMemory.read();
    } finally {
      handlingKeyChange = false;
    }
    if (viewportEl) restoreInitialScroll(true);
  },
);

// a12.2, a14.1: reconcile scrollKey changes/removals immediately before any row restore runs.
watch(
  rawScrollKey,
  () => {
    reconcileScrollKeyChange();
  },
  { flush: "sync" },
);

const anchorMemory = useMessageAnchorMemory(
  activeScrollKey,
  () =>
    !pendingSavedAnchor && currentAnchor && viewportEl?.isConnected
      ? {
          rowKey: currentAnchor.rowKey,
          index: currentAnchor.index,
          offsetInRow: currentAnchor.offsetInRow,
          below: below.value,
          top: viewportEl.scrollTop,
        }
      : undefined,
);

watch(
  anchorMemory.state,
  () => {
    if (savingAnchorMemory || handlingKeyChange || !viewportEl) return;
    restoreInitialScroll();
  },
  { flush: "sync" },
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
      (props.unread == null || b.id !== props.unread),
  );
}

interface MessageRow {
  item: J3MessageItem;
  rowKey: string;
  selectionId: J3MessageId;
  index: number;
  position: J3MessagePosition;
  grouped: boolean;
  hasSenderHeader: boolean;
  hasMedia: boolean;
  isMediaOnly: boolean;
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
    const hasMedia = Boolean(item.images?.length || item.media?.length || item.image);
    return {
      item,
      rowKey: rowKeys[index],
      selectionId: item.id ?? index,
      index,
      position,
      grouped: prev,
      hasSenderHeader: Boolean(!item.system && !item.own && item.sender && !prev),
      hasMedia,
      isMediaOnly: Boolean(hasMedia && !item.text),
      showDay,
      showUnread: item.id != null && item.id === props.unread,
      activeDay: currentDay,
    };
  });
});

// Analyst A57: windowing activates strictly above 200 messages; <= 200 renders every row natively.
const isWindowed = computed(() => rows.value.length > MESSAGE_WINDOW_THRESHOLD);

const rowByKeyMap = computed(() => {
  const map = new Map<string, MessageRow>();
  const list = rows.value;
  for (let i = 0; i < list.length; i += 1) {
    map.set(list[i].rowKey, list[i]);
  }
  return map;
});

const effectiveViewportHeight = computed(() => {
  const measured = viewportHeightRef.value;
  if (measured && measured > 0) return measured;
  return props.height && props.height > 0 ? props.height : 360;
});

function senderHeaderHeightEstimate(
  isMediaOnly: boolean,
  plainEstimate = lastMeasuredSenderHeaderHeight,
  mediaOnlyEstimate = lastMeasuredMediaOnlySenderHeaderHeight,
): number {
  if (!isMediaOnly) return plainEstimate;
  return mediaOnlyEstimate ?? plainEstimate + MESSAGE_MEDIA_SENDER_PADDING_TOP;
}

function defaultSenderContribution(
  row: MessageRow,
  plainEstimate = lastMeasuredSenderHeaderHeight,
  mediaOnlyEstimate = lastMeasuredMediaOnlySenderHeaderHeight,
): number {
  // a14.2: never extrapolate a built-in header onto never-mounted custom #message slot rows.
  if (!row.hasSenderHeader || hasCustomMessageSlot()) return 0;
  return (
    senderHeaderHeightEstimate(row.isMediaOnly, plainEstimate, mediaOnlyEstimate) +
    (row.hasMedia ? MESSAGE_MEDIA_SENDER_GAP : 0)
  );
}

function resolveCachedSenderContribution(cached: MeasuredRow): number {
  if (cached.senderHeader !== null) return cached.senderHeader;
  // a14.2: classify cached rows per row (built-in J3MessageBubble vs headerless custom element).
  if (!cached.hasBuiltInBubble) return 0;
  return (
    senderHeaderHeightEstimate(cached.isMediaOnlyCard) +
    (cached.hasMediaCardGap ? MESSAGE_MEDIA_SENDER_GAP : 0)
  );
}

function estimateSlotHeight(
  row: MessageRow,
  plainEstimate = lastMeasuredSenderHeaderHeight,
  mediaOnlyEstimate = lastMeasuredMediaOnlySenderHeaderHeight,
): number {
  return (
    MESSAGE_BASE_SLOT_ESTIMATE +
    (!row.grouped ? MESSAGE_GROUP_GAP_DELTA : 0) +
    defaultSenderContribution(row, plainEstimate, mediaOnlyEstimate)
  );
}

function estimatedRowHeight(row: MessageRow): number {
  return (
    estimateSlotHeight(row) +
    (row.showDay ? lastMeasuredDayHeight : 0) +
    (row.showUnread ? lastMeasuredUnreadHeight : 0)
  );
}

function hasStaleChrome(row: MessageRow, entry: MeasuredRow): boolean {
  return (
    entry.showDay !== row.showDay ||
    entry.showUnread !== row.showUnread ||
    entry.grouped !== row.grouped ||
    entry.hasSenderHeader !== row.hasSenderHeader
  );
}

function computePrefixOffsets(list: readonly MessageRow[]): Float64Array {
  const heights = new Array<number>(list.length);
  for (let i = 0; i < list.length; i += 1) {
    const row = list[i];
    heights[i] = measuredHeights.get(row.rowKey)?.total ?? estimatedRowHeight(row);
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
    if (part === "slot") {
      refreshRowPresentation(rowKey, prevEl, true);
    }
    unobserveElement(prevEl);
    elementToRowKey.delete(prevEl);
    if (existing) {
      delete existing[part];
      if (!existing.day && !existing.unread && !existing.slot) {
        rowElements.delete(rowKey);
      }
    }
    if (part === "day" || part === "unread") {
      dirtyRowKeys.add(rowKey);
    }
  }
  if (htmlEl) {
    const entry = rowElements.get(rowKey) ?? {};
    entry[part] = htmlEl;
    rowElements.set(rowKey, entry);
    elementToRowKey.set(htmlEl, rowKey);
    observeElement(htmlEl);
    if ((part === "day" || part === "unread") && prevEl !== htmlEl) {
      dirtyRowKeys.add(rowKey);
    } else if (part === "slot") {
      refreshRowPresentation(rowKey, htmlEl, false);
    }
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
  if (Math.abs(viewportEl.scrollTop - prevTop) >= 0.5) {
    programmaticScrollTop = viewportEl.scrollTop;
  }
  scrollTopRef.value = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
}

interface SlotPresentation {
  hasBuiltInBubble: boolean;
  hasMediaCardGap: boolean;
  isMediaOnlyCard: boolean;
  senderEl: HTMLElement | null;
  cardEl: HTMLElement | null;
}

function inspectSlotPresentation(
  slotEl: HTMLElement | undefined,
  fallbackHasMedia: boolean,
  fallbackIsMediaOnly: boolean,
): SlotPresentation {
  const customSlot = hasCustomMessageSlot();
  const bubbleEl = slotEl?.querySelector<HTMLElement>('[data-j3-cmp="J3MessageBubble"]') ?? null;
  const senderEl = slotEl?.querySelector<HTMLElement>(".j3-message-bubble-sender") ?? null;
  const hasBuiltInBubble = !customSlot || Boolean(bubbleEl) || Boolean(senderEl);
  const cardEl =
    senderEl?.parentElement ?? bubbleEl?.querySelector<HTMLElement>(".j3-message-bubble-card") ?? null;
  const isSquareCard = Boolean(cardEl?.classList.contains("j3-message-bubble-card--square"));
  const isMediaCard = Boolean(cardEl?.classList.contains("j3-message-bubble-card--media"));
  const hasMediaCardGap = hasBuiltInBubble && (cardEl ? isSquareCard : fallbackHasMedia);
  const isMediaOnlyCard = hasBuiltInBubble && (cardEl ? isMediaCard : fallbackIsMediaOnly);
  return { hasBuiltInBubble, hasMediaCardGap, isMediaOnlyCard, senderEl, cardEl };
}

// a18.3, a20.1: refresh cached bubble/card presentation on slot ref updates and before eviction even when messages, unread, and box size are unchanged.
function refreshRowPresentation(rowKey: string, slotEl: HTMLElement, beforeUpdate: boolean): void {
  const cached = measuredHeights.get(rowKey);
  if (!cached) return;
  const row = beforeUpdate ? undefined : rowByKeyMap.value.get(rowKey);
  if (!beforeUpdate && (!row || hasStaleChrome(row, cached))) return;
  const { hasBuiltInBubble, hasMediaCardGap, isMediaOnlyCard, senderEl, cardEl } = inspectSlotPresentation(
    slotEl,
    beforeUpdate ? cached.hasMediaCardGap : row!.hasMedia,
    beforeUpdate ? cached.isMediaOnlyCard : row!.isMediaOnly,
  );
  const presentationChanged =
    cached.hasBuiltInBubble !== hasBuiltInBubble ||
    cached.hasMediaCardGap !== hasMediaCardGap ||
    cached.isMediaOnlyCard !== isMediaOnlyCard;
  const domHasSenderHeader = beforeUpdate ? cached.hasSenderHeader : row!.hasSenderHeader;
  let nextSenderHeader: number | null;
  if (domHasSenderHeader) {
    if (senderEl) {
      if (!presentationChanged && cached.senderHeader != null && cached.senderHeader > 0) {
        nextSenderHeader = cached.senderHeader;
      } else {
        const senderElHeight = outerHeight(senderEl);
        if (senderElHeight > 0) {
          const rawRowGap = cardEl ? parseFloat(getComputedStyle(cardEl).rowGap) : NaN;
          const measuredCardGap = Number.isFinite(rawRowGap)
            ? rawRowGap
            : hasMediaCardGap
              ? MESSAGE_MEDIA_SENDER_GAP
              : 0;
          nextSenderHeader = senderElHeight + measuredCardGap;
        } else {
          nextSenderHeader = null;
        }
      }
    } else {
      nextSenderHeader = 0;
    }
  } else if (!hasBuiltInBubble) {
    nextSenderHeader = 0;
  } else {
    nextSenderHeader = presentationChanged ? null : cached.senderHeader;
  }
  if (presentationChanged || cached.senderHeader !== nextSenderHeader) {
    measuredHeights.set(rowKey, {
      ...cached,
      senderHeader: nextSenderHeader,
      hasBuiltInBubble,
      hasMediaCardGap,
      isMediaOnlyCard,
    });
  }
}

function syncMountedRowPresentations(beforeUpdate: boolean): void {
  if (!rowElements.size || !measuredHeights.size) return;
  for (const [rowKey, parts] of rowElements) {
    if (parts.slot) refreshRowPresentation(rowKey, parts.slot, beforeUpdate);
  }
}

function syncMountedRowHeights(targetKeys?: Iterable<string>, entryHeights?: Map<Element, number>): boolean {
  if (carriedDayRef.value) {
    const ch = outerHeight(carriedDayRef.value, entryHeights?.get(carriedDayRef.value) ?? 0);
    if (ch > 0 && Math.abs(ch - carriedHeightRef.value) >= 0.5) carriedHeightRef.value = ch;
  }
  const list = rows.value;
  const prevDayEstimate = lastMeasuredDayHeight;
  const prevUnreadEstimate = lastMeasuredUnreadHeight;
  const prevSenderHeaderEstimate = lastMeasuredSenderHeaderHeight;
  const prevMediaOnlySenderHeaderEstimate = lastMeasuredMediaOnlySenderHeaderHeight;
  const rowByKey = new Map<string, MessageRow>();
  const keySet = new Set<string>(targetKeys ?? rowElements.keys());
  for (const rk of dirtyRowKeys) keySet.add(rk);
  for (let i = 0; i < list.length; i += 1) {
    const row = list[i];
    rowByKey.set(row.rowKey, row);
    const cached = measuredHeights.get(row.rowKey);
    if (cached && hasStaleChrome(row, cached)) {
      keySet.add(row.rowKey);
    }
  }
  let changed = false;
  for (const rowKey of keySet) {
    const row = rowByKey.get(rowKey);
    dirtyRowKeys.delete(rowKey);
    if (!row) continue;
    const cached = measuredHeights.get(rowKey);
    const parts = !isRowPinned(row) ? rowElements.get(rowKey) : undefined;
    if (parts) {
      const dayMeasured = row.showDay && parts.day ? outerHeight(parts.day, entryHeights?.get(parts.day) ?? 0) : 0;
      const unreadMeasured =
        row.showUnread && parts.unread ? outerHeight(parts.unread, entryHeights?.get(parts.unread) ?? 0) : 0;
      const slotMeasured = parts.slot ? outerHeight(parts.slot, entryHeights?.get(parts.slot) ?? 0) : 0;
      const { hasBuiltInBubble, hasMediaCardGap, isMediaOnlyCard, senderEl, cardEl } = inspectSlotPresentation(
        parts.slot,
        row.hasMedia,
        row.isMediaOnly,
      );
      let senderElHeight = 0;
      let measuredCardGap = 0;
      if (row.hasSenderHeader && senderEl) {
        senderElHeight = outerHeight(senderEl);
        const rawRowGap = cardEl ? parseFloat(getComputedStyle(cardEl).rowGap) : NaN;
        measuredCardGap = Number.isFinite(rawRowGap)
          ? rawRowGap
          : hasMediaCardGap
            ? MESSAGE_MEDIA_SENDER_GAP
            : 0;
      }
      if (dayMeasured > 0 && Math.abs(dayMeasured - lastMeasuredDayHeight) >= 0.5) {
        lastMeasuredDayHeight = dayMeasured;
        changed = true;
      }
      if (unreadMeasured > 0 && Math.abs(unreadMeasured - lastMeasuredUnreadHeight) >= 0.5) {
        lastMeasuredUnreadHeight = unreadMeasured;
        changed = true;
      }
      if (senderElHeight > 0 && hasBuiltInBubble) {
        if (isMediaOnlyCard) {
          const prevMediaEff = senderHeaderHeightEstimate(true);
          if (Math.abs(senderElHeight - prevMediaEff) >= 0.5) {
            lastMeasuredMediaOnlySenderHeaderHeight = senderElHeight;
            changed = true;
          } else if (lastMeasuredMediaOnlySenderHeaderHeight === null) {
            lastMeasuredMediaOnlySenderHeaderHeight = senderElHeight;
          }
        } else if (Math.abs(senderElHeight - lastMeasuredSenderHeaderHeight) >= 0.5) {
          lastMeasuredSenderHeaderHeight = senderElHeight;
          changed = true;
        }
      }
      if (!(slotMeasured > 0 || dayMeasured > 0 || unreadMeasured > 0)) {
        if (cached && hasStaleChrome(row, cached)) {
          measuredHeights.delete(rowKey);
          changed = true;
        }
        continue;
      }
      const presentationChanged = Boolean(
        cached &&
          (cached.hasBuiltInBubble !== hasBuiltInBubble ||
            cached.hasMediaCardGap !== hasMediaCardGap ||
            cached.isMediaOnlyCard !== isMediaOnlyCard),
      );
      let senderHeaderH: number | null;
      if (row.hasSenderHeader && parts.slot) {
        if (senderEl) {
          if (senderElHeight > 0) {
            senderHeaderH = senderElHeight + measuredCardGap;
          } else {
            senderHeaderH =
              !presentationChanged && cached?.senderHeader != null && cached.senderHeader > 0
                ? cached.senderHeader
                : null;
          }
        } else {
          // a12.3: measured while ungrouped and confirmed absent (distinct from null = unmeasured).
          senderHeaderH = 0;
        }
      } else if (!hasBuiltInBubble) {
        senderHeaderH = 0;
      } else {
        // a16.2: invalidate stale cached senderHeader when a mounted grouped row changes bubble/card presentation.
        senderHeaderH = presentationChanged ? null : cached?.senderHeader ?? null;
      }
      const effectiveSenderHeader = cached
        ? presentationChanged && row.hasSenderHeader
          ? senderHeaderH ??
            resolveCachedSenderContribution({
              ...cached,
              senderHeader: null,
              hasBuiltInBubble,
              hasMediaCardGap,
              isMediaOnlyCard,
            })
          : resolveCachedSenderContribution(cached)
        : senderHeaderH ?? defaultSenderContribution(row);
      const fallbackSlot =
        cached?.slot && cached.slot > 0
          ? Math.max(
              1,
              cached.slot +
                (cached.grouped === row.grouped ? 0 : row.grouped ? -MESSAGE_GROUP_GAP_DELTA : MESSAGE_GROUP_GAP_DELTA) +
                (cached.hasSenderHeader === row.hasSenderHeader
                  ? 0
                  : row.hasSenderHeader
                    ? effectiveSenderHeader
                    : -effectiveSenderHeader),
            )
          : estimateSlotHeight(row);
      const slotH = slotMeasured > 0 ? slotMeasured : fallbackSlot;
      const dayH = row.showDay
        ? dayMeasured > 0
          ? dayMeasured
          : cached?.showDay && cached.day > 0
            ? cached.day
            : lastMeasuredDayHeight
        : 0;
      const unreadH = row.showUnread
        ? unreadMeasured > 0
          ? unreadMeasured
          : cached?.showUnread && cached.unread > 0
            ? cached.unread
            : lastMeasuredUnreadHeight
        : 0;
      const sum = dayH + unreadH + slotH;
      if (!(sum > 0)) continue;
      const prev =
        cached?.total ??
        (estimateSlotHeight(row, prevSenderHeaderEstimate, prevMediaOnlySenderHeaderEstimate) +
          (row.showDay ? prevDayEstimate : 0) +
          (row.showUnread ? prevUnreadEstimate : 0));
      const chromeStale = Boolean(cached && hasStaleChrome(row, cached));
      if (Math.abs(sum - prev) < 0.5) {
        if (chromeStale || (!cached && sum === prev)) {
          measuredHeights.set(rowKey, {
            total: sum,
            slot: slotH,
            day: dayH,
            unread: unreadH,
            showDay: row.showDay,
            showUnread: row.showUnread,
            grouped: row.grouped,
            hasSenderHeader: row.hasSenderHeader,
            senderHeader: senderHeaderH,
            hasBuiltInBubble,
            hasMediaCardGap,
            isMediaOnlyCard,
          });
          if (sum !== prev) changed = true;
        } else if (
          !cached ||
          cached.slot !== slotH ||
          cached.day !== dayH ||
          cached.unread !== unreadH ||
          cached.senderHeader !== senderHeaderH ||
          cached.hasBuiltInBubble !== hasBuiltInBubble ||
          cached.hasMediaCardGap !== hasMediaCardGap ||
          cached.isMediaOnlyCard !== isMediaOnlyCard
        ) {
          // a10.5: refresh stored part heights even when opposing deltas cancel within the 0.5 px total threshold.
          measuredHeights.set(rowKey, {
            total: cached ? cached.total : prev,
            slot: slotH,
            day: dayH,
            unread: unreadH,
            showDay: row.showDay,
            showUnread: row.showUnread,
            grouped: row.grouped,
            hasSenderHeader: row.hasSenderHeader,
            senderHeader: senderHeaderH,
            hasBuiltInBubble,
            hasMediaCardGap,
            isMediaOnlyCard,
          });
        }
        continue;
      }
      measuredHeights.set(rowKey, {
        total: sum,
        slot: slotH,
        day: dayH,
        unread: unreadH,
        showDay: row.showDay,
        showUnread: row.showUnread,
        grouped: row.grouped,
        hasSenderHeader: row.hasSenderHeader,
        senderHeader: senderHeaderH,
        hasBuiltInBubble,
        hasMediaCardGap,
        isMediaOnlyCard,
      });
      changed = true;
    } else if (cached && hasStaleChrome(row, cached)) {
      const dayH = row.showDay ? (cached.day > 0 ? cached.day : lastMeasuredDayHeight) : 0;
      const unreadH = row.showUnread ? (cached.unread > 0 ? cached.unread : lastMeasuredUnreadHeight) : 0;
      const groupDelta =
        cached.grouped === row.grouped ? 0 : row.grouped ? -MESSAGE_GROUP_GAP_DELTA : MESSAGE_GROUP_GAP_DELTA;
      const effectiveSenderHeader = resolveCachedSenderContribution(cached);
      const headerDelta =
        cached.hasSenderHeader === row.hasSenderHeader
          ? 0
          : row.hasSenderHeader
            ? effectiveSenderHeader
            : -effectiveSenderHeader;
      const baseSlot =
        cached.slot > 0 ? cached.slot : estimateSlotHeight(row, prevSenderHeaderEstimate, prevMediaOnlySenderHeaderEstimate);
      const slotH = Math.max(1, baseSlot + groupDelta + headerDelta);
      const sum = dayH + unreadH + slotH;
      const prev = cached.total;
      measuredHeights.set(rowKey, {
        total: sum,
        slot: slotH,
        day: dayH,
        unread: unreadH,
        showDay: row.showDay,
        showUnread: row.showUnread,
        grouped: row.grouped,
        hasSenderHeader: row.hasSenderHeader,
        senderHeader: headerDelta !== 0 ? effectiveSenderHeader : cached.senderHeader,
        hasBuiltInBubble: cached.hasBuiltInBubble,
        hasMediaCardGap: cached.hasMediaCardGap,
        isMediaOnlyCard: cached.isMediaOnlyCard,
      });
      if (sum !== prev) {
        changed = true;
      }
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
  const chromeBaseline =
    pendingChromeAnchor && currentAnchor && pendingChromeAnchor.rowKey === currentAnchor.rowKey
      ? pendingChromeAnchor.oldTop
      : null;
  pendingChromeAnchor = null;

  const changed = syncMountedRowHeights(targetKeys, entryHeights);
  if ((!changed && chromeBaseline === null) || !isWindowed.value || restoringAnchor) return;

  if (below.value && oldPrefix) {
    const newPrefix = computePrefixOffsets(list);
    let aboveDelta = 0;
    if (anchorIdxBefore >= 0) {
      const baseline = chromeBaseline ?? oldPrefix[anchorIdxBefore];
      aboveDelta = newPrefix[anchorIdxBefore] - baseline;
    } else {
      const idx = findFirstRowEndingAfter(oldPrefix, list.length, anchorOffset);
      aboveDelta = newPrefix[idx] - oldPrefix[idx];
    }
    if (aboveDelta !== 0) {
      setProgrammaticScrollTop(viewportEl.scrollTop + aboveDelta);
    }
  } else if (!below.value && changed) {
    const epoch = restoreEpoch;
    const expectedKey = rawScrollKey();
    void nextTick(() => {
      if (epoch !== restoreEpoch || rawScrollKey() !== expectedKey) return;
      if (!below.value && !restoringAnchor && viewportEl) {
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
  const key = activeScrollKey();
  if (pendingSavedAnchor || !key || key !== rawScrollKey() || !viewportEl || !currentAnchor) return;
  savingAnchorMemory = true;
  try {
    anchorMemory.save({
      rowKey: currentAnchor.rowKey,
      index: currentAnchor.index,
      offsetInRow: currentAnchor.offsetInRow,
      below: below.value,
      top: viewportEl.scrollTop,
    });
  } finally {
    savingAnchorMemory = false;
  }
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

function restoreAnchor(anchor: ViewportAnchor, passesLeft = 3, persist = true): void {
  const list = rows.value;
  if (!list.length) {
    restoringAnchor = false;
    return;
  }
  let targetIdx = isMatchableRowKey(anchor.rowKey) ? list.findIndex(r => r.rowKey === anchor.rowKey) : -1;
  if (targetIdx < 0) {
    targetIdx = Math.min(Math.max(0, anchor.index), list.length - 1);
  }
  const resolvedAnchor: ViewportAnchor = {
    rowKey: list[targetIdx].rowKey,
    index: targetIdx,
    offsetInRow: anchor.offsetInRow,
  };
  currentAnchor = resolvedAnchor;
  pendingChromeAnchor = null;
  restoringAnchor = true;
  const epoch = restoreEpoch;
  const expectedKey = rawScrollKey();
  const seq = ++restoreSeq;

  const prefix = computePrefixOffsets(list);
  const targetContentTop = prefix[targetIdx] + resolvedAnchor.offsetInRow;
  scrollTopRef.value = targetContentTop;
  if (!isWindowed.value && viewportEl) {
    setProgrammaticScrollTop(Math.max(0, itemsOffsetTop() + targetContentTop));
    scrollTopRef.value = targetContentTop;
  }

  const applyPass = (remaining: number) => {
    void nextTick(() => {
      if (epoch !== restoreEpoch || seq !== restoreSeq || rawScrollKey() !== expectedKey || !viewportEl) {
        if (epoch === restoreEpoch && seq === restoreSeq) restoringAnchor = false;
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
        if (persist) saveAnchorMemory();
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
  const epoch = restoreEpoch;
  const expectedKey = rawScrollKey();
  const seq = ++restoreSeq;
  restoringAnchor = false;
  pendingChromeAnchor = null;
  pendingSavedAnchor = null;
  pendingKeyReleaseScrollToEnd = false;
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
      if (epoch !== restoreEpoch || seq !== restoreSeq || rawScrollKey() !== expectedKey) return;
      measureVisibleRows();
      if (epoch !== restoreEpoch || seq !== restoreSeq || rawScrollKey() !== expectedKey) return;
      if (!below.value && !restoringAnchor && viewportEl) {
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

/** Every day label sticks to the same place, so the next one moves over it: an earlier label hides from the first touch (A418, A432). */
function showLastDayLabel(): void {
  if (!viewportEl || !itemsRef.value || viewportEl.clientHeight === 0) return;
  const labels = Array.from(itemsRef.value.children).filter(
    (el) => el.classList.contains("j3-message-list-day") && !el.classList.contains("j3-message-list-day--unread"),
  );
  // The pill, not the label's row: the row has space above the pill.
  const pills = labels.map((el) => (el.firstElementChild ?? el).getBoundingClientRect());
  labels.forEach((el, i) => {
    el.classList.toggle("j3-message-list-day--past", i + 1 < pills.length && pills[i + 1].top < pills[i].bottom);
  });
}

function onViewportScroll(): void {
  if (!viewportEl) return;
  showLastDayLabel();
  if (programmaticScrollTop !== null && Math.abs(viewportEl.scrollTop - programmaticScrollTop) < 1) {
    programmaticScrollTop = null;
    return;
  }
  programmaticScrollTop = null;
  restoreSeq += 1;
  restoringAnchor = false;
  pendingChromeAnchor = null;
  pendingKeyReleaseScrollToEnd = false;
  if (rows.value.length > 0) pendingSavedAnchor = null;
  syncMountedRowPresentations(true);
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

function isSavedAnchorResolved(saved: MessageScrollAnchor, list: readonly MessageRow[]): boolean {
  if (!list.length) return false;
  if (isMatchableRowKey(saved.rowKey)) {
    return list.some(r => r.rowKey === saved.rowKey);
  }
  return saved.index >= 0 && saved.index < list.length;
}

function applySavedAnchor(saved: MessageScrollAnchor, deferEndToNextTick = false): void {
  if (!viewportEl) return;
  const key = activeScrollKey();
  if (!key || key !== (props.scrollKey ?? "")) {
    pendingSavedAnchor = null;
    return;
  }
  const list = rows.value;
  if (!list.length) {
    pendingSavedAnchor = { key, anchor: { ...saved } };
    below.value = saved.below;
    return;
  }
  if (!saved.below) {
    pendingSavedAnchor = null;
    below.value = false;
    if (deferEndToNextTick) {
      const epoch = restoreEpoch;
      const expectedKey = rawScrollKey();
      const seq = restoreSeq;
      void nextTick(() => {
        if (epoch !== restoreEpoch || seq !== restoreSeq || rawScrollKey() !== expectedKey) return;
        scrollToEnd(false);
      });
    } else {
      scrollToEnd(false);
    }
    return;
  }
  below.value = true;
  const resolved = isSavedAnchorResolved(saved, list);
  pendingSavedAnchor = resolved ? null : { key, anchor: { ...saved } };
  restoreAnchor(
    { rowKey: saved.rowKey, index: saved.index, offsetInRow: saved.offsetInRow },
    4,
    resolved,
  );
}

function restoreInitialScroll(deferEndToNextTick = false): void {
  if (!viewportEl) return;
  if (activeScrollKey() && anchorMemory.hasStored.value && anchorMemory.state.value) {
    applySavedAnchor(anchorMemory.state.value, deferEndToNextTick);
    return;
  }
  pendingSavedAnchor = null;
  if (deferEndToNextTick) {
    const epoch = restoreEpoch;
    const expectedKey = rawScrollKey();
    const seq = restoreSeq;
    void nextTick(() => {
      if (epoch !== restoreEpoch || seq !== restoreSeq || rawScrollKey() !== expectedKey) return;
      scrollToEnd(false);
    });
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
            if (!keyChangedThisTurn && !pendingSavedAnchor && atLatest && !below.value && !restoringAnchor) {
              scrollToEnd(false);
            }
          }
          showLastDayLabel();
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
      showLastDayLabel();
      if (isWindowed.value && !restoringAnchor) {
        const epoch = restoreEpoch;
        const expectedKey = rawScrollKey();
        void nextTick(() => {
          if (epoch === restoreEpoch && rawScrollKey() === expectedKey && !restoringAnchor) measureVisibleRows();
        });
      }
    }
  });
});

watch(
  renderedRows,
  () => {
    syncMountedRowPresentations(true);
  },
  { flush: "pre" },
);

watch([renderedRows, carriedDay], showLastDayLabel, { flush: "post" });

onBeforeUnmount(() => {
  invalidatePendingScroll();
  pendingKeyReleaseScrollToEnd = false;
  keyChangedThisTurn = false;
  rowsChangedThisTurn = false;
  rowsChangedSeq += 1;
  resizeObserver?.disconnect();
  resizeObserver = null;
  observedElements.clear();
  rowElements.clear();
  rowRefCallbacks.clear();
  dirtyRowKeys.clear();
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
  [() => windowState.value.start, () => windowState.value.end, isWindowed],
  () => {
    if (isWindowed.value && !restoringAnchor) {
      const epoch = restoreEpoch;
      const expectedKey = rawScrollKey();
      void nextTick(() => {
        if (epoch === restoreEpoch && rawScrollKey() === expectedKey && isWindowed.value && !restoringAnchor) {
          measureVisibleRows();
        }
      });
    }
  },
  { flush: "post" },
);

let lastRenderedRows: MessageRow[] = rows.value;
let lastRenderedItems = new WeakSet<J3MessageItem>(rows.value.map(r => toRaw(r.item)));

function announceWindowedTail(spoken: string): void {
  if (!spoken || !isWindowed.value) return;
  const seq = ++announcementSeq;
  if (spoken === latestAnnouncement.value) {
    latestAnnouncement.value = "";
    void nextTick(() => {
      if (seq === announcementSeq && isWindowed.value && latestAnnouncement.value === "") {
        latestAnnouncement.value = spoken;
      }
    });
    return;
  }
  latestAnnouncement.value = spoken;
}

// a4.4, a6.5, a8.1: diff tail appends against the last rendered snapshot post-flush so same-turn pushes crossing 199->201 announce every new message after the live region mounts.
watch(
  rows,
  (nextRows) => {
    const prevRows = lastRenderedRows;
    const prevItems = lastRenderedItems;
    lastRenderedRows = nextRows;
    lastRenderedItems = new WeakSet<J3MessageItem>(nextRows.map(r => toRaw(r.item)));

    if (nextRows.length <= MESSAGE_WINDOW_THRESHOLD) {
      announcementSeq += 1;
      if (latestAnnouncement.value) latestAnnouncement.value = "";
      return;
    }
    if (!prevRows.length) return;

    const prevKeySet = new Set(prevRows.map(r => r.rowKey));
    const nextIndexByKey = new Map<string, number>();
    for (let i = 0; i < nextRows.length; i += 1) {
      nextIndexByKey.set(nextRows[i].rowKey, i);
    }
    let lastAnchorIdx = -1;
    for (let i = prevRows.length - 1; i >= 0; i -= 1) {
      const idx = nextIndexByKey.get(prevRows[i].rowKey);
      if (idx !== undefined) {
        lastAnchorIdx = idx;
        break;
      }
    }
    if (lastAnchorIdx < 0 || lastAnchorIdx >= nextRows.length - 1) return;

    const lines: string[] = [];
    for (let i = lastAnchorIdx + 1; i < nextRows.length; i += 1) {
      const row = nextRows[i];
      if (!prevKeySet.has(row.rowKey) && !prevItems.has(toRaw(row.item))) {
        const line = [row.item.sender, row.item.text].filter(Boolean).join(": ");
        if (line) lines.push(line);
      }
    }
    if (lines.length) announceWindowedTail(lines.join(". "));
  },
  { flush: "post" },
);

let previousRows: MessageRow[] = rows.value;
let wasWindowed = isWindowed.value;

watch(
  rows,
  (nextRows) => {
    // a14.1: reconcile scrollKey changes first so a same-render scrollKey + messages update never restores the old key.
    reconcileScrollKeyChange();
    syncMountedRowPresentations(true);

    const prevRows = previousRows;
    const prevKeys = prevRows.map(r => r.rowKey);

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

    const nowWindowed = nextRows.length > MESSAGE_WINDOW_THRESHOLD;
    const lengthChanged = nextRows.length !== prevKeys.length;
    const thresholdCrossed = nowWindowed !== wasWindowed;
    const orderChanged = lengthChanged || thresholdCrossed || nextRows.some((r, i) => r.rowKey !== prevKeys[i]);
    const itemsChanged = lengthChanged || nextRows.some((r, i) => toRaw(r.item) !== toRaw(prevRows[i]?.item));
    const messagesReplaced = orderChanged || itemsChanged;
    const chromeChanged =
      !orderChanged &&
      nextRows.some((r, i) => {
        const p = prevRows[i];
        return (
          !p ||
          r.showDay !== p.showDay ||
          r.showUnread !== p.showUnread ||
          r.grouped !== p.grouped ||
          r.hasSenderHeader !== p.hasSenderHeader ||
          r.hasMedia !== p.hasMedia ||
          r.isMediaOnly !== p.isMediaOnly
        );
      });

    if (chromeChanged && nowWindowed && below.value && currentAnchor) {
      const oldAnchorIdx = prevRows.findIndex(r => r.rowKey === currentAnchor!.rowKey);
      if (oldAnchorIdx >= 0 && (!pendingChromeAnchor || pendingChromeAnchor.rowKey !== currentAnchor.rowKey)) {
        pendingChromeAnchor = {
          rowKey: currentAnchor.rowKey,
          oldTop: computePrefixOffsets(prevRows)[oldAnchorIdx],
        };
      }
    }

    previousRows = nextRows;
    wasWindowed = nowWindowed;

    if (messagesReplaced) {
      rowsChangedThisTurn = true;
      const seq = ++rowsChangedSeq;
      void nextTick(() => {
        if (seq === rowsChangedSeq) rowsChangedThisTurn = false;
      });
    }

    // a14.1, a16.1: when scrollKey changed in this same render, let useAreaKey / reconcileScrollKeyChange own the restore.
    if (keyChangedThisTurn) {
      if (messagesReplaced) {
        pendingKeyReleaseScrollToEnd = true;
        below.value = false;
        currentAnchor = null;
      }
      return;
    }

    const epoch = restoreEpoch;
    const expectedKey = rawScrollKey();

    // a8.2, a10.2, a12.2, a14.1: keep retrying a pending saved anchor across incremental initial chunks until resolved, user scrolls, or scrollKey changes/releases.
    if (pendingSavedAnchor && nextRows.length > 0 && orderChanged) {
      const currentKey = activeScrollKey();
      if (!currentKey || currentKey !== pendingSavedAnchor.key || currentKey !== expectedKey) {
        pendingSavedAnchor = null;
      } else {
        applySavedAnchor(pendingSavedAnchor.anchor, true);
        return;
      }
    }

    // a4.1, a6.2: preserve viewport anchor across prepends, insertions, deletions, and <=200 <-> >200 transitions while scrolled up.
    if (below.value && currentAnchor) {
      if (orderChanged) {
        pendingChromeAnchor = null;
        restoreAnchor(currentAnchor, 2);
      } else if (chromeChanged && nowWindowed) {
        void nextTick(() => {
          if (epoch === restoreEpoch && rawScrollKey() === expectedKey) measureVisibleRows();
        });
      }
    } else if (!below.value && lengthChanged) {
      const seq = restoreSeq;
      void nextTick(() => {
        if (epoch !== restoreEpoch || seq !== restoreSeq || rawScrollKey() !== expectedKey) return;
        if (!below.value && !restoringAnchor) scrollToEnd(false);
      });
    } else if (chromeChanged && nowWindowed) {
      void nextTick(() => {
        if (epoch === restoreEpoch && rawScrollKey() === expectedKey) measureVisibleRows();
      });
    }
  },
  { flush: "pre" },
);

const unreadDividerText = computed(() => unreadText(props.unreadCount));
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

const canSelect = computed(() => Boolean(props.multiSelect || props.selection));
const allSelectionIds = computed<J3MessageId[]>(() => rows.value.map((row) => row.selectionId));
const ms = useMultiSelect<J3MessageId>({
  enabled: () => canSelect.value,
  keys: () => allSelectionIds.value,
  modelValue: () => props.selected,
  onChange: (next) => emit("update:selected", next),
});

function isSelected(id: J3MessageId): boolean {
  return ms.isSelected(id);
}

function hasZoomListener(): boolean {
  return zoomTracker.hasActive(instance?.vnode.props);
}

function forwardBubbleZoom(item: J3MessageItem): (src: string) => void {
  const handler = (src: string) => {
    zoomTracker.consume(instance?.vnode.props);
    emit("zoom", item, src);
  };
  (handler as ((src: string) => void) & { [MESSAGE_LIST_ZOOM_BRIDGE]?: () => boolean })[MESSAGE_LIST_ZOOM_BRIDGE] =
    hasZoomListener;
  return handler;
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
    onZoom: forwardBubbleZoom(item),
  };
}
</script>

<template>
  <div
    :class="['j3-message-list', { 'j3-message-list--windowed': isWindowed, 'j3-message-list--multi-select': canSelect, 'j3-message-list--selecting': canSelect && ms.selecting.value }]"
    data-j3-cmp="J3MessageList"
    :data-j3-selectable="String(selectable)"
    @keydown="ms.onContainerKeydown"
  >
    <J3SelectionBar
      v-if="canSelect"
      :open="ms.selecting.value"
      :count-label="ms.countLabel.value"
      :announcement="ms.announcement.value"
      :all-selected="ms.allSelected.value"
      :some-selected="ms.someSelected.value"
      :empty="!ms.selectableKeys.value.length"
      :selectable="selectable"
      @toggle-all="ms.toggleAll"
      @done="ms.clear"
    >
      <slot v-if="$slots.selectionActions" name="selectionActions" :selected="ms.selected.value" :clear="ms.clear" />
    </J3SelectionBar>
    <J3ScrollArea
      ref="scrollArea"
      class="j3-message-list-thread"
      :label="label || 'Messages'"
      :selectable="selectable"
      :style="{ '--_j3-thread-limit': `${height}px` }"
    >
      <J3Skeleton v-if="loading" :lines="3" avatar />
      <J3Button
        v-else-if="hasMore"
        class="j3-message-list-older"
        variant="secondary"
        @click="emit('older')"
      >Load earlier</J3Button>

      <div
        ref="logRef"
        class="j3-message-list-log"
        role="log"
        aria-live="polite"
        :aria-label="label || 'Conversation'"
        tabindex="-1"
      >
        <div class="j3-message-list-sr" aria-live="polite" aria-atomic="true">
          {{ latestAnnouncement }}
        </div>

        <slot v-if="!(messages?.length) && !loading" name="empty">
          <J3EmptyState title="No messages" />
        </slot>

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
                  'j3-message-list-slot--can-select': canSelect,
                  'j3-message-list-slot--selected': canSelect && isSelected(row.selectionId),
                  'j3-message-list-slot--grouped': row.grouped,
                  'j3-message-list-slot--pinned': isRowPinned(row),
                },
              ]"
              :style="isRowPinned(row) ? { top: `${rowOffsets[row.index] ?? 0}px` } : undefined"
              role="listitem"
              :aria-setsize="isWindowed ? rows.length : undefined"
              :aria-posinset="isWindowed ? row.index + 1 : undefined"
              :aria-selected="canSelect ? (isSelected(row.selectionId) ? 'true' : 'false') : undefined"
              v-bind="isWindowed ? { 'data-j3-row-index': row.index } : undefined"
              @focusin="onRowFocusIn(row.rowKey)"
              @click="canSelect ? ms.onRowClick($event, row.selectionId) : undefined"
              @keydown="canSelect ? ms.onRowKeydown($event, row.selectionId) : undefined"
              @pointerdown.passive="canSelect ? ms.onRowPointerDown($event, row.selectionId) : undefined"
              @pointermove.passive="canSelect ? ms.onRowPointerMove($event) : undefined"
              @pointerup="canSelect ? ms.cancelHold() : undefined"
              @pointercancel="canSelect ? ms.cancelHold() : undefined"
              @pointerleave="canSelect ? ms.cancelHold() : undefined"
              @contextmenu="canSelect ? ms.onRowContextMenu($event) : undefined"
            >
              <J3Checkbox
                v-if="canSelect"
                :aria-label="`Select message ${row.index + 1}`"
                :model-value="isSelected(row.selectionId)"
                :selectable="selectable"
                @click="ms.onCheckboxClick($event, row.selectionId)"
                @keydown.capture="ms.onCheckboxKeydown($event, row.selectionId)"
              />
              <slot name="message" :message="row.item" :position="row.position">
                <J3MessageBubble
                  v-bind="bubblePropsOf(row.item, row.position)"
                  :selectable="selectable"
                  @retry="emit('retry', row.item)"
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
      <span v-if="(unreadCount ?? 0) > 0" class="j3-message-list-latest-count" aria-hidden="true">{{ numberText(unreadCount) }}</span>
    </div>
  </div>
</template>
