<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, useTemplateRef, watch } from "vue";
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
import {
  MESSAGE_DAY_ESTIMATE,
  MESSAGE_LIST_ITEM_KEY,
  MESSAGE_ROW_ESTIMATE,
  MESSAGE_UNREAD_ESTIMATE,
  MESSAGE_WINDOW_THRESHOLD,
  buildRowOffsets,
  computeMessageWindow,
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
const measuredHeights = new Map<J3MessageId, number>();

let resizeObserver: ResizeObserver | null = null;
let viewportEl: HTMLDivElement | null = null;
let lastHeight = 0;
let restoreFocusFromLatest = false;

// Polite announcement text for newly appended tail messages while windowed (a2.4).
const latestAnnouncement = ref("");
const announcementKey = ref(0);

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
  key: J3MessageId;
  index: number;
  position: J3MessagePosition;
  grouped: boolean;
  showDay: boolean;
  showUnread: boolean;
  activeDay: string | undefined;
}

const rows = computed<MessageRow[]>(() => {
  const list = props.messages ?? [];
  let currentDay: string | undefined;
  return list.map((item, index) => {
    const prev = sameGroup(list[index - 1], item);
    const next = sameGroup(item, list[index + 1]);
    const position: J3MessagePosition = prev ? (next ? "middle" : "last") : next ? "first" : "single";
    const showDay = Boolean(item.day && list[index - 1]?.day !== item.day);
    if (item.day) currentDay = item.day;
    return {
      item,
      key: item.id ?? index,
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

const rowOffsets = computed(() => {
  // Depend on measureVersion so measured height updates recompute prefix sums.
  void measureVersion.value;
  const list = rows.value;
  if (!isWindowed.value) return new Float64Array(0);
  const heights = new Array<number>(list.length);
  for (let i = 0; i < list.length; i += 1) {
    const row = list[i];
    heights[i] = measuredHeights.get(row.key) ?? estimatedRowHeight(row);
  }
  return buildRowOffsets(heights);
});

const windowState = computed(() => {
  if (!isWindowed.value) {
    return { start: 0, end: rows.value.length, topSpacer: 0, bottomSpacer: 0, totalHeight: 0, firstVisible: 0 };
  }
  return computeMessageWindow(rowOffsets.value, rows.value.length, scrollTopRef.value, effectiveViewportHeight.value);
});

const visibleRows = computed(() => {
  if (!isWindowed.value) return rows.value;
  return rows.value.slice(windowState.value.start, windowState.value.end);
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

function outerHeight(el: HTMLElement): number {
  const rect = el.getBoundingClientRect().height;
  const h = rect > 0 ? rect : el.offsetHeight;
  if (!(h > 0)) return 0;
  const style = getComputedStyle(el);
  return h + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
}

function measureVisibleRows(): void {
  if (!isWindowed.value || !itemsRef.value || !viewportEl) return;
  if (carriedDayRef.value) {
    const ch = outerHeight(carriedDayRef.value);
    if (ch > 0 && Math.abs(ch - carriedHeightRef.value) >= 0.5) carriedHeightRef.value = ch;
  }
  const list = rows.value;
  const { start, end } = windowState.value;
  const oldPrefix = rowOffsets.value;
  const anchorOffset = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
  const container = itemsRef.value;

  const rowSums = new Map<number, number>();
  for (const child of Array.from(container.children)) {
    if (!(child instanceof HTMLElement)) continue;
    const idxAttr = child.dataset.j3RowIndex ?? child.dataset.j3RowDay ?? child.dataset.j3RowUnread;
    if (idxAttr == null) continue;
    const idx = Number(idxAttr);
    if (!Number.isInteger(idx) || idx < start || idx >= end) continue;
    const h = outerHeight(child);
    if (h > 0) rowSums.set(idx, (rowSums.get(idx) ?? 0) + h);
  }

  let changed = false;
  let aboveDelta = 0;
  for (const [idx, measured] of rowSums) {
    const row = list[idx];
    if (!row) continue;
    const prev = measuredHeights.get(row.key) ?? estimatedRowHeight(row);
    if (Math.abs(measured - prev) >= 0.5) {
      measuredHeights.set(row.key, measured);
      changed = true;
      // Keep the visible viewport anchored when rows strictly above it change height.
      if (below.value && oldPrefix[idx + 1] <= anchorOffset) {
        aboveDelta += measured - prev;
      }
    }
  }

  if (changed) {
    measureVersion.value += 1;
    if (below.value && aboveDelta !== 0) {
      const nextTop = Math.max(0, viewportEl.scrollTop + aboveDelta);
      if (nextTop !== viewportEl.scrollTop) scrollArea.value?.hush?.();
      viewportEl.scrollTop = nextTop;
      scrollTopRef.value = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
    } else if (!below.value) {
      void nextTick(() => {
        if (!below.value && viewportEl) {
          const maxScroll = Math.max(0, viewportEl.scrollHeight - viewportEl.clientHeight);
          if (maxScroll !== viewportEl.scrollTop) scrollArea.value?.hush?.();
          viewportEl.scrollTop = viewportEl.scrollHeight;
          scrollTopRef.value = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
        }
      });
    }
  }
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
  const view = scrollArea.value?.view;
  if (view) {
    const maxScroll = Math.max(0, view.scrollHeight - view.clientHeight);
    const target = isWindowed.value ? Math.max(view.scrollHeight, windowState.value.totalHeight) : view.scrollHeight;
    if (!emitEvent && maxScroll !== view.scrollTop) scrollArea.value?.hush?.();
    view.scrollTop = target;
    if (isWindowed.value) {
      scrollTopRef.value = Math.max(0, target - itemsOffsetTop());
    }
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
        scrollTopRef.value = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
      }
    });
  }
}

function onViewportScroll(): void {
  if (!viewportEl) return;
  below.value = viewportEl.scrollHeight - viewportEl.scrollTop - viewportEl.clientHeight > 40;
  if (isWindowed.value) {
    scrollTopRef.value = Math.max(0, viewportEl.scrollTop - itemsOffsetTop());
    if (viewportEl.clientHeight > 0) viewportHeightRef.value = viewportEl.clientHeight;
  }
}

onMounted(() => {
  void nextTick(() => {
    const view = scrollArea.value?.view ?? null;
    viewportEl = view;
    if (view) {
      if (view.clientHeight > 0) viewportHeightRef.value = view.clientHeight;
      view.addEventListener("scroll", onViewportScroll, { passive: true });
      if (scrollArea.value?.restored) {
        onViewportScroll();
      } else {
        scrollToEnd(false);
      }
      const content = view.firstElementChild;
      if (content && typeof window !== "undefined" && "ResizeObserver" in window) {
        lastHeight = view.scrollHeight;
        resizeObserver = new ResizeObserver(() => {
          if (view.clientHeight > 0) viewportHeightRef.value = view.clientHeight;
          if (isWindowed.value) {
            measureVisibleRows();
          }
          const atLatest = lastHeight - view.scrollTop - view.clientHeight <= 40;
          lastHeight = view.scrollHeight;
          if (atLatest && !below.value) scrollToEnd(false);
        });
        resizeObserver.observe(content);
      }
      if (isWindowed.value) {
        void nextTick(() => measureVisibleRows());
      }
    }
  });
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  viewportEl?.removeEventListener("scroll", onViewportScroll);
  viewportEl = null;
});

watch(
  [() => windowState.value.start, () => windowState.value.end, isWindowed],
  () => {
    if (isWindowed.value) void nextTick(() => measureVisibleRows());
  },
  { flush: "post" },
);

let lastTailKey: J3MessageId | undefined = props.messages?.length
  ? (props.messages[props.messages.length - 1]?.id ?? props.messages.length - 1)
  : undefined;
let lastCount = props.messages?.length ?? 0;

watch(
  () => props.messages,
  (nextList) => {
    const list = nextList ?? [];
    const nextCount = list.length;
    const tail = nextCount > 0 ? list[nextCount - 1] : undefined;
    const nextTailKey = tail ? (tail.id ?? nextCount - 1) : undefined;
    const appended = nextCount > lastCount && nextTailKey !== lastTailKey;
    if (appended && isWindowed.value && tail) {
      const spoken = [tail.sender, tail.text].filter(Boolean).join(": ");
      if (spoken) {
        latestAnnouncement.value = spoken;
        announcementKey.value += 1;
      }
    }
    lastCount = nextCount;
    lastTailKey = nextTailKey;
    if (!below.value) void nextTick(() => scrollToEnd(false));
  },
  { deep: false },
);

watch(
  () => props.messages?.length ?? 0,
  (nextLen, prevLen) => {
    if (nextLen !== prevLen && !below.value) {
      void nextTick(() => scrollToEnd(false));
    }
  },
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
      :scroll-key="scrollKey"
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
        <div v-if="isWindowed && latestAnnouncement" :key="announcementKey" class="j3-message-list-sr" aria-live="polite" aria-atomic="true">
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
          <template v-for="row in visibleRows" :key="row.key">
            <div v-if="row.showDay" class="j3-message-list-day" v-bind="isWindowed ? { 'data-j3-row-day': row.index } : undefined">
              <span>{{ row.item.day }}</span>
            </div>
            <div
              v-if="row.showUnread"
              class="j3-message-list-day j3-message-list-day--unread"
              v-bind="isWindowed ? { 'data-j3-row-unread': row.index } : undefined"
            >
              <span>{{ unreadDividerText }}</span>
            </div>
            <div
              :class="[
                'j3-message-list-slot',
                {
                  'j3-message-list-slot--can-select': selection,
                  'j3-message-list-slot--grouped': row.grouped,
                },
              ]"
              role="listitem"
              :aria-setsize="isWindowed ? rows.length : undefined"
              :aria-posinset="isWindowed ? row.index + 1 : undefined"
              v-bind="isWindowed ? { 'data-j3-row-index': row.index } : undefined"
            >
              <J3Checkbox
                v-if="selection"
                :model-value="isSelected(row.key)"
                @update:model-value="toggleSelect(row.key, $event)"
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
