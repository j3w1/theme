<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  messageListDefaults,
  type J3MessageId,
  type J3MessageItem,
  type J3MessageListEvents,
  type J3MessageListProps,
  type J3MessageListSlots,
  type J3MessagePosition,
} from "../metadata/messages";
import { hasStoredScroll, unreadText } from "../primitives/messages";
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

const scrollArea = useTemplateRef<{ view: HTMLDivElement | null }>("scrollArea");
const below = ref(false);
let resizeObserver: ResizeObserver | null = null;
let viewportEl: HTMLDivElement | null = null;
let lastHeight = 0;

function scrollToEnd(emitEvent: boolean): void {
  const view = scrollArea.value?.view;
  if (view) {
    view.scrollTop = view.scrollHeight;
    below.value = false;
  }
  if (emitEvent) emit("latest");
}

function onViewportScroll(): void {
  if (!viewportEl) return;
  below.value = viewportEl.scrollHeight - viewportEl.scrollTop - viewportEl.clientHeight > 40;
}

onMounted(() => {
  void nextTick(() => {
    const view = scrollArea.value?.view ?? null;
    viewportEl = view;
    if (view) {
      view.addEventListener("scroll", onViewportScroll, { passive: true });
      if (!hasStoredScroll(props.scrollKey)) scrollToEnd(false);
      const content = view.firstElementChild;
      if (content && typeof window !== "undefined" && "ResizeObserver" in window) {
        lastHeight = view.scrollHeight;
        resizeObserver = new ResizeObserver(() => {
          const atLatest = lastHeight - view.scrollTop - view.clientHeight <= 40;
          lastHeight = view.scrollHeight;
          if (atLatest && !below.value) scrollToEnd(false);
        });
        resizeObserver.observe(content);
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
  () => props.messages?.length ?? 0,
  () => {
    if (!below.value) void nextTick(() => scrollToEnd(false));
  },
);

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
}

const rows = computed<MessageRow[]>(() => {
  const list = props.messages ?? [];
  return list.map((item, index) => {
    const prev = sameGroup(list[index - 1], item);
    const next = sameGroup(item, list[index + 1]);
    const position: J3MessagePosition = prev ? (next ? "middle" : "last") : next ? "first" : "single";
    return {
      item,
      key: item.id ?? index,
      index,
      position,
      grouped: prev,
      showDay: Boolean(item.day && list[index - 1]?.day !== item.day),
      showUnread: item.id != null && item.id === props.unread,
    };
  });
});

const unreadDividerText = computed(() => unreadText(props.unreadCount, config.value.locale));
const showJumpButton = computed(() => below.value || (props.unreadCount ?? 0) > 0);
const latestAriaLabel = computed(() =>
  "Jump to latest" + ((props.unreadCount ?? 0) > 0 ? ` · ${unreadDividerText.value}` : ""),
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
    class="j3-message-list"
    data-j3-cmp="J3MessageList"
    :data-j3-selectable="String(selectable)"
  >
    <J3ScrollArea
      ref="scrollArea"
      class="j3-message-list-thread"
      :label="label || 'Messages'"
      :scroll-key="scrollKey"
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

      <div class="j3-message-list-log" role="log" aria-live="polite" :aria-label="label || 'Conversation'">
        <div v-if="!(messages?.length) && !loading" class="j3-message-list-empty">
          <slot name="empty">No messages</slot>
        </div>

        <div class="j3-message-list-items" role="list">
          <template v-for="row in rows" :key="row.key">
            <div v-if="row.showDay" class="j3-message-list-day">
              <span>{{ row.item.day }}</span>
            </div>
            <div v-if="row.showUnread" class="j3-message-list-day j3-message-list-day--unread">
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
                  @retry="emit('retry', row.item)"
                  @zoom="emit('zoom', row.item, $event)"
                  @react="emit('react', row.item, $event)"
                  @forward="emit('forward', row.item)"
                  @quote="emit('quote', row.item, $event)"
                />
              </slot>
            </div>
          </template>
        </div>

        <div v-if="typing" class="j3-message-list-typing">
          <span class="j3-message-list-typing-dots" aria-hidden="true"><i /><i /><i /></span>
          <span class="j3-message-list-typing-name">{{ typing }} is typing</span>
        </div>
      </div>
    </J3ScrollArea>

    <div v-if="showJumpButton" class="j3-message-list-latest-wrap">
      <button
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
